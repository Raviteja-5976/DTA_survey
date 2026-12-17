import type { EngineConfigBundle } from '../config/configLoader.ts';
import type { ReportGenerator } from '../reporting/reportGenerator.ts';
import type { AnswerScorer } from '../scoring/answerScorer.ts';
import type { CareerScorer } from '../scoring/careerScorer.ts';
import type { ConfidenceEstimator } from '../scoring/confidenceEstimator.ts';
import {
  InvalidSessionVersionError,
  SessionConflictError,
  SessionNotFoundError,
  type SessionStore,
} from '../session/sessionStore.ts';
import { createSessionId } from '../session/sessionId.ts';
import {
  ASSESSMENT_QUOTAS,
  type AdaptiveSelectionExplanation,
  type AssessmentSession,
  type CompleteAssessmentRequest,
  type CompleteAssessmentResponse,
  DIMENSION_IDS,
  type DimensionId,
  EVIDENCE_CATEGORY_IDS,
  type EvidenceCategoryId,
  type EngineErrorCode,
  type EngineResult,
  type GetNextQuestionRequest,
  type GetNextQuestionResponse,
  type GetProgressRequest,
  type GetProgressResponse,
  type GetReportRequest,
  type GetReportResponse,
  type NormalizedDimensionScores,
  type OptionChoiceId,
  type PublicQuestionPayload,
  type QuestionRecord,
  type SessionProgress,
  type StartAssessmentRequest,
  type StartAssessmentResponse,
  type SubmitAnswerRequest,
  type SubmitAnswerResponse,
} from '../types/contract.ts';
import type { AdaptiveQuestionSelector } from './adaptiveSelector.ts';
import type { DecisionTreeContext, DecisionTreeEvaluator } from './decisionTree.ts';

export interface AssessmentEngineDependencies {
  config: EngineConfigBundle;
  sessionStore: SessionStore;
  decisionTree: DecisionTreeEvaluator;
  adaptiveSelector: AdaptiveQuestionSelector;
  answerScorer: AnswerScorer;
  careerScorer: CareerScorer;
  confidenceEstimator: ConfidenceEstimator;
  reportGenerator: ReportGenerator;
}

/**
 * Public facade exposed to any API layer or frontend integration adapter.
 * Orchestrates session lifecycle, question flow, scoring, and reporting
 * while keeping scoring internals hidden from the client.
 */
export interface CareerAssessmentEngine {
  startAssessment(
    request?: StartAssessmentRequest
  ): Promise<EngineResult<StartAssessmentResponse>>;
  getNextQuestion(
    request: GetNextQuestionRequest
  ): Promise<EngineResult<GetNextQuestionResponse>>;
  submitAnswer(
    request: SubmitAnswerRequest
  ): Promise<EngineResult<SubmitAnswerResponse>>;
  getProgress(
    request: GetProgressRequest
  ): Promise<EngineResult<GetProgressResponse>>;
  completeAssessment(
    request: CompleteAssessmentRequest
  ): Promise<EngineResult<CompleteAssessmentResponse>>;
  getReport(
    request: GetReportRequest
  ): Promise<EngineResult<GetReportResponse>>;
}

const VALID_OPTION_IDS = new Set<OptionChoiceId>(['A', 'B', 'C', 'D']);

function fail<T>(
  code: EngineErrorCode,
  message: string,
  details?: Record<string, unknown>
): EngineResult<T> {
  return {
    ok: false,
    error: details ? { code, message, details } : { code, message },
  };
}

function createZeroDimensionScores(): NormalizedDimensionScores {
  const scores = {} as NormalizedDimensionScores;
  for (const dimId of DIMENSION_IDS) {
    scores[dimId as DimensionId] = 0;
  }
  return scores;
}

/**
 * Strips all internal scoring weights, career hints, branch tags, and adaptive
 * explanations before sending a question to the student-facing frontend.
 */
function toPublicQuestionPayload(
  question: QuestionRecord,
  questionNumber: number
): PublicQuestionPayload {
  return {
    questionId: question.id,
    stage: question.stage,
    questionNumber,
    totalQuestions: ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT,
    evidenceCategory: question.evidenceCategory,
    prompt: question.prompt,
    ...(question.scenarioContext ? { scenarioContext: question.scenarioContext } : {}),
    options: question.options.map((opt) => ({
      id: opt.id,
      label: opt.label,
    })),
  };
}

