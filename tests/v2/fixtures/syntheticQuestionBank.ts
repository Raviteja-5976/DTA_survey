/**
 * SYNTHETIC question-bank fixture for the DevTrack V2 question-bank validator.
 *
 * Built against createSyntheticConfig(). Question wording, IDs and mappings are
 * placeholders for testing validator behaviour only. They are NOT real
 * assessment questions and must never be administered to students.
 */

function metadata(pool: 'core' | 'adaptive' = 'adaptive'): Record<string, unknown> {
  return { version: 1, status: 'draft', pool, author: 'synthetic-author' };
}

function scale5(): Record<string, unknown> {
  return {
    points: 5,
    anchors: ['Test anchor 1', 'Test anchor 2', 'Test anchor 3', 'Test anchor 4', 'Test anchor 5'],
  };
}

/**
 * Index of each fixture question, for readable test mutations. Frozen so that a
 * test cannot change an index and silently point later tests at other questions.
 */
export const Q = Object.freeze({
  ratingDomain: 0,
  ratingConstructLow: 1,
  ratingFacet: 2,
  singleDomain: 3,
  multiDomain: 4,
  scenarioConstruct: 5,
  scenarioFacet: 6,
  learningRating: 7,
  learningScenario: 8,
  experience: 9,
} as const);

