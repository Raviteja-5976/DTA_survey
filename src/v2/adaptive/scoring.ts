/**
 * DevTrack V2 adaptive engine — evidence statuses and career bands.
 *
 * Implements R2.1 D1 (plurality status rule), D6 (band table incl. CL-42),
 * D5 (leave-one-out sensitivity) and D4 (flags) exactly as written in the
 * blueprint. Adopting these rules is decision #25 (PROPOSED, not approved);
 * they live in this isolated module and do not change the existing
 * descriptive report or the experimental 0–100 mode.
 *
 * No numbers are produced for students: statuses and bands are categories,
 * and counts are reported as counts. Skips and "not tried yet" only update
 * S and U; they are never zero, negative or imputed (ED-2).
 */
import type { CareerProfile } from './profiles.ts';

export type ResponseClass = 'high' | 'middle' | 'low';

export interface TargetCounts {
  readonly H: number;
  readonly M: number;
  readonly L: number;
  readonly U: number;
  readonly S: number;
  /** Answered classes in answer order (for D5 leave-one-out). */
  readonly answers: readonly ResponseClass[];
  readonly exhausted: boolean;
}

export const EMPTY_COUNTS: TargetCounts = Object.freeze({ H: 0, M: 0, L: 0, U: 0, S: 0, answers: Object.freeze([]), exhausted: false });

export function answeredCount(c: TargetCounts): number {
  return c.H + c.M + c.L;
}

export type TargetStatus = 'unfamiliar' | 'skipped' | 'unavailable' | 'none' | 'mixed' | 'high' | 'low' | 'leaning_high' | 'leaning_low' | 'middle';

/** R2.1 D1 status rule, verbatim. */
export function targetStatus(c: Pick<TargetCounts, 'H' | 'M' | 'L' | 'U' | 'S' | 'exhausted'>): TargetStatus {
  const n = c.H + c.M + c.L;
  if (n === 0) {
    if (c.U >= 1) return 'unfamiliar';
    if (c.S >= 1) return 'skipped';
    if (c.exhausted) return 'unavailable';
    return 'none';
  }
  if (c.H >= 1 && c.L >= 1) return 'mixed';
  if (c.H > c.M) return 'high';
  if (c.L > c.M) return 'low';
  if (c.H >= 1 && c.H === c.M) return 'leaning_high';
  if (c.L >= 1 && c.L === c.M) return 'leaning_low';
  return 'middle';
}

/** Response class of a 5-point category after keying (D1 steps 2–3; D1.1 maps: 1–2 low, 3 middle, 4–5 high). */
export function responseClass(category: number, points: number, keyedHigh: boolean): ResponseClass {
  const keyed = keyedHigh ? category : points + 1 - category;
  if (points % 2 === 1) {
    const mid = (points + 1) / 2;
    if (keyed === mid) return 'middle';
    return keyed > mid ? 'high' : 'low';
  }
  return keyed > points / 2 ? 'high' : 'low';
}

export function addAnswer(c: TargetCounts, cls: ResponseClass): TargetCounts {
  return Object.freeze({ ...c, H: c.H + (cls === 'high' ? 1 : 0), M: c.M + (cls === 'middle' ? 1 : 0), L: c.L + (cls === 'low' ? 1 : 0), answers: Object.freeze([...c.answers, cls]) });
}

export type CareerBand = 'stronger' | 'promising' | 'possible_alternative' | 'worth_exploring' | 'less_reflected' | 'insufficient_evidence';

/** D6 display order; insufficient_evidence is shown separately, not as the bottom of a ranking. */
export const BAND_ORDER: readonly CareerBand[] = Object.freeze(['stronger', 'promising', 'possible_alternative', 'worth_exploring', 'less_reflected', 'insufficient_evidence']);

/** Draft student-facing headings from R2.1 D6 [UNRESOLVED #7: pending cognitive testing]. */
export const BAND_HEADINGS: Readonly<Record<CareerBand, string>> = Object.freeze({
  stronger: 'Your answers point here most clearly right now',
  promising: 'Your answers point here, based on fewer answers',
  possible_alternative: 'Some of your answers point here',
  worth_exploring: "You were unsure or haven't tried this yet - worth a look",
  less_reflected: 'Your current answers point elsewhere - interests can change',
  insufficient_evidence: 'Not enough answers to say',
});