function buildSessionProgress(session: AssessmentSession): SessionProgress {
  const evidenceCounts = {} as Record<EvidenceCategoryId, number>;
  for (const evId of EVIDENCE_CATEGORY_IDS) {
    evidenceCounts[evId] = 0;
  }

  let commonAnsweredCount = 0;
  let adaptiveAnsweredCount = 0;

  for (const ans of session.answers) {
    evidenceCounts[ans.evidenceCategory] += 1;
    if (ans.stage === 'common') {
      commonAnsweredCount += 1;
    } else {
      adaptiveAnsweredCount += 1;
    }
  }

  const answeredCount = session.answers.length;
  const totalQuestions = ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT;

  return {
    sessionId: session.sessionId,
    status: session.status,
    answeredCount,
    totalQuestions,
    commonAnsweredCount,
    commonTotal: ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT,
    adaptiveAnsweredCount,
    adaptiveTotal: ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT,
    percentComplete: Math.round((answeredCount / totalQuestions) * 100),
    evidenceCounts,
  };
}

/**
 * Stage 2B Assessment Engine orchestrating:
 * START -> 14 COMMON -> ANALYZE EVIDENCE -> SELECT 6 ADAPTIVE -> 6 ADAPTIVE -> 20 COMPLETE (READY FOR STAGE 3).
 */
export class DevTrackAssessmentEngine implements CareerAssessmentEngine {
  public readonly deps: AssessmentEngineDependencies;
  private readonly questionsById: Map<string, QuestionRecord>;
  private readonly commonQuestions: QuestionRecord[];
  private readonly adaptiveQuestions: QuestionRecord[];
  private readonly sessionLocks = new Map<string, Promise<void>>();

  constructor(deps: AssessmentEngineDependencies) {
    this.deps = deps;
    this.questionsById = new Map(
      deps.config.questions.questions.map((q) => [q.id, q])
    );
    this.commonQuestions = deps.config.questions.questions.filter(
      (q) => q.stage === 'common'
    );
    this.adaptiveQuestions = deps.config.questions.questions.filter(
      (q) => q.stage === 'adaptive'
    );
  }

  /**
   * Serializes read-modify-write session operations per sessionId within this
   * engine instance so concurrent calls never read stale snapshots or overwrite
   * each other, while independent sessions execute without blocking one another.
   */
  private async withSessionLock<T>(
    sessionId: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const previous = this.sessionLocks.get(sessionId) ?? Promise.resolve();
    let releaseLock!: () => void;
    const currentLock = new Promise<void>((resolve) => {
      releaseLock = resolve;
    });
    const chained = previous.then(() => currentLock);
    this.sessionLocks.set(sessionId, chained);

    await previous;
    try {
      return await operation();
    } finally {
      releaseLock();
      if (this.sessionLocks.get(sessionId) === chained) {
        this.sessionLocks.delete(sessionId);
      }
    }
  }

  /**
   * Maps store-level concurrency, version, missing-session, and unexpected
   * persistence exceptions into structured EngineResult failures so callers
   * never receive unhandled rejected promises from SessionStore operations.
   */
  private mapStoreError<T>(
    operation: 'create' | 'getById' | 'save',
    sessionId: string,
    err: unknown
  ): EngineResult<T> {
    if (err instanceof SessionNotFoundError) {
      return fail('SESSION_NOT_FOUND', err.message, {
        storeOperation: operation,
        sessionId: err.sessionId,
      });
    }
    if (err instanceof SessionConflictError) {
      return fail('INVALID_SESSION_STATE', err.message, {
        conflict: true,
        storeOperation: operation,
        sessionId: err.sessionId,
        expectedVersion: err.expectedVersion,
        actualVersion: err.actualVersion,
      });
    }
    if (err instanceof InvalidSessionVersionError) {
      return fail('INVALID_SESSION_STATE', err.message, {
        invalidVersion: true,
        storeOperation: operation,
        sessionId: err.sessionId,
      });
    }
    return fail(
      'INVALID_SESSION_STATE',
      `Session store failure during ${operation} for session ${sessionId}.`,
      {
        storeFailure: true,
        storeOperation: operation,
        sessionId,
        cause: err instanceof Error ? err.message : String(err),
      }
    );
  }

  private async safeGetSession(
    sessionId: string
  ): Promise<{ ok: true; session: AssessmentSession | null } | { ok: false; failure: EngineResult<never> }> {
    try {
      const session = await this.deps.sessionStore.getById(sessionId);
      return { ok: true, session };
    } catch (err) {
      return {
        ok: false,
        failure: this.mapStoreError<never>('getById', sessionId, err),
      };
    }
  }

  private async safeSaveSession(
    session: AssessmentSession
  ): Promise<{ ok: true; session: AssessmentSession } | { ok: false; failure: EngineResult<never> }> {
    try {
      const saved = await this.deps.sessionStore.save(session);
      return { ok: true, session: saved };
    } catch (err) {
      return {
        ok: false,
        failure: this.mapStoreError<never>('save', session.sessionId, err),
      };
    }
  }

