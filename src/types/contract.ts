/**
 * DevTrack Academy — Career Intelligence Engine
 * Stage 1: Core TypeScript Data Contracts
 *
 * This file defines the shared, framework-independent contracts for:
 * - Career families (10 fixed tracks)
 * - Evidence categories (5 separate behavioral/context dimensions)
 * - Configurable scoring dimensions (loaded from JSON)
 * - Question bank & conditional decision-tree rules
 * - Session state & progress tracking
 * - Explainable career scoring, confidence estimation, and reporting
 * - Frontend-to-engine integration request/response DTOs
 */

// ---------------------------------------------------------------------------
// 1. Canonical Domain Identifiers & Assessment Invariants
// ---------------------------------------------------------------------------

/**
 * The exact ten technology career families supported by the engine.
 */
export const CAREER_FAMILY_IDS = [
  'ai-ml',
  'blockchain-web3',
  'software-development',
  'data-science-analytics',
  'cybersecurity',
  'cloud-devops',
  'ui-ux-product-design',
  'robotics-iot',
  'systems-os-engineering',
  'mobile-game-development',
] as const;

export type CareerFamilyId = (typeof CAREER_FAMILY_IDS)[number];

/**
 * The five strictly separated evidence categories.
 * Existing knowledge must never automatically outweigh interest, reasoning,
 * motivation, or aspiration for beginners with zero coding background.
 */
export const EVIDENCE_CATEGORY_IDS = [
  'interest',
  'existing_knowledge',
  'reasoning',
  'motivation',
  'aspiration',
] as const;

export type EvidenceCategoryId = (typeof EVIDENCE_CATEGORY_IDS)[number];

/**
 * Default dimension identifiers configured in data/dimensions.json.
 * Dimensions capture measurable answer patterns and remain distinct from
 * the five evidence categories.
 */
export const DIMENSION_IDS = [
  'logical_thinking',
  'analytical_thinking',
  'creative_expression',
  'design_thinking',
  'attention_to_detail',
  'problem_solving',
  'technical_curiosity',
  'systems_and_infrastructure',
  'quantitative_and_pattern',
  'physical_and_spatial',
  'security_and_risk_mindset',
  'interactive_experience_focus',
] as const;

export type DimensionId = (typeof DIMENSION_IDS)[number];

export type OptionChoiceId = 'A' | 'B' | 'C' | 'D';
export type QuestionStage = 'common' | 'adaptive';
export type SessionStatus = 'in_progress' | 'ready_to_complete' | 'completed';
export type ConfidenceLevel = 'low' | 'moderate' | 'high';
export type EvidenceSufficiencyLabel =
  | 'Limited evidence'
  | 'Moderate evidence'
  | 'Broader evidence';
export type ConsistencyStatus = 'insufficient' | 'measured';
export type CareerRankingStatus = 'comparable' | 'provisional';
export type DimensionObservationStatus =
  | 'not_observed'
  | 'observed_low_alignment'
  | 'observed_positive_alignment';

/**
 * Fixed structural quotas for the DevTrack assessment flow.
 */
export const ASSESSMENT_QUOTAS = {
  COMMON_QUESTIONS_COUNT: 14,
  ADAPTIVE_BANK_COUNT: 16,
  ADAPTIVE_SELECTED_COUNT: 6,
  TOTAL_QUESTIONS_PER_STUDENT: 20,
  TOTAL_QUESTION_BANK_SIZE: 30,
  OPTIONS_PER_QUESTION: 4,
} as const;

// ---------------------------------------------------------------------------
// 2. JSON Configuration Schemas (data/*.json)
// ---------------------------------------------------------------------------

export type RiasecTheme =
  | 'Realistic'
  | 'Investigative'
  | 'Artistic'
  | 'Social'
  | 'Enterprising'
  | 'Conventional';

export interface CareerFamilyRecord {
  id: CareerFamilyId;
  name: string;
  shortTagline: string;
  overview: string;
  realWorldExamples: string[];
  typicalActivities: string[];
  beginnerEntryHint: string;
  keyDimensions: DimensionId[];
  secondaryDimensions: DimensionId[];
  riasecThemes: RiasecTheme[];
}

export interface CareersConfig {
  version: string;
  description: string;
  careers: CareerFamilyRecord[];
}

export interface EvidenceCategoryDefinition {
  id: EvidenceCategoryId;
  name: string;
  definition: string;
  whatItMeasures: string;
  scoringPolicy: string;
  beginnerFairnessRule: string;
  contributesDirectlyToSuitability: boolean;
}

