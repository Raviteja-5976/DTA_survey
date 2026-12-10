import { describe, expect, it } from 'vitest';
import {
  ASSESSMENT_QUOTAS,
  CAREER_FAMILY_IDS,
  CONFIDENCE_THRESHOLDS,
  createAssessmentEngine,
  DeterministicAdaptiveSelector,
  DeterministicAnswerScorer,
  DeterministicDecisionTree,
  DIMENSION_IDS,
  EVIDENCE_CATEGORY_IDS,
  EvidenceConfidenceEstimator,
  ExplainableReportGenerator,
  loadStage1Config,
  WeightedCareerScorer,
  type AssessmentSession,
  type CareerCompatibilityResult,
  type CareerFamilyId,
  type CareerWeightsConfig,
  type DimensionId,
  type DimensionObservationStatus,
  type NormalizedDimensionScores,
  type OptionChoiceId,
  type QuestionRecord,
  type SubmittedAnswer,
} from '../src/index.ts';

function zeroDimensions(): NormalizedDimensionScores {
  const map = {} as NormalizedDimensionScores;
  for (const dimId of DIMENSION_IDS) {
    map[dimId] = 0;
  }
  return map;
}

function makeAnswersFromMap(
  questionsById: Map<string, QuestionRecord>,
  choicesByQuestionId: Record<string, OptionChoiceId>
): SubmittedAnswer[] {
  return Object.entries(choicesByQuestionId).map(([questionId, selectedOptionId]) => {
    const q = questionsById.get(questionId);
    if (!q) {
      throw new Error(`Unknown question in test helper: ${questionId}`);
    }
    return {
      questionId: q.id,
      stage: q.stage,
      evidenceCategory: q.evidenceCategory,
      selectedOptionId,
      answeredAt: '2026-12-08T10:00:00.000Z',
    };
  });
}

async function completeFullEngineSession(
  chooseOption: (questionId: string, stepIndex: number) => OptionChoiceId
) {
  const engine = createAssessmentEngine();
  const start = await engine.startAssessment();
  if (!start.ok) throw new Error(`startAssessment failed: ${start.error.message}`);

  const sessionId = start.data.sessionId;
  let current = start.data.firstQuestion;
  const askedSequence: string[] = [];

  for (let step = 0; step < ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT; step += 1) {
    askedSequence.push(current.questionId);
    const submit = await engine.submitAnswer({
      sessionId,
      questionId: current.questionId,
      selectedOptionId: chooseOption(current.questionId, step),
    });
    if (!submit.ok) {
      throw new Error(`submitAnswer failed at ${current.questionId}: ${submit.error.message}`);
    }
    if (submit.data.nextQuestion) {
      current = submit.data.nextQuestion;
    }
  }

  const completed = await engine.completeAssessment({ sessionId });
  if (!completed.ok) {
    throw new Error(`completeAssessment failed: ${completed.error.message}`);
  }

  const explanationsRes = await engine.getAdaptiveSelectionExplanations(sessionId);
  if (!explanationsRes.ok) {
    throw new Error(`getAdaptiveSelectionExplanations failed: ${explanationsRes.error.message}`);
  }

  return {
    engine,
    sessionId,
    askedSequence,
    report: completed.data.report,
    explanations: explanationsRes.data,
  };
}