  async startAssessment(
    request?: StartAssessmentRequest
  ): Promise<EngineResult<StartAssessmentResponse>> {
    if (
      this.commonQuestions.length !== ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT ||
      this.adaptiveQuestions.length !== ASSESSMENT_QUOTAS.ADAPTIVE_BANK_COUNT
    ) {
      return fail(
        'CONFIG_INVALID',
        `Expected ${ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT} common and ${ASSESSMENT_QUOTAS.ADAPTIVE_BANK_COUNT} adaptive questions in configuration.`
      );
    }

    const now = new Date().toISOString();
    const session: AssessmentSession = {
      sessionId: createSessionId(),
      ...(request?.learnerReferenceId
        ? { learnerReferenceId: request.learnerReferenceId }
        : {}),
      version: 1,
      status: 'in_progress',
      createdAt: now,
      updatedAt: now,
      askedQuestionIds: [],
      currentQuestionId: null,
      commonAskedCount: 0,
      adaptiveAskedCount: 0,
      answers: [],
    };

    const context: DecisionTreeContext = {
      session,
      tentativeDimensionScores: createZeroDimensionScores(),
      tentativeTopCareers: [],
    };

    const firstQuestion = this.deps.decisionTree.getNextCommonQuestion(
      this.commonQuestions,
      context
    );
    if (!firstQuestion) {
      return fail('CONFIG_INVALID', 'Unable to determine the first common question.');
    }

    session.currentQuestionId = firstQuestion.id;
    session.askedQuestionIds.push(firstQuestion.id);
    session.commonAskedCount = 1;

    try {
      await this.deps.sessionStore.create(session);
    } catch (err) {
      return this.mapStoreError('create', session.sessionId, err);
    }

    return {
      ok: true,
      data: {
        sessionId: session.sessionId,
        status: session.status,
        createdAt: session.createdAt,
        totalQuestions: ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT,
        firstQuestion: toPublicQuestionPayload(firstQuestion, 1),
      },
    };
  }

  async getNextQuestion(
    request: GetNextQuestionRequest
  ): Promise<EngineResult<GetNextQuestionResponse>> {
    return this.withSessionLock(request.sessionId, async () => {
      const load = await this.safeGetSession(request.sessionId);
      if (!load.ok) {
        return load.failure;
      }
      const session = load.session;
      if (!session) {
        return fail('SESSION_NOT_FOUND', `Session not found: ${request.sessionId}`);
      }

      const progress = buildSessionProgress(session);

      if (session.status !== 'in_progress' || !session.currentQuestionId) {
        return {
          ok: true,
          data: {
            sessionId: session.sessionId,
            status: session.status,
            hasNextQuestion: false,
            question: null,
            progress,
          },
        };
      }

      const currentQuestion = this.questionsById.get(session.currentQuestionId);
      if (!currentQuestion) {
        return fail(
          'CONFIG_INVALID',
          `Assigned question ${session.currentQuestionId} not found in question bank.`
        );
      }

      return {
        ok: true,
        data: {
          sessionId: session.sessionId,
          status: session.status,
          hasNextQuestion: true,
          question: toPublicQuestionPayload(currentQuestion, session.answers.length + 1),
          progress,
        },
      };
    });
  }