export interface EvidenceCategoriesConfig {
  version: string;
  disclaimer: string;
  categories: EvidenceCategoryDefinition[];
}

export interface DimensionDefinition {
  id: DimensionId;
  name: string;
  description: string;
  whyNeeded: string;
  observableSignals: string[];
  relatedEvidenceCategories: EvidenceCategoryId[];
  primaryCareerAffinities: CareerFamilyId[];
}

export interface DimensionsConfig {
  version: string;
  disclaimer: string;
  normalizationScale: {
    min: number;
    max: number;
    method: 'weighted-ratio';
  };
  dimensions: DimensionDefinition[];
}

// ---------------------------------------------------------------------------
// 3. Question Bank & Conditional Decision-Tree Contracts (Populated in Stage 2)
// ---------------------------------------------------------------------------

export type ConditionOperator =
  | 'equals'
  | 'not_equals'
  | 'in'
  | 'dimension_gte'
  | 'dimension_lte'
  | 'career_top_n';

export interface ConditionRule {
  /** Field or signal inspected by the deterministic decision tree */
  sourceType: 'answer' | 'dimension_score' | 'career_tentative_rank';
  sourceKey: string;
  operator: ConditionOperator;
  value: string | number | string[];
}

export interface QuestionOption {
  id: OptionChoiceId;
  label: string;
  /**
   * Non-negative signal weights contributed to specific dimensions (0.0 to 1.0 scale).
   * Kept internal and stripped before sending questions to the frontend.
   */
  dimensionSignals: Partial<Record<DimensionId, number>>;
  /**
   * Direct career compatibility contributions (0.0 to 1.0 scale) used alongside dimension scoring.
   * Kept internal and stripped before sending questions to the frontend.
   */
  careerAffinityHints?: Partial<Record<CareerFamilyId, number>>;
  /**
   * Evidence-category contribution weights (0.0 to 1.0 scale) kept internal.
   */
  evidenceContributions?: Partial<Record<EvidenceCategoryId, number>>;
  /**
   * Short internal explanation of why this option signals its mapped dimensions/careers.
   * Never exposed to the frontend.
   */
  scoringRationale?: string;
  /**
   * Optional deterministic tags used by conditional branching or adaptive selection.
   */
  branchTags?: string[];
}

export interface AdaptiveQuestionMetadata {
  /** Career pairs this question helps disambiguate when scores are close */
  distinguishesCareerPairs: Array<[CareerFamilyId, CareerFamilyId]>;
  /** Dimensions where this question adds targeted evidence when under-explored */
  clarifiesDimensions: DimensionId[];
  /** Evidence categories enriched by this adaptive question */
  clarifiesEvidenceCategories: EvidenceCategoryId[];
  /** Concise internal explanation for why the adaptive selector would pick this item */
  clarificationFocus: string;
}

export interface QuestionRecord {
  id: string;
  stage: QuestionStage;
  orderIndex?: number;
  evidenceCategory: EvidenceCategoryId;
  secondaryEvidenceCategories?: EvidenceCategoryId[];
  prompt: string;
  scenarioContext?: string;
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
  targetDimensions: DimensionId[];
  targetCareers: CareerFamilyId[];
  /**
   * Metadata used in Stage 2B by the deterministic adaptive selector.
   */
  adaptiveMetadata?: AdaptiveQuestionMetadata;
  /**
   * Optional SurveyJS-inspired conditional visibility/branching rules.
   * All conditions in the array must evaluate to true (logical AND).
   */
  displayConditions?: ConditionRule[];
}

export interface QuestionsConfig {
  version: string;
  status: 'skeleton_stage_1' | 'ready';
  quotas: typeof ASSESSMENT_QUOTAS;
  questions: QuestionRecord[];
}

export interface CareerWeightProfile {
  careerId: CareerFamilyId;
  /**
   * Relative importance of each dimension for this career family.
   * Recommended sum or normalized positive weights defined in Stage 2/3.
   */
  dimensionWeights: Partial<Record<DimensionId, number>>;
  /**
   * Policy ensuring existing_knowledge informs readiness notes without
   * penalizing beginners with no coding background.
   */
  evidenceCategoryMultipliers: Record<EvidenceCategoryId, number>;
}

export interface CareerWeightsConfig {
  version: string;
  status: 'skeleton_stage_1' | 'ready';
  normalizationNote: string;
  profiles: CareerWeightProfile[];
}

// ---------------------------------------------------------------------------
// 4. Runtime Session & Progress Contracts
// ---------------------------------------------------------------------------

