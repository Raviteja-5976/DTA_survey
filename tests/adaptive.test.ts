import { describe, expect, it } from 'vitest';
import {
  CAREER_FAMILY_IDS,
  createAssessmentEngine,
  DeterministicAdaptiveSelector,
  DeterministicDecisionTree,
  DIMENSION_IDS,
  loadStage1Config,
  type AssessmentSession,
  type NormalizedDimensionScores,
  type OptionChoiceId,
  type QuestionRecord,
  type SubmittedAnswer,
} from '../src/index.ts';

function buildZeroDimensions(): NormalizedDimensionScores {
  const scores = {} as NormalizedDimensionScores;
  for (const dimId of DIMENSION_IDS) {
    scores[dimId] = 0;
  }
  return scores;
}

function makeCommonAnswers(
  questionsById: Map<string, QuestionRecord>,
  optionByQuestion: Record<string, OptionChoiceId>,
  fallback: OptionChoiceId = 'A'
): SubmittedAnswer[] {
  const answers: SubmittedAnswer[] = [];
  for (let i = 1; i <= 14; i += 1) {
    const qId = `Q_C${String(i).padStart(2, '0')}`;
    const q = questionsById.get(qId)!;
    answers.push({
      questionId: q.id,
      stage: 'common',
      evidenceCategory: q.evidenceCategory,
      selectedOptionId: optionByQuestion[qId] ?? fallback,
      answeredAt: '2026-12-08T10:00:00.000Z',
    });
  }
  return answers;
}

function makeSessionFromAnswers(answers: SubmittedAnswer[]): AssessmentSession {
  return {
    sessionId: 'sess_test',
    status: 'in_progress',
    createdAt: '2026-12-08T10:00:00.000Z',
    updatedAt: '2026-12-08T10:00:00.000Z',
    askedQuestionIds: answers.map((a) => a.questionId),
    currentQuestionId: null,
    commonAskedCount: answers.filter((a) => a.stage === 'common').length,
    adaptiveAskedCount: answers.filter((a) => a.stage === 'adaptive').length,
    answers,
  };
}

