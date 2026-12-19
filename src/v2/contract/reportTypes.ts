/**
 * DevTrack V2 — results report contract (Task 8).
 *
 * A structured, student-facing report built from the evidence profile
 * (Task 6) and career exploration (Task 7). It contains plain-language text
 * and counts of statements, never scores, percentages, rankings or
 * confidence values. Report wording for uncertainty is itself unresolved
 * (blueprint U-09): the wording here is a provisional draft for review.
 *
 * Two modes (2026-12-19):
 * - descriptive (default, the approved Task 8 report): categories and counts only;
 * - experimental_calculation (opt-in): adds the transparent 0–100 values of
 *   contract/calculationTypes.ts, each with its formula, coverage and
 *   limitations. Research doc §19 item 8 and §20.4 govern whether students may
 *   ever see this mode; it exists for engineering and manual testing.
 */
import type { SessionState } from './sessionTypes.ts';

export const REPORT_RULES_VERSION = 'v2-report-provisional-0.2';

export type ReportStatus = 'complete' | 'incomplete' | 'abandoned';
export type ReportMode = 'descriptive' | 'experimental_calculation';

export interface ReportLine {
  readonly id: string;
  readonly name: string;
  /** Plain-language explanation of the answers behind this line. */
  readonly detail: string;
}

export interface PreferenceSummary {
  readonly leaningToward: readonly ReportLine[];
  readonly leaningAway: readonly ReportLine[];
  readonly mixedOrMiddle: readonly ReportLine[];
  readonly noInformation: readonly ReportLine[];
}

export interface CareerSection {
  readonly careerId: string;
  readonly name: string;
  readonly description: string;
  readonly distinction: string;
  readonly notes: readonly string[];
  /** Answers consistent with this direction's provisional profile. */
  readonly whyItAppears: readonly string[];
  /** Answers that differ from it. */
  readonly whatDiffers: readonly string[];
  /** Parts of its profile with no answers. */
  readonly notAskedOrAnswered: readonly string[];
  readonly tryThis: string;
}

/** One interest area, thinking preference or work preference, in configuration order. */
export interface AreaResult {
  readonly id: string;
  readonly name: string;
  /** How many of its statements were answered, skipped or left unanswered. */
  readonly coverage: string;
  /** Plain-language description of the answers (both modes). */
  readonly result: string;
  /** Experimental mode only: the 0–100 value as displayed, or undefined without answers. */
  readonly value?: string;
  /** Experimental mode only: the arithmetic behind the value. */
  readonly calculation?: string;
}

/** One of the 16 directions, in configuration order. Every direction appears, whatever the evidence. */
export interface CareerOverview {
  readonly careerId: string;
  readonly name: string;
  /** Descriptive category from the main interest areas (Task 7 rule). */
  readonly category: string;
  readonly coverage: string;
  readonly fits: readonly string[];
  readonly differs: readonly string[];
  readonly noInformation: readonly string[];
  readonly explanation: string;
  readonly compareWith: readonly string[];
  /** Experimental mode only. */
  readonly calculation?: {
    readonly position: string;
    readonly lines: readonly string[];
  };
}

/** Experimental mode only: the provisional ordered comparison. */
export interface CalculatedComparison {
  readonly leading: readonly string[];
  readonly relatedAlternatives: readonly string[];
  readonly otherDirections: readonly string[];
  readonly insufficientEvidence: readonly string[];
  readonly pairDifferences: readonly string[];
  readonly note: string;
}

export interface RelatedSection {
  readonly title: string;
  readonly statement: string;
  readonly details: readonly string[];
}

export interface AssessmentReport {
  readonly rulesVersion: string;
  /** Always true until the instrument has validity evidence (research doc §19 item 8). */
  readonly experimental: true;
  readonly mode: ReportMode;
  readonly status: ReportStatus;
  readonly sessionState: SessionState;
  readonly notice: readonly string[];
  readonly summary: {
    readonly total: number;
    readonly answered: number;
    readonly skipped: number;
    readonly unanswered: number;
    readonly statusText: string;
  };
  readonly interests: PreferenceSummary;
  readonly thinking: PreferenceSummary;
  readonly work: readonly ReportLine[];
  /** Reported separately; never used for careers. */
  readonly learning: readonly ReportLine[];
  /** Reported separately; never used for careers. */
  readonly experience: readonly ReportLine[];
  readonly careers: {
    readonly connected: readonly CareerSection[];
    readonly mixedSignals: readonly CareerSection[];
    /** Names only: directions whose main interest areas the answers did not point toward. */
    readonly notConnected: readonly string[];
    /** Names only: directions with no answers about their main interest areas. */
    readonly insufficientEvidence: readonly string[];
  };
  readonly related: readonly RelatedSection[];
  /** All 15 interest areas, 8 thinking preferences and 6 work preferences, in configuration order. */
  readonly areas: {
    readonly interests: readonly AreaResult[];
    readonly thinking: readonly AreaResult[];
    readonly work: readonly AreaResult[];
  };
  /** All 16 directions, in configuration order. */
  readonly allCareers: readonly CareerOverview[];
  /** Experimental mode only. */
  readonly comparison?: CalculatedComparison;
  /** Experimental mode only: every calculation rule in plain language. */
  readonly method?: readonly string[];
  readonly missingInformation: readonly string[];
  readonly limitations: readonly string[];
  readonly nextSteps: readonly string[];
  readonly provenance: {
    readonly sessionId: string;
    readonly formId: string;
    readonly formVersion: number;
    readonly bankSchemaVersion: string;
    readonly configSchemaVersion: string;
    readonly evidenceRulesVersion: string;
    readonly explorationRulesVersion: string;
    /** Experimental mode only. */
    readonly calculationRulesVersion?: string;
  };
}