export interface SubmittedAnswer {
  questionId: string;
  stage: QuestionStage;
  evidenceCategory: EvidenceCategoryId;
  selectedOptionId: OptionChoiceId;
  answeredAt: string; // ISO-8601 timestamp
}

/**
 * Internal backend/administrator explanation recorded for each adaptive question
 * selected after the 14 common questions. Never exposed to the student UI.
 */
export interface AdaptiveSelectionExplanation {
  questionId: string;
  selectionOrder: number;
  evidenceGapsAddressed: EvidenceCategoryId[];
  clarifiedDimensions: DimensionId[];
  careerDistinctions: Array<[CareerFamilyId, CareerFamilyId]>;
  selectionReason: string;
  priorityScore: number;
}

export interface AssessmentSession {
  sessionId: string;
  learnerReferenceId?: string;
  /** Optimistic concurrency version incremented on each persisted update */
  version?: number;
  status: SessionStatus;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  askedQuestionIds: string[];
  currentQuestionId: string | null;
  commonAskedCount: number;
  adaptiveAskedCount: number;
  answers: SubmittedAnswer[];
  /** Deterministically selected 6 adaptive question IDs planned after Q_C14 */
  plannedAdaptiveQuestionIds?: string[];
  /** Internal explanations for why each of the 6 adaptive questions was selected */
  adaptiveSelectionExplanations?: AdaptiveSelectionExplanation[];
  /** Stored final report once completed (guarantees idempotent repeated completion) */
  report?: AssessmentReport;
}

export interface SessionProgress {
  sessionId: string;
  status: SessionStatus;
  answeredCount: number;
  totalQuestions: number;
  commonAnsweredCount: number;
  commonTotal: number;
  adaptiveAnsweredCount: number;
  adaptiveTotal: number;
  percentComplete: number;
  evidenceCounts: Record<EvidenceCategoryId, number>;
}

// ---------------------------------------------------------------------------
// 5. Scoring, Confidence & Explainable Report Contracts
// ---------------------------------------------------------------------------

/** Normalized 0.0 to 1.0 scores across all configured dimensions. */
export type NormalizedDimensionScores = Record<DimensionId, number>;

export interface EvidenceCategorySummary {
  categoryId: EvidenceCategoryId;
  categoryName: string;
  questionsAnswered: number;
  /** Normalized 0.0 to 1.0 signal strength within this evidence category */
  signalStrength: number;
  topObservedDimensions: DimensionId[];
  summaryNote: string;
}

export interface DimensionScoreDetail {
  dimensionId: DimensionId;
  dimensionName: string;
  /** Normalized 0.0 to 1.0 score */
  normalizedScore: number;
  rawEarned: number;
  rawPossible: number;
  /** Count of applicable suitability questions actually answered for this dimension (includes rawSignal = 0) */
  evidenceCount: number;
  /** Count of suitability answers whose selected option provided positive meaningful evidence (>= 0.25) */
  positiveMeaningfulCount?: number;
  /** Count of answered suitability questions whose option pool probed this dimension (matches evidenceCount) */
  probedQuestionCount?: number;
  /** Distinguishes unprobed gaps from observed low alignment and observed positive alignment */
  observationStatus?: DimensionObservationStatus;
}

export interface CareerConfidenceEstimate {
  level: ConfidenceLevel;
  /** Transparent non-probabilistic evidence sufficiency label */
  evidenceLabel: EvidenceSufficiencyLabel;
  /** Normalized 0.0 to 1.0 internal evidence sufficiency index (not a probability) */
  score: number;
  evidenceCoverageRatio: number;
  keySignalsObserved: number;
  keySignalsExpected: number;
  /** Whether sufficient repeated comparable evidence existed to evaluate consistency */
  consistencyStatus: ConsistencyStatus;
  /** Within-dimension repeated-answer consistency (0.0–1.0), or null when insufficient */
  consistencyScore: number | null;
  rationale: string;
}

export interface DimensionContribution {
  dimensionId: DimensionId;
  dimensionName: string;
  studentScore: number;
  careerWeight: number;
  weightedContribution: number;
}

