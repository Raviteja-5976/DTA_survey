/**
 * DevTrack V2 — EXPERIMENTAL calculation contract.
 *
 * Transparent, reproducible numbers computed from the evidence profile
 * (Task 6). They are DESCRIPTIVE SUMMARIES OF ANSWERS on a 0–100 scale:
 * not probabilities, not percentages of suitability, not ability measures and
 * not validated scores. No reliability evidence exists for any of them (V-05),
 * and the career mapping they use is an unreviewed design hypothesis (U-01).
 *
 * Research doc §19 item 8 says no score, ranking or percentage is shown to
 * students before Stage C–D evidence; an engineering prototype must be
 * labelled experimental. This contract is therefore a separate, opt-in mode:
 * the approved descriptive report (Task 8) does not depend on it.
 *
 * Rules (see docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md):
 * - only rating answers on the domain, construct and facet channels are used
 *   (U-07); learning willingness and experience are never read;
 * - skipped and unanswered statements are left out, never counted as zero;
 * - every statement counts once (equal weight); P/S tiers and L/M/H targets
 *   are never turned into weights (U-05): tiers only decide which component a
 *   target belongs to, and facet targets only decide a direction.
 */

export const CALCULATION_RULES_VERSION = 'v2-calculation-experimental-0.1';

/** The descriptive index runs from 0 to 100; its midpoint is the middle of the rating scale. */
export const INDEX_SCALE = Object.freeze({ min: 0, max: 100, midpoint: 50 } as const);

/** An exact rational value between 0 and 1 (index = numerator / denominator × 100), used to decide ties exactly. */
export interface ExactFraction {
  readonly numerator: number;
  readonly denominator: number;
}

export interface StatementContribution {
  readonly questionId: string;
  readonly questionVersion: number;
  readonly scalePoint: number;
  readonly scalePoints: number;
  readonly anchor: string;
  readonly pole: 'high' | 'low';
  /** (scalePoint − 1) / (scalePoints − 1) × 100. */
  readonly rescaled: number;
  /** rescaled for a high-pole statement; 100 − rescaled for a low-pole statement. */
  readonly oriented: number;
}

/**
 * - not_in_form: the form has no rating statement for this target;
 * - no_answers: it has some, but none was answered (all skipped or unanswered);
 * - single_statement: exactly one statement was answered;
 * - several_statements: two or more were answered.
 */
export type CoverageStatus = 'not_in_form' | 'no_answers' | 'single_statement' | 'several_statements';

export interface TargetCalculation {
  readonly channel: 'domain' | 'construct' | 'facet';
  readonly targetId: string;
  readonly name: string;
  /** Facets only: 0 means fully toward lowPole, 100 fully toward highPole. */
  readonly lowPole?: string;
  readonly highPole?: string;
  readonly statementsInForm: number;
  readonly answered: number;
  readonly skipped: number;
  readonly unanswered: number;
  readonly coverage: CoverageStatus;
  /** Mean of the oriented answered statements, 0–100; null when nothing was answered. */
  readonly index: number | null;
  readonly exact: ExactFraction | null;
  readonly contributions: readonly StatementContribution[];
  /** The arithmetic, e.g. "(75 + 100) / 2 = 87.5". */
  readonly formula: string;
}

export type ComponentKind = 'main_interest' | 'related_interest' | 'main_thinking' | 'related_thinking' | 'work_style';
export const COMPONENT_KINDS: readonly ComponentKind[] = Object.freeze(['main_interest', 'related_interest', 'main_thinking', 'related_thinking', 'work_style'] as const);

/**
 * - lowest: the smallest input (main interest: every main area should be liked);
 * - mean: the equal-weighted average of the inputs that have answers.
 */
export type ComponentRule = 'lowest' | 'mean';

export interface ComponentInput {
  readonly channel: 'domain' | 'construct' | 'facet';
  readonly targetId: string;
  readonly name: string;
  /** The career's tier (P/S) or facet target (L/H) for this input. */
  readonly careerLevel: 'P' | 'S' | 'L' | 'H';
  /** The target's own index (facets: toward the high pole); null when unanswered. */
  readonly targetIndex: number | null;
  /** The value used: the index, or for an L facet target 100 − index. Null when unanswered. */
  readonly value: number | null;
}