  async submitAnswer(
    request: SubmitAnswerRequest
  ): Promise<EngineResult<SubmitAnswerResponse>> {
    return this.withSessionLock(request.sessionId, async () => {
      const load = await this.safeGetSession(request.sessionId);
      if (!load.ok) {
        return load.failure;
      }
      const session = load.session;
      if (!session) {
        return fail('SESSION_NOT_FOUND', `Session not found: ${request.sessionId}`);
      }

    if (
      session.status !== 'in_progress' ||
      session.answers.length >= ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT
    ) {
      return fail(
        'INVALID_SESSION_STATE',
        `Session ${session.sessionId} is not accepting answers (status=${session.status}, answered=${session.answers.length}).`
      );
    }

    if (!VALID_OPTION_IDS.has(request.selectedOptionId)) {
      return fail(
        'INVALID_OPTION_ID',
        `Invalid option ID '${String(request.selectedOptionId)}'. Expected A, B, C, or D.`
      );
    }

    if (session.answers.some((a) => a.questionId === request.questionId)) {
      return fail(
        'DUPLICATE_ANSWER',
        `Question ${request.questionId} has already been answered in session ${session.sessionId}.`
      );
    }

    if (session.currentQuestionId !== request.questionId) {
      return fail(
        'INVALID_QUESTION_ID',
        `Question ${request.questionId} is not the active assigned question (expected ${session.currentQuestionId ?? 'none'}).`
      );
    }

    const question = this.questionsById.get(request.questionId);
    if (!question) {
      return fail(
        'CONFIG_INVALID',
        `Question ${request.questionId} missing from configured question bank.`
      );
    }

    const now = new Date().toISOString();
    session.answers.push({
      questionId: question.id,
      stage: question.stage,
      evidenceCategory: question.evidenceCategory,
      selectedOptionId: request.selectedOptionId,
      answeredAt: now,
    });
    session.updatedAt = now;

    const commonAnsweredCount = session.answers.filter((a) => a.stage === 'common').length;
    const adaptiveAnsweredCount = session.answers.filter((a) => a.stage === 'adaptive').length;

    let nextQuestionRecord: QuestionRecord | null = null;

    if (commonAnsweredCount < ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT) {
      const context: DecisionTreeContext = {
        session,
        tentativeDimensionScores: createZeroDimensionScores(),
        tentativeTopCareers: [],
      };
      nextQuestionRecord = this.deps.decisionTree.getNextCommonQuestion(
        this.commonQuestions,
        context
      );
      if (!nextQuestionRecord) {
        return fail('CONFIG_INVALID', 'Missing next common question before completing all 14 common items.');
      }
      session.currentQuestionId = nextQuestionRecord.id;
      session.askedQuestionIds.push(nextQuestionRecord.id);
      session.commonAskedCount += 1;
    } else if (
      commonAnsweredCount === ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT &&
      adaptiveAnsweredCount === 0
    ) {
      // All 14 common questions answered -> analyze evidence and select 6 adaptive questions
      const evidenceAnalysis = this.deps.decisionTree.analyzeCommonEvidence(
        session.answers,
        this.questionsById
      );
      const batch = this.deps.adaptiveSelector.selectAdaptiveBatch(
        {
          session,
          adaptiveBank: this.adaptiveQuestions,
          tentativeDimensionScores: evidenceAnalysis.tentativeDimensionSignals,
          evidenceAnalysis,
          questionsById: this.questionsById,
        },
        ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT
      );

      if (batch.selectedDecisions.length !== ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT) {
        return fail(
          'CONFIG_INVALID',
          `Adaptive selector returned ${batch.selectedDecisions.length} questions instead of ${ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT}.`
        );
      }

      session.plannedAdaptiveQuestionIds = batch.selectedDecisions.map(
        (decision) => decision.selectedQuestion.id
      );
      session.adaptiveSelectionExplanations = batch.explanations;

      const firstAdaptiveId = session.plannedAdaptiveQuestionIds[0]!;
      nextQuestionRecord = this.questionsById.get(firstAdaptiveId) ?? null;
      if (!nextQuestionRecord) {
        return fail('CONFIG_INVALID', `Selected adaptive question ${firstAdaptiveId} not found.`);
      }

      session.currentQuestionId = nextQuestionRecord.id;
      session.askedQuestionIds.push(nextQuestionRecord.id);
      session.adaptiveAskedCount = 1;
    } else if (adaptiveAnsweredCount < ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT) {
      const nextAdaptiveId = session.plannedAdaptiveQuestionIds?.[adaptiveAnsweredCount];
      if (!nextAdaptiveId) {
        return fail(
          'INVALID_SESSION_STATE',
          `Missing planned adaptive question at index ${adaptiveAnsweredCount}.`
        );
      }
      nextQuestionRecord = this.questionsById.get(nextAdaptiveId) ?? null;
      if (!nextQuestionRecord) {
        return fail('CONFIG_INVALID', `Planned adaptive question ${nextAdaptiveId} not found.`);
      }

      session.currentQuestionId = nextQuestionRecord.id;
      session.askedQuestionIds.push(nextQuestionRecord.id);
      session.adaptiveAskedCount += 1;
    } else {
      // Exactly 20 answers (14 common + 6 adaptive) reached
      session.currentQuestionId = null;
      session.status = 'ready_to_complete';
    }

      const saved = await this.safeSaveSession(session);
      if (!saved.ok) {
        return saved.failure;
      }

      const progress = buildSessionProgress(saved.session);
      return {
        ok: true,
        data: {
          sessionId: saved.session.sessionId,
          accepted: true,
          status: saved.session.status,
          progress,
          nextQuestion: nextQuestionRecord
            ? toPublicQuestionPayload(nextQuestionRecord, saved.session.answers.length + 1)
            : null,
        },
      };
    });
  }

