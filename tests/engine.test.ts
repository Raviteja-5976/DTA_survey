import { describe, expect, it, vi } from 'vitest';
import {
  ASSESSMENT_QUOTAS,
  createAssessmentEngine,
  DeterministicAdaptiveSelector,
  DeterministicAnswerScorer,
  DeterministicDecisionTree,
  DevTrackAssessmentEngine,
  EvidenceConfidenceEstimator,
  ExplainableReportGenerator,
  InMemorySessionStore,
  InvalidSessionVersionError,
  loadStage1Config,
  SessionConflictError,
  SessionNotFoundError,
  WeightedCareerScorer,
  type AssessmentSession,
  type OptionChoiceId,
  type SessionStore,
} from '../src/index.ts';
import {
  EXPECTED_CAREER_IDS,
  EXPECTED_DIMENSION_IDS,
  EXPECTED_EVIDENCE_CATEGORY_IDS,
} from './fixtures/stage1Invariants.ts';

describe('Stage 1 & 2B Assessment Engine Lifecycle', () => {
  it('loads all ten career families from JSON configuration', () => {
    const config = loadStage1Config();
    expect(config.careers.careers).toHaveLength(10);
    expect(config.careers.careers.map((c) => c.id)).toEqual(EXPECTED_CAREER_IDS);
  });

  it('loads all twelve configurable dimensions with a non-validated disclaimer', () => {
    const config = loadStage1Config();
    expect(config.dimensions.dimensions).toHaveLength(12);
    expect(config.dimensions.dimensions.map((d) => d.id)).toEqual(EXPECTED_DIMENSION_IDS);
    expect(config.dimensions.disclaimer.toLowerCase()).toContain('not');
  });

  it('keeps the five evidence categories separate and prevents existing_knowledge from driving suitability', () => {
    const config = loadStage1Config();
    expect(config.evidenceCategories.categories).toHaveLength(5);
    expect(config.evidenceCategories.categories.map((c) => c.id)).toEqual(
      EXPECTED_EVIDENCE_CATEGORY_IDS
    );

    const existingKnowledge = config.evidenceCategories.categories.find(
      (c) => c.id === 'existing_knowledge'
    );
    expect(existingKnowledge?.contributesDirectlyToSuitability).toBe(false);
  });

  it('starts a session with Q_C01 and strips internal scoring fields from PublicQuestionPayload', async () => {
    const engine = createAssessmentEngine();
    const startRes = await engine.startAssessment({ learnerReferenceId: 'learner_01' });

    expect(startRes.ok).toBe(true);
    if (!startRes.ok) return;

    expect(startRes.data.sessionId).toMatch(/^sess_/);
    const secondStartRes = await engine.startAssessment();
    expect(secondStartRes.ok).toBe(true);
    if (secondStartRes.ok) {
      expect(secondStartRes.data.sessionId).toMatch(/^sess_/);
      expect(secondStartRes.data.sessionId).not.toBe(startRes.data.sessionId);
    }
    expect(startRes.data.status).toBe('in_progress');
    expect(startRes.data.totalQuestions).toBe(20);

    const q = startRes.data.firstQuestion;
    expect(q.questionId).toBe('Q_C01');
    expect(q.stage).toBe('common');
    expect(q.questionNumber).toBe(1);
    expect(q.options).toHaveLength(4);

    // Ensure internal scoring metadata is never exposed to frontend DTOs
    const rawQuestion = q as unknown as Record<string, unknown>;
    expect(rawQuestion['adaptiveMetadata']).toBeUndefined();
    for (const opt of q.options) {
      const rawOpt = opt as unknown as Record<string, unknown>;
      expect(rawOpt['dimensionSignals']).toBeUndefined();
      expect(rawOpt['careerAffinityHints']).toBeUndefined();
      expect(rawOpt['evidenceContributions']).toBeUndefined();
      expect(rawOpt['scoringRationale']).toBeUndefined();
      expect(rawOpt['branchTags']).toBeUndefined();
    }
  });

  it('enforces all 14 common questions in sequence before selecting 6 adaptive questions (20 total)', async () => {
    const engine = createAssessmentEngine();
    const startRes = await engine.startAssessment();
    expect(startRes.ok).toBe(true);
    if (!startRes.ok) return;

    const sessionId = startRes.data.sessionId;
    let currentQ = startRes.data.firstQuestion;
    const commonIdsSeen: string[] = [];
    const adaptiveIdsSeen: string[] = [];

    const choices: OptionChoiceId[] = ['A', 'B', 'C', 'D'];
    for (let step = 0; step < ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT; step += 1) {
      if (currentQ.stage === 'common') {
        commonIdsSeen.push(currentQ.questionId);
      } else {
        adaptiveIdsSeen.push(currentQ.questionId);
      }

      const submitRes = await engine.submitAnswer({
        sessionId,
        questionId: currentQ.questionId,
        selectedOptionId: choices[step % choices.length]!,
      });
      expect(submitRes.ok).toBe(true);
      if (!submitRes.ok) return;

      if (step < 19) {
        expect(submitRes.data.status).toBe('in_progress');
        expect(submitRes.data.nextQuestion).not.toBeNull();
        currentQ = submitRes.data.nextQuestion!;
      } else {
        expect(submitRes.data.status).toBe('ready_to_complete');
        expect(submitRes.data.nextQuestion).toBeNull();
        expect(submitRes.data.progress.answeredCount).toBe(20);
        expect(submitRes.data.progress.commonAnsweredCount).toBe(14);
        expect(submitRes.data.progress.adaptiveAnsweredCount).toBe(6);
        expect(submitRes.data.progress.percentComplete).toBe(100);
      }
    }

    expect(commonIdsSeen).toEqual([
      'Q_C01', 'Q_C02', 'Q_C03', 'Q_C04', 'Q_C05', 'Q_C06', 'Q_C07',
      'Q_C08', 'Q_C09', 'Q_C10', 'Q_C11', 'Q_C12', 'Q_C13', 'Q_C14',
    ]);
    expect(adaptiveIdsSeen).toHaveLength(6);
    expect(new Set(adaptiveIdsSeen).size).toBe(6);
    for (const id of adaptiveIdsSeen) {
      expect(id.startsWith('Q_A')).toBe(true);
    }

    // Internal explanations are recorded for all 6 adaptive selections
    const expRes = await engine.getAdaptiveSelectionExplanations(sessionId);
    expect(expRes.ok).toBe(true);
    if (expRes.ok) {
      expect(expRes.data).toHaveLength(6);
      expect(expRes.data.map((e) => e.questionId)).toEqual(adaptiveIdsSeen);
      for (const exp of expRes.data) {
        expect(exp.selectionReason.length).toBeGreaterThan(20);
        expect(exp.clarifiedDimensions.length).toBeGreaterThan(0);
      }
    }

    // Attempting a 21st answer is rejected cleanly
    const extraSubmit = await engine.submitAnswer({
      sessionId,
      questionId: 'Q_A01',
      selectedOptionId: 'A',
    });
    expect(extraSubmit.ok).toBe(false);
    if (!extraSubmit.ok) {
      expect(extraSubmit.error.code).toBe('INVALID_SESSION_STATE');
    }

    // At 20 answers, completeAssessment succeeds and produces the full explainable report
    const completeRes = await engine.completeAssessment({ sessionId });
    expect(completeRes.ok).toBe(true);
    if (!completeRes.ok) return;

    expect(completeRes.data.status).toBe('completed');
    expect(completeRes.data.report.questionsAnswered).toBe(20);
    expect(completeRes.data.report.allCareerResults).toHaveLength(10);
    expect(completeRes.data.report.recommendedCareerDirections).toHaveLength(3);
    expect(completeRes.data.report.evidenceProfile).toHaveLength(5);

    // Repeated completion returns identical report idempotently
    const repeatComplete = await engine.completeAssessment({ sessionId });
    expect(repeatComplete.ok).toBe(true);
    if (repeatComplete.ok) {
      expect(repeatComplete.data.report).toEqual(completeRes.data.report);
      expect(repeatComplete.data.completedAt).toBe(completeRes.data.completedAt);
    }

    // getReport returns the same report and does not expose internal adaptive explanations
    const reportRes = await engine.getReport({ sessionId });
    expect(reportRes.ok).toBe(true);
    if (reportRes.ok) {
      expect(reportRes.data.report).toEqual(completeRes.data.report);
      const rawReport = reportRes.data.report as unknown as Record<string, unknown>;
      expect(rawReport['adaptiveSelectionExplanations']).toBeUndefined();
      expect(rawReport['plannedAdaptiveQuestionIds']).toBeUndefined();
    }
  });

  it('rejects duplicate answers, unassigned/out-of-order questions, invalid options, and incomplete completions', async () => {
    const engine = createAssessmentEngine();
    const startRes = await engine.startAssessment();
    expect(startRes.ok).toBe(true);
    if (!startRes.ok) return;

    const sessionId = startRes.data.sessionId;

    // Cannot complete or get report with 0 answers
    const earlyComplete = await engine.completeAssessment({ sessionId });
    expect(earlyComplete.ok).toBe(false);
    if (!earlyComplete.ok) {
      expect(earlyComplete.error.code).toBe('ASSESSMENT_INCOMPLETE');
    }

    const earlyReport = await engine.getReport({ sessionId });
    expect(earlyReport.ok).toBe(false);
    if (!earlyReport.ok) {
      expect(earlyReport.error.code).toBe('ASSESSMENT_INCOMPLETE');
    }

    // Cannot answer an unassigned or future question (e.g., adaptive Q_A01 or Q_C02)
    const wrongQuestion = await engine.submitAnswer({
      sessionId,
      questionId: 'Q_A01',
      selectedOptionId: 'A',
    });
    expect(wrongQuestion.ok).toBe(false);
    if (!wrongQuestion.ok) {
      expect(wrongQuestion.error.code).toBe('INVALID_QUESTION_ID');
    }

    // Cannot submit invalid option ID
    const badOption = await engine.submitAnswer({
      sessionId,
      questionId: 'Q_C01',
      selectedOptionId: 'Z' as OptionChoiceId,
    });
    expect(badOption.ok).toBe(false);
    if (!badOption.ok) {
      expect(badOption.error.code).toBe('INVALID_OPTION_ID');
    }

    // Answer Q_C01 validly
    const firstSubmit = await engine.submitAnswer({
      sessionId,
      questionId: 'Q_C01',
      selectedOptionId: 'A',
    });
    expect(firstSubmit.ok).toBe(true);

    // Reject duplicate submission for Q_C01
    const dupSubmit = await engine.submitAnswer({
      sessionId,
      questionId: 'Q_C01',
      selectedOptionId: 'B',
    });
    expect(dupSubmit.ok).toBe(false);
    if (!dupSubmit.ok) {
      expect(dupSubmit.error.code).toBe('DUPLICATE_ANSWER');
    }

    // Still cannot complete or fetch report with only 1 answer (< 20)
    const partialComplete = await engine.completeAssessment({ sessionId });
    expect(partialComplete.ok).toBe(false);
    if (!partialComplete.ok) {
      expect(partialComplete.error.code).toBe('ASSESSMENT_INCOMPLETE');
    }

    const partialReport = await engine.getReport({ sessionId });
    expect(partialReport.ok).toBe(false);
    if (!partialReport.ok) {
      expect(partialReport.error.code).toBe('ASSESSMENT_INCOMPLETE');
    }

    // Unknown session fails cleanly
    const missingSession = await engine.getProgress({ sessionId: 'sess_does_not_exist' });
    expect(missingSession.ok).toBe(false);
    if (!missingSession.ok) {
      expect(missingSession.error.code).toBe('SESSION_NOT_FOUND');
    }
  });

  it('serializes three concurrent submissions for the same question so only one succeeds and two fail deterministically', async () => {
    const baseStore = new InMemorySessionStore();
    const delayedStore: SessionStore = {
      create: (s) => baseStore.create(s),
      getById: async (id) => {
        await new Promise((r) => setTimeout(r, 10));
        return baseStore.getById(id);
      },
      save: async (s) => {
        await new Promise((r) => setTimeout(r, 10));
        return baseStore.save(s);
      },
      delete: (id) => baseStore.delete(id),
    };

    const engine = new DevTrackAssessmentEngine({
      config: loadStage1Config(),
      sessionStore: delayedStore,
      decisionTree: new DeterministicDecisionTree(),
      adaptiveSelector: new DeterministicAdaptiveSelector(),
      answerScorer: new DeterministicAnswerScorer(),
      careerScorer: new WeightedCareerScorer(),
      confidenceEstimator: new EvidenceConfidenceEstimator(),
      reportGenerator: new ExplainableReportGenerator(),
    });

    const start = await engine.startAssessment();
    expect(start.ok).toBe(true);
    if (!start.ok) return;
    const sessionId = start.data.sessionId;

    const results = await Promise.all([
      engine.submitAnswer({ sessionId, questionId: 'Q_C01', selectedOptionId: 'A' }),
      engine.submitAnswer({ sessionId, questionId: 'Q_C01', selectedOptionId: 'B' }),
      engine.submitAnswer({ sessionId, questionId: 'Q_C01', selectedOptionId: 'C' }),
    ]);

    expect(results[0]!.ok).toBe(true);
    expect(results[1]!.ok).toBe(false);
    expect(results[2]!.ok).toBe(false);
    if (!results[1]!.ok) expect(results[1]!.error.code).toBe('DUPLICATE_ANSWER');
    if (!results[2]!.ok) expect(results[2]!.error.code).toBe('DUPLICATE_ANSWER');

    const stored = await baseStore.getById(sessionId);
    expect(stored).not.toBeNull();
    expect(stored!.answers).toHaveLength(1);
    expect(stored!.answers[0]!.questionId).toBe('Q_C01');
    expect(stored!.answers[0]!.selectedOptionId).toBe('A');
    expect(stored!.currentQuestionId).toBe('Q_C02');
    expect(stored!.version).toBe(2);
  });

  it('prevents concurrent submissions for different questions from overwriting each other and detects stale shared-store versions', async () => {
    const baseStore = new InMemorySessionStore();
    const delayedStore: SessionStore = {
      create: (s) => baseStore.create(s),
      getById: async (id) => {
        await new Promise((r) => setTimeout(r, 8));
        return baseStore.getById(id);
      },
      save: async (s) => {
        await new Promise((r) => setTimeout(r, 8));
        return baseStore.save(s);
      },
      delete: (id) => baseStore.delete(id),
    };

    const config = loadStage1Config();
    const makeEngine = (store: SessionStore) =>
      new DevTrackAssessmentEngine({
        config,
        sessionStore: store,
        decisionTree: new DeterministicDecisionTree(),
        adaptiveSelector: new DeterministicAdaptiveSelector(),
        answerScorer: new DeterministicAnswerScorer(),
        careerScorer: new WeightedCareerScorer(),
        confidenceEstimator: new EvidenceConfidenceEstimator(),
        reportGenerator: new ExplainableReportGenerator(),
      });

    // 1. Concurrent Q_C01 then Q_C02 on one engine serialize cleanly and keep both answers
    const engineA = makeEngine(delayedStore);
    const startA = await engineA.startAssessment();
    expect(startA.ok).toBe(true);
    if (!startA.ok) return;

    const [sub1, sub2] = await Promise.all([
      engineA.submitAnswer({ sessionId: startA.data.sessionId, questionId: 'Q_C01', selectedOptionId: 'A' }),
      engineA.submitAnswer({ sessionId: startA.data.sessionId, questionId: 'Q_C02', selectedOptionId: 'C' }),
    ]);
    expect(sub1.ok).toBe(true);
    expect(sub2.ok).toBe(true);

    const storedA = await baseStore.getById(startA.data.sessionId);
    expect(storedA!.answers.map((a) => `${a.questionId}:${a.selectedOptionId}`)).toEqual([
      'Q_C01:A',
      'Q_C02:C',
    ]);
    expect(storedA!.currentQuestionId).toBe('Q_C03');
    expect(storedA!.version).toBe(3);

    // 2. Concurrent out-of-order Q_C02 then Q_C01 rejects Q_C02 explicitly without blocking or overwriting Q_C01
    const startB = await engineA.startAssessment();
    expect(startB.ok).toBe(true);
    if (!startB.ok) return;

    const [outOfOrderRes, validRes] = await Promise.all([
      engineA.submitAnswer({ sessionId: startB.data.sessionId, questionId: 'Q_C02', selectedOptionId: 'B' }),
      engineA.submitAnswer({ sessionId: startB.data.sessionId, questionId: 'Q_C01', selectedOptionId: 'D' }),
    ]);
    expect(outOfOrderRes.ok).toBe(false);
    if (!outOfOrderRes.ok) expect(outOfOrderRes.error.code).toBe('INVALID_QUESTION_ID');
    expect(validRes.ok).toBe(true);

    const storedB = await baseStore.getById(startB.data.sessionId);
    expect(storedB!.answers.map((a) => `${a.questionId}:${a.selectedOptionId}`)).toEqual(['Q_C01:D']);
    expect(storedB!.currentQuestionId).toBe('Q_C02');

    // 3. Separate engine instances sharing one InMemorySessionStore catch stale concurrent writes via optimistic versioning
    const sharedStore = new InMemorySessionStore();
    const slowSharedStore: SessionStore = {
      create: (s) => sharedStore.create(s),
      getById: async (id) => {
        await new Promise((r) => setTimeout(r, 10));
        return sharedStore.getById(id);
      },
      save: async (s) => {
        await new Promise((r) => setTimeout(r, 10));
        return sharedStore.save(s);
      },
      delete: (id) => sharedStore.delete(id),
    };
    const engine1 = makeEngine(slowSharedStore);
    const engine2 = makeEngine(slowSharedStore);

    const startShared = await engine1.startAssessment();
    expect(startShared.ok).toBe(true);
    if (!startShared.ok) return;

    const [resEng1, resEng2] = await Promise.all([
      engine1.submitAnswer({ sessionId: startShared.data.sessionId, questionId: 'Q_C01', selectedOptionId: 'A' }),
      engine2.submitAnswer({ sessionId: startShared.data.sessionId, questionId: 'Q_C01', selectedOptionId: 'B' }),
    ]);

    const okCount = [resEng1, resEng2].filter((r) => r.ok).length;
    const failRes = [resEng1, resEng2].find((r) => !r.ok);
    expect(okCount).toBe(1);
    expect(failRes).toBeDefined();
    if (failRes && !failRes.ok) {
      expect(failRes.error.code).toBe('INVALID_SESSION_STATE');
    }

    const finalShared = await sharedStore.getById(startShared.data.sessionId);
    expect(finalShared!.answers).toHaveLength(1);
    expect(finalShared!.version).toBe(2);
  });

  it('serializes simultaneous completeAssessment calls so the report is generated once and never overwritten', async () => {
    const baseStore = new InMemorySessionStore();
    const delayedStore: SessionStore = {
      create: (s) => baseStore.create(s),
      getById: async (id) => {
        await new Promise((r) => setTimeout(r, 8));
        return baseStore.getById(id);
      },
      save: async (s) => {
        await new Promise((r) => setTimeout(r, 8));
        return baseStore.save(s);
      },
      delete: (id) => baseStore.delete(id),
    };

    const reportGenerator = new ExplainableReportGenerator();
    const generateSpy = vi.spyOn(reportGenerator, 'generateReport');

    const engine = new DevTrackAssessmentEngine({
      config: loadStage1Config(),
      sessionStore: delayedStore,
      decisionTree: new DeterministicDecisionTree(),
      adaptiveSelector: new DeterministicAdaptiveSelector(),
      answerScorer: new DeterministicAnswerScorer(),
      careerScorer: new WeightedCareerScorer(),
      confidenceEstimator: new EvidenceConfidenceEstimator(),
      reportGenerator,
    });

    const start = await engine.startAssessment();
    expect(start.ok).toBe(true);
    if (!start.ok) return;

    const sessionId = start.data.sessionId;
    let current = start.data.firstQuestion;
    for (let i = 0; i < 20; i += 1) {
      const sub = await engine.submitAnswer({
        sessionId,
        questionId: current.questionId,
        selectedOptionId: 'B',
      });
      expect(sub.ok).toBe(true);
      if (!sub.ok) return;
      if (sub.data.nextQuestion) {
        current = sub.data.nextQuestion;
      }
    }

    const completions = await Promise.all([
      engine.completeAssessment({ sessionId }),
      engine.completeAssessment({ sessionId }),
      engine.completeAssessment({ sessionId }),
    ]);

    expect(generateSpy).toHaveBeenCalledTimes(1);
    for (const res of completions) {
      expect(res.ok).toBe(true);
    }
    if (completions[0]!.ok && completions[1]!.ok && completions[2]!.ok) {
      expect(completions[1]!.data.completedAt).toBe(completions[0]!.data.completedAt);
      expect(completions[2]!.data.completedAt).toBe(completions[0]!.data.completedAt);
      expect(completions[1]!.data.report).toEqual(completions[0]!.data.report);
      expect(completions[2]!.data.report).toEqual(completions[0]!.data.report);
    }

    const stored = await baseStore.getById(sessionId);
    expect(stored!.status).toBe('completed');
    expect(stored!.answers).toHaveLength(20);
    expect(stored!.report).toEqual(
      completions[0]!.ok ? completions[0]!.data.report : undefined
    );
  });
});

