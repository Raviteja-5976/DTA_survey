/**
 * SYNTHETIC response fixture for the DevTrack V2 response validator.
 *
 * Built against createSyntheticQuestionBank(): entry i answers question i of
 * that bank, so the bank's `Q` indexes apply here too. These are invented test
 * records, not student data, and contain no personal information.
 */

/** A valid UTC timestamp in the format produced by Date.prototype.toISOString(). */
export const SYNTHETIC_RECORDED_AT = '2026-01-20T10:15:30.000Z';

export function createSyntheticResponses(): Record<string, unknown>[] {
  return [
    {
      questionId: 'q_rating_domain',
      questionVersion: 1,
      type: 'rating',
      status: 'answered',
      scalePoint: 4,
      recordedAt: SYNTHETIC_RECORDED_AT,
    },
    { questionId: 'q_rating_construct_low', questionVersion: 1, type: 'rating', status: 'answered', scalePoint: 2 },
    // A skipped question, with a timestamp written without milliseconds.
    { questionId: 'q_rating_facet', questionVersion: 1, type: 'rating', status: 'skipped', recordedAt: '2026-01-20T10:16:02Z' },
    { questionId: 'q_single_domain', questionVersion: 1, type: 'single_select', status: 'answered', optionId: 'b' },
    // Order of multi-select selections carries no meaning and is kept as submitted.
    { questionId: 'q_multi_domain', questionVersion: 1, type: 'multi_select', status: 'answered', optionIds: ['c', 'a'] },
    { questionId: 'q_scenario_construct', questionVersion: 1, type: 'scenario', status: 'answered', optionId: 'a' },
    { questionId: 'q_scenario_facet', questionVersion: 1, type: 'scenario', status: 'answered', optionId: 'a' },
    { questionId: 'q_learning_rating', questionVersion: 1, type: 'rating', status: 'answered', scalePoint: 5 },
    { questionId: 'q_learning_scenario', questionVersion: 1, type: 'scenario', status: 'answered', optionId: 'b' },
    { questionId: 'q_experience', questionVersion: 1, type: 'experience', status: 'answered', optionId: 'not_yet' },
  ];
}

/** The synthetic response for the question at `index` (see `Q` in syntheticQuestionBank.ts). */
export function createSyntheticResponse(index: number): Record<string, unknown> {
  const response = createSyntheticResponses()[index];
  if (response === undefined) throw new Error(`No synthetic response at index ${index}.`);
  return response;
}
