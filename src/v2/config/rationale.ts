/**
 * DevTrack V2 — the written-rationale check for review records.
 *
 * Shared by the question-bank validator and the review-integrity checks
 * (src/v2/review/reviewIntegrity.ts), so config does not import review.
 */

/** [PROPOSED] Minimum rationale length in characters (after trimming). */
export const MIN_RATIONALE_CHARS = 40;
/** [PROPOSED] Minimum distinct words in a rationale. */
export const MIN_RATIONALE_WORDS = 6;

const PLACEHOLDER_TEXT = /\b(lorem ipsum|todo|tbd|tbc|placeholder|fill in|xxx+|to be (written|added|completed))\b/i;

/** Why a rationale cannot serve as written reasons, or undefined when it can. */
export function rationaleProblem(text: unknown): string | undefined {
  if (typeof text !== 'string') return 'the rationale is missing';
  const trimmed = text.trim();
  if (trimmed === '') return 'the rationale is empty';
  if (PLACEHOLDER_TEXT.test(trimmed)) return 'the rationale contains placeholder text';
  if (trimmed.length < MIN_RATIONALE_CHARS) return `the rationale is shorter than ${MIN_RATIONALE_CHARS} characters`;
  const words = new Set(trimmed.toLowerCase().split(/[^\p{L}\p{N}']+/u).filter((w) => w.length > 0));
  if (words.size < MIN_RATIONALE_WORDS) return `the rationale has fewer than ${MIN_RATIONALE_WORDS} different words`;
  return undefined;
}