export interface CareerCompatibilityResult {
  careerId: CareerFamilyId;
  careerName: string;
  rank: number;
  /** Normalized 0.0 to 1.0 compatibility score */
  compatibilityScore: number;
  /** Convenience 0 to 100 rounded percentage for display */
  compatibilityPercentage: number;
  /** Whether coverage & repeated evidence support a comparable ranking or only a provisional one */
  rankingStatus: CareerRankingStatus;
  /** Plain-language reason when rankingStatus is 'provisional' */
  provisionalReason?: string;
  confidence: CareerConfidenceEstimate;
  topContributingDimensions: DimensionContribution[];
  /**
   * Separate breakdown showing how each of the 5 evidence categories
   * supported this career (keeping existing_knowledge distinct from suitability).
   */
  evidenceSupport: Record<EvidenceCategoryId, number>;
  readinessContextNote: string;
  plainLanguageExplanation: string;
}

export interface AssessmentReport {
  reportVersion: string;
  sessionId: string;
  generatedAt: string;
  questionsAnswered: number;
  /**
   * Multiple compatible career directions (e.g., top 3–4 close matches),
   * reflecting that learners can align with multiple career paths.
   */
  recommendedCareerDirections: CareerCompatibilityResult[];
  /** Complete ranked list across all 10 career families for full transparency */
  allCareerResults: CareerCompatibilityResult[];
  dimensionProfile: DimensionScoreDetail[];
  evidenceProfile: EvidenceCategorySummary[];
  overallConfidence: {
    level: ConfidenceLevel;
    evidenceLabel: EvidenceSufficiencyLabel;
    score: number;
    consistencyStatus: ConsistencyStatus;
    consistencyScore: number | null;
    rankingClarityScore: number | null;
    uncertaintyFactors: string[];
    summary: string;
  };
  /** Neutral starting-point note based strictly on existing_knowledge */
  startingPointSummary?: string;
  /** Under-explored dimensions or close career boundaries worth exploring next */
  areasForFurtherExploration?: string[];
  methodologyDisclaimer: string;
}

// ---------------------------------------------------------------------------
// 6. Frontend Integration Contracts (Public Engine API DTOs)
// ---------------------------------------------------------------------------

/**
 * Sanitized question payload returned to the frontend.
 * Excludes internal scoring weights, branch tags, and career affinities.
 */
export interface PublicQuestionPayload {
  questionId: string;
  stage: QuestionStage;
  questionNumber: number;
  totalQuestions: number;
  evidenceCategory: EvidenceCategoryId;
  prompt: string;
  scenarioContext?: string;
  options: Array<{
    id: OptionChoiceId;
    label: string;
  }>;
}

export interface StartAssessmentRequest {
  learnerReferenceId?: string;
}

export interface StartAssessmentResponse {
  sessionId: string;
  status: SessionStatus;
  createdAt: string;
  totalQuestions: number;
  firstQuestion: PublicQuestionPayload;
}

export interface GetNextQuestionRequest {
  sessionId: string;
}

export interface GetNextQuestionResponse {
  sessionId: string;
  status: SessionStatus;
  hasNextQuestion: boolean;
  question: PublicQuestionPayload | null;
  progress: SessionProgress;
}

export interface SubmitAnswerRequest {
  sessionId: string;
  questionId: string;
  selectedOptionId: OptionChoiceId;
}

export interface SubmitAnswerResponse {
  sessionId: string;
  accepted: boolean;
  status: SessionStatus;
  progress: SessionProgress;
  nextQuestion: PublicQuestionPayload | null;
}

export interface GetProgressRequest {
  sessionId: string;
}

export interface GetProgressResponse {
  progress: SessionProgress;
}

export interface CompleteAssessmentRequest {
  sessionId: string;
}

export interface CompleteAssessmentResponse {
  sessionId: string;
  status: SessionStatus;
  completedAt: string;
  report: AssessmentReport;
}

export interface GetReportRequest {
  sessionId: string;
}

export interface GetReportResponse {
  sessionId: string;
  report: AssessmentReport;
}

/**
 * Stable engine error codes exposed in EngineResult failures.
 * Note: Optimistic version conflicts and unexpected session-store persistence
 * errors map to `INVALID_SESSION_STATE` (with contextual `EngineError.details`)
 * to preserve exhaustive-switch compatibility for existing callers.
 */
export type EngineErrorCode =
  | 'SESSION_NOT_FOUND'
  | 'INVALID_SESSION_STATE'
  | 'INVALID_QUESTION_ID'
  | 'INVALID_OPTION_ID'
  | 'DUPLICATE_ANSWER'
  | 'ASSESSMENT_INCOMPLETE'
  | 'CONFIG_INVALID'
  | 'STAGE_NOT_IMPLEMENTED';

export interface EngineError {
  code: EngineErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export type EngineResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: EngineError };