export const BAND_NAMES: Readonly<Record<CareerBand, string>> = Object.freeze({
  stronger: 'Stronger current evidence',
  promising: 'Promising',
  possible_alternative: 'Possible alternative',
  worth_exploring: 'Worth exploring',
  less_reflected: 'Less reflected in your current answers',
  insufficient_evidence: 'Insufficient evidence',
});

const MISSING: readonly TargetStatus[] = ['none', 'skipped', 'unavailable'];
const NEGATIVE: readonly TargetStatus[] = ['low', 'leaning_low'];

/** Supportiveness rank (lower = more supportive): high > leaning_high > mixed > middle = unfamiliar > leaning_low > low. */
export function supportRank(s: TargetStatus): number {
  switch (s) {
    case 'high':
      return 0;
    case 'leaning_high':
      return 1;
    case 'mixed':
      return 2;
    case 'middle':
    case 'unfamiliar':
      return 3;
    case 'leaning_low':
      return 4;
    case 'low':
      return 5;
    default:
      return 6;
  }
}

/** R2.1 D6 band rule, checked in the blueprint's order. */
export function careerBand(coreDomains: readonly string[], counts: (domainId: string) => TargetCounts, strongerMinPerCore: number): CareerBand {
  const statuses = coreDomains.map((d) => targetStatus(counts(d)));
  if (statuses.some((s) => MISSING.includes(s))) {
    return statuses.some((s) => NEGATIVE.includes(s)) ? 'less_reflected' : 'insufficient_evidence';
  }
  const least = statuses.reduce((worst, s) => (supportRank(s) > supportRank(worst) ? s : worst), 'high' as TargetStatus);
  if (least === 'high') {
    return coreDomains.every((d) => counts(d).H >= strongerMinPerCore) ? 'stronger' : 'promising';
  }
  if (least === 'leaning_high') return 'promising';
  if (least === 'mixed') return 'possible_alternative';
  if (least === 'middle' || least === 'unfamiliar') return 'worth_exploring';
  return 'less_reflected';
}

export type SensitivityLabel = 'based_on_single_answer' | 'depends_on_one_answer' | 'not_dependent_on_single_answer';

/** D5 leave-one-item-out, for careers in the stronger, promising or possible bands. */
export function sensitivity(coreDomains: readonly string[], counts: (domainId: string) => TargetCounts): SensitivityLabel {
  if (coreDomains.some((d) => answeredCount(counts(d)) === 1)) return 'based_on_single_answer';
  for (const d of coreDomains) {
    const c = counts(d);
    if (answeredCount(c) < 2) continue;
    const base = targetStatus(c);
    for (let skip = 0; skip < c.answers.length; skip += 1) {
      const rest = c.answers.filter((_, i) => i !== skip);
      const reduced = { H: rest.filter((a) => a === 'high').length, M: rest.filter((a) => a === 'middle').length, L: rest.filter((a) => a === 'low').length, U: 0, S: 0, exhausted: false };
      if (targetStatus(reduced) !== base) return 'depends_on_one_answer';
    }
  }
  return 'not_dependent_on_single_answer';
}

export const SENSITIVITY_TEXT: Readonly<Record<SensitivityLabel, string>> = Object.freeze({
  based_on_single_answer: 'Based on a single answer.',
  depends_on_one_answer: 'Depends on one answer: changing one answer would change this.',
  not_dependent_on_single_answer: 'Not dependent on any single answer.',
});

export interface BandedCareer {
  readonly profile: CareerProfile;
  readonly band: CareerBand;
  readonly sensitivity: SensitivityLabel | undefined;
}

export function bandCareers(profiles: readonly CareerProfile[], counts: (domainId: string) => TargetCounts, strongerMinPerCore: number): readonly BandedCareer[] {
  return profiles.map((profile) => {
    const band = careerBand(profile.coreDomains, counts, strongerMinPerCore);
    const shows = band === 'stronger' || band === 'promising' || band === 'possible_alternative';
    return Object.freeze({ profile, band, sensitivity: shows ? sensitivity(profile.coreDomains, counts) : undefined });
  });
}

/**
 * D4 LOW_DIFFERENTIATION: all domain statuses identical. Guard added here: every
 * domain must have at least one answer, so a student who stopped early is not
 * told they "rated most areas the same way".
 */
export function lowDifferentiation(domainIds: readonly string[], counts: (domainId: string) => TargetCounts): boolean {
  if (domainIds.length === 0 || domainIds.some((d) => answeredCount(counts(d)) === 0)) return false;
  const first = targetStatus(counts(domainIds[0]!));
  return domainIds.every((d) => targetStatus(counts(d)) === first);
}