describe('Research-Driven Validation & Testing Suite', () => {
  const config = loadStage1Config();
  const questionsById = new Map<string, QuestionRecord>(
    config.questions.questions.map((q) => [q.id, q])
  );
  const commonQuestions = config.questions.questions.filter((q) => q.stage === 'common');
  const adaptiveBank = config.questions.questions.filter((q) => q.stage === 'adaptive');

  const answerScorer = new DeterministicAnswerScorer();
  const confidenceEstimator = new EvidenceConfidenceEstimator();
  const careerScorer = new WeightedCareerScorer(confidenceEstimator);
  const reportGenerator = new ExplainableReportGenerator();
  const decisionTree = new DeterministicDecisionTree();
  const adaptiveSelector = new DeterministicAdaptiveSelector();

  // -------------------------------------------------------------------------
  // 1. Existing Knowledge Isolation & Complete Beginner Fairness
  // -------------------------------------------------------------------------

  it('isolates existing_knowledge completely when no suitability questions are answered', () => {
    const knowledgeOnlyAnswers = makeAnswersFromMap(questionsById, {
      Q_C13: 'A',
      Q_C14: 'A',
      Q_A13: 'A',
      Q_A14: 'A',
    });

    const scored = answerScorer.scoreAnswers(
      knowledgeOnlyAnswers,
      questionsById,
      config.dimensions
    );

    // Every suitability dimension score and evidence count must remain 0
    for (const dimId of DIMENSION_IDS) {
      expect(scored.normalizedDimensions[dimId]).toBe(0);
      expect(scored.positiveSignalCounts[dimId]).toBe(0);
      const detail = scored.dimensionDetails.find((d) => d.dimensionId === dimId)!;
      expect(detail.normalizedScore).toBe(0);
      expect(detail.rawEarned).toBe(0);
      expect(detail.rawPossible).toBe(0);
      expect(detail.evidenceCount).toBe(0);
    }

    // Trace entries record existing_knowledge with contributesToSuitability = false
    expect(scored.traceEntries).toHaveLength(4);
    for (const trace of scored.traceEntries) {
      expect(trace.evidenceCategory).toBe('existing_knowledge');
      expect(trace.contributesToSuitability).toBe(false);
    }

    // Existing knowledge summary & category dimension map still retain baseline signals
    const knowledgeSummary = scored.evidenceSummaries.find(
      (s) => s.categoryId === 'existing_knowledge'
    )!;
    expect(knowledgeSummary.questionsAnswered).toBe(4);
    expect(knowledgeSummary.signalStrength).toBeGreaterThan(0);

    const careers = careerScorer.scoreCareers(
      scored,
      config.careers,
      config.careerWeights,
      config.dimensions,
      knowledgeOnlyAnswers
    );
    expect(careers).toHaveLength(10);
    for (const c of careers) {
      expect(c.compatibilityScore).toBe(0);
      expect(c.compatibilityPercentage).toBe(0);
      expect(c.confidence.level).toBe('low');
      expect(c.confidence.score).toBe(0);
      expect(c.evidenceSupport.existing_knowledge).toBeGreaterThan(0);
    }
  });

  it('guarantees full end-to-end beginner fairness: identical 20-question suitability answers yield identical rankings regardless of prior knowledge', async () => {
    const suitabilityChoices: Record<string, OptionChoiceId> = {
      Q_C01: 'A',
      Q_C02: 'C',
      Q_C03: 'A',
      Q_C04: 'B',
      Q_C05: 'A',
      Q_C06: 'C',
      Q_C07: 'C',
      Q_C08: 'B',
      Q_C09: 'A',
      Q_C10: 'B',
      Q_C11: 'B',
      Q_C12: 'B',
    };

    const beginnerRun = await completeFullEngineSession((qId) => {
      if (qId === 'Q_C13' || qId === 'Q_C14' || qId === 'Q_A13' || qId === 'Q_A14') return 'D';
      return suitabilityChoices[qId] ?? 'B';
    });

    const experiencedRun = await completeFullEngineSession((qId) => {
      if (qId === 'Q_C13' || qId === 'Q_C14' || qId === 'Q_A13' || qId === 'Q_A14') return 'A';
      return suitabilityChoices[qId] ?? 'B';
    });

    // Both students follow the exact same 20-question path (common + adaptive)
    expect(beginnerRun.askedSequence).toEqual(experiencedRun.askedSequence);
    expect(beginnerRun.askedSequence).toHaveLength(20);

    // Career compatibility, rankings, confidence, and dimensions are 100% identical
    expect(beginnerRun.report.dimensionProfile).toEqual(experiencedRun.report.dimensionProfile);
    expect(beginnerRun.report.overallConfidence).toEqual(experiencedRun.report.overallConfidence);
    expect(
      beginnerRun.report.allCareerResults.map((c) => ({
        rank: c.rank,
        careerId: c.careerId,
        compatibilityScore: c.compatibilityScore,
        compatibilityPercentage: c.compatibilityPercentage,
        confidenceScore: c.confidence.score,
      }))
    ).toEqual(
      experiencedRun.report.allCareerResults.map((c) => ({
        rank: c.rank,
        careerId: c.careerId,
        compatibilityScore: c.compatibilityScore,
        compatibilityPercentage: c.compatibilityPercentage,
        confidenceScore: c.confidence.score,
      }))
    );

    // Only neutral baseline starting-point context differs
    expect(beginnerRun.report.startingPointSummary).not.toBe(
      experiencedRun.report.startingPointSummary
    );
    expect(beginnerRun.report.startingPointSummary?.toLowerCase()).toContain('beginning fresh');
  });

  // -------------------------------------------------------------------------
  // 2. Deterministic Adaptive Selection, 6 Unique Adaptive & 20 Total
  // -------------------------------------------------------------------------

  it('produces identical adaptive questions, priority scores, and explanations across repeated runs and fallback analysis', async () => {
    const fixedChoices: Record<string, OptionChoiceId> = {
      Q_C01: 'D', Q_C02: 'B', Q_C03: 'D', Q_C04: 'A', Q_C05: 'D', Q_C06: 'D', Q_C07: 'A',
      Q_C08: 'D', Q_C09: 'C', Q_C10: 'C', Q_C11: 'D', Q_C12: 'C', Q_C13: 'D', Q_C14: 'D',
    };

    const runA = await completeFullEngineSession((qId) => fixedChoices[qId] ?? 'C');
    const runB = await completeFullEngineSession((qId) => fixedChoices[qId] ?? 'C');

    expect(runA.askedSequence).toHaveLength(20);
    expect(runA.askedSequence).toEqual(runB.askedSequence);
    expect(runA.explanations).toHaveLength(6);
    expect(runA.explanations).toEqual(runB.explanations);

    const adaptiveOnly = runA.askedSequence.slice(14);
    expect(adaptiveOnly).toHaveLength(6);
    expect(new Set(adaptiveOnly).size).toBe(6);
    for (const qId of adaptiveOnly) {
      expect(questionsById.get(qId)?.stage).toBe('adaptive');
    }

    // Also verify fallback evidenceAnalysis path (omitting evidenceAnalysis) works deterministically
    const commonAnswers = makeAnswersFromMap(questionsById, fixedChoices);
    const session: AssessmentSession = {
      sessionId: 'sess_fallback',
      status: 'in_progress',
      createdAt: '2026-12-08T10:00:00.000Z',
      updatedAt: '2026-12-08T10:00:00.000Z',
      askedQuestionIds: commonAnswers.map((a) => a.questionId),
      currentQuestionId: null,
      commonAskedCount: commonQuestions.length,
      adaptiveAskedCount: 0,
      answers: commonAnswers,
    };

    const analysis = decisionTree.analyzeCommonEvidence(commonAnswers, questionsById);
    const fallbackBatch1 = adaptiveSelector.selectAdaptiveBatch({
      session,
      adaptiveBank,
      tentativeDimensionScores: analysis.tentativeDimensionSignals,
      questionsById,
    });
    const fallbackBatch2 = adaptiveSelector.selectAdaptiveBatch({
      session,
      adaptiveBank,
      tentativeDimensionScores: analysis.tentativeDimensionSignals,
      questionsById,
    });

    expect(fallbackBatch1.selectedDecisions).toHaveLength(6);
    expect(new Set(fallbackBatch1.selectedDecisions.map((d) => d.selectedQuestion.id)).size).toBe(6);
    expect(fallbackBatch1.explanations).toEqual(fallbackBatch2.explanations);
  });

  // -------------------------------------------------------------------------
  // 3. Score Boundaries [0, 1] & Missing Dimension Handling
  // -------------------------------------------------------------------------

  it('clamps out-of-range/NaN signals to [0, 1] and handles unobserved dimensions safely', () => {
    const syntheticQuestions = new Map<string, QuestionRecord>();
    const partialQuestion: QuestionRecord = {
      id: 'Q_SYN_01',
      stage: 'common',
      orderIndex: 1,
      evidenceCategory: 'interest',
      prompt: 'Synthetic boundary test question touching only two dimensions.',
      targetDimensions: ['logical_thinking', 'creative_expression'],
      targetCareers: ['software-development'],
      options: [
        {
          id: 'A',
          label: 'Out-of-bounds positive finite signal',
          dimensionSignals: {
            logical_thinking: 1.85,
            creative_expression: -0.4,
          },
          evidenceContributions: { interest: 2.5 },
        },
        {
          id: 'B',
          label: 'Normal boundary signal',
          dimensionSignals: { logical_thinking: 1.0, creative_expression: 0.5 },
          evidenceContributions: { interest: 0.5 },
        },
        {
          id: 'C',
          label: 'Zero signal option',
          dimensionSignals: { logical_thinking: 0, creative_expression: 0 },
          evidenceContributions: { interest: 0 },
        },
        {
          id: 'D',
          label: 'Mild signal option',
          dimensionSignals: { logical_thinking: 0.25 },
          evidenceContributions: { interest: 0.25 },
        },
      ],
    };
    const nonFiniteQuestion: QuestionRecord = {
      id: 'Q_SYN_NF',
      stage: 'common',
      orderIndex: 2,
      evidenceCategory: 'reasoning',
      prompt: 'Synthetic non-finite guard test question.',
      targetDimensions: ['analytical_thinking'],
      targetCareers: ['data-science-analytics'],
      options: [
        {
          id: 'A',
          label: 'NaN signal option',
          dimensionSignals: { analytical_thinking: Number.NaN },
          evidenceContributions: { reasoning: Number.NaN },
        },
        {
          id: 'B',
          label: 'Infinity signal option',
          dimensionSignals: { analytical_thinking: Number.POSITIVE_INFINITY },
          evidenceContributions: { reasoning: Number.NEGATIVE_INFINITY },
        },
        {
          id: 'C',
          label: 'Zero option',
          dimensionSignals: { analytical_thinking: 0 },
          evidenceContributions: { reasoning: 0 },
        },
        {
          id: 'D',
          label: 'Normal option',
          dimensionSignals: { analytical_thinking: 0.5 },
          evidenceContributions: { reasoning: 0.5 },
        },
      ],
    };
    syntheticQuestions.set(partialQuestion.id, partialQuestion);
    syntheticQuestions.set(nonFiniteQuestion.id, nonFiniteQuestion);

    const answers: SubmittedAnswer[] = [
      {
        questionId: 'Q_SYN_01',
        stage: 'common',
        evidenceCategory: 'interest',
        selectedOptionId: 'A',
        answeredAt: '2026-12-08T10:00:00.000Z',
      },
      // Unknown question and invalid option should be ignored safely
      {
        questionId: 'Q_DOES_NOT_EXIST',
        stage: 'common',
        evidenceCategory: 'interest',
        selectedOptionId: 'A',
        answeredAt: '2026-12-08T10:00:00.000Z',
      },
      {
        questionId: 'Q_SYN_01',
        stage: 'common',
        evidenceCategory: 'interest',
        selectedOptionId: 'Z' as OptionChoiceId,
        answeredAt: '2026-12-08T10:00:00.000Z',
      },
    ];

    const out = answerScorer.scoreAnswers(answers, syntheticQuestions, config.dimensions);
    expect(out.traceEntries).toHaveLength(1);
    expect(out.normalizedDimensions.logical_thinking).toBe(1);
    expect(out.normalizedDimensions.creative_expression).toBe(0);
    expect(out.normalizedDimensions.analytical_thinking).toBe(0);

    // Non-finite signals (NaN / Infinity) never propagate NaN/Infinity into scores
    const nfOut = answerScorer.scoreAnswers(
      [
        {
          questionId: 'Q_SYN_NF',
          stage: 'common',
          evidenceCategory: 'reasoning',
          selectedOptionId: 'A',
          answeredAt: '2026-12-08T10:00:00.000Z',
        },
      ],
      syntheticQuestions,
      config.dimensions
    );
    expect(Number.isFinite(nfOut.normalizedDimensions.analytical_thinking)).toBe(true);
    expect(nfOut.normalizedDimensions.analytical_thinking).toBeGreaterThanOrEqual(0);
    expect(nfOut.normalizedDimensions.analytical_thinking).toBeLessThanOrEqual(1);

    // Remaining unobserved dimensions default cleanly to 0 with rawPossible=0 and evidenceCount=0
    for (const dimId of DIMENSION_IDS) {
      const val = out.normalizedDimensions[dimId];
      expect(Number.isFinite(val)).toBe(true);
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThanOrEqual(1);
      if (dimId !== 'logical_thinking' && dimId !== 'creative_expression') {
        const detail = out.dimensionDetails.find((d) => d.dimensionId === dimId)!;
        expect(detail.rawPossible).toBe(0);
        expect(detail.evidenceCount).toBe(0);
        expect(detail.normalizedScore).toBe(0);
      }
    }

    // Career scorer also handles unnormalized and all-zero custom weight profiles safely
    const customWeights: CareerWeightsConfig = {
      version: '1.0.0',
      status: 'ready',
      normalizationNote: 'Test weights',
      profiles: config.careers.careers.map((c) => {
        if (c.id === 'software-development') {
          return {
            careerId: c.id,
            dimensionWeights: { logical_thinking: 4, creative_expression: 1 }, // sums to 5
            evidenceCategoryMultipliers: {
              interest: 1,
              existing_knowledge: 0,
              reasoning: 1,
              motivation: 1,
              aspiration: 1,
            },
          };
        }
        if (c.id === 'robotics-iot') {
          return {
            careerId: c.id,
            dimensionWeights: {}, // zero weights edge case
            evidenceCategoryMultipliers: {
              interest: 1,
              existing_knowledge: 0,
              reasoning: 1,
              motivation: 1,
              aspiration: 1,
            },
          };
        }
        return config.careerWeights.profiles.find((p) => p.careerId === c.id)!;
      }),
    };

    const careers = careerScorer.scoreCareers(
      out,
      config.careers,
      customWeights,
      config.dimensions,
      answers.slice(0, 1)
    );

    const sw = careers.find((c) => c.careerId === 'software-development')!;
    expect(sw.compatibilityScore).toBe(0.8); // (1 * 4/5) + (0 * 1/5)
    expect(sw.compatibilityPercentage).toBe(80);

    const rob = careers.find((c) => c.careerId === 'robotics-iot')!;
    expect(rob.compatibilityScore).toBe(0);
    expect(rob.confidence.score).toBe(0);
    expect(rob.confidence.level).toBe('low');
  });

  // -------------------------------------------------------------------------
  // 4. Career Ranking & Deterministic Non-Zero Tie-Breaking
  // -------------------------------------------------------------------------

  it('ranks all 10 careers and breaks non-zero exact ties deterministically by careerId ascending', () => {
    const dimMap = zeroDimensions();
    dimMap.logical_thinking = 0.75;
    dimMap.design_thinking = 0.9;
    dimMap.physical_and_spatial = 0.2;

    const syntheticObservationStatuses = {} as Record<DimensionId, DimensionObservationStatus>;
    for (const dimId of DIMENSION_IDS) {
      syntheticObservationStatuses[dimId] =
        dimMap[dimId] > 0 ? 'observed_positive_alignment' : 'observed_low_alignment';
    }

    const syntheticScoring = {
      normalizedDimensions: dimMap,
      dimensionDetails: config.dimensions.dimensions.map((d) => ({
        dimensionId: d.id,
        dimensionName: d.name,
        normalizedScore: dimMap[d.id],
        rawEarned: dimMap[d.id],
        rawPossible: 1,
        evidenceCount: 3,
        positiveMeaningfulCount: dimMap[d.id] >= 0.25 ? 3 : 0,
        probedQuestionCount: 3,
        observationStatus: syntheticObservationStatuses[d.id],
      })),
      evidenceSummaries: EVIDENCE_CATEGORY_IDS.map((evId) => ({
        categoryId: evId,
        categoryName: evId,
        questionsAnswered: 4,
        signalStrength: 0.7,
        topObservedDimensions: ['logical_thinking' as DimensionId],
        summaryNote: 'Test summary',
      })),
      dimensionScoresByEvidenceCategory: {
        interest: dimMap,
        existing_knowledge: zeroDimensions(),
        reasoning: dimMap,
        motivation: dimMap,
        aspiration: dimMap,
      },
      observedQuestionCounts: {
        ...zeroDimensions(),
        logical_thinking: 3,
        design_thinking: 3,
        physical_and_spatial: 3,
      },
      positiveSignalCounts: {
        ...zeroDimensions(),
        logical_thinking: 3,
        design_thinking: 3,
        physical_and_spatial: 3,
      },
      meaningfulSignalCounts: {
        ...zeroDimensions(),
        logical_thinking: 3,
        design_thinking: 3,
        physical_and_spatial: 3,
      },
      observationStatuses: syntheticObservationStatuses,
      traceEntries: [],
    };

    const tieWeights: CareerWeightsConfig = {
      version: '1.0.0',
      status: 'ready',
      normalizationNote: 'Deterministic tie test',
      profiles: CAREER_FAMILY_IDS.map((careerId) => {
        if (careerId === 'ui-ux-product-design') {
          return {
            careerId,
            dimensionWeights: { design_thinking: 1.0 },
            evidenceCategoryMultipliers: {
              interest: 1, existing_knowledge: 0, reasoning: 1, motivation: 1, aspiration: 1,
            },
          };
        }
        if (
          careerId === 'software-development' ||
          careerId === 'ai-ml' ||
          careerId === 'cybersecurity'
        ) {
          return {
            careerId,
            dimensionWeights: { logical_thinking: 1.0 },
            evidenceCategoryMultipliers: {
              interest: 1, existing_knowledge: 0, reasoning: 1, motivation: 1, aspiration: 1,
            },
          };
        }
        return {
          careerId,
          dimensionWeights: { physical_and_spatial: 1.0 },
          evidenceCategoryMultipliers: {
            interest: 1, existing_knowledge: 0, reasoning: 1, motivation: 1, aspiration: 1,
          },
        };
      }),
    };

    const dummyAnswers: SubmittedAnswer[] = [
      {
        questionId: 'Q_C01',
        stage: 'common',
        evidenceCategory: 'interest',
        selectedOptionId: 'A',
        answeredAt: '',
      },
    ];

    const ranked = careerScorer.scoreCareers(
      syntheticScoring,
      config.careers,
      tieWeights,
      config.dimensions,
      dummyAnswers
    );

    expect(ranked.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(ranked[0]!.careerId).toBe('ui-ux-product-design');
    expect(ranked[0]!.compatibilityScore).toBe(0.9);

    // Exact 0.75 ties must order alphabetically: ai-ml < cybersecurity < software-development
    expect(ranked.slice(1, 4).map((r) => r.careerId)).toEqual([
      'ai-ml',
      'cybersecurity',
      'software-development',
    ]);
    expect(ranked.slice(1, 4).every((r) => r.compatibilityScore === 0.75)).toBe(true);

    // Remaining 0.20 ties also sort alphabetically
    const remainingIds = ranked.slice(4).map((r) => r.careerId);
    expect(remainingIds).toEqual([...remainingIds].sort((a, b) => a.localeCompare(b)));
  });

  // -------------------------------------------------------------------------
  // 5. Confidence Coverage, Evidence Volume, Consistency & Saturation Audit
  // -------------------------------------------------------------------------

  it('reports insufficient repeated evidence honestly rather than inventing a consistency value', () => {
    const aiProfile = config.careerWeights.profiles.find((p) => p.careerId === 'ai-ml')!;
    const emptyOut = answerScorer.scoreAnswers([], questionsById, config.dimensions);
    const singleAns = makeAnswersFromMap(questionsById, { Q_C01: 'B' });
    const singleOut = answerScorer.scoreAnswers(singleAns, questionsById, config.dimensions);

    const c0 = confidenceEstimator.estimateCareerConfidence('ai-ml', aiProfile, emptyOut, []);
    const c1 = confidenceEstimator.estimateCareerConfidence(
      'ai-ml',
      aiProfile,
      singleOut,
      singleAns
    );

    expect(c0.score).toBe(0);
    expect(c0.evidenceLabel).toBe('Limited evidence');
    expect(c0.consistencyStatus).toBe('insufficient');
    expect(c0.consistencyScore).toBeNull();

    expect(c1.consistencyStatus).toBe('insufficient');
    expect(c1.consistencyScore).toBeNull();
    expect(c1.evidenceLabel).toBe('Limited evidence');
    expect(c1.score).toBeLessThanOrEqual(0.42);
    expect(c1.rationale.toLowerCase()).toContain('insufficient repeated comparable evidence');

    const o1 = confidenceEstimator.estimateOverallConfidence([c1], singleAns);
    expect(o1.consistencyStatus).toBe('insufficient');
    expect(o1.consistencyScore).toBeNull();
    expect(o1.evidenceLabel).toBe('Limited evidence');
    expect(o1.uncertaintyFactors.some((u) => u.toLowerCase().includes('insufficient'))).toBe(true);
  });

  it('measures within-dimension consistency (not cross-category spread) and separates compatibility from evidence sufficiency', () => {
    // Build 4 repeated synthetic suitability questions across all 4 categories probing ai-ml's key dims
    const probeQuestions = new Map<string, QuestionRecord>();
    const categories = ['interest', 'reasoning', 'motivation', 'aspiration'] as const;
    for (let i = 0; i < 4; i += 1) {
      const qId = `Q_PROBE_${i + 1}`;
      probeQuestions.set(qId, {
        id: qId,
        stage: 'common',
        orderIndex: i + 1,
        evidenceCategory: categories[i]!,
        prompt: `Repeated probe ${i + 1} for quantitative & analytical curiosity.`,
        targetDimensions: ['technical_curiosity', 'quantitative_and_pattern', 'analytical_thinking'],
        targetCareers: ['ai-ml'],
        options: [
          {
            id: 'A',
            label: 'High consistent alignment',
            dimensionSignals: {
              technical_curiosity: 0.95,
              quantitative_and_pattern: 0.95,
              analytical_thinking: 0.95,
            },
          },
          {
            id: 'B',
            label: 'Moderate consistent alignment',
            dimensionSignals: {
              technical_curiosity: 0.5,
              quantitative_and_pattern: 0.5,
              analytical_thinking: 0.5,
            },
          },
          {
            id: 'C',
            label: 'Zero alignment on these dimensions',
            dimensionSignals: {
              technical_curiosity: 0,
              quantitative_and_pattern: 0,
              analytical_thinking: 0,
            },
          },
          {
            id: 'D',
            label: 'Baseline alternative',
            dimensionSignals: {
              design_thinking: 0.9,
            },
          },
        ],
      });
    }

    const aiProfile = config.careerWeights.profiles.find((p) => p.careerId === 'ai-ml')!;
    const makeSeries = (choices: [OptionChoiceId, OptionChoiceId, OptionChoiceId, OptionChoiceId]) =>
      choices.map((opt, idx) => ({
        questionId: `Q_PROBE_${idx + 1}`,
        stage: 'common' as const,
        evidenceCategory: categories[idx]!,
        selectedOptionId: opt,
        answeredAt: '2026-12-08T10:00:00.000Z',
      }));

    // 1. Steady 0.95 vs steady 0.50: different compatibility (~0.95 vs ~0.50), IDENTICAL consistency & sufficiency
    const steadyHighAns = makeSeries(['A', 'A', 'A', 'A']);
    const steadyMidAns = makeSeries(['B', 'B', 'B', 'B']);
    const steadyHighOut = answerScorer.scoreAnswers(steadyHighAns, probeQuestions, config.dimensions);
    const steadyMidOut = answerScorer.scoreAnswers(steadyMidAns, probeQuestions, config.dimensions);

    const highCareerRes = careerScorer
      .scoreCareers(steadyHighOut, config.careers, config.careerWeights, config.dimensions, steadyHighAns)
      .find((c) => c.careerId === 'ai-ml')!;
    const midCareerRes = careerScorer
      .scoreCareers(steadyMidOut, config.careers, config.careerWeights, config.dimensions, steadyMidAns)
      .find((c) => c.careerId === 'ai-ml')!;

    expect(highCareerRes.compatibilityPercentage).toBeGreaterThan(midCareerRes.compatibilityPercentage + 20);
    expect(midCareerRes.confidence.consistencyStatus).toBe('measured');
    expect(midCareerRes.confidence.consistencyScore).toBe(1);
    expect(highCareerRes.confidence.consistencyScore).toBe(1);
    expect(midCareerRes.confidence.score).toBe(highCareerRes.confidence.score);

    // 2. Oscillating choices (A, C, A, C) produce sharp within-dimension variance -> lower consistency & sufficiency
    const oscillatingAns = makeSeries(['A', 'C', 'A', 'C']);
    const oscillatingOut = answerScorer.scoreAnswers(oscillatingAns, probeQuestions, config.dimensions);
    const oscillatingConf = confidenceEstimator.estimateCareerConfidence(
      'ai-ml',
      aiProfile,
      oscillatingOut,
      oscillatingAns
    );
    expect(oscillatingConf.consistencyStatus).toBe('measured');
    expect(oscillatingConf.consistencyScore!).toBeLessThan(0.25);
    expect(oscillatingConf.score).toBeLessThan(midCareerRes.confidence.score);

    // 3. Changing dimensionScoresByEvidenceCategory directly (unrelated categories) does NOT alter consistency
    const alteredCatScoring = {
      ...steadyMidOut,
      dimensionScoresByEvidenceCategory: {
        ...steadyMidOut.dimensionScoresByEvidenceCategory,
        interest: { ...zeroDimensions(), technical_curiosity: 1 },
        reasoning: zeroDimensions(),
      },
    };
    const alteredCatConf = confidenceEstimator.estimateCareerConfidence(
      'ai-ml',
      aiProfile,
      alteredCatScoring,
      steadyMidAns
    );
    expect(alteredCatConf.score).toBe(midCareerRes.confidence.score);
    expect(alteredCatConf.consistencyScore).toBe(midCareerRes.confidence.consistencyScore);
  });

  it('distinguishes random, flat/ambiguous, and clearer consistent profiles while avoiding 96-99% inflation and completion bonuses', async () => {
    const choices = ['A', 'B', 'C', 'D'] as const;

    // 1. Random-answer profile (deterministic pseudo-random LCG)
    let seed = 42;
    const randomRun = await completeFullEngineSession(() => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return choices[seed % 4]!;
    });

    expect(randomRun.report.overallConfidence.score).toBeLessThan(0.5);
    expect(randomRun.report.overallConfidence.evidenceLabel).toBe('Limited evidence');
    expect(randomRun.report.overallConfidence.consistencyScore!).toBeLessThan(0.35);
    expect(randomRun.report.overallConfidence.rankingClarityScore!).toBeLessThan(0.35);
    expect(randomRun.report.overallConfidence.summary).not.toMatch(/\b9[6-9]%\b/);

    // 2. Flat / ambiguous profile (all 'A' choices)
    const flatRun = await completeFullEngineSession(() => 'A');
    expect(flatRun.report.overallConfidence.score).toBeLessThan(0.5);
    expect(flatRun.report.overallConfidence.evidenceLabel).toBe('Limited evidence');
    expect(flatRun.report.overallConfidence.uncertaintyFactors.length).toBeGreaterThan(0);

    // 3. Clearer, more consistent profile (UX design aligned)
    const uxMap: Record<string, OptionChoiceId> = {
      Q_C01: 'A', Q_C02: 'C', Q_C03: 'A', Q_C04: 'B', Q_C05: 'A', Q_C06: 'C', Q_C07: 'C',
      Q_C08: 'B', Q_C09: 'A', Q_C10: 'B', Q_C11: 'B', Q_C12: 'B', Q_C13: 'D', Q_C14: 'D',
      Q_A04: 'A', Q_A06: 'D', Q_A08: 'A', Q_A10: 'B', Q_A11: 'B', Q_A15: 'A', Q_A16: 'B',
    };
    const clearRun = await completeFullEngineSession((qId) => uxMap[qId] ?? 'B');

    expect(clearRun.report.overallConfidence.score).toBeGreaterThan(
      randomRun.report.overallConfidence.score + 0.20
    );
    expect(clearRun.report.overallConfidence.score).toBeGreaterThan(
      flatRun.report.overallConfidence.score + 0.20
    );
    expect(clearRun.report.overallConfidence.consistencyScore!).toBeGreaterThan(
      randomRun.report.overallConfidence.consistencyScore!
    );
    expect(clearRun.report.overallConfidence.rankingClarityScore!).toBeGreaterThan(
      flatRun.report.overallConfidence.rankingClarityScore!
    );
    expect(['Moderate evidence', 'Broader evidence']).toContain(
      clearRun.report.overallConfidence.evidenceLabel
    );

    // 4. Deterministic repeated runs yield bit-for-bit identical confidence outputs
    const clearRunRepeat = await completeFullEngineSession((qId) => uxMap[qId] ?? 'B');
    expect(clearRunRepeat.report.overallConfidence).toEqual(clearRun.report.overallConfidence);
    expect(clearRunRepeat.report.allCareerResults.map((c) => c.confidence)).toEqual(
      clearRun.report.allCareerResults.map((c) => c.confidence)
    );

    // 5. No completion-percentage bonus: changing answers.length alone does not raise estimateOverallConfidence
    const commonAnswers = makeAnswersFromMap(
      questionsById,
      Object.fromEntries(
        commonQuestions
          .filter((q) => q.evidenceCategory !== 'existing_knowledge')
          .slice(0, 12)
          .map((q) => [q.id, 'B' as OptionChoiceId])
      )
    );
    const extraKnowledgePad: SubmittedAnswer[] = [
      ...commonAnswers,
      ...makeAnswersFromMap(questionsById, { Q_C13: 'A', Q_C14: 'A', Q_A13: 'A', Q_A14: 'A' }),
    ];
    const scored12 = answerScorer.scoreAnswers(commonAnswers, questionsById, config.dimensions);
    const careers12 = careerScorer.scoreCareers(
      scored12,
      config.careers,
      config.careerWeights,
      config.dimensions,
      commonAnswers
    );
    const overall12 = confidenceEstimator.estimateOverallConfidence(
      careers12.map((c) => c.confidence),
      commonAnswers,
      careers12
    );
    const overallWithKnowledgePad = confidenceEstimator.estimateOverallConfidence(
      careers12.map((c) => c.confidence),
      extraKnowledgePad,
      careers12
    );
    expect(overallWithKnowledgePad.score).toBe(overall12.score);
  });

  it('makes uncertainty visible when top career rankings are close without altering compatibility scores', () => {
    // Build a synthetic scoring profile where top 4 careers are closely bunched around ~52-55%
    const closeDims = zeroDimensions();
    for (const dimId of DIMENSION_IDS) {
      closeDims[dimId] = 0.54;
    }
    closeDims.design_thinking = 0.56;
    closeDims.problem_solving = 0.55;

    const fullCommonAndAdaptive = makeAnswersFromMap(
      questionsById,
      Object.fromEntries(
        commonQuestions.map((q) => [q.id, 'B' as OptionChoiceId])
      )
    );
    const baseOut = answerScorer.scoreAnswers(fullCommonAndAdaptive, questionsById, config.dimensions);

    const syntheticCloseOut = {
      ...baseOut,
      normalizedDimensions: closeDims,
    };

    const closeCareers = careerScorer.scoreCareers(
      syntheticCloseOut,
      config.careers,
      config.careerWeights,
      config.dimensions,
      fullCommonAndAdaptive
    );

    const overallClose = confidenceEstimator.estimateOverallConfidence(
      closeCareers.map((c) => c.confidence),
      fullCommonAndAdaptive,
      closeCareers
    );

    expect(overallClose.rankingClarityScore!).toBeLessThan(0.25);
    expect(
      overallClose.uncertaintyFactors.some((u) => u.toLowerCase().includes('close top rankings'))
    ).toBe(true);
    expect(
      overallClose.uncertaintyFactors.some((u) => u.toLowerCase().includes('narrow spread'))
    ).toBe(true);
    expect(overallClose.summary.toLowerCase()).toContain('uncertainty notes');
  });

  // -------------------------------------------------------------------------
  // 6. Explanation Traceability to Actual Answers and Weights
  // -------------------------------------------------------------------------

  it('maintains exact mathematical traceability from answers -> dimensions -> career weights -> report explanations', async () => {
    const profileChoices: Record<string, OptionChoiceId> = {
      Q_C01: 'A', Q_C02: 'C', Q_C03: 'A', Q_C04: 'B', Q_C05: 'A', Q_C06: 'C', Q_C07: 'C',
      Q_C08: 'B', Q_C09: 'A', Q_C10: 'B', Q_C11: 'B', Q_C12: 'B', Q_C13: 'D', Q_C14: 'D',
    };
    const run = await completeFullEngineSession((qId) => profileChoices[qId] ?? 'B');

    // Reconstruct exact SubmittedAnswer[] from askedSequence
    const submittedAnswers: SubmittedAnswer[] = run.askedSequence.map((qId) => {
      const q = questionsById.get(qId)!;
      return {
        questionId: q.id,
        stage: q.stage,
        evidenceCategory: q.evidenceCategory,
        selectedOptionId: profileChoices[qId] ?? 'B',
        answeredAt: '2026-12-08T10:00:00.000Z',
      };
    });

    const scored = answerScorer.scoreAnswers(submittedAnswers, questionsById, config.dimensions);

    // 1. Every answered question maps 1-to-1 to a trace entry with matching option & signals
    expect(scored.traceEntries).toHaveLength(20);
    for (let i = 0; i < submittedAnswers.length; i += 1) {
      const ans = submittedAnswers[i]!;
      const trace = scored.traceEntries[i]!;
      const q = questionsById.get(ans.questionId)!;
      const opt = q.options.find((o) => o.id === ans.selectedOptionId)!;

      expect(trace.questionId).toBe(ans.questionId);
      expect(trace.selectedOptionId).toBe(ans.selectedOptionId);
      expect(trace.evidenceCategory).toBe(q.evidenceCategory);
      expect(trace.contributesToSuitability).toBe(q.evidenceCategory !== 'existing_knowledge');

      for (const contrib of trace.dimensionContributions) {
        const expectedSignal = opt.dimensionSignals[contrib.dimensionId] ?? 0;
        expect(contrib.rawSignal).toBeCloseTo(expectedSignal, 4);
      }
    }

    // 2. Every career's topContributingDimensions & compatibilityScore trace cleanly to weights & normalized scores
    for (const careerResult of run.report.allCareerResults) {
      const weightProfile = config.careerWeights.profiles.find(
        (p) => p.careerId === careerResult.careerId
      )!;
      const totalPositiveWeight = Object.values(weightProfile.dimensionWeights).reduce<number>(
        (sum, w) => sum + ((w ?? 0) > 0 ? w! : 0),
        0
      );

      let recomputedSum = 0;
      for (const contrib of careerResult.topContributingDimensions) {
        const expectedStudentScore = scored.normalizedDimensions[contrib.dimensionId];
        const expectedWeight =
          (weightProfile.dimensionWeights[contrib.dimensionId] ?? 0) / totalPositiveWeight;

        expect(contrib.studentScore).toBeCloseTo(expectedStudentScore, 4);
        expect(contrib.careerWeight).toBeCloseTo(expectedWeight, 4);
        expect(contrib.weightedContribution).toBeCloseTo(
          contrib.studentScore * contrib.careerWeight,
          3
        );
        recomputedSum += contrib.weightedContribution;
      }

      expect(careerResult.compatibilityScore).toBeCloseTo(recomputedSum, 3);
      expect(careerResult.compatibilityPercentage).toBe(
        Math.round(careerResult.compatibilityScore * 100)
      );

      // Verify descending contribution sort order
      for (let i = 1; i < careerResult.topContributingDimensions.length; i += 1) {
        expect(careerResult.topContributingDimensions[i - 1]!.weightedContribution).toBeGreaterThanOrEqual(
          careerResult.topContributingDimensions[i]!.weightedContribution - 1e-9
        );
      }

      // Verify plainLanguageExplanation references career name, score, and top positive dimension
      expect(careerResult.plainLanguageExplanation).toContain(careerResult.careerName);
      expect(careerResult.plainLanguageExplanation).toContain(
        `${careerResult.compatibilityPercentage}/100`
      );
      const topPositiveDim = careerResult.topContributingDimensions.find((d) => d.studentScore > 0);
      if (topPositiveDim) {
        expect(careerResult.plainLanguageExplanation).toContain(topPositiveDim.dimensionName);
      }
    }

    // 3. Verify recommendedCareerDirections equals top 3 of allCareerResults
    expect(run.report.recommendedCareerDirections).toEqual(
      run.report.allCareerResults.slice(0, 3)
    );
  });

  // -------------------------------------------------------------------------
  // 7. Duplicate Answer & Incomplete Session Protection (14/20, 19/20, Ready, Completed)
  // -------------------------------------------------------------------------

  it('enforces duplicate answer and incomplete session protection at 14/20, 19/20, ready_to_complete, and completed states', async () => {
    const engine = createAssessmentEngine();
    const start = await engine.startAssessment();
    expect(start.ok).toBe(true);
    if (!start.ok) return;

    const sessionId = start.data.sessionId;
    let current = start.data.firstQuestion;

    // Answer 1..14 (all common)
    for (let i = 0; i < 14; i += 1) {
      const sub = await engine.submitAnswer({
        sessionId,
        questionId: current.questionId,
        selectedOptionId: 'B',
      });
      expect(sub.ok).toBe(true);
      if (!sub.ok) return;
      current = sub.data.nextQuestion!;
    }

    // At 14/20: completeAssessment and getReport must both reject
    const completeAt14 = await engine.completeAssessment({ sessionId });
    expect(completeAt14.ok).toBe(false);
    if (!completeAt14.ok) expect(completeAt14.error.code).toBe('ASSESSMENT_INCOMPLETE');

    const reportAt14 = await engine.getReport({ sessionId });
    expect(reportAt14.ok).toBe(false);
    if (!reportAt14.ok) expect(reportAt14.error.code).toBe('ASSESSMENT_INCOMPLETE');

    // Answer 15..19 (5 adaptive)
    for (let i = 0; i < 5; i += 1) {
      const sub = await engine.submitAnswer({
        sessionId,
        questionId: current.questionId,
        selectedOptionId: 'C',
      });
      expect(sub.ok).toBe(true);
      if (!sub.ok) return;
      current = sub.data.nextQuestion!;
    }

    // Duplicate answer for already-answered Q_C14 at step 19 must fail without advancing count
    const dupAt19 = await engine.submitAnswer({
      sessionId,
      questionId: 'Q_C14',
      selectedOptionId: 'A',
    });
    expect(dupAt19.ok).toBe(false);
    if (!dupAt19.ok) expect(dupAt19.error.code).toBe('DUPLICATE_ANSWER');

    // At 19/20: completeAssessment and getReport must still reject
    const completeAt19 = await engine.completeAssessment({ sessionId });
    expect(completeAt19.ok).toBe(false);
    if (!completeAt19.ok) expect(completeAt19.error.code).toBe('ASSESSMENT_INCOMPLETE');

    const reportAt19 = await engine.getReport({ sessionId });
    expect(reportAt19.ok).toBe(false);
    if (!reportAt19.ok) expect(reportAt19.error.code).toBe('ASSESSMENT_INCOMPLETE');

    // Answer 20th question -> status becomes ready_to_complete
    const finalSub = await engine.submitAnswer({
      sessionId,
      questionId: current.questionId,
      selectedOptionId: 'A',
    });
    expect(finalSub.ok).toBe(true);
    if (!finalSub.ok) return;
    expect(finalSub.data.status).toBe('ready_to_complete');

    // Before completeAssessment is called, getReport must still return ASSESSMENT_INCOMPLETE
    const reportBeforeComplete = await engine.getReport({ sessionId });
    expect(reportBeforeComplete.ok).toBe(false);
    if (!reportBeforeComplete.ok) {
      expect(reportBeforeComplete.error.code).toBe('ASSESSMENT_INCOMPLETE');
    }

    // Complete assessment -> transitions to completed
    const completed = await engine.completeAssessment({ sessionId });
    expect(completed.ok).toBe(true);

    // Submitting any answer after status === 'completed' must return INVALID_SESSION_STATE
    const postCompleteSubmit = await engine.submitAnswer({
      sessionId,
      questionId: current.questionId,
      selectedOptionId: 'A',
    });
    expect(postCompleteSubmit.ok).toBe(false);
    if (!postCompleteSubmit.ok) {
      expect(postCompleteSubmit.error.code).toBe('INVALID_SESSION_STATE');
    }

    // Report generator also remains purely deterministic when invoked directly
    const directReport = reportGenerator.generateReport({
      session: {
        sessionId,
        status: 'ready_to_complete',
        createdAt: '2026-12-08T10:00:00.000Z',
        updatedAt: '2026-12-08T10:05:00.000Z',
        askedQuestionIds: [],
        currentQuestionId: null,
        commonAskedCount: 14,
        adaptiveAskedCount: 6,
        answers: [],
      },
      careersConfig: config.careers,
      answerScoring: answerScorer.scoreAnswers([], questionsById, config.dimensions),
      careerResults: careerScorer.scoreCareers(
        answerScorer.scoreAnswers([], questionsById, config.dimensions),
        config.careers,
        config.careerWeights,
        config.dimensions,
        []
      ),
      overallConfidence: confidenceEstimator.estimateOverallConfidence([], []),
    });
    expect(directReport.recommendedCareerDirections).toHaveLength(3);
    expect(directReport.allCareerResults).toHaveLength(10);
  });

  // -------------------------------------------------------------------------
  // 8. Regression Tests: Evidence Observation, Consistency Safeguards & Ranking Separation
  // -------------------------------------------------------------------------

  it('distinguishes repeatedly observed low-alignment dimensions (rawSignal=0) from unobserved dimensions across scoring, confidence, and reporting', () => {
    const categories = ['interest', 'reasoning', 'motivation', 'aspiration'] as const;
    const probeBank = new Map<string, QuestionRecord>();
    for (let i = 0; i < 4; i += 1) {
      const qId = `Q_LOWOBS_${i + 1}`;
      probeBank.set(qId, {
        id: qId,
        stage: 'common',
        orderIndex: i + 1,
        evidenceCategory: categories[i]!,
        prompt: `Repeated probe ${i + 1} contrasting risk vs. visual design`,
        targetDimensions: [
          'security_and_risk_mindset',
          'analytical_thinking',
          'attention_to_detail',
        ],
        targetCareers: ['cybersecurity', 'ui-ux-product-design'],
        options: [
          {
            id: 'A',
            label: 'Prioritize visual design instead (0 signal on cybersecurity dimensions)',
            dimensionSignals: {
              design_thinking: 0.9,
              creative_expression: 0.85,
              interactive_experience_focus: 0.8,
              security_and_risk_mindset: 0,
              analytical_thinking: 0,
              attention_to_detail: 0,
            },
          },
          {
            id: 'B',
            label: 'Strong risk and systems auditing alignment',
            dimensionSignals: {
              security_and_risk_mindset: 0.95,
              analytical_thinking: 0.9,
              attention_to_detail: 0.9,
            },
          },
          {
            id: 'C',
            label: 'Moderate analytical balance',
            dimensionSignals: {
              analytical_thinking: 0.5,
              attention_to_detail: 0.5,
            },
          },
          {
            id: 'D',
            label: 'Balanced observation',
            dimensionSignals: {
              security_and_risk_mindset: 0.4,
            },
          },
        ],
      });
    }

    // Learner selects Option A 4 times: rawSignal = 0 on security_and_risk_mindset, analytical_thinking,
    // attention_to_detail across 4 applicable questions; physical_and_spatial is never probed at all.
    const lowAlignmentAnswers: SubmittedAnswer[] = categories.map((cat, idx) => ({
      questionId: `Q_LOWOBS_${idx + 1}`,
      stage: 'common',
      evidenceCategory: cat,
      selectedOptionId: 'A',
      answeredAt: '2026-12-08T10:00:00.000Z',
    }));

    const scored = answerScorer.scoreAnswers(lowAlignmentAnswers, probeBank, config.dimensions);

    expect(scored.observedQuestionCounts.security_and_risk_mindset).toBe(4);
    expect(scored.observedQuestionCounts.analytical_thinking).toBe(4);
    expect(scored.observedQuestionCounts.attention_to_detail).toBe(4);
    expect(scored.positiveSignalCounts.security_and_risk_mindset).toBe(0);
    expect(scored.meaningfulSignalCounts.security_and_risk_mindset).toBe(0);
    expect(scored.observationStatuses.security_and_risk_mindset).toBe('observed_low_alignment');

    expect(scored.observedQuestionCounts.physical_and_spatial).toBe(0);
    expect(scored.observationStatuses.physical_and_spatial).toBe('not_observed');

    expect(scored.observationStatuses.design_thinking).toBe('observed_positive_alignment');

    // Confidence treats repeatedly observed low-alignment dimensions as real coverage (non-zero),
    // distinct from an unobserved career (robotics-iot where physical_and_spatial was never observed).
    const cyberProfile = config.careerWeights.profiles.find((p) => p.careerId === 'cybersecurity')!;
    const cyberConf = confidenceEstimator.estimateCareerConfidence(
      'cybersecurity',
      cyberProfile,
      scored,
      lowAlignmentAnswers
    );
    expect(cyberConf.keySignalsObserved).toBeGreaterThanOrEqual(3);
    expect(cyberConf.evidenceCoverageRatio).toBeGreaterThan(0);
    expect(cyberConf.rationale.toLowerCase()).toContain('not proof of unsuitability');

    const careers = careerScorer.scoreCareers(
      scored,
      config.careers,
      config.careerWeights,
      config.dimensions,
      lowAlignmentAnswers
    );
    const overall = confidenceEstimator.estimateOverallConfidence(
      careers.map((c) => c.confidence),
      lowAlignmentAnswers,
      careers
    );
    const report = reportGenerator.generateReport({
      session: {
        sessionId: 'low-obs-vs-unobserved',
        status: 'completed',
        createdAt: '2026-12-08T10:00:00.000Z',
        updatedAt: '2026-12-08T10:05:00.000Z',
        askedQuestionIds: lowAlignmentAnswers.map((a) => a.questionId),
        currentQuestionId: null,
        commonAskedCount: 14,
        adaptiveAskedCount: 6,
        answers: lowAlignmentAnswers,
      },
      careersConfig: config.careers,
      answerScoring: scored,
      careerResults: careers,
      overallConfidence: overall,
    });

    const explorationAreas = report.areasForFurtherExploration ?? [];
    const notObservedArea = explorationAreas.find((a) =>
      a.includes('Not observed yet')
    )!;
    const lowAlignArea = explorationAreas.find((a) =>
      a.includes('Observed with low alignment')
    )!;
    expect(notObservedArea).toBeTruthy();
    expect(lowAlignArea).toBeTruthy();
    // Repeatedly observed low-alignment dimensions must NOT be labeled as not observed or limited evidence
    expect(notObservedArea).not.toContain('Risk, Trust, and Safety Awareness');
    expect(notObservedArea).not.toContain('Analytical Thinking');
    expect(notObservedArea.toLowerCase()).not.toContain('rejected');
    expect(lowAlignArea).toContain('Risk, Trust, and Safety Awareness');
    expect(lowAlignArea.toLowerCase()).toContain('rather than proof of unsuitability');
    expect(notObservedArea).toContain('Logical Thinking');
  });

  it('enforces 2-answer insufficiency, >= 3 comparable observations + >= 60% weight threshold, and zero-alignment consistency attenuation', () => {
    // 1. Two-answer session must have insufficient consistency and null consistencyScore for ALL 10 careers
    const twoAnswers = makeAnswersFromMap(questionsById, { Q_C01: 'A', Q_C02: 'B' });
    const twoOut = answerScorer.scoreAnswers(twoAnswers, questionsById, config.dimensions);
    const twoCareers = careerScorer.scoreCareers(
      twoOut,
      config.careers,
      config.careerWeights,
      config.dimensions,
      twoAnswers
    );
    for (const c of twoCareers) {
      expect(c.confidence.consistencyStatus).toBe('insufficient');
      expect(c.confidence.consistencyScore).toBeNull();
      expect(c.confidence.score).toBeLessThanOrEqual(
        CONFIDENCE_THRESHOLDS.INSUFFICIENT_CONSISTENCY_SCORE_CAP
      );
      expect(c.confidence.evidenceLabel).toBe('Limited evidence');
    }
    const twoOverall = confidenceEstimator.estimateOverallConfidence(
      twoCareers.map((c) => c.confidence),
      twoAnswers,
      twoCareers
    );
    expect(twoOverall.consistencyStatus).toBe('insufficient');
    expect(twoOverall.consistencyScore).toBeNull();
    expect(twoOverall.score).toBeLessThanOrEqual(
      CONFIDENCE_THRESHOLDS.INSUFFICIENT_CONSISTENCY_SCORE_CAP
    );

    // 2. Weight coverage safeguard: 3 probes on low-weight ai-ml dimensions (0.37 < 0.60) remain insufficient,
    //    while 3 probes on core ai-ml dimensions (0.63 >= 0.60) become measured
    const aiProfile = config.careerWeights.profiles.find((p) => p.careerId === 'ai-ml')!;
    const partialWeightBank = new Map<string, QuestionRecord>();
    const cats = ['interest', 'reasoning', 'motivation'] as const;
    for (let i = 0; i < 3; i += 1) {
      partialWeightBank.set(`Q_SMALL_${i + 1}`, {
        id: `Q_SMALL_${i + 1}`,
        stage: 'common',
        orderIndex: i + 1,
        evidenceCategory: cats[i]!,
        prompt: 'Low-weight probes for ai-ml',
        targetDimensions: ['problem_solving', 'creative_expression', 'logical_thinking'],
        targetCareers: ['ai-ml'],
        options: [
          {
            id: 'A',
            label: 'Steady signal',
            dimensionSignals: {
              problem_solving: 0.8,
              creative_expression: 0.8,
              logical_thinking: 0.8,
            },
          },
          { id: 'B', label: 'Mid', dimensionSignals: { problem_solving: 0.4 } },
          { id: 'C', label: 'Zero', dimensionSignals: { problem_solving: 0 } },
          { id: 'D', label: 'Alt', dimensionSignals: { design_thinking: 0.7 } },
        ],
      });
    }
    const smallAns: SubmittedAnswer[] = cats.map((c, idx) => ({
      questionId: `Q_SMALL_${idx + 1}`,
      stage: 'common',
      evidenceCategory: c,
      selectedOptionId: 'A',
      answeredAt: '',
    }));
    const smallOut = answerScorer.scoreAnswers(smallAns, partialWeightBank, config.dimensions);
    const smallConf = confidenceEstimator.estimateCareerConfidence(
      'ai-ml',
      aiProfile,
      smallOut,
      smallAns
    );
    expect(smallConf.consistencyStatus).toBe('insufficient');
    expect(smallConf.consistencyScore).toBeNull();
    expect(smallConf.score).toBeLessThanOrEqual(
      CONFIDENCE_THRESHOLDS.INSUFFICIENT_CONSISTENCY_SCORE_CAP
    );

    // 3. Repeated zero-alignment ([0, 0, 0, 0]) across >= 60% weighted dims does NOT yield 1.0 consistency
    const zeroBank = new Map<string, QuestionRecord>();
    const cats4 = ['interest', 'reasoning', 'motivation', 'aspiration'] as const;
    for (let i = 0; i < 4; i += 1) {
      zeroBank.set(`Q_ZERO_${i + 1}`, {
        id: `Q_ZERO_${i + 1}`,
        stage: 'common',
        orderIndex: i + 1,
        evidenceCategory: cats4[i]!,
        prompt: 'Core ai-ml probe',
        targetDimensions: ['technical_curiosity', 'quantitative_and_pattern', 'analytical_thinking'],
        targetCareers: ['ai-ml'],
        options: [
          {
            id: 'A',
            label: 'High',
            dimensionSignals: {
              technical_curiosity: 0.9,
              quantitative_and_pattern: 0.9,
              analytical_thinking: 0.9,
            },
          },
          { id: 'B', label: 'Mid', dimensionSignals: { technical_curiosity: 0.5 } },
          {
            id: 'C',
            label: 'Zero alignment on ai-ml core dims',
            dimensionSignals: {
              technical_curiosity: 0,
              quantitative_and_pattern: 0,
              analytical_thinking: 0,
              design_thinking: 0.9,
            },
          },
          { id: 'D', label: 'Alt', dimensionSignals: { design_thinking: 0.5 } },
        ],
      });
    }
    const repeatedZeroAns: SubmittedAnswer[] = cats4.map((c, idx) => ({
      questionId: `Q_ZERO_${idx + 1}`,
      stage: 'common',
      evidenceCategory: c,
      selectedOptionId: 'C',
      answeredAt: '',
    }));
    const zeroOut = answerScorer.scoreAnswers(repeatedZeroAns, zeroBank, config.dimensions);
    const zeroConf = confidenceEstimator.estimateCareerConfidence(
      'ai-ml',
      aiProfile,
      zeroOut,
      repeatedZeroAns
    );
    expect(zeroConf.consistencyStatus).toBe('measured');
    expect(zeroConf.consistencyScore).not.toBeNull();
    expect(zeroConf.consistencyScore!).toBeLessThanOrEqual(
      CONFIDENCE_THRESHOLDS.ZERO_ALIGNMENT_ATTENUATION_FLOOR
    );
    expect(zeroConf.consistencyScore!).toBeLessThan(1.0);

    // 4. Overall consistency requires ALL 3 leading focus careers to be 'measured'
    const baseConf = zeroConf;
    const insufConf = smallConf;
    const mixedOverall = confidenceEstimator.estimateOverallConfidence(
      [baseConf, baseConf, insufConf],
      repeatedZeroAns
    );
    expect(mixedOverall.consistencyStatus).toBe('insufficient');
    expect(mixedOverall.consistencyScore).toBeNull();
    expect(mixedOverall.score).toBeLessThanOrEqual(
      CONFIDENCE_THRESHOLDS.INSUFFICIENT_CONSISTENCY_SCORE_CAP
    );
  });

  it('keeps overall evidence sufficiency strictly independent of career ranking gaps while preserving close-ranking warnings', async () => {
    const run = await completeFullEngineSession((qId) => {
      const map: Record<string, OptionChoiceId> = {
        Q_C01: 'A', Q_C02: 'C', Q_C03: 'A', Q_C04: 'B', Q_C05: 'A', Q_C06: 'C', Q_C07: 'C',
        Q_C08: 'B', Q_C09: 'A', Q_C10: 'B', Q_C11: 'B', Q_C12: 'B', Q_C13: 'D', Q_C14: 'D',
      };
      return map[qId] ?? 'B';
    });

    const baseResults = run.report.allCareerResults;
    const wideGapResults: CareerCompatibilityResult[] = baseResults.map((r, idx) => ({
      ...r,
      compatibilityScore: Math.max(0.1, 0.90 - idx * 0.14),
      compatibilityPercentage: Math.round(Math.max(0.1, 0.90 - idx * 0.14) * 100),
    }));
    const tightGapResults: CareerCompatibilityResult[] = baseResults.map((r, idx) => ({
      ...r,
      compatibilityScore: Math.max(0.1, 0.65 - idx * 0.015),
      compatibilityPercentage: Math.round(Math.max(0.1, 0.65 - idx * 0.015) * 100),
    }));

    const fullAnswers = run.askedSequence.map((qId) => {
      const q = questionsById.get(qId)!;
      return {
        questionId: qId,
        stage: q.stage,
        evidenceCategory: q.evidenceCategory,
        selectedOptionId: 'B' as OptionChoiceId,
        answeredAt: '',
      };
    });

    const wideOverall = confidenceEstimator.estimateOverallConfidence(
      wideGapResults.map((c) => c.confidence),
      fullAnswers,
      wideGapResults
    );
    const tightOverall = confidenceEstimator.estimateOverallConfidence(
      tightGapResults.map((c) => c.confidence),
      fullAnswers,
      tightGapResults
    );

    // Sufficiency score, label, level, and consistency must be bit-for-bit identical across wide vs tight gaps
    expect(tightOverall.score).toBe(wideOverall.score);
    expect(tightOverall.evidenceLabel).toBe(wideOverall.evidenceLabel);
    expect(tightOverall.level).toBe(wideOverall.level);
    expect(tightOverall.consistencyStatus).toBe(wideOverall.consistencyStatus);
    expect(tightOverall.consistencyScore).toBe(wideOverall.consistencyScore);

    // Separate diagnostic rankingClarityScore and close-ranking uncertainty warnings still update
    expect(wideOverall.rankingClarityScore!).toBeGreaterThan(0.8);
    expect(tightOverall.rankingClarityScore!).toBeLessThan(0.25);
    expect(
      tightOverall.uncertaintyFactors.some((u) => u.toLowerCase().includes('close top rankings'))
    ).toBe(true);
    expect(
      tightOverall.uncertaintyFactors.some((u) => u.toLowerCase().includes('narrow spread'))
    ).toBe(true);
  });

  it('applies identical threshold rules consistently across all 10 careers and isolates existing_knowledge completely from confidence', async () => {
    const suitChoices: Record<string, OptionChoiceId> = {
      Q_C01: 'B', Q_C02: 'B', Q_C03: 'B', Q_C04: 'B', Q_C05: 'B', Q_C06: 'B',
      Q_C07: 'B', Q_C08: 'B', Q_C09: 'B', Q_C10: 'B', Q_C11: 'B', Q_C12: 'B',
    };
    const beginnerRun = await completeFullEngineSession((qId) =>
      qId === 'Q_C13' || qId === 'Q_C14' || qId === 'Q_A13' || qId === 'Q_A14'
        ? 'D'
        : suitChoices[qId] ?? 'B'
    );
    const experiencedRun = await completeFullEngineSession((qId) =>
      qId === 'Q_C13' || qId === 'Q_C14' || qId === 'Q_A13' || qId === 'Q_A14'
        ? 'A'
        : suitChoices[qId] ?? 'B'
    );

    expect(beginnerRun.report.overallConfidence).toEqual(experiencedRun.report.overallConfidence);
    expect(beginnerRun.report.allCareerResults.map((c) => c.confidence)).toEqual(
      experiencedRun.report.allCareerResults.map((c) => c.confidence)
    );

    // Every one of the 10 careers is covered by consistent rules and bounds
    expect(beginnerRun.report.allCareerResults).toHaveLength(10);
    const returnedIds = beginnerRun.report.allCareerResults.map((c) => c.careerId).sort();
    expect(returnedIds).toEqual([...CAREER_FAMILY_IDS].sort());
    for (const res of beginnerRun.report.allCareerResults) {
      expect(res.confidence.score).toBeGreaterThanOrEqual(0);
      expect(res.confidence.score).toBeLessThanOrEqual(1);
      expect(['Limited evidence', 'Moderate evidence', 'Broader evidence']).toContain(
        res.confidence.evidenceLabel
      );
      if (res.confidence.consistencyStatus === 'insufficient') {
        expect(res.confidence.consistencyScore).toBeNull();
        expect(res.confidence.score).toBeLessThanOrEqual(
          CONFIDENCE_THRESHOLDS.INSUFFICIENT_CONSISTENCY_SCORE_CAP
        );
      }
    }
  });

  it('distinguishes not observed (0), observed with limited evidence (1-2), and observed with low alignment (>=3) in generated reports', () => {
    const bank = new Map<string, QuestionRecord>();
    const cats = ['interest', 'reasoning', 'motivation', 'aspiration'] as const;

    // 3 questions probing logical_thinking (all selected with rawSignal = 0 -> observed with low alignment)
    for (let i = 0; i < 3; i += 1) {
      bank.set(`Q_LOG_ZERO_${i + 1}`, {
        id: `Q_LOG_ZERO_${i + 1}`,
        stage: 'common',
        orderIndex: i + 1,
        evidenceCategory: cats[i]!,
        prompt: 'Logic vs design',
        targetDimensions: ['logical_thinking', 'design_thinking'],
        targetCareers: ['software-development', 'ui-ux-product-design'],
        options: [
          {
            id: 'A',
            label: 'Design focus',
            dimensionSignals: { design_thinking: 0.9, logical_thinking: 0 },
          },
          { id: 'B', label: 'Logic focus', dimensionSignals: { logical_thinking: 0.9 } },
          { id: 'C', label: 'Mid', dimensionSignals: { design_thinking: 0.5 } },
          { id: 'D', label: 'Alt', dimensionSignals: { logical_thinking: 0.4 } },
        ],
      });
    }

    // 1 question probing analytical_thinking (1 observation -> observed with limited evidence)
    bank.set('Q_ANA_ONE', {
      id: 'Q_ANA_ONE',
      stage: 'common',
      orderIndex: 4,
      evidenceCategory: 'aspiration',
      prompt: 'Single analytical probe',
      targetDimensions: ['analytical_thinking', 'creative_expression'],
      targetCareers: ['data-science-analytics', 'ui-ux-product-design'],
      options: [
        {
          id: 'A',
          label: 'Creative focus',
          dimensionSignals: { creative_expression: 0.8, analytical_thinking: 0 },
        },
        { id: 'B', label: 'Analytical focus', dimensionSignals: { analytical_thinking: 0.8 } },
        { id: 'C', label: 'Mid', dimensionSignals: { creative_expression: 0.4 } },
        { id: 'D', label: 'Alt', dimensionSignals: { analytical_thinking: 0.4 } },
      ],
    });

    const answers: SubmittedAnswer[] = [
      { questionId: 'Q_LOG_ZERO_1', stage: 'common', evidenceCategory: 'interest', selectedOptionId: 'A', answeredAt: '' },
      { questionId: 'Q_LOG_ZERO_2', stage: 'common', evidenceCategory: 'reasoning', selectedOptionId: 'A', answeredAt: '' },
      { questionId: 'Q_LOG_ZERO_3', stage: 'common', evidenceCategory: 'motivation', selectedOptionId: 'A', answeredAt: '' },
      { questionId: 'Q_ANA_ONE', stage: 'common', evidenceCategory: 'aspiration', selectedOptionId: 'A', answeredAt: '' },
    ];

    const scored = answerScorer.scoreAnswers(answers, bank, config.dimensions);
    const careers = careerScorer.scoreCareers(
      scored,
      config.careers,
      config.careerWeights,
      config.dimensions,
      answers
    );
    const overall = confidenceEstimator.estimateOverallConfidence(
      careers.map((c) => c.confidence),
      answers,
      careers
    );
    const report = reportGenerator.generateReport({
      session: {
        sessionId: 'three-way-obs-report',
        status: 'completed',
        createdAt: '2026-12-08T10:00:00.000Z',
        updatedAt: '2026-12-08T10:05:00.000Z',
        askedQuestionIds: answers.map((a) => a.questionId),
        currentQuestionId: null,
        commonAskedCount: 14,
        adaptiveAskedCount: 6,
        answers,
      },
      careersConfig: config.careers,
      answerScoring: scored,
      careerResults: careers,
      overallConfidence: overall,
    });

    const areas = report.areasForFurtherExploration ?? [];
    const notObservedLine = areas.find((a) => a.startsWith('Not observed yet'))!;
    const limitedLine = areas.find((a) => a.startsWith('Observed with limited evidence'))!;
    const lowAlignLine = areas.find((a) => a.startsWith('Observed with low alignment'))!;

    expect(notObservedLine).toBeTruthy();
    expect(limitedLine).toBeTruthy();
    expect(lowAlignLine).toBeTruthy();

    // A: Not observed (0 probes, e.g. Problem-Solving, Technical Curiosity)
    expect(notObservedLine).toContain('Structured Problem-Solving');
    expect(notObservedLine).not.toContain('Logical Thinking');
    expect(notObservedLine).not.toContain('Analytical Thinking');
    expect(notObservedLine.toLowerCase()).not.toContain('rejected');

    // B: Observed with limited evidence (1 probe -> Analytical Thinking, Creative Expression)
    expect(limitedLine).toContain('Analytical Thinking');
    expect(limitedLine).not.toContain('Logical Thinking');
    expect(limitedLine).not.toContain('Structured Problem-Solving');

    // C: Observed with low alignment (3 zero-signal probes -> Logical Thinking)
    expect(lowAlignLine).toContain('Logical Thinking');
    expect(lowAlignLine).not.toContain('Analytical Thinking');
    expect(lowAlignLine.toLowerCase()).toContain('rather than proof of unsuitability');

    // D: Report explicitly identifies provisional recommendations with limited evidence
    const provisionalNoteLine = areas.find((a) =>
      a.startsWith('Provisional recommendations (')
    );
    expect(provisionalNoteLine).toBeTruthy();
    expect(provisionalNoteLine!.toLowerCase()).toContain('not equally well-supported as comparable');
    expect(provisionalNoteLine!.toLowerCase()).toContain('not interpret this score as a confirmed strong or poor fit');
  });

  it('keeps compatibility, evidence coverage, and not_observed status distinct while preserving existing_knowledge isolation and the 14+6=20 flow', async () => {
    const bank = new Map<string, QuestionRecord>();
    const cats = ['interest', 'reasoning', 'motivation', 'aspiration'] as const;

    // Probe design_thinking (positive) and logical_thinking (observed with rawSignal = 0);
    // leave physical_and_spatial completely unobserved in suitability questions,
    // and include an existing_knowledge question that assigns 1.0 to physical_and_spatial.
    for (let i = 0; i < 3; i += 1) {
      bank.set(`Q_SEPARATE_${i + 1}`, {
        id: `Q_SEPARATE_${i + 1}`,
        stage: 'common',
        orderIndex: i + 1,
        evidenceCategory: cats[i]!,
        prompt: 'Design vs logic',
        targetDimensions: ['design_thinking', 'logical_thinking'],
        targetCareers: ['ui-ux-product-design', 'software-development'],
        options: [
          {
            id: 'A',
            label: 'Design focus (0 on logical_thinking)',
            dimensionSignals: { design_thinking: 0.9, logical_thinking: 0 },
          },
          { id: 'B', label: 'Logic focus', dimensionSignals: { logical_thinking: 0.9 } },
          { id: 'C', label: 'Mid', dimensionSignals: { design_thinking: 0.5 } },
          { id: 'D', label: 'Alt', dimensionSignals: { logical_thinking: 0.4 } },
        ],
      });
    }
    bank.set('Q_KNOW_SPATIAL', {
      id: 'Q_KNOW_SPATIAL',
      stage: 'common',
      orderIndex: 4,
      evidenceCategory: 'existing_knowledge',
      prompt: 'Prior hardware familiarity',
      targetDimensions: ['physical_and_spatial'],
      targetCareers: ['robotics-iot'],
      options: [
        { id: 'A', label: 'Prior robotics experience', dimensionSignals: { physical_and_spatial: 1.0 } },
        { id: 'B', label: 'Some', dimensionSignals: { physical_and_spatial: 0.5 } },
        { id: 'C', label: 'Minimal', dimensionSignals: { physical_and_spatial: 0.2 } },
        { id: 'D', label: 'None', dimensionSignals: {} },
      ],
    });

    const suitOnlyAnswers: SubmittedAnswer[] = [
      { questionId: 'Q_SEPARATE_1', stage: 'common', evidenceCategory: 'interest', selectedOptionId: 'A', answeredAt: '' },
      { questionId: 'Q_SEPARATE_2', stage: 'common', evidenceCategory: 'reasoning', selectedOptionId: 'A', answeredAt: '' },
      { questionId: 'Q_SEPARATE_3', stage: 'common', evidenceCategory: 'motivation', selectedOptionId: 'A', answeredAt: '' },
    ];
    const withKnowledgeAnswers: SubmittedAnswer[] = [
      ...suitOnlyAnswers,
      { questionId: 'Q_KNOW_SPATIAL', stage: 'common', evidenceCategory: 'existing_knowledge', selectedOptionId: 'A', answeredAt: '' },
    ];

    const outNoKnow = answerScorer.scoreAnswers(suitOnlyAnswers, bank, config.dimensions);
    const outWithKnow = answerScorer.scoreAnswers(withKnowledgeAnswers, bank, config.dimensions);

    // 1. Unobserved dimension stays explicitly 'not_observed' and distinct from observed zero-alignment
    expect(outWithKnow.observationStatuses.physical_and_spatial).toBe('not_observed');
    expect(outWithKnow.observedQuestionCounts.physical_and_spatial).toBe(0);
    expect(outWithKnow.observationStatuses.logical_thinking).toBe('observed_low_alignment');
    expect(outWithKnow.observedQuestionCounts.logical_thinking).toBe(3);
    expect(outWithKnow.positiveSignalCounts.logical_thinking).toBe(0);

    // 2. existing_knowledge does not alter normalized dimensions, observation counts, compatibility, or evidence coverage
    const careersNoKnow = careerScorer.scoreCareers(
      outNoKnow,
      config.careers,
      config.careerWeights,
      config.dimensions,
      suitOnlyAnswers
    );
    const careersWithKnow = careerScorer.scoreCareers(
      outWithKnow,
      config.careers,
      config.careerWeights,
      config.dimensions,
      withKnowledgeAnswers
    );

    expect(outWithKnow.normalizedDimensions).toEqual(outNoKnow.normalizedDimensions);
    expect(outWithKnow.observedQuestionCounts).toEqual(outNoKnow.observedQuestionCounts);
    expect(careersWithKnow.map((c) => c.compatibilityScore)).toEqual(
      careersNoKnow.map((c) => c.compatibilityScore)
    );
    expect(careersWithKnow.map((c) => c.confidence.evidenceCoverageRatio)).toEqual(
      careersNoKnow.map((c) => c.confidence.evidenceCoverageRatio)
    );

    // 3. Evidence coverage is calculated separately from compatibility:
    //    blockchain-web3 and software-development both include logical_thinking (observed with 0 alignment),
    //    whereas robotics-iot relies heavily on physical_and_spatial (not_observed -> lower coverage).
    const swRes = careersWithKnow.find((c) => c.careerId === 'software-development')!;
    const uxRes = careersWithKnow.find((c) => c.careerId === 'ui-ux-product-design')!;
    const robRes = careersWithKnow.find((c) => c.careerId === 'robotics-iot')!;
    expect(swRes.compatibilityScore).toBeCloseTo(0.11, 4); // preserved formula: 0.11 * 1.0 + 0
    expect(robRes.compatibilityScore).toBe(0);
    expect(swRes.confidence.evidenceCoverageRatio).toBeGreaterThan(robRes.confidence.evidenceCoverageRatio);
    expect(uxRes.confidence.keySignalsObserved).toBe(1);
    expect(uxRes.confidence.keySignalsExpected).toBe(6);

    // 4. All 10 career families remain eligible and normal 14-common + 6-adaptive = 20 flow stays unchanged
    expect(careersWithKnow).toHaveLength(10);
    expect(careersWithKnow.map((c) => c.careerId).sort()).toEqual([...CAREER_FAMILY_IDS].sort());

    const fullRun = await completeFullEngineSession(() => 'B');
    expect(fullRun.askedSequence).toHaveLength(ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT);
    expect(fullRun.askedSequence.slice(0, 14).every((id) => id.startsWith('Q_C'))).toBe(true);
    expect(fullRun.askedSequence.slice(14).every((id) => id.startsWith('Q_A'))).toBe(true);
    expect(new Set(fullRun.askedSequence).size).toBe(20);
    expect(fullRun.report.allCareerResults).toHaveLength(10);

    // Every career in a full well-covered 20-question session with 6/6 observed & measured consistency is 'comparable'
    for (const c of fullRun.report.allCareerResults) {
      expect(c.confidence.keySignalsObserved).toBe(c.confidence.keySignalsExpected);
      expect(c.confidence.consistencyStatus).toBe('measured');
      expect(c.rankingStatus).toBe('comparable');
      expect(c.provisionalReason).toBeUndefined();
    }
  });

  it('classifies comparable vs provisional careers without altering numerical ranking order, career eligibility, or knowledge isolation', () => {
    // Build a custom bank where:
    // - ui-ux-product-design has ONLY 1 of 6 weighted dimensions observed (design_thinking, 3 probes -> missing 5/6 dims => PROVISIONAL),
    //   but its compatibilityScore (0.26 * 0.9 = 0.234) is still higher than ai-ml's!
    // - ai-ml has ALL 6 of 6 weighted dimensions observed >= 3 times with consistent moderate score (0.20 => COMPARABLE),
    //   meaning ui-ux-product-design ranks ABOVE ai-ml numerically despite being provisional!
    // - cybersecurity and blockchain-web3 tie numerically at 0 to verify deterministic careerId ascending tie-breaking.
    const bank = new Map<string, QuestionRecord>();
    const cats = ['interest', 'reasoning', 'motivation', 'aspiration'] as const;

    for (let i = 0; i < 3; i += 1) {
      bank.set(`Q_MIX_${i + 1}`, {
        id: `Q_MIX_${i + 1}`,
        stage: 'common',
        orderIndex: i + 1,
        evidenceCategory: cats[i]!,
        prompt: 'Mixed coverage probe',
        targetDimensions: [
          'design_thinking',
          'technical_curiosity',
          'quantitative_and_pattern',
          'analytical_thinking',
          'problem_solving',
          'creative_expression',
          'logical_thinking',
        ],
        targetCareers: ['ui-ux-product-design', 'ai-ml'],
        options: [
          {
            id: 'A',
            label: 'High design + steady low-mod AI dims',
            dimensionSignals: {
              design_thinking: 0.9,
              technical_curiosity: 0.2,
              quantitative_and_pattern: 0.2,
              analytical_thinking: 0.2,
              problem_solving: 0.2,
              creative_expression: 0.2,
              logical_thinking: 0.2,
            },
          },
          { id: 'B', label: 'AI high', dimensionSignals: { technical_curiosity: 1.0, quantitative_and_pattern: 1.0, analytical_thinking: 1.0, problem_solving: 1.0, creative_expression: 1.0, logical_thinking: 1.0 } },
          { id: 'C', label: 'Design max', dimensionSignals: { design_thinking: 1.0 } },
          { id: 'D', label: 'Zero', dimensionSignals: {} },
        ],
      });
    }

    // Add an existing_knowledge item targeting unobserved physical_and_spatial to verify knowledge isolation
    bank.set('Q_MIX_KNOW', {
      id: 'Q_MIX_KNOW',
      stage: 'common',
      orderIndex: 4,
      evidenceCategory: 'existing_knowledge',
      prompt: 'Prior hardware experience',
      targetDimensions: ['physical_and_spatial'],
      targetCareers: ['robotics-iot'],
      options: [
        { id: 'A', label: 'Experienced', dimensionSignals: { physical_and_spatial: 1.0 } },
        { id: 'B', label: 'Some', dimensionSignals: { physical_and_spatial: 0.5 } },
        { id: 'C', label: 'Minimal', dimensionSignals: { physical_and_spatial: 0.2 } },
        { id: 'D', label: 'None', dimensionSignals: {} },
      ],
    });

    const suitAnswers: SubmittedAnswer[] = [
      { questionId: 'Q_MIX_1', stage: 'common', evidenceCategory: 'interest', selectedOptionId: 'A', answeredAt: '' },
      { questionId: 'Q_MIX_2', stage: 'common', evidenceCategory: 'reasoning', selectedOptionId: 'A', answeredAt: '' },
      { questionId: 'Q_MIX_3', stage: 'common', evidenceCategory: 'motivation', selectedOptionId: 'A', answeredAt: '' },
    ];
    const withKnowAnswers: SubmittedAnswer[] = [
      ...suitAnswers,
      { questionId: 'Q_MIX_KNOW', stage: 'common', evidenceCategory: 'existing_knowledge', selectedOptionId: 'A', answeredAt: '' },
    ];

    const outNoKnow = answerScorer.scoreAnswers(suitAnswers, bank, config.dimensions);
    const outWithKnow = answerScorer.scoreAnswers(withKnowAnswers, bank, config.dimensions);

    const careersNoKnow = careerScorer.scoreCareers(
      outNoKnow,
      config.careers,
      config.careerWeights,
      config.dimensions,
      suitAnswers
    );
    const careersWithKnow = careerScorer.scoreCareers(
      outWithKnow,
      config.careers,
      config.careerWeights,
      config.dimensions,
      withKnowAnswers
    );

    // 1. All 10 careers remain eligible
    expect(careersWithKnow).toHaveLength(10);
    expect(careersWithKnow.map((c) => c.careerId).sort()).toEqual([...CAREER_FAMILY_IDS].sort());

    // 2. Knowledge isolation: existing_knowledge does not affect scores, ranks, or provisional status
    expect(careersWithKnow.map((c) => c.compatibilityScore)).toEqual(
      careersNoKnow.map((c) => c.compatibilityScore)
    );
    expect(careersWithKnow.map((c) => c.rankingStatus)).toEqual(
      careersNoKnow.map((c) => c.rankingStatus)
    );
    expect(careersWithKnow.map((c) => c.provisionalReason)).toEqual(
      careersNoKnow.map((c) => c.provisionalReason)
    );

    // 3. Comparable vs Provisional classification
    const aiRes = careersWithKnow.find((c) => c.careerId === 'ai-ml')!;
    const uxRes = careersWithKnow.find((c) => c.careerId === 'ui-ux-product-design')!;
    const cyberRes = careersWithKnow.find((c) => c.careerId === 'cybersecurity')!;
    const blockRes = careersWithKnow.find((c) => c.careerId === 'blockchain-web3')!;

    expect(aiRes.confidence.keySignalsObserved).toBe(6);
    expect(aiRes.confidence.keySignalsExpected).toBe(6);
    expect(aiRes.confidence.consistencyStatus).toBe('measured');
    expect(aiRes.rankingStatus).toBe('comparable');
    expect(aiRes.provisionalReason).toBeUndefined();

    // ui-ux-product-design observed 2/6 weighted dims (design_thinking, creative_expression) -> provisional!
    expect(uxRes.confidence.keySignalsObserved).toBeLessThan(uxRes.confidence.keySignalsExpected);
    expect(uxRes.rankingStatus).toBe('provisional');
    expect(uxRes.provisionalReason).toBeTruthy();
    expect(uxRes.plainLanguageExplanation.toLowerCase()).toContain('provisional ranking');
    expect(uxRes.plainLanguageExplanation.toLowerCase()).toContain('not as well-supported as comparable');

    // cybersecurity & blockchain-web3 have missing weighted signals -> provisional, and tie at compatibilityScore = 0.018 vs 0.06
    expect(cyberRes.rankingStatus).toBe('provisional');
    expect(blockRes.rankingStatus).toBe('provisional');

    // 4. Numerical ranking order strictly preserved (provisional ui-ux-product-design outranks comparable ai-ml because 0.278 > 0.20)
    expect(uxRes.compatibilityScore).toBeGreaterThan(aiRes.compatibilityScore);
    expect(uxRes.rank).toBeLessThan(aiRes.rank);
    for (let i = 1; i < careersWithKnow.length; i += 1) {
      const prev = careersWithKnow[i - 1]!;
      const curr = careersWithKnow[i]!;
      if (Math.abs(prev.compatibilityScore - curr.compatibilityScore) <= 1e-9) {
        expect(prev.careerId.localeCompare(curr.careerId)).toBeLessThan(0);
      } else {
        expect(prev.compatibilityScore).toBeGreaterThan(curr.compatibilityScore);
      }
      expect(prev.rank).toBe(i);
    }

    // 5. Report clearly identifies provisional careers and warns against treating them as comparable or confirmed
    const overall = confidenceEstimator.estimateOverallConfidence(
      careersWithKnow.map((c) => c.confidence),
      withKnowAnswers,
      careersWithKnow
    );
    const report = reportGenerator.generateReport({
      session: {
        sessionId: 'provisional-vs-comparable-report',
        status: 'completed',
        createdAt: '2026-12-08T10:00:00.000Z',
        updatedAt: '2026-12-08T10:05:00.000Z',
        askedQuestionIds: withKnowAnswers.map((a) => a.questionId),
        currentQuestionId: null,
        commonAskedCount: 14,
        adaptiveAskedCount: 6,
        answers: withKnowAnswers,
      },
      careersConfig: config.careers,
      answerScoring: outWithKnow,
      careerResults: careersWithKnow,
      overallConfidence: overall,
    });

    const areas = report.areasForFurtherExploration ?? [];
    const topProvLine = areas.find((a) => a.startsWith('Provisional recommendations ('))!;
    const otherProvLine = areas.find((a) => a.startsWith('Other provisional career rankings ('))!;
    expect(topProvLine).toBeTruthy();
    expect(otherProvLine).toBeTruthy();
    expect(topProvLine).toContain(uxRes.careerName);
    expect(topProvLine).not.toContain(aiRes.careerName);
    expect(topProvLine.toLowerCase()).toContain('not equally well-supported as comparable');
    expect(topProvLine.toLowerCase()).toContain('confirmed strong or poor fit');
    expect(otherProvLine).toContain(cyberRes.careerName);
    expect(otherProvLine.toLowerCase()).toContain('not equally well-supported as comparable');
  });
});