describe('Store version safety, engine error handling, and real-engine provisional regression', () => {
  function makeSampleSession(sessionId: string, version = 1): AssessmentSession {
    const now = new Date().toISOString();
    return {
      sessionId,
      version,
      status: 'in_progress',
      createdAt: now,
      updatedAt: now,
      askedQuestionIds: ['Q_C01'],
      currentQuestionId: 'Q_C01',
      commonAskedCount: 1,
      adaptiveAskedCount: 0,
      answers: [],
    };
  }

  it('enforces store-level version validation, stale-write rejection, and non-recreation after delete', async () => {
    const store = new InMemorySessionStore();

    // Invalid explicit version on create
    await expect(
      store.create(makeSampleSession('sess_bad_create', 0))
    ).rejects.toBeInstanceOf(InvalidSessionVersionError);

    // Valid create -> getById -> save increments version cleanly
    const created = await store.create(makeSampleSession('sess_safe_1', 1));
    expect(created.version).toBe(1);

    const fetched = await store.getById('sess_safe_1');
    expect(fetched?.version).toBe(1);

    // save() rejects missing/invalid versions without altering stored snapshot
    const withoutVersion = { ...fetched!, version: undefined };
    await expect(store.save(withoutVersion)).rejects.toBeInstanceOf(InvalidSessionVersionError);
    await expect(store.save({ ...fetched!, version: 0 })).rejects.toBeInstanceOf(
      InvalidSessionVersionError
    );
    await expect(store.save({ ...fetched!, version: -1 })).rejects.toBeInstanceOf(
      InvalidSessionVersionError
    );
    await expect(store.save({ ...fetched!, version: 1.5 })).rejects.toBeInstanceOf(
      InvalidSessionVersionError
    );
    expect((await store.getById('sess_safe_1'))?.version).toBe(1);

    // Valid save bumps version 1 -> 2 -> 3
    const updated1 = await store.save({ ...fetched!, commonAskedCount: 2 });
    expect(updated1.version).toBe(2);
    const updated2 = await store.save({ ...updated1, commonAskedCount: 3 });
    expect(updated2.version).toBe(3);

    // Stale version write is rejected with SessionConflictError
    await expect(store.save({ ...updated1, commonAskedCount: 99 })).rejects.toBeInstanceOf(
      SessionConflictError
    );
    expect((await store.getById('sess_safe_1'))?.version).toBe(3);
    expect((await store.getById('sess_safe_1'))?.commonAskedCount).toBe(3);

    // Saving an unknown session is rejected with SessionNotFoundError
    await expect(store.save(makeSampleSession('sess_never_created', 1))).rejects.toBeInstanceOf(
      SessionNotFoundError
    );

    // Deleting a session succeeds once, and save() must NEVER recreate it
    expect(await store.delete('sess_safe_1')).toBe(true);
    expect(await store.delete('sess_safe_1')).toBe(false);
    await expect(store.save(updated2)).rejects.toBeInstanceOf(SessionNotFoundError);
    expect(await store.getById('sess_safe_1')).toBeNull();
  });

  it('converts unexpected SessionStore exceptions into structured EngineResult failures and always releases the session mutex', async () => {
    const config = loadStage1Config();
    const makeEngine = (sessionStore: SessionStore) =>
      new DevTrackAssessmentEngine({
        config,
        sessionStore,
        decisionTree: new DeterministicDecisionTree(),
        adaptiveSelector: new DeterministicAdaptiveSelector(),
        answerScorer: new DeterministicAnswerScorer(),
        careerScorer: new WeightedCareerScorer(),
        confidenceEstimator: new EvidenceConfidenceEstimator(),
        reportGenerator: new ExplainableReportGenerator(),
      });

    // 1. Store error during create -> startAssessment returns structured failure
    const failingCreateStore: SessionStore = {
      create: async () => {
        throw new Error('disk full during create');
      },
      getById: async () => null,
      save: async (s) => s,
      delete: async () => false,
    };
    const createRes = await makeEngine(failingCreateStore).startAssessment();
    expect(createRes.ok).toBe(false);
    if (!createRes.ok) {
      expect(createRes.error.code).toBe('INVALID_SESSION_STATE');
      expect(createRes.error.details?.storeFailure).toBe(true);
      expect(createRes.error.details?.storeOperation).toBe('create');
    }

    // 2. Store error during getById across every locked public method
    const failingReadStore: SessionStore = {
      create: async (s) => s,
      getById: async () => {
        throw new Error('transient read timeout');
      },
      save: async (s) => s,
      delete: async () => false,
    };
    const readEngine = makeEngine(failingReadStore);
    const readCalls = await Promise.all([
      readEngine.getNextQuestion({ sessionId: 'sess_any' }),
      readEngine.submitAnswer({ sessionId: 'sess_any', questionId: 'Q_C01', selectedOptionId: 'A' }),
      readEngine.getProgress({ sessionId: 'sess_any' }),
      readEngine.getAdaptiveSelectionExplanations('sess_any'),
      readEngine.completeAssessment({ sessionId: 'sess_any' }),
      readEngine.getReport({ sessionId: 'sess_any' }),
    ]);
    for (const res of readCalls) {
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error.code).toBe('INVALID_SESSION_STATE');
        expect(res.error.details?.storeFailure).toBe(true);
        expect(res.error.details?.storeOperation).toBe('getById');
      }
    }

    // 3. Transient failure during save must return structured error AND release mutex for queued & subsequent calls
    const baseStore = new InMemorySessionStore();
    let failNextSave = true;
    const flakySaveStore: SessionStore = {
      create: (s) => baseStore.create(s),
      getById: async (id) => {
        await new Promise((r) => setTimeout(r, 5));
        return baseStore.getById(id);
      },
      save: async (s) => {
        await new Promise((r) => setTimeout(r, 5));
        if (failNextSave) {
          failNextSave = false;
          throw new Error('simulated transient save outage');
        }
        return baseStore.save(s);
      },
      delete: (id) => baseStore.delete(id),
    };

    const flakyEngine = makeEngine(flakySaveStore);
    const started = await flakyEngine.startAssessment();
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    const sid = started.data.sessionId;

    // Two concurrent submitAnswer calls on the same session:
    // First fails on save(); mutex must still release cleanly so the second succeeds on Q_C01!
    const [firstSaveFail, secondQueuedOk] = await Promise.all([
      flakyEngine.submitAnswer({ sessionId: sid, questionId: 'Q_C01', selectedOptionId: 'A' }),
      flakyEngine.submitAnswer({ sessionId: sid, questionId: 'Q_C01', selectedOptionId: 'B' }),
    ]);

    expect(firstSaveFail.ok).toBe(false);
    if (!firstSaveFail.ok) {
      expect(firstSaveFail.error.code).toBe('INVALID_SESSION_STATE');
      expect(firstSaveFail.error.details?.storeFailure).toBe(true);
      expect(firstSaveFail.error.details?.storeOperation).toBe('save');
    }

    expect(secondQueuedOk.ok).toBe(true);
    if (secondQueuedOk.ok) {
      expect(secondQueuedOk.data.nextQuestion?.questionId).toBe('Q_C02');
    }

    // Subsequent read/write on the same session continues without deadlock
    const followUp = await flakyEngine.submitAnswer({
      sessionId: sid,
      questionId: 'Q_C02',
      selectedOptionId: 'C',
    });
    expect(followUp.ok).toBe(true);

    // 4. Unexpected SessionNotFoundError thrown by save() maps to SESSION_NOT_FOUND
    const deletedMidFlightStore: SessionStore = {
      create: (s) => baseStore.create(s),
      getById: (id) => baseStore.getById(id),
      save: async (s) => {
        await baseStore.delete(s.sessionId);
        return baseStore.save(s);
      },
      delete: (id) => baseStore.delete(id),
    };
    const deleteRaceEngine = makeEngine(deletedMidFlightStore);
    const deleteRaceRes = await deleteRaceEngine.submitAnswer({
      sessionId: sid,
      questionId: 'Q_C03',
      selectedOptionId: 'A',
    });
    expect(deleteRaceRes.ok).toBe(false);
    if (!deleteRaceRes.ok) {
      expect(deleteRaceRes.error.code).toBe('SESSION_NOT_FOUND');
    }
  });

  it('produces provisional rankings in a full 20-question real-engine run when a weighted dimension is unobserved', async () => {
    // Isolated cloned config: omit physical_and_spatial signals from all 30 questions
    // while leaving production careerWeights (robotics-iot, mobile-game-development) untouched.
    const isolatedConfig = structuredClone(loadStage1Config());
    for (const question of isolatedConfig.questions.questions) {
      question.targetDimensions = question.targetDimensions.filter(
        (d) => d !== 'physical_and_spatial'
      );
      if (question.adaptiveMetadata?.clarifiesDimensions) {
        question.adaptiveMetadata.clarifiesDimensions =
          question.adaptiveMetadata.clarifiesDimensions.filter(
            (d) => d !== 'physical_and_spatial'
          );
      }
      for (const opt of question.options) {
        delete opt.dimensionSignals.physical_and_spatial;
      }
    }

    const engine = new DevTrackAssessmentEngine({
      config: isolatedConfig,
      sessionStore: new InMemorySessionStore(),
      decisionTree: new DeterministicDecisionTree(),
      adaptiveSelector: new DeterministicAdaptiveSelector(),
      answerScorer: new DeterministicAnswerScorer(),
      careerScorer: new WeightedCareerScorer(),
      confidenceEstimator: new EvidenceConfidenceEstimator(),
      reportGenerator: new ExplainableReportGenerator(),
    });

    const startRes = await engine.startAssessment({ learnerReferenceId: 'provisional_reg_test' });
    expect(startRes.ok).toBe(true);
    if (!startRes.ok) return;

    const sessionId = startRes.data.sessionId;
    let currentQuestion = startRes.data.firstQuestion;
    const askedQuestionIds: string[] = [];
    const pattern: OptionChoiceId[] = ['A', 'B', 'C', 'D'];

    for (let i = 0; i < 20; i += 1) {
      askedQuestionIds.push(currentQuestion.questionId);
      const subRes = await engine.submitAnswer({
        sessionId,
        questionId: currentQuestion.questionId,
        selectedOptionId: pattern[i % pattern.length]!,
      });
      expect(subRes.ok).toBe(true);
      if (!subRes.ok) return;
      if (subRes.data.nextQuestion) {
        currentQuestion = subRes.data.nextQuestion;
      }
    }

    expect(askedQuestionIds).toHaveLength(20);
    expect(new Set(askedQuestionIds).size).toBe(20);
    expect(askedQuestionIds.slice(0, 14).every((id) => id.startsWith('Q_C'))).toBe(true);
    expect(askedQuestionIds.slice(14).every((id) => id.startsWith('Q_A'))).toBe(true);

    const completeRes = await engine.completeAssessment({ sessionId });
    expect(completeRes.ok).toBe(true);
    if (!completeRes.ok) return;

    const reportRes = await engine.getReport({ sessionId });
    expect(reportRes.ok).toBe(true);
    if (!reportRes.ok) return;

    const report = reportRes.data.report;
    expect(report).toEqual(completeRes.data.report);
    expect(report.questionsAnswered).toBe(20);
    expect(report.allCareerResults).toHaveLength(10);
    expect(report.recommendedCareerDirections).toEqual(report.allCareerResults.slice(0, 3));

    // Confirm physical_and_spatial remained strictly not_observed
    const physicalDim = report.dimensionProfile.find((d) => d.dimensionId === 'physical_and_spatial');
    expect(physicalDim).toBeDefined();
    expect(physicalDim!.observationStatus).toBe('not_observed');
    expect(physicalDim!.evidenceCount).toBe(0);
    expect(physicalDim!.probedQuestionCount).toBe(0);
    expect(physicalDim!.normalizedScore).toBe(0);

    // Numerical ranking order remains purely compatibilityScore descending, careerId ascending
    for (let i = 1; i < report.allCareerResults.length; i += 1) {
      const prev = report.allCareerResults[i - 1]!;
      const curr = report.allCareerResults[i]!;
      if (prev.compatibilityScore === curr.compatibilityScore) {
        expect(prev.careerId.localeCompare(curr.careerId)).toBeLessThanOrEqual(0);
      } else {
        expect(prev.compatibilityScore).toBeGreaterThan(curr.compatibilityScore);
      }
    }

    // Careers weighted on physical_and_spatial are marked provisional (5/6 observed)
    const robotics = report.allCareerResults.find((c) => c.careerId === 'robotics-iot');
    const mobileGame = report.allCareerResults.find(
      (c) => c.careerId === 'mobile-game-development'
    );
    expect(robotics).toBeDefined();
    expect(mobileGame).toBeDefined();
    expect(robotics!.confidence.keySignalsObserved).toBe(5);
    expect(robotics!.confidence.keySignalsExpected).toBe(6);
    expect(robotics!.rankingStatus).toBe('provisional');
    expect(robotics!.provisionalReason).toContain('5 of 6 weighted dimensions were observed');

    expect(mobileGame!.confidence.keySignalsObserved).toBe(5);
    expect(mobileGame!.confidence.keySignalsExpected).toBe(6);
    expect(mobileGame!.rankingStatus).toBe('provisional');
    expect(mobileGame!.provisionalReason).toContain('5 of 6 weighted dimensions were observed');

    // Unaffected careers with 6/6 observed dimensions and non-insufficient consistency remain comparable
    const comparableCareers = report.allCareerResults.filter(
      (c) =>
        c.confidence.keySignalsObserved === c.confidence.keySignalsExpected &&
        c.confidence.consistencyStatus !== 'insufficient'
    );
    expect(comparableCareers.length).toBeGreaterThan(0);
    for (const career of comparableCareers) {
      expect(career.rankingStatus).toBe('comparable');
      expect(career.provisionalReason).toBeUndefined();
    }

    // Report communicates both not_observed physical_and_spatial and provisional status disclaimers
    expect(report.areasForFurtherExploration).toBeDefined();
    const areasText = (report.areasForFurtherExploration ?? []).join('\n');
    expect(areasText).toContain('Not observed yet (Physical and Spatial Interaction)');
    expect(areasText.toLowerCase()).toContain('provisional');
    expect(areasText.toLowerCase()).toContain('limited evidence');
  });
});

