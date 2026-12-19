/**
 * DevTrack V2 — career exploration contract (Task 7).
 *
 * Connects the evidence profile (Task 6) to the configured career mappings
 * without numbers: no weights, scores, percentages or ranking. Tiers (P/S)
 * and facet targets (L/M/H) are used only as categories, exactly as
 * configured (U-05 leaves any numeric conversion unresolved).
 *
 * Careers are grouped by one stated rule about their PRIMARY interest
 * domains (see InterestConnection) and are listed in configuration order
 * within each group. Thinking and work preferences are explanation only.
 * Everything here is provisional and illustrative (research doc §19 item 8).
 */
import type { EvidenceAvailability, FacetLean, TargetLean } from './evidenceTypes.ts';
import type { FacetLevel, TierLevel } from './types.ts';

export const EXPLORATION_RULES_VERSION = 'v2-exploration-rules-provisional-0.1';

/**
 * Based only on the career's primary interest domains:
 * - connected: at least one leans toward, none leans away;
 * - connected_with_mixed_signals: at least one leans toward and at least one away;
 * - not_connected: at least one has evidence, none leans toward;
 * - insufficient_evidence: none has any rating evidence.
 */
export type InterestConnection = 'connected' | 'connected_with_mixed_signals' | 'not_connected' | 'insufficient_evidence';
export const INTEREST_CONNECTIONS: readonly InterestConnection[] = Object.freeze([
  'connected', 'connected_with_mixed_signals', 'not_connected', 'insufficient_evidence',
] as const);

export interface TargetLink {
  readonly targetId: string;
  readonly name: string;
  readonly tier: TierLevel;
  readonly lean: TargetLean;
  readonly availability: EvidenceAvailability;
}

/**
 * - matches: the student leans to the pole the career's target names (H↔high, L↔low);
 * - differs: the student leans to the other pole;
 * - middle_target: the career's target is M, so a lean either way neither matches nor differs;
 * - no_clear_lean: answers are mixed or on the middle point;
 * - no_evidence: nothing answered for this facet.
 */
export type FacetRelation = 'matches' | 'differs' | 'middle_target' | 'no_clear_lean' | 'no_evidence';

export interface FacetLink {
  readonly facetId: string;
  readonly name: string;
  readonly lowPole: string;
  readonly highPole: string;
  readonly target: FacetLevel;
  readonly lean: FacetLean;
  readonly relation: FacetRelation;
}

export interface EvidenceNote {
  readonly channel: 'domain' | 'construct' | 'facet';
  readonly targetId: string;
  readonly name: string;
  /** The career's tier (P/S) or facet target (L/M/H) for this target. */
  readonly careerLevel: TierLevel | FacetLevel;
}

export interface CareerExploration {
  readonly careerId: string;
  readonly name: string;
  readonly interestConnection: InterestConnection;
  /** Primary domains first, then secondary, each in configuration order. */
  readonly interests: readonly TargetLink[];
  readonly thinking: readonly TargetLink[];
  readonly work: readonly FacetLink[];
  /** Mapped targets the student leans toward, and facets that match. */
  readonly supporting: readonly EvidenceNote[];
  /** Mapped targets the student leans away from, and facets that differ. */
  readonly contrasting: readonly EvidenceNote[];
  /** Mapped targets with mixed or middle-point answers. */
  readonly unclear: readonly EvidenceNote[];
  /** Mapped targets with no rating evidence at all. */
  readonly missing: readonly EvidenceNote[];
}

export interface DistinguishingEvidence {
  readonly channel: 'domain' | 'construct' | 'facet';
  readonly targetId: string;
  readonly name: string;
  /** Tier or facet target for each career; "-" when the career does not list the target. */
  readonly firstLevel: TierLevel | FacetLevel | '-';
  readonly secondLevel: TierLevel | FacetLevel | '-';
  readonly lean: TargetLean | FacetLean;
  /** The career this answer is more consistent with, or undefined when it does not point either way. */
  readonly favours: string | undefined;
}

/**
 * - points_to_first / points_to_second: every distinguishing answer that
 *   points anywhere points to that career;
 * - mixed: some point to each;
 * - not_separated: no distinguishing answer points either way.
 * A unanimity rule over categories, not a threshold.
 */
export type PairOutcome = 'points_to_first' | 'points_to_second' | 'mixed' | 'not_separated';

export interface PairComparison {
  readonly firstCareerId: string;
  readonly secondCareerId: string;
  readonly distinguishing: readonly DistinguishingEvidence[];
  readonly outcome: PairOutcome;
}

export interface GroupComparison {
  readonly groupId: string;
  readonly title: string;
  readonly careerIds: readonly string[];
  readonly reason: string;
  readonly pairs: readonly PairComparison[];
  /** True only when every pair in the group points to one career. Otherwise explore the group together. */
  readonly separatedByAnswers: boolean;
}

export interface InterestHighlight {
  readonly domainId: string;
  readonly name: string;
  readonly primaryFor: readonly string[];
  readonly secondaryFor: readonly string[];
}

export interface CareerExplorationResult {
  readonly rulesVersion: string;
  readonly evidenceRulesVersion: string;
  /** The session whose evidence this was built from. */
  readonly sessionId: string;
  /** Every configured career, in configuration order. */
  readonly careers: readonly CareerExploration[];
  /** Career IDs per connection, in configuration order. Not a ranking. */
  readonly byConnection: Readonly<Record<InterestConnection, readonly string[]>>;
  /** Domains the student leans toward, with the careers that list them. */
  readonly interestHighlights: readonly InterestHighlight[];
  readonly groups: readonly GroupComparison[];
  readonly pairs: readonly PairComparison[];
}

export interface ExplorationOptions {
  readonly groups: ReadonlyArray<{ readonly groupId: string; readonly title: string; readonly careerIds: readonly string[]; readonly reason: string }>;
  readonly pairs: ReadonlyArray<readonly [string, string]>;
}