  async getProgress(
    request: GetProgressRequest
  ): Promise<EngineResult<GetProgressResponse>> {
    return this.withSessionLock(request.sessionId, async () => {
      const load = await this.safeGetSession(request.sessionId);
      if (!load.ok) {
        return load.failure;
      }
      const session = load.session;
      if (!session) {
        return fail('SESSION_NOT_FOUND', `Session not found: ${request.sessionId}`);
      }

      return {
        ok: true,
        data: {
          progress: buildSessionProgress(session),
        },
      };
    });
  }

  /**
   * Internal backend/admin helper returning the adaptive selection explanations
   * generated after the 14th common answer. Not exposed in student-facing payloads.
   */
  async getAdaptiveSelectionExplanations(
    sessionId: string
  ): Promise<EngineResult<AdaptiveSelectionExplanation[]>> {
    return this.withSessionLock(sessionId, async () => {
      const load = await this.safeGetSession(sessionId);
      if (!load.ok) {
        return load.failure;
      }
      const session = load.session;
      if (!session) {
        return fail('SESSION_NOT_FOUND', `Session not found: ${sessionId}`);
      }

      return {
        ok: true,
        data: session.adaptiveSelectionExplanations
          ? structuredClone(session.adaptiveSelectionExplanations)
          : [],
      };
    });
  }

  async completeAssessment(
    request: CompleteAssessmentRequest
  ): Promise<EngineResult<CompleteAssessmentResponse>> {
    return this.withSessionLock(request.sessionId, async () => {
      const load = await this.safeGetSession(request.sessionId);
      if (!load.ok) {
        return load.failure;
      }
      const session = load.session;
      if (!session) {
        return fail('SESSION_NOT_FOUND', `Session not found: ${request.sessionId}`);
      }

      // Idempotent handling: repeated completion returns the exact stored report
      if (session.status === 'completed' && session.report && session.completedAt) {
        return {
          ok: true,
          data: {
            sessionId: session.sessionId,
            status: session.status,
            completedAt: session.completedAt,
            report: structuredClone(session.report),
          },
        };
      }

      const commonCount = session.answers.filter((a) => a.stage === 'common').length;
      const adaptiveCount = session.answers.filter((a) => a.stage === 'adaptive').length;

      if (
        session.answers.length !== ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT ||
        commonCount !== ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT ||
        adaptiveCount !== ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT ||
        session.status !== 'ready_to_complete'
      ) {
        return fail(
          'ASSESSMENT_INCOMPLETE',
          `Cannot complete assessment before all ${ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT} common and ${ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT} adaptive questions are answered (currently ${session.answers.length}, status=${session.status}).`
        );
      }

      const answerScoring = this.deps.answerScorer.scoreAnswers(
        session.answers,
        this.questionsById,
        this.deps.config.dimensions
      );

      const careerResults = this.deps.careerScorer.scoreCareers(
        answerScoring,
        this.deps.config.careers,
        this.deps.config.careerWeights,
        this.deps.config.dimensions,
        session.answers
      );

      const overallConfidence = this.deps.confidenceEstimator.estimateOverallConfidence(
        careerResults.map((c) => c.confidence),
        session.answers,
        careerResults
      );

      const report = this.deps.reportGenerator.generateReport({
        session,
        careersConfig: this.deps.config.careers,
        answerScoring,
        careerResults,
        overallConfidence,
      });

      session.status = 'completed';
      session.completedAt = report.generatedAt;
      session.updatedAt = report.generatedAt;
      session.report = report;

      const saved = await this.safeSaveSession(session);
      if (!saved.ok) {
        return saved.failure;
      }

      return {
        ok: true,
        data: {
          sessionId: saved.session.sessionId,
          status: saved.session.status,
          completedAt: saved.session.completedAt ?? report.generatedAt,
          report: structuredClone(report),
        },
      };
    });
  }

  async getReport(
    request: GetReportRequest
  ): Promise<EngineResult<GetReportResponse>> {
    return this.withSessionLock(request.sessionId, async () => {
      const load = await this.safeGetSession(request.sessionId);
      if (!load.ok) {
        return load.failure;
      }
      const session = load.session;
      if (!session) {
        return fail('SESSION_NOT_FOUND', `Session not found: ${request.sessionId}`);
      }

      if (session.status !== 'completed' || !session.report) {
        return fail(
          'ASSESSMENT_INCOMPLETE',
          `Assessment report is not available until the assessment is completed (status=${session.status}).`
        );
      }

      return {
        ok: true,
        data: {
          sessionId: session.sessionId,
          report: structuredClone(session.report),
        },
      };
    });
  }
}
