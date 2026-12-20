/**
 * DevTrack V2 — question-bank contract.
 *
 * Describes WHAT a question measures and how a student can respond. It contains
 * no scoring coefficients, weights, correct answers or career mappings: any
 * scoring is a separate, future layer that will read these structures (none is
 * implemented). Student answers are a separate contract (responseTypes.ts).
 * Bank size and the number of administered questions are not fixed here.
 *
 * Measurement direction uses a categorical pole instead of numbers:
 * - For a domain or construct, pole "high" means agreeing with (rating) or
 *   choosing (option) indicates MORE of the target; "low" means LESS
 *   (i.e. a reverse-keyed statement or a contrasting option).
 * - For a facet, "high"/"low" refer to the facet's configured highPole/lowPole.
 *   Both poles are substantive preferences, so a facet statement at the "low"
 *   pole is not reverse-keyed.
 *
 * The exported lists and the table below are frozen (the table at both
 * levels): code that imports them cannot change them at run time, so it cannot
 * change what the question-bank or response validators accept.
 */

import type { ScoringChannel } from './types.ts';

export const QUESTION_TYPES = Object.freeze([
  'rating',
  'single_select',
  'multi_select',
  'scenario',
  'experience',
] as const);
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_STATUSES = Object.freeze(['draft', 'reviewed', 'active', 'retired'] as const);
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

/** Fixed core form vs the adaptive pool. Counts per pool are not fixed here. */
export const QUESTION_POOLS = Object.freeze(['core', 'adaptive'] as const);
export type QuestionPool = (typeof QUESTION_POOLS)[number];

export const MEASUREMENT_POLES = Object.freeze(['high', 'low'] as const);
export type MeasurementPole = (typeof MEASUREMENT_POLES)[number];

/**
 * Categorical experience levels. "not_tried_yet" is a normal, valid answer:
 * it carries no value, score or penalty, and experience never affects rankings.
 */
export const EXPERIENCE_LEVELS = Object.freeze([
  'not_tried_yet',
  'tried_once',
  'tried_a_few_times',
  'do_regularly',
] as const);
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const REVIEW_ROLES = Object.freeze(['content', 'language_fairness', 'approver'] as const);
export type ReviewRole = (typeof REVIEW_ROLES)[number];

export const REVIEW_DECISIONS = Object.freeze(['approved', 'changes_requested'] as const);
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

/**
 * Whether a review leaves revision work outstanding. 'approved' records use
 * 'none_required' or 'completed'; 'changes_requested' records use 'required'.
 */
export const REVISION_STATUSES = Object.freeze(['none_required', 'required', 'completed'] as const);
export type RevisionStatus = (typeof REVISION_STATUSES)[number];

/**
 * Question types each channel may use. Experience questions are only for the
 * experience channel, and the experience channel only uses experience questions.
 * Each channel's list is frozen as well as the table, because freezing only the
 * table would still let code append a type to a channel's list.
 */
export const ALLOWED_TYPES_BY_CHANNEL: Readonly<Record<ScoringChannel, readonly QuestionType[]>> = Object.freeze({
  domain: Object.freeze(['rating', 'single_select', 'multi_select', 'scenario'] as const),
  construct: Object.freeze(['rating', 'single_select', 'multi_select', 'scenario'] as const),
  facet: Object.freeze(['rating', 'single_select', 'multi_select', 'scenario'] as const),
  learning: Object.freeze(['rating', 'single_select', 'multi_select', 'scenario'] as const),
  experience: Object.freeze(['experience'] as const),
} satisfies Record<ScoringChannel, readonly QuestionType[]>);

/** One measured target. The target kind is resolved from configuration by ID. */
export interface Measurement {
  /** A domain, construct or facet ID from the V2 configuration. */
  targetId: string;
  pole: MeasurementPole;
}

export interface QuestionReview {
  reviewerId: string;
  role: ReviewRole;
  decision: ReviewDecision;
  /** ISO calendar date, YYYY-MM-DD. */
  date: string;
  /*
   * Audit fields (optional, additive). Records without them stay valid for the
   * bank, but only a record with ALL of them, checked by
   * src/v2/review/reviewIntegrity.ts, can ever count as expert-review evidence.
   */
  /** Unique within the question's review history. */
  recordId?: string;
  /** Must equal the enclosing question's ID. */
  questionId?: string;
  /** The question version that was reviewed; never above the current version. */
  questionVersion?: number;
  /** The reviewer's relevant expertise, in words. */
  expertise?: string;
  /** Written reasons for the decision. */
  rationale?: string;
  revisionStatus?: RevisionStatus;
  /** recordId of an earlier record by the same reviewer that this one follows. History is appended, never edited. */
  supersedes?: string;
  /**
   * SHA-256 (64 lowercase hex characters) of the reviewed question's content, from
   * questionContentHash in src/v2/review/reviewIntegrity.ts. Binds the review to the exact wording
   * reviewed: an approval stops counting as soon as the content changes, whatever the version number.
   */
  contentHash?: string;
}

