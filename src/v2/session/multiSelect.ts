/**
 * DevTrack V2 — multi-select interface rules (blueprint §7.4, U-11).
 *
 * Rule 1 (a submitted answer may not combine "none of these" with another
 * option) is enforced by the Task 4 response validator. This helper applies
 * rules 2 and 3 while a student is still choosing:
 * - choosing any other option clears "none of these";
 * - choosing "none of these" clears every other selection.
 * It also refuses to add an option beyond the question's maxSelections. It
 * never decides what a student meant; it only applies these rules.
 */
import type { MultiSelectQuestion } from '../contract/questionTypes.ts';

export type ToggleOutcome =
  | 'added'
  | 'removed'
  | 'none_cleared_others'
  | 'others_cleared_none'
  | 'limit_reached'
  | 'unknown_option';

export interface ToggleResult {
  readonly selected: readonly string[];
  readonly outcome: ToggleOutcome;
}

/** Toggles `optionId` in the current selection and returns the new selection, in choice order. */
export function toggleMultiSelectOption(
  question: MultiSelectQuestion,
  selected: readonly string[],
  optionId: string
): ToggleResult {
  const option = question.options.find((o) => o.id === optionId);
  const current = [...selected];
  if (option === undefined) return Object.freeze({ selected: Object.freeze(current), outcome: 'unknown_option' });
  if (current.includes(optionId)) {
    return Object.freeze({ selected: Object.freeze(current.filter((id) => id !== optionId)), outcome: 'removed' });
  }
  const noneIds = new Set(question.options.filter((o) => o.isNoneOption === true).map((o) => o.id));
  if (noneIds.has(optionId)) {
    return Object.freeze({ selected: Object.freeze([optionId]), outcome: current.length > 0 ? 'none_cleared_others' : 'added' });
  }
  const withoutNone = current.filter((id) => !noneIds.has(id));
  if (withoutNone.length >= question.maxSelections) {
    return Object.freeze({ selected: Object.freeze(current), outcome: 'limit_reached' });
  }
  return Object.freeze({
    selected: Object.freeze([...withoutNone, optionId]),
    outcome: withoutNone.length < current.length ? 'others_cleared_none' : 'added',
  });
}