export function createSyntheticQuestionBank(): Record<string, unknown> {
  return {
    schemaVersion: 'test-0',
    questions: [
      {
        id: 'q_rating_domain',
        type: 'rating',
        evidenceTypeId: 'ev_interest',
        text: 'Synthetic rating statement about domain alpha.',
        measures: { targetId: 'dom_alpha', pole: 'high' },
        scale: scale5(),
        metadata: {
          ...metadata('core'),
          status: 'reviewed',
          reviews: [
            { reviewerId: 'synthetic-reviewer-1', role: 'content', decision: 'approved', date: '2026-01-15' },
            { reviewerId: 'synthetic-reviewer-2', role: 'language_fairness', decision: 'approved', date: '2026-01-16' },
          ],
        },
        rubric: { purpose: 'Test-only purpose.' },
      },
      {
        id: 'q_rating_construct_low',
        type: 'rating',
        evidenceTypeId: 'ev_thinking',
        text: 'Synthetic reverse-keyed statement about construct one.',
        measures: { targetId: 'con_one', pole: 'low' },
        scale: scale5(),
        metadata: metadata('core'),
        rubric: { purpose: 'Test-only purpose.', keyingRationale: 'Test-only keying rationale.' },
      },
      {
        id: 'q_rating_facet',
        type: 'rating',
        evidenceTypeId: 'ev_work',
        text: 'Synthetic statement about facet x.',
        measures: { targetId: 'fac_x', pole: 'high' },
        scale: scale5(),
        metadata: metadata(),
        rubric: { purpose: 'Test-only purpose.' },
      },
      {
        id: 'q_single_domain',
        type: 'single_select',
        evidenceTypeId: 'ev_interest',
        text: 'Synthetic single-select question.',
        options: [
          { id: 'a', label: 'Test option A', rationale: 'Test rationale.', measures: { targetId: 'dom_alpha', pole: 'high' } },
          { id: 'b', label: 'Test option B', rationale: 'Test rationale.', measures: { targetId: 'dom_beta', pole: 'high' } },
          { id: 'none', label: 'None of these', rationale: 'Allows no preference.', isNoneOption: true },
        ],
        metadata: metadata(),
        rubric: { purpose: 'Test-only purpose.' },
      },
      {
        id: 'q_multi_domain',
        type: 'multi_select',
        evidenceTypeId: 'ev_interest',
        text: 'Synthetic multi-select question.',
        maxSelections: 2,
        options: [
          { id: 'a', label: 'Test option A', rationale: 'Test rationale.', measures: { targetId: 'dom_alpha', pole: 'high' } },
          { id: 'b', label: 'Test option B', rationale: 'Test rationale.', measures: { targetId: 'dom_beta', pole: 'high' } },
          { id: 'c', label: 'Test option C', rationale: 'Test rationale.', measures: { targetId: 'dom_gamma', pole: 'high' } },
          { id: 'none', label: 'None of these', rationale: 'Allows no preference.', isNoneOption: true },
        ],
        metadata: metadata(),
        rubric: { purpose: 'Test-only purpose.' },
      },
      {
        id: 'q_scenario_construct',
        type: 'scenario',
        evidenceTypeId: 'ev_thinking',
        scenarioContext: 'Synthetic test situation.',
        text: 'Synthetic scenario question about constructs.',
        options: [
          { id: 'a', label: 'Test option A', rationale: 'Test rationale.', measures: { targetId: 'con_one', pole: 'high' } },
          { id: 'b', label: 'Test option B', rationale: 'Test rationale.', measures: { targetId: 'con_two', pole: 'high' } },
        ],
        metadata: metadata(),
        rubric: { purpose: 'Test-only purpose.' },
      },
      {
        id: 'q_scenario_facet',
        type: 'scenario',
        evidenceTypeId: 'ev_work',
        scenarioContext: 'Synthetic test situation.',
        text: 'Synthetic scenario question about facet y.',
        options: [
          { id: 'a', label: 'Test option A', rationale: 'Test rationale.', measures: { targetId: 'fac_y', pole: 'low' } },
          { id: 'b', label: 'Test option B', rationale: 'Test rationale.', measures: { targetId: 'fac_y', pole: 'high' } },
        ],
        metadata: metadata(),
        rubric: { purpose: 'Test-only purpose.' },
      },
      {
        id: 'q_learning_rating',
        type: 'rating',
        evidenceTypeId: 'ev_learning',
        text: 'Synthetic learning-willingness statement.',
        measures: { targetId: 'con_learning', pole: 'high' },
        scale: scale5(),
        metadata: metadata('core'),
        rubric: { purpose: 'Test-only purpose.' },
      },
      {
        id: 'q_learning_scenario',
        type: 'scenario',
        evidenceTypeId: 'ev_learning',
        scenarioContext: 'Synthetic test situation about learning something unfamiliar.',
        text: 'Synthetic learning-willingness scenario.',
        options: [
          { id: 'a', label: 'Test option A', rationale: 'Test rationale.', measures: { targetId: 'con_learning', pole: 'high' } },
          { id: 'b', label: 'Test option B', rationale: 'Test rationale.', measures: { targetId: 'con_learning', pole: 'low' } },
        ],
        metadata: metadata(),
        rubric: { purpose: 'Test-only purpose.' },
      },
      {
        id: 'q_experience',
        type: 'experience',
        evidenceTypeId: 'ev_experience',
        subjectDomainId: 'dom_alpha',
        text: 'Synthetic experience question.',
        options: [
          { id: 'not_yet', label: 'Not tried yet', experienceLevel: 'not_tried_yet' },
          { id: 'once', label: 'Tried once', experienceLevel: 'tried_once' },
          { id: 'few', label: 'Tried a few times', experienceLevel: 'tried_a_few_times' },
          { id: 'regular', label: 'Do it regularly', experienceLevel: 'do_regularly' },
        ],
        metadata: metadata('core'),
        rubric: { purpose: 'Test-only purpose.' },
      },
    ],
  };
}

/** A valid adaptive rating question with the given ID, for size tests. */
export function createSyntheticRatingQuestion(id: string): Record<string, unknown> {
  return {
    id,
    type: 'rating',
    evidenceTypeId: 'ev_interest',
    text: `Synthetic rating statement ${id}.`,
    measures: { targetId: 'dom_beta', pole: 'high' },
    scale: scale5(),
    metadata: metadata(),
    rubric: { purpose: 'Test-only purpose.' },
  };
}