describe('Stage 2B Decision Tree & Adaptive Question Selection', () => {
  const config = loadStage1Config();
  const questionsById = new Map(config.questions.questions.map((q) => [q.id, q]));
  const commonQuestions = config.questions.questions.filter((q) => q.stage === 'common');
  const adaptiveBank = config.questions.questions.filter((q) => q.stage === 'adaptive');
  const adaptiveIdsSet = new Set(adaptiveBank.map((q) => q.id));

  const decisionTree = new DeterministicDecisionTree();
  const adaptiveSelector = new DeterministicAdaptiveSelector();

  it('requires all 14 common questions in deterministic order without skipping', () => {
    const session = makeSessionFromAnswers([]);
    const selectedOrder: string[] = [];

    for (let i = 0; i < 14; i += 1) {
      const next = decisionTree.getNextCommonQuestion(commonQuestions, {
        session,
        tentativeDimensionScores: buildZeroDimensions(),
        tentativeTopCareers: [],
      });
      expect(next).not.toBeNull();
      selectedOrder.push(next!.id);
      session.askedQuestionIds.push(next!.id);
      session.answers.push({
        questionId: next!.id,
        stage: 'common',
        evidenceCategory: next!.evidenceCategory,
        selectedOptionId: 'B',
        answeredAt: '2026-12-08T10:00:00.000Z',
      });
    }

    expect(selectedOrder).toEqual([
      'Q_C01', 'Q_C02', 'Q_C03', 'Q_C04', 'Q_C05', 'Q_C06', 'Q_C07',
      'Q_C08', 'Q_C09', 'Q_C10', 'Q_C11', 'Q_C12', 'Q_C13', 'Q_C14',
    ]);
    expect(
      decisionTree.getNextCommonQuestion(commonQuestions, {
        session,
        tentativeDimensionScores: buildZeroDimensions(),
        tentativeTopCareers: [],
      })
    ).toBeNull();
  });

  it('blocks adaptive selection before all 14 common questions are answered', () => {
    const partialAnswers = makeCommonAnswers(questionsById, {}).slice(0, 13);
    const session = makeSessionFromAnswers(partialAnswers);

    expect(() =>
      adaptiveSelector.selectAdaptiveBatch({
        session,
        adaptiveBank,
        tentativeDimensionScores: buildZeroDimensions(),
      })
    ).toThrow(/ADAPTIVE_PRECONDITION_FAILED/);

    expect(() =>
      adaptiveSelector.selectNextAdaptiveQuestion({
        session,
        adaptiveBank,
        tentativeDimensionScores: buildZeroDimensions(),
      })
    ).toThrow(/ADAPTIVE_PRECONDITION_FAILED/);
  });

  it('selects exactly 6 unique questions from the 16-item adaptive bank with explanations', () => {
    const answers = makeCommonAnswers(questionsById, {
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
      Q_C13: 'D',
      Q_C14: 'D',
    });
    const session = makeSessionFromAnswers(answers);
    const analysis = decisionTree.analyzeCommonEvidence(answers, questionsById);

    const batch = adaptiveSelector.selectAdaptiveBatch({
      session,
      adaptiveBank,
      tentativeDimensionScores: analysis.tentativeDimensionSignals,
      evidenceAnalysis: analysis,
      questionsById,
    });

    expect(batch.selectedDecisions).toHaveLength(6);
    expect(batch.explanations).toHaveLength(6);

    const selectedIds = batch.selectedDecisions.map((d) => d.selectedQuestion.id);
    expect(new Set(selectedIds).size).toBe(6);
    for (const id of selectedIds) {
      expect(adaptiveIdsSet.has(id)).toBe(true);
    }

    for (const exp of batch.explanations) {
      expect(exp.evidenceGapsAddressed.length).toBeGreaterThanOrEqual(1);
      expect(exp.clarifiedDimensions.length).toBeGreaterThanOrEqual(1);
      expect(exp.selectionReason.length).toBeGreaterThan(20);
    }
  });

  it('is 100% deterministic: identical answers always yield identical adaptive selections', async () => {
    const pattern: Record<string, OptionChoiceId> = {
      Q_C01: 'C',
      Q_C02: 'A',
      Q_C03: 'B',
      Q_C04: 'B',
      Q_C05: 'B',
      Q_C06: 'A',
      Q_C07: 'B',
      Q_C08: 'C',
      Q_C09: 'D',
      Q_C10: 'D',
      Q_C11: 'D',
      Q_C12: 'A',
      Q_C13: 'D',
      Q_C14: 'D',
    };

    const runOnce = async () => {
      const engine = createAssessmentEngine();
      const start = await engine.startAssessment();
      if (!start.ok) throw new Error('start failed');

      let q = start.data.firstQuestion;
      const adaptiveOrder: string[] = [];

      for (let i = 0; i < 20; i += 1) {
        if (q.stage === 'adaptive') {
          adaptiveOrder.push(q.questionId);
        }
        const choice = q.stage === 'common' ? pattern[q.questionId]! : 'B';
        const res = await engine.submitAnswer({
          sessionId: start.data.sessionId,
          questionId: q.questionId,
          selectedOptionId: choice,
        });
        if (!res.ok) throw new Error('submit failed');
        if (res.data.nextQuestion) q = res.data.nextQuestion;
      }
      return adaptiveOrder;
    };

    const firstRun = await runOnce();
    const secondRun = await runOnce();
    expect(firstRun).toHaveLength(6);
    expect(firstRun).toEqual(secondRun);
  });

  it('produces different adaptive selections for meaningfully different common answer profiles', () => {
    const creativeUxProfile = makeCommonAnswers(questionsById, {
      Q_C01: 'A', Q_C02: 'C', Q_C03: 'A', Q_C04: 'B', Q_C05: 'A', Q_C06: 'C', Q_C07: 'C',
      Q_C08: 'B', Q_C09: 'A', Q_C10: 'B', Q_C11: 'B', Q_C12: 'B', Q_C13: 'D', Q_C14: 'D',
    });

    const securityInfraProfile = makeCommonAnswers(questionsById, {
      Q_C01: 'D', Q_C02: 'B', Q_C03: 'D', Q_C04: 'A', Q_C05: 'C', Q_C06: 'B', Q_C07: 'A',
      Q_C08: 'D', Q_C09: 'B', Q_C10: 'A', Q_C11: 'C', Q_C12: 'C', Q_C13: 'C', Q_C14: 'B',
    });

    const analysisA = decisionTree.analyzeCommonEvidence(creativeUxProfile, questionsById);
    const analysisB = decisionTree.analyzeCommonEvidence(securityInfraProfile, questionsById);

    const batchA = adaptiveSelector.selectAdaptiveBatch({
      session: makeSessionFromAnswers(creativeUxProfile),
      adaptiveBank,
      tentativeDimensionScores: analysisA.tentativeDimensionSignals,
      evidenceAnalysis: analysisA,
      questionsById,
    });

    const batchB = adaptiveSelector.selectAdaptiveBatch({
      session: makeSessionFromAnswers(securityInfraProfile),
      adaptiveBank,
      tentativeDimensionScores: analysisB.tentativeDimensionSignals,
      evidenceAnalysis: analysisB,
      questionsById,
    });

    const idsA = batchA.selectedDecisions.map((d) => d.selectedQuestion.id);
    const idsB = batchB.selectedDecisions.map((d) => d.selectedQuestion.id);

    expect(idsA).not.toEqual(idsB);
  });

  it('prioritizes under-explored dimensions and missing evidence categories', () => {
    const baseAnswers = makeCommonAnswers(questionsById, {}, 'A');
    const baseSession = makeSessionFromAnswers(baseAnswers);
    const baseAnalysis = decisionTree.analyzeCommonEvidence(baseAnswers, questionsById);

    // Simulate missing 'existing_knowledge' (0 count) and severely under-explored 'physical_and_spatial'
    const customAnalysis = {
      ...baseAnalysis,
      evidenceCounts: {
        ...baseAnalysis.evidenceCounts,
        existing_knowledge: 0,
      },
      underExploredEvidenceCategories: ['existing_knowledge' as const],
      dimensionObservationCounts: {
        ...baseAnalysis.dimensionObservationCounts,
        physical_and_spatial: 0,
      },
      underExploredDimensions: ['physical_and_spatial' as const],
    };

    const batch = adaptiveSelector.selectAdaptiveBatch({
      session: baseSession,
      adaptiveBank,
      tentativeDimensionScores: customAnalysis.tentativeDimensionSignals,
      evidenceAnalysis: customAnalysis,
      questionsById,
    });

    const pickedCategories = new Set(batch.selectedDecisions.map((d) => d.selectedQuestion.evidenceCategory));
    const clarifiedDims = new Set(
      batch.selectedDecisions.flatMap((d) => d.targetedDimensions)
    );

    expect(pickedCategories.has('existing_knowledge')).toBe(true);
    expect(clarifiedDims.has('physical_and_spatial')).toBe(true);
  });

  it('keeps all 10 career families eligible and ensures existing_knowledge does not penalize beginners', () => {
    const zeroKnowledgeAnswers = makeCommonAnswers(questionsById, {
      Q_C01: 'B', Q_C02: 'D', Q_C03: 'C', Q_C04: 'D', Q_C05: 'D', Q_C06: 'D', Q_C07: 'D',
      Q_C08: 'B', Q_C09: 'C', Q_C10: 'C', Q_C11: 'A', Q_C12: 'D', Q_C13: 'D', Q_C14: 'D',
    });

    const experiencedAnswers = makeCommonAnswers(questionsById, {
      Q_C01: 'B', Q_C02: 'D', Q_C03: 'C', Q_C04: 'D', Q_C05: 'D', Q_C06: 'D', Q_C07: 'D',
      Q_C08: 'B', Q_C09: 'C', Q_C10: 'C', Q_C11: 'A', Q_C12: 'D', Q_C13: 'C', Q_C14: 'A',
    });

    const beginnerAnalysis = decisionTree.analyzeCommonEvidence(zeroKnowledgeAnswers, questionsById);
    const experiencedAnalysis = decisionTree.analyzeCommonEvidence(experiencedAnswers, questionsById);

    // All 10 careers remain eligible regardless of prior knowledge
    expect(beginnerAnalysis.eligibleCareers).toEqual(CAREER_FAMILY_IDS);
    expect(experiencedAnalysis.eligibleCareers).toEqual(CAREER_FAMILY_IDS);

    // Existing knowledge never alters suitability dimension signals or exploratory career affinities
    expect(beginnerAnalysis.tentativeDimensionSignals).toEqual(
      experiencedAnalysis.tentativeDimensionSignals
    );
    expect(beginnerAnalysis.exploratoryCareerAffinities).toEqual(
      experiencedAnalysis.exploratoryCareerAffinities
    );
    expect(beginnerAnalysis.knowledgeBaselineTags).toEqual([
      'know_fresh_beginner',
      'know_zero_tinkering',
    ]);
  });

  it('counts three zero-signal suitability answers as three observations and keeps positive affinity counts separate', () => {
    const customBank = new Map<string, QuestionRecord>();
    const categories = ['interest', 'reasoning', 'motivation'] as const;

    for (let i = 0; i < 3; i += 1) {
      customBank.set(`Q_C_ZERO_${i + 1}`, {
        id: `Q_C_ZERO_${i + 1}`,
        stage: 'common',
        orderIndex: i + 1,
        evidenceCategory: categories[i]!,
        prompt: 'Compare risk vs visual design',
        targetDimensions: ['security_and_risk_mindset', 'design_thinking'],
        targetCareers: ['cybersecurity', 'ui-ux-product-design'],
        options: [
          {
            id: 'A',
            label: 'Design choice (0 signal on security_and_risk_mindset)',
            dimensionSignals: { design_thinking: 0.9, security_and_risk_mindset: 0 },
            careerAffinityHints: { 'ui-ux-product-design': 0.8 },
          },
          {
            id: 'B',
            label: 'Security choice',
            dimensionSignals: { security_and_risk_mindset: 0.9 },
            careerAffinityHints: { cybersecurity: 0.8 },
          },
          { id: 'C', label: 'Mid', dimensionSignals: { design_thinking: 0.5 } },
          { id: 'D', label: 'Alt', dimensionSignals: { security_and_risk_mindset: 0.5 } },
        ],
      });
    }

    // Add an existing_knowledge item whose options carry dimensionSignals to verify strict exclusion
    customBank.set('Q_C_KNOW', {
      id: 'Q_C_KNOW',
      stage: 'common',
      orderIndex: 4,
      evidenceCategory: 'existing_knowledge',
      prompt: 'Prior exposure',
      targetDimensions: ['physical_and_spatial'],
      targetCareers: ['robotics-iot'],
      options: [
        {
          id: 'A',
          label: 'Prior robotics familiarity',
          dimensionSignals: { physical_and_spatial: 0.95 },
          careerAffinityHints: { 'robotics-iot': 1.0 },
        },
        { id: 'B', label: 'Some', dimensionSignals: { physical_and_spatial: 0.5 } },
        { id: 'C', label: 'Minimal', dimensionSignals: { physical_and_spatial: 0.2 } },
        { id: 'D', label: 'None', dimensionSignals: {} },
      ],
    });

    const answers: SubmittedAnswer[] = [
      { questionId: 'Q_C_ZERO_1', stage: 'common', evidenceCategory: 'interest', selectedOptionId: 'A', answeredAt: '' },
      { questionId: 'Q_C_ZERO_2', stage: 'common', evidenceCategory: 'reasoning', selectedOptionId: 'A', answeredAt: '' },
      { questionId: 'Q_C_ZERO_3', stage: 'common', evidenceCategory: 'motivation', selectedOptionId: 'A', answeredAt: '' },
      { questionId: 'Q_C_KNOW', stage: 'common', evidenceCategory: 'existing_knowledge', selectedOptionId: 'A', answeredAt: '' },
    ];

    const analysis = decisionTree.analyzeCommonEvidence(answers, customBank);

    // Three rawSignal=0 answers on security_and_risk_mindset count as 3 observations
    expect(analysis.dimensionObservationCounts.security_and_risk_mindset).toBe(3);
    expect(analysis.dimensionObservationCounts.design_thinking).toBe(3);
    expect(analysis.tentativeDimensionSignals.security_and_risk_mindset).toBe(0);
    expect(analysis.underExploredDimensions).not.toContain('security_and_risk_mindset');

    // Positive suitability signal counts & exploratory career affinities remain separate from observations
    expect(analysis.positiveDimensionSignalCounts?.security_and_risk_mindset).toBe(0);
    expect(analysis.positiveDimensionSignalCounts?.design_thinking).toBe(3);
    expect(analysis.exploratoryCareerAffinities.cybersecurity).toBe(0);
    expect(analysis.exploratoryCareerAffinities['ui-ux-product-design']).toBeCloseTo(2.4, 4);

    // existing_knowledge remains strictly excluded from suitability counts & affinities
    expect(analysis.dimensionObservationCounts.physical_and_spatial).toBe(0);
    expect(analysis.positiveDimensionSignalCounts?.physical_and_spatial).toBe(0);
    expect(analysis.tentativeDimensionSignals.physical_and_spatial).toBe(0);
    expect(analysis.exploratoryCareerAffinities['robotics-iot']).toBe(0);
    expect(analysis.eligibleCareers).toEqual(CAREER_FAMILY_IDS);
  });

  it('does not repeatedly prioritize an already-observed zero-signal dimension over truly unobserved dimensions while preserving deterministic 6-question selection', () => {
    // Build a synthetic 14-common bank where:
    // - security_and_risk_mindset is observed 4 times with rawSignal = 0 (score = 0)
    // - physical_and_spatial is NEVER observed (0 observations, score = 0)
    const controlledBank = new Map<string, QuestionRecord>();
    const commonAnswers: SubmittedAnswer[] = [];
    const suitCats = ['interest', 'reasoning', 'motivation', 'aspiration'] as const;

    for (let i = 1; i <= 14; i += 1) {
      const qId = `Q_C${String(i).padStart(2, '0')}`;
      const isKnowledge = i >= 13;
      const evCat = isKnowledge ? 'existing_knowledge' : suitCats[(i - 1) % 4]!;
      const probesSecurity = !isKnowledge && i <= 4;

      const q: QuestionRecord = {
        id: qId,
        stage: 'common',
        orderIndex: i,
        evidenceCategory: evCat,
        prompt: `Controlled common ${i}`,
        targetDimensions: isKnowledge
          ? ['physical_and_spatial']
          : probesSecurity
            ? ['security_and_risk_mindset', 'design_thinking']
            : ['design_thinking', 'creative_expression'],
        targetCareers: isKnowledge ? ['robotics-iot'] : ['ui-ux-product-design'],
        options: [
          {
            id: 'A',
            label: 'Option A',
            dimensionSignals: isKnowledge
              ? { physical_and_spatial: 1.0 }
              : probesSecurity
                ? { design_thinking: 0.85, security_and_risk_mindset: 0 }
                : { design_thinking: 0.85, creative_expression: 0.8 },
            careerAffinityHints: isKnowledge ? { 'robotics-iot': 1.0 } : { 'ui-ux-product-design': 0.5 },
          },
          {
            id: 'B',
            label: 'Option B',
            dimensionSignals: probesSecurity ? { security_and_risk_mindset: 0.9 } : { creative_expression: 0.5 },
          },
          { id: 'C', label: 'Option C', dimensionSignals: { design_thinking: 0.4 } },
          { id: 'D', label: 'Option D', dimensionSignals: {} },
        ],
      };

      controlledBank.set(qId, q);
      commonAnswers.push({
        questionId: qId,
        stage: 'common',
        evidenceCategory: evCat,
        selectedOptionId: 'A',
        answeredAt: '',
      });
    }

    // Controlled 16-item adaptive bank:
    // Q_A01 targets already-observed zero-signal security_and_risk_mindset
    // Q_A02 targets genuinely unobserved physical_and_spatial (otherwise identical category/pairs)
    // Q_A03..Q_A16 provide remaining candidates across dimensions
    const controlledAdaptive: QuestionRecord[] = [
      {
        id: 'Q_A01',
        stage: 'adaptive',
        evidenceCategory: 'interest',
        prompt: 'Already observed zero-signal dimension',
        targetDimensions: ['security_and_risk_mindset'],
        targetCareers: ['cybersecurity', 'blockchain-web3'],
        adaptiveMetadata: {
          clarifiesDimensions: ['security_and_risk_mindset'],
          clarifiesEvidenceCategories: ['interest'],
          distinguishesCareerPairs: [],
          clarificationFocus: 'Security check',
        },
        options: [
          { id: 'A', label: 'A', dimensionSignals: { security_and_risk_mindset: 0.9 } },
          { id: 'B', label: 'B', dimensionSignals: { security_and_risk_mindset: 0.6 } },
          { id: 'C', label: 'C', dimensionSignals: { security_and_risk_mindset: 0.3 } },
          { id: 'D', label: 'D', dimensionSignals: { security_and_risk_mindset: 0 } },
        ],
      },
      {
        id: 'Q_A02',
        stage: 'adaptive',
        evidenceCategory: 'interest',
        prompt: 'Unobserved spatial dimension',
        targetDimensions: ['physical_and_spatial'],
        targetCareers: ['robotics-iot', 'mobile-game-development'],
        adaptiveMetadata: {
          clarifiesDimensions: ['physical_and_spatial'],
          clarifiesEvidenceCategories: ['interest'],
          distinguishesCareerPairs: [],
          clarificationFocus: 'Spatial check',
        },
        options: [
          { id: 'A', label: 'A', dimensionSignals: { physical_and_spatial: 0.9 } },
          { id: 'B', label: 'B', dimensionSignals: { physical_and_spatial: 0.6 } },
          { id: 'C', label: 'C', dimensionSignals: { physical_and_spatial: 0.3 } },
          { id: 'D', label: 'D', dimensionSignals: { physical_and_spatial: 0 } },
        ],
      },
      ...adaptiveBank.slice(2).map((q, idx) => ({
        ...q,
        id: `Q_A${String(idx + 3).padStart(2, '0')}`,
      })),
    ];

    const analysis = decisionTree.analyzeCommonEvidence(commonAnswers, controlledBank);
    expect(analysis.dimensionObservationCounts.security_and_risk_mindset).toBe(4);
    expect(analysis.dimensionObservationCounts.physical_and_spatial).toBe(0);
    expect(analysis.underExploredDimensions).not.toContain('security_and_risk_mindset');
    expect(analysis.underExploredDimensions).toContain('physical_and_spatial');

    const session = makeSessionFromAnswers(commonAnswers);

    // 1. With DecisionTree evidenceAnalysis
    const batchWithAnalysis = adaptiveSelector.selectAdaptiveBatch({
      session,
      adaptiveBank: controlledAdaptive,
      tentativeDimensionScores: analysis.tentativeDimensionSignals,
      evidenceAnalysis: analysis,
      questionsById: controlledBank,
    });

    // 2. With fallback evidenceAnalysis (questionsById provided, evidenceAnalysis omitted)
    const batchFallback = adaptiveSelector.selectAdaptiveBatch({
      session,
      adaptiveBank: controlledAdaptive,
      tentativeDimensionScores: analysis.tentativeDimensionSignals,
      questionsById: controlledBank,
    });

    // Repeat fallback run for determinism check
    const batchFallbackRepeat = adaptiveSelector.selectAdaptiveBatch({
      session,
      adaptiveBank: controlledAdaptive,
      tentativeDimensionScores: analysis.tentativeDimensionSignals,
      questionsById: controlledBank,
    });

    for (const batch of [batchWithAnalysis, batchFallback]) {
      expect(batch.selectedDecisions).toHaveLength(6);
      const ids = batch.selectedDecisions.map((d) => d.selectedQuestion.id);
      expect(new Set(ids).size).toBe(6);

      // Truly unobserved Q_A02 (physical_and_spatial) must be picked ahead of already-observed Q_A01
      const q2Decision = batch.selectedDecisions.find((d) => d.selectedQuestion.id === 'Q_A02');
      expect(q2Decision).toBeDefined();
      const q1Decision = batch.selectedDecisions.find((d) => d.selectedQuestion.id === 'Q_A01');
      if (q1Decision) {
        expect(q2Decision!.priorityScore).toBeGreaterThan(q1Decision.priorityScore);
      }
    }

    expect(batchFallback.selectedDecisions.map((d) => d.selectedQuestion.id)).toEqual(
      batchFallbackRepeat.selectedDecisions.map((d) => d.selectedQuestion.id)
    );
  });
});