/** Metadata used by authoring workflow and, later, adaptive selection. */
export interface QuestionMetadata {
  /**
   * Positive integer, incremented on any content change. At most
   * Number.MAX_SAFE_INTEGER (2^53 - 1): above it, numbers are not all exact, so
   * different versions, or a version and its increment, could be equal.
   */
  version: number;
  status: QuestionStatus;
  pool: QuestionPool;
  author: string;
  /** Questions sharing an enemy group must not be administered together. */
  enemyGroup?: string;
  reviews?: QuestionReview[];
}

export interface QuestionRubric {
  /** Why the question exists and what it is intended to capture. */
  purpose: string;
  /**
   * Required for a rating that measures a domain or construct at the "low"
   * pole (a reverse-keyed statement). Optional for facet ratings, where "low"
   * is the facet's lowPole rather than reverse keying; authors may still use it
   * to document negated wording, which the schema cannot detect.
   */
  keyingRationale?: string;
}

interface QuestionCommon {
  id: string;
  type: QuestionType;
  /** References an evidence type; its channel decides which targets are allowed. */
  evidenceTypeId: string;
  text: string;
  metadata: QuestionMetadata;
  rubric: QuestionRubric;
}

export interface RatingScale {
  /** Number of scale points (at least 2). */
  points: number;
  /** One label per point, lowest first. */
  anchors: string[];
}

export interface RatingQuestion extends QuestionCommon {
  type: 'rating';
  measures: Measurement;
  scale: RatingScale;
}

export interface ChoiceOption {
  id: string;
  label: string;
  /** Why choosing this option indicates its measurement. */
  rationale: string;
  /** Required unless this is the "none of these" option. */
  measures?: Measurement;
  /** At most one per question; never measures anything. */
  isNoneOption?: boolean;
}

export interface SingleSelectQuestion extends QuestionCommon {
  type: 'single_select';
  options: ChoiceOption[];
}

export interface ScenarioQuestion extends QuestionCommon {
  type: 'scenario';
  /** Contextual situation shown before the question text. */
  scenarioContext: string;
  options: ChoiceOption[];
}

export interface MultiSelectQuestion extends QuestionCommon {
  type: 'multi_select';
  options: ChoiceOption[];
  /** 1 ≤ maxSelections < number of measuring options. */
  maxSelections: number;
}

export interface ExperienceOption {
  id: string;
  label: string;
  experienceLevel: ExperienceLevel;
}

export interface ExperienceQuestion extends QuestionCommon {
  type: 'experience';
  /** The domain whose activities the question asks about (display context only). */
  subjectDomainId: string;
  options: ExperienceOption[];
}

export type Question =
  | RatingQuestion
  | SingleSelectQuestion
  | ScenarioQuestion
  | MultiSelectQuestion
  | ExperienceQuestion;

export interface QuestionBank {
  schemaVersion: string;
  questions: Question[];
}

export type QuestionBankValidationCode =
  | 'INVALID_TYPE'
  | 'MISSING_FIELD'
  | 'EMPTY_COLLECTION'
  | 'INVALID_ID'
  | 'DUPLICATE_ID'
  | 'DUPLICATE_OPTION_ID'
  | 'UNKNOWN_REFERENCE'
  | 'UNSUPPORTED_QUESTION_TYPE'
  | 'INVALID_ENUM_VALUE'
  | 'INVALID_VERSION'
  | 'INVALID_DATE'
  | 'INVALID_SCALE'
  | 'INVALID_OPTIONS'
  | 'INVALID_SELECTION_LIMIT'
  | 'NO_ALTERNATIVE_TARGETS'
  | 'TYPE_CHANNEL_MISMATCH'
  | 'TARGET_CHANNEL_MISMATCH'
  | 'REPORTED_ONLY_TARGET_MISUSED'
  | 'MISSING_NOT_TRIED_YET'
  | 'DUPLICATE_EXPERIENCE_LEVEL'
  | 'SCORING_FIELD_NOT_ALLOWED'
  | 'CORRECT_ANSWER_NOT_ALLOWED'
  | 'REVIEWER_IS_AUTHOR'
  /** Status "reviewed" or "active" without at least one approved review record. */
  | 'REVIEW_RECORD_REQUIRED'
  /** A review record contradicts its question or its own history (wrong question, future version, broken supersedes, decision/revision mismatch). */
  | 'REVIEW_RECORD_INCONSISTENT'
  /** A known schema field used where it does not belong (e.g. "scale" on a single-select). */
  | 'UNEXPECTED_FIELD'
  /** A field that is not part of the question-bank schema at all. */
  | 'UNKNOWN_FIELD';

export interface QuestionBankIssue {
  code: QuestionBankValidationCode;
  /** Location in the bank, e.g. "questions[4].options[1].measures.pole". */
  path: string;
  /** Human-readable explanation including how to fix the problem. */
  message: string;
}

export type QuestionBankValidationResult =
  | { ok: true; bank: QuestionBank }
  | { ok: false; issues: QuestionBankIssue[] };
