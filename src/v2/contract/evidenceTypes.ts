/**
 * DevTrack V2 — evidence contract (Task 6).
 *
 * An evidence profile organises a session's validated raw responses by what
 * they measure. It is DESCRIPTIVE: it contains counts and the answers
 * themselves, never a score, weight, percentage, confidence value or ranking.
 *
 * Separation rules (blueprint §4.1, U-07):
 * - careerFit holds only RATING responses on the domain, construct and facet
 *   channels. A choice or scenario answer never counts as career-fit evidence,
 *   even when its option measures a target; it is listed under `descriptive`.
 * - learning holds the learning-willingness channel only (report-only).
 * - experience holds experience answers only. Its subject domain is display
 *   context and never counts as interest evidence. "not_tried_yet" is a normal
 *   answer with no value attached.
 * - A question with no response stays "unanswered"; a skipped question stays
 *   "skipped". Neither is ever converted into an answer or a zero.
 */
import type { ExperienceLevel, MeasurementPole, QuestionType } from './questionTypes.ts';
import type { ScoringChannel } from './types.ts';
import type { SessionState } from './sessionTypes.ts';

/** Identifies the provisional rules below, so results can say which rules produced them. */
export const EVIDENCE_RULES_VERSION = 'v2-evidence-rules-provisional-0.1';

/**
 * Which half of its own scale a rating answer falls in. With points p, the
 * scale's midpoint is (p + 1) / 2: answers above it are "upper", below it
 * "lower", and exactly on it (odd p only) "middle". Anchors are ordered lowest
 * first (Task 2 contract), so "upper" means more agreement or enjoyment.
 * This uses only the scale's own structure; it is not a tuned threshold.
 */
export type ScaleSide = 'upper' | 'middle' | 'lower';

/** Direction of one rating answer relative to its domain or construct. */
export type TargetDirection = 'toward' | 'away' | 'neutral';
/** Direction of one rating answer between a facet's two poles. */
export type FacetDirection = 'high_pole' | 'low_pole' | 'neutral';

/**
 * Summary of a target's directions, by plurality of the counts (which are
 * always reported alongside): "toward" when toward > away, "away" when
 * away > toward, "mixed" when they are equal and non-zero, "neutral" when all
 * answers sit on the middle point, "no_evidence" when nothing was answered.
 */
export type TargetLean = 'toward' | 'away' | 'mixed' | 'neutral' | 'no_evidence';
export type FacetLean = 'high_pole' | 'low_pole' | 'mixed' | 'neutral' | 'no_evidence';

/**
 * - not_measured: the form has no rating question for this target;
 * - answered: at least one of its rating questions was answered;
 * - skipped: every one of its rating questions was skipped;
 * - not_answered: none answered, and at least one has no response at all.
 */
export type EvidenceAvailability = 'not_measured' | 'answered' | 'skipped' | 'not_answered';

export interface RatingObservation {
  readonly questionId: string;
  readonly questionVersion: number;
  readonly scalePoint: number;
  readonly scalePoints: number;
  /** The label of the chosen anchor, as shown to the student. */
  readonly anchor: string;
  /**
   * (scalePoint - 1) / (scalePoints - 1): where the answer sits on its scale,
   * 0 for the first anchor and 1 for the last. A rescaling for display and
   * comparison across scale lengths, not a score; it is never summed or averaged here.
   */
  readonly relativePosition: number;
  readonly side: ScaleSide;
  readonly pole: MeasurementPole;
}

export interface TargetObservation extends RatingObservation {
  readonly direction: TargetDirection;
}

export interface FacetObservation extends RatingObservation {
  readonly direction: FacetDirection;
}

interface EvidenceCommon {
  readonly targetId: string;
  readonly name: string;
  /** Rating questions in the form that measure this target, in form order. */
  readonly ratingQuestionIds: readonly string[];
  readonly skippedQuestionIds: readonly string[];
  readonly unansweredQuestionIds: readonly string[];
  readonly availability: EvidenceAvailability;
}

export interface TargetEvidence extends EvidenceCommon {
  readonly kind: 'domain' | 'construct' | 'learning';
  readonly observations: readonly TargetObservation[];
  readonly counts: { readonly toward: number; readonly away: number; readonly neutral: number };
  readonly lean: TargetLean;
}

export interface FacetEvidence extends EvidenceCommon {
  readonly kind: 'facet';
  readonly lowPole: string;
  readonly highPole: string;
  readonly observations: readonly FacetObservation[];
  readonly counts: { readonly highPole: number; readonly lowPole: number; readonly neutral: number };
  readonly lean: FacetLean;
}

export type ResponseStatusInSession = 'answered' | 'skipped' | 'unanswered';

export interface ChosenOption {
  readonly optionId: string;
  readonly label: string;
  readonly isNoneOption: boolean;
  /** What the option measures; absent for "none of these". */
  readonly targetId?: string;
  readonly pole?: MeasurementPole;
}

/** A non-rating answer on a domain, construct, facet or learning channel. Never career-fit evidence. */
export interface DescriptiveChoice {
  readonly questionId: string;
  readonly questionVersion: number;
  readonly type: Exclude<QuestionType, 'rating' | 'experience'>;
  readonly channel: Exclude<ScoringChannel, 'experience'>;
  readonly status: ResponseStatusInSession;
  readonly chosen: readonly ChosenOption[];
}

export interface LearningReport {
  /** The learning evidence type's reported-only construct (rating answers only). */
  readonly evidence: TargetEvidence;
  /** Learning-channel scenario or choice answers, described as given. */
  readonly choices: readonly DescriptiveChoice[];
}

export interface ExperienceEntry {
  readonly questionId: string;
  readonly questionVersion: number;
  /** Display context only: never counted as interest in this domain. */
  readonly subjectDomainId: string;
  readonly subjectDomainName: string;
  readonly status: ResponseStatusInSession;
  readonly level?: ExperienceLevel;
  readonly optionLabel?: string;
}

export interface ResponseAccounting {
  readonly sessionState: SessionState;
  readonly total: number;
  readonly answered: number;
  readonly skipped: number;
  readonly unanswered: number;
  /** True only for a completed session (every question answered or skipped). */
  readonly isComplete: boolean;
}

export interface EvidenceProvenance {
  readonly rulesVersion: string;
  readonly sessionId: string;
  readonly formId: string;
  readonly formVersion: number;
  readonly bankSchemaVersion: string;
  readonly configSchemaVersion: string;
}

export interface EvidenceProfile {
  readonly provenance: EvidenceProvenance;
  readonly accounting: ResponseAccounting;
  /** Rating-only evidence on the ranked channels (U-07), in configuration order. */
  readonly careerFit: {
    readonly domains: readonly TargetEvidence[];
    readonly constructs: readonly TargetEvidence[];
    readonly facets: readonly FacetEvidence[];
  };
  readonly descriptive: readonly DescriptiveChoice[];
  /** One report per learning evidence type's reported construct. */
  readonly learning: readonly LearningReport[];
  readonly experience: readonly ExperienceEntry[];
}
