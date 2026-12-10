import { describe, expect, it } from 'vitest';
import {
  CAREER_FAMILY_IDS,
  createAssessmentEngine,
  DeterministicAnswerScorer,
  DIMENSION_IDS,
  EVIDENCE_CATEGORY_IDS,
  EvidenceConfidenceEstimator,
  loadStage1Config,
  WeightedCareerScorer,
  type AssessmentReport,
  type OptionChoiceId,
  type QuestionRecord,
  type SubmittedAnswer,
} from '../src/index.ts';

async function runFullProfileAssessment(
  choiceSelector: (questionId: string, stepIndex: number) => OptionChoiceId
): Promise<AssessmentReport> {
  const engine = createAssessmentEngine();
  const start = await engine.startAssessment();
  if (!start.ok) throw new Error('startAssessment failed');

  const sessionId = start.data.sessionId;
  let currentQuestion = start.data.firstQuestion;

  for (let step = 0; step < 20; step += 1) {
    const choice = choiceSelector(currentQuestion.questionId, step);
    const submit = await engine.submitAnswer({
      sessionId,
      questionId: currentQuestion.questionId,
      selectedOptionId: choice,
    });
    if (!submit.ok) throw new Error(`submitAnswer failed at ${currentQuestion.questionId}`);
    if (submit.data.nextQuestion) {
      currentQuestion = submit.data.nextQuestion;
    }
  }

  const complete = await engine.completeAssessment({ sessionId });
  if (!complete.ok) throw new Error(`completeAssessment failed: ${complete.error.message}`);
  return complete.data.report;
}