export interface CareerComponent {
  readonly kind: ComponentKind;
  readonly rule: ComponentRule;
  readonly index: number | null;
  readonly exact: ExactFraction | null;
  /** Targets this component is defined over, and how many of them have answers. */
  readonly mapped: number;
  readonly withEvidence: number;
  readonly inputs: readonly ComponentInput[];
  /** Facets with an M target are not used (no direction); listed for transparency. */
  readonly excluded: readonly string[];
  readonly formula: string;
}

/**
 * - calculated: every main interest area has answers;
 * - partial: some main interest areas have answers and some do not;
 * - insufficient_evidence: no main interest area has answers.
 */
export type CareerCalculationStatus = 'calculated' | 'partial' | 'insufficient_evidence';

/**
 * - leading: main-interest index above the scale midpoint (50);
 * - related_to_leading: not leading, but in a related group or comparison pair with a leading direction;
 * - other: has a main-interest index, neither of the above;
 * - insufficient_evidence: no main-interest index.
 */
export type CareerPlacement = 'leading' | 'related_to_leading' | 'other' | 'insufficient_evidence';

export interface EvidencePoint {
  readonly kind: ComponentKind;
  readonly targetId: string;
  readonly name: string;
  readonly value: number;
}

export interface CareerCalculation {
  readonly careerId: string;
  readonly name: string;
  readonly status: CareerCalculationStatus;
  readonly placement: CareerPlacement;
  readonly mainInterest: CareerComponent;
  readonly relatedInterest: CareerComponent;
  readonly mainThinking: CareerComponent;
  readonly relatedThinking: CareerComponent;
  readonly workStyle: CareerComponent;
  /** 1 + the number of directions with a strictly higher main-interest index; null without one. Ties share a position. */
  readonly orderPosition: number | null;
  /** Other directions with exactly the same main-interest index. */
  readonly tiedWith: readonly string[];
  /** Inputs above the midpoint, below it, and without answers. */
  readonly supporting: readonly EvidencePoint[];
  readonly weaker: readonly EvidencePoint[];
  readonly missing: readonly { readonly kind: ComponentKind; readonly targetId: string; readonly name: string }[];
}

export interface TieGroup {
  readonly index: number;
  readonly exact: ExactFraction;
  /** Configuration order within the tie. */
  readonly careerIds: readonly string[];
}

export type MainInterestRelation = 'first_higher' | 'second_higher' | 'tied' | 'not_comparable';

export interface ComponentDifference {
  readonly kind: ComponentKind;
  readonly first: number | null;
  readonly second: number | null;
}

export interface PairCalculation {
  readonly firstCareerId: string;
  readonly secondCareerId: string;
  /** The related group it comes from, or undefined for a comparison pair. */
  readonly groupId: string | undefined;
  readonly mainInterest: MainInterestRelation;
  readonly components: readonly ComponentDifference[];
}

export interface CareerComparisonCalculation {
  /** Every direction with a main-interest index, highest first; equal values form one group. */
  readonly ordering: readonly TieGroup[];
  readonly leading: readonly TieGroup[];
  readonly relatedToLeading: readonly string[];
  readonly other: readonly TieGroup[];
  readonly insufficientEvidence: readonly string[];
  readonly pairs: readonly PairCalculation[];
}

export interface CareerCalculationResult {
  readonly rulesVersion: string;
  readonly experimental: true;
  readonly sessionId: string;
  readonly evidenceRulesVersion: string;
  readonly configSchemaVersion: string;
  readonly scale: typeof INDEX_SCALE;
  /** All configured domains, constructs (excluding report-only ones) and facets, in configuration order. */
  readonly domains: readonly TargetCalculation[];
  readonly constructs: readonly TargetCalculation[];
  readonly facets: readonly TargetCalculation[];
  /** All configured careers, in configuration order. */
  readonly careers: readonly CareerCalculation[];
  readonly comparison: CareerComparisonCalculation;
  /** Plain-language statement of every rule used, for the report. */
  readonly method: readonly string[];
}
