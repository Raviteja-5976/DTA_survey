import { loadStage1Config } from './config/configLoader.ts';
import { DeterministicAdaptiveSelector } from './engine/adaptiveSelector.ts';
import { DevTrackAssessmentEngine } from './engine/assessmentEngine.ts';
import { DeterministicDecisionTree } from './engine/decisionTree.ts';
import { ExplainableReportGenerator } from './reporting/reportGenerator.ts';
import { DeterministicAnswerScorer } from './scoring/answerScorer.ts';
import { WeightedCareerScorer } from './scoring/careerScorer.ts';
import { EvidenceConfidenceEstimator } from './scoring/confidenceEstimator.ts';
import { InMemorySessionStore } from './session/sessionStore.ts';

export * from './types/contract.ts';
export * from './config/configLoader.ts';
export * from './engine/assessmentEngine.ts';
export * from './engine/decisionTree.ts';
export * from './engine/adaptiveSelector.ts';
export * from './scoring/answerScorer.ts';
export * from './scoring/careerScorer.ts';
export * from './scoring/confidenceEstimator.ts';
export * from './reporting/reportGenerator.ts';
export * from './session/sessionStore.ts';

/**
 * Factory helper that wires the default Stage 1 engine graph from JSON configs.
 */
export function createAssessmentEngine(): DevTrackAssessmentEngine {
  return new DevTrackAssessmentEngine({
    config: loadStage1Config(),
    sessionStore: new InMemorySessionStore(),
    decisionTree: new DeterministicDecisionTree(),
    adaptiveSelector: new DeterministicAdaptiveSelector(),
    answerScorer: new DeterministicAnswerScorer(),
    careerScorer: new WeightedCareerScorer(),
    confidenceEstimator: new EvidenceConfidenceEstimator(),
    reportGenerator: new ExplainableReportGenerator(),
  });
}