describe('Stage 3 Scoring, Normalization, Confidence & Report Generation', () => {
  const config = loadStage1Config();
  const questionsById = new Map<string, QuestionRecord>(
    config.questions.questions.map((q) => [q.id, q])
  );
  const answerScorer = new DeterministicAnswerScorer();
  const confidenceEstimator = new EvidenceConfidenceEstimator();
  const careerScorer = new WeightedCareerScorer(confidenceEstimator);

  it('scores answers into [0, 1] normalized dimensions with full traceability and no duplicate counting', () => {
    const sampleAnswers: SubmittedAnswer[] = [
      {
        questionId: 'Q_C01',
        stage: 'common',
        evidenceCategory: 'interest',
        selectedOptionId: 'A',
        answeredAt: '2026-12-08T10:00:00.000Z',
      },
      {
        questionId: 'Q_C02',
        stage: 'common',
        evidenceCategory: 'interest',
        selectedOptionId: 'C',
        answeredAt: '2026-12-08T10:00:01.000Z',
      },
      // Duplicate question ID should be ignored defensively rather than double-counted
      {
        questionId: 'Q_C01',
        stage: 'common',
        evidenceCategory: 'interest',
        selectedOptionId: 'A',
        answeredAt: '2026-12-08T10:00:02.000Z',
      },
    ];

    const output = answerScorer.scoreAnswers(sampleAnswers, questionsById, config.dimensions);

    expect(output.traceEntries).toHaveLength(2);
    expect(output.dimensionDetails).toHaveLength(DIMENSION_IDS.length);
    expect(output.evidenceSummaries).toHaveLength(EVIDENCE_CATEGORY_IDS.length);

    for (const dimId of DIMENSION_IDS) {
      const score = output.normalizedDimensions[dimId];
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1);
      expect(Number.isFinite(score)).toBe(true);
    }

    // Q_C01 (A) + Q_C02 (C): creative_expression had max 0.75 + 0.90 = 1.65, earned 1.65 -> 1.0
    expect(output.normalizedDimensions.creative_expression).toBe(1);
    const interestSummary = output.evidenceSummaries.find((s) => s.categoryId === 'interest');
    expect(interestSummary?.questionsAnswered).toBe(2);
  });

  it('handles missing or empty evidence safely without NaN or Infinity', () => {
    const output = answerScorer.scoreAnswers([], questionsById, config.dimensions);

    for (const dimId of DIMENSION_IDS) {
      expect(output.normalizedDimensions[dimId]).toBe(0);
    }

    const careers = careerScorer.scoreCareers(
      output,
      config.careers,
      config.careerWeights,
      config.dimensions,
      []
    );
    expect(careers).toHaveLength(10);
    for (const c of careers) {
      expect(c.compatibilityScore).toBe(0);
      expect(c.compatibilityPercentage).toBe(0);
      expect(c.confidence.level).toBe('low');
      expect(c.confidence.score).toBe(0);
    }
    // Deterministic tie-breaking by careerId ascending when all scores equal 0
    expect(careers.map((c) => c.careerId)).toEqual([...CAREER_FAMILY_IDS].sort());
  });

  it('guarantees beginner fairness: existing_knowledge answers never alter career compatibility or rankings', () => {
    const suitabilityChoices: Record<string, OptionChoiceId> = {
      Q_C01: 'B',
      Q_C02: 'D',
      Q_C03: 'C',
      Q_C04: 'D',
      Q_C05: 'D',
      Q_C06: 'D',
      Q_C07: 'D',
      Q_C08: 'B',
      Q_C09: 'C',
      Q_C10: 'C',
      Q_C11: 'A',
      Q_C12: 'D',
    };

    const buildAnswers = (k13: OptionChoiceId, k14: OptionChoiceId): SubmittedAnswer[] => {
      const list: SubmittedAnswer[] = [];
      for (let i = 1; i <= 12; i += 1) {
        const qId = `Q_C${String(i).padStart(2, '0')}`;
        const q = questionsById.get(qId)!;
        list.push({
          questionId: qId,
          stage: 'common',
          evidenceCategory: q.evidenceCategory,
          selectedOptionId: suitabilityChoices[qId]!,
          answeredAt: '2026-12-08T10:00:00.000Z',
        });
      }
      list.push(
        {
          questionId: 'Q_C13',
          stage: 'common',
          evidenceCategory: 'existing_knowledge',
          selectedOptionId: k13,
          answeredAt: '2026-12-08T10:00:00.000Z',
        },
        {
          questionId: 'Q_C14',
          stage: 'common',
          evidenceCategory: 'existing_knowledge',
          selectedOptionId: k14,
          answeredAt: '2026-12-08T10:00:00.000Z',
        }
      );
      return list;
    };

    const beginnerAnswers = buildAnswers('D', 'D');
    const experiencedAnswers = buildAnswers('C', 'A');

    const beginnerScoring = answerScorer.scoreAnswers(
      beginnerAnswers,
      questionsById,
      config.dimensions
    );
    const experiencedScoring = answerScorer.scoreAnswers(
      experiencedAnswers,
      questionsById,
      config.dimensions
    );

    // Suitability dimension scores must be identical
    expect(beginnerScoring.normalizedDimensions).toEqual(
      experiencedScoring.normalizedDimensions
    );

    const beginnerCareers = careerScorer.scoreCareers(
      beginnerScoring,
      config.careers,
      config.careerWeights,
      config.dimensions,
      beginnerAnswers
    );
    const experiencedCareers = careerScorer.scoreCareers(
      experiencedScoring,
      config.careers,
      config.careerWeights,
      config.dimensions,
      experiencedAnswers
    );

    // Career rankings, compatibility scores, and suitability confidence must be identical
    expect(beginnerCareers.map((c) => c.careerId)).toEqual(
      experiencedCareers.map((c) => c.careerId)
    );
    expect(beginnerCareers.map((c) => c.compatibilityScore)).toEqual(
      experiencedCareers.map((c) => c.compatibilityScore)
    );
    expect(beginnerCareers.map((c) => c.compatibilityPercentage)).toEqual(
      experiencedCareers.map((c) => c.compatibilityPercentage)
    );
    expect(beginnerCareers.map((c) => c.confidence.score)).toEqual(
      experiencedCareers.map((c) => c.confidence.score)
    );

    // Existing knowledge summary still reflects the neutral difference in starting context
    const beginnerKnowNote = beginnerScoring.evidenceSummaries.find(
      (s) => s.categoryId === 'existing_knowledge'
    )?.summaryNote;
    const expKnowNote = experiencedScoring.evidenceSummaries.find(
      (s) => s.categoryId === 'existing_knowledge'
    )?.summaryNote;
    expect(beginnerKnowNote).not.toBe(expKnowNote);
  });

  it('prevents double-counting by ignoring careerAffinityHints during Stage 3 career scoring', () => {
    // Clone questions and inflate careerAffinityHints on Q_C01.A for 'ai-ml' while keeping dimensionSignals unchanged
    const tweakedQuestionsById = new Map<string, QuestionRecord>();
    for (const [id, q] of questionsById.entries()) {
      tweakedQuestionsById.set(id, structuredClone(q));
    }
    const q1 = tweakedQuestionsById.get('Q_C01')!;
    q1.options[0].careerAffinityHints = {
      'ai-ml': 1.0,
      'cybersecurity': 1.0,
    };

    const answers: SubmittedAnswer[] = [
      {
        questionId: 'Q_C01',
        stage: 'common',
        evidenceCategory: 'interest',
        selectedOptionId: 'A',
        answeredAt: '2026-12-08T10:00:00.000Z',
      },
    ];

    const baselineOut = answerScorer.scoreAnswers(answers, questionsById, config.dimensions);
    const tweakedOut = answerScorer.scoreAnswers(
      answers,
      tweakedQuestionsById,
      config.dimensions
    );

    const baselineCareers = careerScorer.scoreCareers(
      baselineOut,
      config.careers,
      config.careerWeights,
      config.dimensions,
      answers
    );
    const tweakedCareers = careerScorer.scoreCareers(
      tweakedOut,
      config.careers,
      config.careerWeights,
      config.dimensions,
      answers
    );

    expect(tweakedCareers.map((c) => c.compatibilityScore)).toEqual(
      baselineCareers.map((c) => c.compatibilityScore)
    );
  });

  it('keeps confidence separate from compatibility magnitude and strictly in [0, 1]', async () => {
    const designReport = await runFullProfileAssessment((qId) => {
      const map: Record<string, OptionChoiceId> = {
        Q_C01: 'A', Q_C02: 'C', Q_C03: 'A', Q_C04: 'B', Q_C05: 'A', Q_C06: 'C', Q_C07: 'C',
        Q_C08: 'B', Q_C09: 'A', Q_C10: 'B', Q_C11: 'B', Q_C12: 'B', Q_C13: 'D', Q_C14: 'D',
        Q_A03: 'D', Q_A04: 'A', Q_A06: 'D', Q_A07: 'D', Q_A08: 'A', Q_A10: 'B', Q_A12: 'B',
        Q_A15: 'A', Q_A16: 'B',
      };
      return map[qId] ?? 'B';
    });

    expect(designReport.overallConfidence.score).toBeGreaterThan(0);
    expect(designReport.overallConfidence.score).toBeLessThanOrEqual(1);
    expect(designReport.overallConfidence.summary.toLowerCase()).toContain('heuristic');
    expect(['Limited evidence', 'Moderate evidence', 'Broader evidence']).toContain(
      designReport.overallConfidence.evidenceLabel
    );

    const topCareer = designReport.allCareerResults[0]!;
    const lowestCareer = designReport.allCareerResults[9]!;
    expect(lowestCareer.compatibilityPercentage).toBeLessThan(30);
    // Low-alignment career still had its weighted dimensions observed across answers (valid low-alignment evidence, not missing evidence)
    expect(lowestCareer.confidence.keySignalsObserved).toBeGreaterThan(0);
    expect(['Moderate evidence', 'Limited evidence', 'Broader evidence']).toContain(
      lowestCareer.confidence.evidenceLabel
    );
    expect(lowestCareer.confidence.score).toBeGreaterThanOrEqual(0.45);
    expect(lowestCareer.confidence.score).toBeLessThan(topCareer.confidence.score);
    expect(topCareer.confidence.score).toBeGreaterThanOrEqual(0.65);
  });

  it('evaluates four distinct fictional learner profiles end-to-end with explainable reports', async () => {
    // 1. Complete beginner with zero prior exposure exploring software & data gently
    const completeBeginnerMap: Record<string, OptionChoiceId> = {
      Q_C01: 'B', Q_C02: 'B', Q_C03: 'B', Q_C04: 'C', Q_C05: 'C', Q_C06: 'B', Q_C07: 'B',
      Q_C08: 'C', Q_C09: 'B', Q_C10: 'A', Q_C11: 'A', Q_C12: 'A', Q_C13: 'D', Q_C14: 'D',
    };
    const beginnerReport = await runFullProfileAssessment(
      (qId) => completeBeginnerMap[qId] ?? 'B'
    );
    expect(beginnerReport.allCareerResults).toHaveLength(10);
    expect(beginnerReport.recommendedCareerDirections).toHaveLength(3);
    expect(beginnerReport.startingPointSummary?.toLowerCase()).toContain('beginning fresh');
    expect(beginnerReport.methodologyDisclaimer.toLowerCase()).toContain(
      'not a guaranteed career prediction'
    );

    // 2. Student interested in design and user experiences
    const uxDesignMap: Record<string, OptionChoiceId> = {
      Q_C01: 'A', Q_C02: 'C', Q_C03: 'A', Q_C04: 'B', Q_C05: 'A', Q_C06: 'C', Q_C07: 'C',
      Q_C08: 'B', Q_C09: 'A', Q_C10: 'B', Q_C11: 'B', Q_C12: 'B', Q_C13: 'C', Q_C14: 'B',
      Q_A04: 'A', Q_A06: 'D', Q_A08: 'A', Q_A10: 'B', Q_A11: 'B', Q_A15: 'A', Q_A16: 'B',
    };
    const uxReport = await runFullProfileAssessment((qId) => uxDesignMap[qId] ?? 'B');

    expect(uxReport.allCareerResults).toHaveLength(10);
    expect(uxReport.recommendedCareerDirections).toHaveLength(3);
    expect(uxReport.evidenceProfile).toHaveLength(5);
    expect(
      uxReport.recommendedCareerDirections.some((c) => c.careerId === 'ui-ux-product-design')
    ).toBe(true);
    expect(uxReport.recommendedCareerDirections[0]!.careerId).toBe('ui-ux-product-design');

    // 3. Student interested in logical problem-solving and systems
    const systemsLearnerMap: Record<string, OptionChoiceId> = {
      Q_C01: 'D', Q_C02: 'D', Q_C03: 'D', Q_C04: 'A', Q_C05: 'B', Q_C06: 'D', Q_C07: 'D',
      Q_C08: 'A', Q_C09: 'C', Q_C10: 'C', Q_C11: 'D', Q_C12: 'C', Q_C13: 'D', Q_C14: 'D',
      Q_A01: 'C', Q_A02: 'B', Q_A03: 'B', Q_A05: 'B', Q_A07: 'C', Q_A08: 'C', Q_A10: 'D',
      Q_A11: 'C', Q_A12: 'A', Q_A15: 'B',
    };
    const systemsReport = await runFullProfileAssessment(
      (qId) => systemsLearnerMap[qId] ?? 'A'
    );

    expect(systemsReport.allCareerResults).toHaveLength(10);
    const systemsTopIds = systemsReport.recommendedCareerDirections.map((c) => c.careerId);
    expect(
      systemsTopIds.includes('systems-os-engineering') ||
        systemsTopIds.includes('cloud-devops')
    ).toBe(true);

    // 4. Student with broad interests across several technology fields (rotating choices)
    const rotatingChoices: OptionChoiceId[] = ['A', 'B', 'C', 'D'];
    const broadReport = await runFullProfileAssessment(
      (_qId, idx) => rotatingChoices[idx % rotatingChoices.length]!
    );

    expect(broadReport.allCareerResults).toHaveLength(10);
    for (const c of broadReport.allCareerResults) {
      expect(c.compatibilityPercentage).toBeGreaterThanOrEqual(0);
      expect(c.compatibilityPercentage).toBeLessThanOrEqual(100);
      expect(c.plainLanguageExplanation.length).toBeGreaterThan(20);
    }
    expect(broadReport.areasForFurtherExploration?.length ?? 0).toBeGreaterThan(0);

    // Deterministic ranking check: running the identical profile twice yields identical rankings & scores
    const uxReportRepeat = await runFullProfileAssessment((qId) => uxDesignMap[qId] ?? 'B');
    expect(uxReportRepeat.allCareerResults.map((c) => [c.careerId, c.compatibilityScore])).toEqual(
      uxReport.allCareerResults.map((c) => [c.careerId, c.compatibilityScore])
    );
  });
});
