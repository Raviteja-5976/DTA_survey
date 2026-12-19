import { describe, expect, it } from 'vitest';
import {
  formatQuestionBankIssues,
  validateQuestionBank,
} from '../../src/v2/config/questionBankValidator.ts';
import { validateV2Config } from '../../src/v2/config/validator.ts';
import { isValidCalendarDate } from '../../src/v2/config/validationPrimitives.ts';
import {
  ALLOWED_TYPES_BY_CHANNEL,
  EXPERIENCE_LEVELS,
  QUESTION_TYPES,
  type QuestionBankValidationCode,
  type QuestionBankValidationResult,
} from '../../src/v2/contract/questionTypes.ts';
import type { V2Config } from '../../src/v2/contract/types.ts';
import { createSyntheticConfig } from './fixtures/syntheticConfig.ts';
import {
  Q,
  createSyntheticQuestionBank,
  createSyntheticRatingQuestion,
} from './fixtures/syntheticQuestionBank.ts';

// Test-only convenience type for mutating synthetic fixtures.
type Mutable = Record<string, any>;

function validConfig(mutate?: (cfg: Mutable) => void): V2Config {
  const raw = createSyntheticConfig() as Mutable;
  mutate?.(raw);
  const result = validateV2Config(raw);
  if (!result.ok) {
    throw new Error(`Synthetic config is invalid:\n${JSON.stringify(result.issues, null, 2)}`);
  }
  return result.config;
}

function bank(): Mutable {
  return createSyntheticQuestionBank() as Mutable;
}

function validate(input: unknown, config: V2Config = validConfig()): QuestionBankValidationResult {
  return validateQuestionBank(input, config);
}

function issuesOf(result: QuestionBankValidationResult) {
  if (result.ok) {
    throw new Error('Expected validation to fail, but it succeeded.');
  }
  return result.issues;
}

function expectIssue(result: QuestionBankValidationResult, code: QuestionBankValidationCode, path: string): void {
  const issues = issuesOf(result);
  const match = issues.find((issue) => issue.code === code && issue.path === path);
  expect(match, `Expected ${code} at ${path}. Got:\n${formatQuestionBankIssues(issues)}`).toBeDefined();
}

function expectOnlyIssue(result: QuestionBankValidationResult, code: QuestionBankValidationCode, path: string): void {
  const issues = issuesOf(result);
  expect(issues, formatQuestionBankIssues(issues)).toHaveLength(1);
  expect(issues[0]).toMatchObject({ code, path });
}

describe('V2 question bank — valid synthetic bank', () => {
  it('accepts the synthetic bank and returns it typed', () => {
    const result = validate(bank());
    expect(result.ok, result.ok ? '' : formatQuestionBankIssues(result.issues)).toBe(true);
    if (!result.ok) return;
    expect(result.bank.questions).toHaveLength(10);
  });

  it('covers every supported question type, including learning scenarios and experience', () => {
    const questions = bank().questions as Mutable[];
    expect(new Set(questions.map((q) => q.type))).toEqual(new Set(QUESTION_TYPES));
    expect(questions[Q.learningScenario]).toMatchObject({ type: 'scenario', evidenceTypeId: 'ev_learning' });
    expect(questions[Q.experience]?.options.map((o: Mutable) => o.experienceLevel)).toContain('not_tried_yet');
  });

  it('does not fix the bank size: one question and 450 questions are both valid', () => {
    const single = bank();
    single.questions = [createSyntheticRatingQuestion('only_q')];
    expect(validate(single).ok).toBe(true);

    const large = bank();
    large.questions = Array.from({ length: 450 }, (_, i) => createSyntheticRatingQuestion(`q_${i}`));
    expect(validate(large).ok).toBe(true);
  });

  it('allows experience questions only on the experience channel, and vice versa', () => {
    expect(ALLOWED_TYPES_BY_CHANNEL.experience).toEqual(['experience']);
    for (const channel of ['domain', 'construct', 'facet', 'learning'] as const) {
      expect(ALLOWED_TYPES_BY_CHANNEL[channel]).not.toContain('experience');
    }
  });
});

describe('V2 question bank — empty and malformed banks', () => {
  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an array', []],
    ['a string', 'bank'],
  ])('rejects %s at the root', (_label, input) => {
    expectOnlyIssue(validate(input), 'INVALID_TYPE', '$');
  });

  it('rejects a missing, non-array or empty questions collection', () => {
    const missing = bank();
    delete missing.questions;
    expectOnlyIssue(validate(missing), 'MISSING_FIELD', 'questions');

    const notArray = bank();
    notArray.questions = { q1: {} };
    expectOnlyIssue(validate(notArray), 'INVALID_TYPE', 'questions');

    const empty = bank();
    empty.questions = [];
    expectOnlyIssue(validate(empty), 'EMPTY_COLLECTION', 'questions');
  });

  it('requires a schema version', () => {
    const b = bank();
    delete b.schemaVersion;
    expectOnlyIssue(validate(b), 'MISSING_FIELD', '$.schemaVersion');
  });

  it('rejects non-object and sparse question entries', () => {
    const b = bank();
    b.questions[0] = 'q_rating_domain';
    b.questions.length = 12; // creates holes at indexes 10 and 11
    const result = validate(b);
    expectIssue(result, 'INVALID_TYPE', 'questions[0]');
    expectIssue(result, 'INVALID_TYPE', 'questions[10]');
    expectIssue(result, 'INVALID_TYPE', 'questions[11]');
  });
});

describe('V2 question bank — duplicate IDs', () => {
  it('rejects duplicate question IDs and names the first definition', () => {
    const b = bank();
    b.questions[Q.experience].id = 'q_rating_domain';
    const result = validate(b);
    expectOnlyIssue(result, 'DUPLICATE_ID', `questions[${Q.experience}].id`);
    expect(issuesOf(result)[0]?.message).toContain('questions[0]');
  });

  it('rejects duplicate option IDs within choice and experience questions', () => {
    const b = bank();
    b.questions[Q.singleDomain].options[1].id = 'a';
    b.questions[Q.experience].options[2].id = 'once';
    const result = validate(b);
    expectIssue(result, 'DUPLICATE_OPTION_ID', `questions[${Q.singleDomain}].options[1].id`);
    expectIssue(result, 'DUPLICATE_OPTION_ID', `questions[${Q.experience}].options[2].id`);
  });

  it('allows the same option ID in different questions', () => {
    // Fixture already reuses option IDs "a" and "b" across questions.
    expect(validate(bank()).ok).toBe(true);
  });
});

describe('V2 question bank — references', () => {
  it('rejects unknown evidence types', () => {
    const b = bank();
    b.questions[Q.ratingDomain].evidenceTypeId = 'ev_missing';
    expectOnlyIssue(validate(b), 'UNKNOWN_REFERENCE', `questions[${Q.ratingDomain}].evidenceTypeId`);
  });

  it('rejects unknown construct, facet and domain targets', () => {
    const b = bank();
    b.questions[Q.ratingConstructLow].measures.targetId = 'con_missing';
    b.questions[Q.scenarioFacet].options[0].measures.targetId = 'fac_missing';
    b.questions[Q.singleDomain].options[0].measures.targetId = 'dom_missing';
    const result = validate(b);
    expectIssue(result, 'UNKNOWN_REFERENCE', `questions[${Q.ratingConstructLow}].measures.targetId`);
    expectIssue(result, 'UNKNOWN_REFERENCE', `questions[${Q.scenarioFacet}].options[0].measures.targetId`);
    expectIssue(result, 'UNKNOWN_REFERENCE', `questions[${Q.singleDomain}].options[0].measures.targetId`);
  });

  it('requires experience questions to refer to a configured domain', () => {
    const b = bank();
    b.questions[Q.experience].subjectDomainId = 'con_one';
    expectOnlyIssue(validate(b), 'UNKNOWN_REFERENCE', `questions[${Q.experience}].subjectDomainId`);
  });
});

describe('V2 question bank — missing or malformed fields', () => {
  it('reports missing text, metadata and rubric', () => {
    const b = bank();
    delete b.questions[0].text;
    delete b.questions[1].metadata;
    delete b.questions[2].rubric;
    const result = validate(b);
    expectIssue(result, 'MISSING_FIELD', 'questions[0].text');
    expectIssue(result, 'MISSING_FIELD', 'questions[1].metadata');
    expectIssue(result, 'MISSING_FIELD', 'questions[2].rubric');
  });

  it.each([0, -1, 1.5, '1', null])('rejects metadata version %j', (version) => {
    const b = bank();
    b.questions[0].metadata.version = version;
    expectOnlyIssue(validate(b), 'INVALID_VERSION', 'questions[0].metadata.version');
  });

  it('rejects invalid status, pool, author and enemy group', () => {
    const b = bank();
    b.questions[0].metadata.status = 'live';
    b.questions[1].metadata.pool = 'bonus';
    b.questions[2].metadata.author = '';
    b.questions[3].metadata.enemyGroup = 'bad group';
    const result = validate(b);
    expectIssue(result, 'INVALID_ENUM_VALUE', 'questions[0].metadata.status');
    expectIssue(result, 'INVALID_ENUM_VALUE', 'questions[1].metadata.pool');
    expectIssue(result, 'INVALID_TYPE', 'questions[2].metadata.author');
    expectIssue(result, 'INVALID_ID', 'questions[3].metadata.enemyGroup');
  });

  it('accepts a valid enemy group', () => {
    const b = bank();
    b.questions[0].metadata.enemyGroup = 'grp_alpha_interest';
    expect(validate(b).ok).toBe(true);
  });

  it('validates review records and rejects authors reviewing their own question', () => {
    const b = bank();
    const reviews = b.questions[Q.ratingDomain].metadata.reviews;
    reviews[0].role = 'editor';
    reviews[1].date = '16/01/2026';
    reviews.push({ reviewerId: 'synthetic-author', role: 'approver', decision: 'approved', date: '2026-01-17' });
    const base = `questions[${Q.ratingDomain}].metadata.reviews`;
    const result = validate(b);
    expectIssue(result, 'INVALID_ENUM_VALUE', `${base}[0].role`);
    expectIssue(result, 'INVALID_DATE', `${base}[1].date`);
    expectIssue(result, 'REVIEWER_IS_AUTHOR', `${base}[2].reviewerId`);
  });

  it('requires a scenario context for scenario questions', () => {
    const b = bank();
    delete b.questions[Q.scenarioConstruct].scenarioContext;
    expectOnlyIssue(validate(b), 'MISSING_FIELD', `questions[${Q.scenarioConstruct}].scenarioContext`);
  });
});

describe('V2 question bank — unsupported question types', () => {
  it.each(['likert_matrix', 'ranking', 'free_text', 'RATING', 7, null])('rejects question type %j', (type) => {
    const b = bank();
    b.questions[0].type = type;
    expectOnlyIssue(validate(b), 'UNSUPPORTED_QUESTION_TYPE', 'questions[0].type');
  });

  it('reports a missing question type', () => {
    const b = bank();
    delete b.questions[0].type;
    expectOnlyIssue(validate(b), 'MISSING_FIELD', 'questions[0].type');
  });
});

describe('V2 question bank — options and response configuration', () => {
  it('requires at least two options', () => {
    const b = bank();
    b.questions[Q.scenarioConstruct].options.pop();
    expectOnlyIssue(validate(b), 'INVALID_OPTIONS', `questions[${Q.scenarioConstruct}].options`);
  });

  it('rejects options that are not an array', () => {
    const b = bank();
    b.questions[Q.singleDomain].options = 'a,b';
    expectOnlyIssue(validate(b), 'INVALID_OPTIONS', `questions[${Q.singleDomain}].options`);
  });

  it('requires label and rationale on choice options', () => {
    const b = bank();
    delete b.questions[Q.singleDomain].options[0].label;
    delete b.questions[Q.singleDomain].options[1].rationale;
    const result = validate(b);
    expectIssue(result, 'MISSING_FIELD', `questions[${Q.singleDomain}].options[0].label`);
    expectIssue(result, 'MISSING_FIELD', `questions[${Q.singleDomain}].options[1].rationale`);
  });

  it('requires a measurement unless the option is the none option', () => {
    const b = bank();
    delete b.questions[Q.singleDomain].options[0].measures;
    expectOnlyIssue(validate(b), 'MISSING_FIELD', `questions[${Q.singleDomain}].options[0].measures`);
  });

  it('rejects more than one none option and none options that measure something', () => {
    const b = bank();
    const options = b.questions[Q.multiDomain].options;
    options.push({ id: 'none2', label: 'Also none', rationale: 'Test.', isNoneOption: true });
    options[3].measures = { targetId: 'dom_alpha', pole: 'high' };
    const result = validate(b);
    expectIssue(result, 'INVALID_OPTIONS', `questions[${Q.multiDomain}].options`);
    expectIssue(result, 'UNEXPECTED_FIELD', `questions[${Q.multiDomain}].options[3].measures`);
  });

  it('rejects a non-boolean isNoneOption', () => {
    const b = bank();
    b.questions[Q.singleDomain].options[2].isNoneOption = 'yes';
    expectOnlyIssue(validate(b), 'INVALID_TYPE', `questions[${Q.singleDomain}].options[2].isNoneOption`);
  });

  it.each([0, 3, 1.5, '2', undefined])('rejects multi-select maxSelections %j', (max) => {
    const b = bank();
    if (max === undefined) delete b.questions[Q.multiDomain].maxSelections;
    else b.questions[Q.multiDomain].maxSelections = max;
    const code = max === undefined ? 'MISSING_FIELD' : 'INVALID_SELECTION_LIMIT';
    expectOnlyIssue(validate(b), code, `questions[${Q.multiDomain}].maxSelections`);
  });

  it('rejects fields that belong to another question type', () => {
    const b = bank();
    b.questions[Q.singleDomain].maxSelections = 1;
    b.questions[Q.ratingDomain].options = [];
    b.questions[Q.singleDomain].scale = { points: 5, anchors: [] };
    const result = validate(b);
    expectIssue(result, 'UNEXPECTED_FIELD', `questions[${Q.singleDomain}].maxSelections`);
    expectIssue(result, 'UNEXPECTED_FIELD', `questions[${Q.ratingDomain}].options`);
    expectIssue(result, 'UNEXPECTED_FIELD', `questions[${Q.singleDomain}].scale`);
  });

  it.each([
    ['too few points', { points: 1, anchors: ['Only'] }, 'points'],
    ['non-integer points', { points: 4.5, anchors: ['a', 'b', 'c', 'd'] }, 'points'],
    ['anchor count mismatch', { points: 5, anchors: ['a', 'b', 'c'] }, 'anchors'],
    ['anchors not an array', { points: 3, anchors: 'a,b,c' }, 'anchors'],
  ])('rejects a rating scale with %s', (_label, scale, field) => {
    const b = bank();
    b.questions[Q.ratingDomain].scale = scale;
    expectOnlyIssue(validate(b), 'INVALID_SCALE', `questions[${Q.ratingDomain}].scale.${field}`);
  });

  it('rejects empty anchor labels', () => {
    const b = bank();
    b.questions[Q.ratingDomain].scale.anchors[2] = ' ';
    expectOnlyIssue(validate(b), 'INVALID_SCALE', `questions[${Q.ratingDomain}].scale.anchors[2]`);
  });

  it('does not fix the number of scale points', () => {
    const b = bank();
    b.questions[Q.ratingDomain].scale = { points: 7, anchors: ['1', '2', '3', '4', '5', '6', '7'] };
    expect(validate(b).ok).toBe(true);
  });

  it('requires a keying rationale for reverse-keyed construct ratings (low pole)', () => {
    const b = bank();
    delete b.questions[Q.ratingConstructLow].rubric.keyingRationale;
    expectOnlyIssue(validate(b), 'MISSING_FIELD', `questions[${Q.ratingConstructLow}].rubric.keyingRationale`);
  });
});

describe('V2 question bank — low measurement pole vs reverse keying (regression)', () => {
  it('does not require a keying rationale for a facet rating at the low pole', () => {
    // A facet's low pole is a substantive preference (its configured lowPole), not reverse keying.
    const b = bank();
    b.questions[Q.ratingFacet].measures.pole = 'low';
    const result = validate(b);
    expect(result.ok, result.ok ? '' : formatQuestionBankIssues(result.issues)).toBe(true);
  });

  it('still accepts an optional keying rationale on facet ratings at either pole', () => {
    const b = bank();
    b.questions[Q.ratingFacet].measures.pole = 'low';
    b.questions[Q.ratingFacet].rubric.keyingRationale = 'Test-only note documenting negated wording.';
    b.questions[Q.ratingDomain].rubric.keyingRationale = 'Test-only note on a regular-keyed statement.';
    expect(validate(b).ok).toBe(true);
  });

  it.each([
    ['domain', Q.ratingDomain],
    ['learning construct', Q.learningRating],
  ])('still requires a keying rationale for a reverse-keyed %s rating', (_label, index) => {
    const b = bank();
    b.questions[index].measures.pole = 'low';
    expectOnlyIssue(validate(b), 'MISSING_FIELD', `questions[${index}].rubric.keyingRationale`);
  });

  it('rejects a blank keying rationale on a reverse-keyed rating', () => {
    const b = bank();
    b.questions[Q.ratingConstructLow].rubric.keyingRationale = '   ';
    expectOnlyIssue(validate(b), 'MISSING_FIELD', `questions[${Q.ratingConstructLow}].rubric.keyingRationale`);
  });

  it('reports only the unknown target, not a keying rationale, when a low-pole target is unknown', () => {
    const b = bank();
    b.questions[Q.ratingConstructLow].measures.targetId = 'con_missing';
    delete b.questions[Q.ratingConstructLow].rubric.keyingRationale;
    expectOnlyIssue(validate(b), 'UNKNOWN_REFERENCE', `questions[${Q.ratingConstructLow}].measures.targetId`);
  });
});

describe('V2 question bank — question-to-target mappings', () => {
  it('rejects targets that do not match the evidence channel', () => {
    const b = bank();
    b.questions[Q.ratingDomain].measures.targetId = 'con_one'; // domain channel → construct
    b.questions[Q.ratingConstructLow].measures.targetId = 'dom_alpha'; // construct channel → domain
    b.questions[Q.ratingFacet].measures.targetId = 'con_two'; // facet channel → construct
    const result = validate(b);
    expectIssue(result, 'TARGET_CHANNEL_MISMATCH', `questions[${Q.ratingDomain}].measures.targetId`);
    expectIssue(result, 'TARGET_CHANNEL_MISMATCH', `questions[${Q.ratingConstructLow}].measures.targetId`);
    expectIssue(result, 'TARGET_CHANNEL_MISMATCH', `questions[${Q.ratingFacet}].measures.targetId`);
  });

  it.each([undefined, 'middle', 'HIGH', 1])('rejects measurement pole %j', (pole) => {
    const b = bank();
    if (pole === undefined) delete b.questions[Q.ratingFacet].measures.pole;
    else b.questions[Q.ratingFacet].measures.pole = pole;
    const code = pole === undefined ? 'MISSING_FIELD' : 'INVALID_ENUM_VALUE';
    expectOnlyIssue(validate(b), code, `questions[${Q.ratingFacet}].measures.pole`);
  });

  it('rejects malformed measurement objects', () => {
    const b = bank();
    b.questions[Q.ratingFacet].measures = 'fac_x';
    expectOnlyIssue(validate(b), 'INVALID_TYPE', `questions[${Q.ratingFacet}].measures`);
  });

  it('rejects choice questions where every option measures the same target and pole', () => {
    const b = bank();
    b.questions[Q.scenarioConstruct].options[1].measures = { targetId: 'con_one', pole: 'high' };
    expectOnlyIssue(validate(b), 'NO_ALTERNATIVE_TARGETS', `questions[${Q.scenarioConstruct}].options`);
  });

  it('accepts opposite poles of one facet as alternatives', () => {
    // q_scenario_facet already contrasts fac_y low vs high.
    expect(validate(bank()).ok).toBe(true);
  });

  it('rejects question types not allowed on the evidence channel', () => {
    const b = bank();
    b.questions[Q.ratingDomain].evidenceTypeId = 'ev_experience'; // rating on experience channel
    b.questions[Q.experience].evidenceTypeId = 'ev_interest'; // experience on domain channel
    const result = validate(b);
    expectIssue(result, 'TYPE_CHANNEL_MISMATCH', `questions[${Q.ratingDomain}].type`);
    expectIssue(result, 'TYPE_CHANNEL_MISMATCH', `questions[${Q.experience}].type`);
  });
});

describe('V2 question bank — learning willingness stays reported only', () => {
  it('rejects a career-suitability question that measures the learning construct', () => {
    const b = bank();
    b.questions[Q.ratingConstructLow].measures.targetId = 'con_learning';
    expectOnlyIssue(validate(b), 'REPORTED_ONLY_TARGET_MISUSED', `questions[${Q.ratingConstructLow}].measures.targetId`);
  });

  it('rejects learning options hidden inside a construct scenario', () => {
    const b = bank();
    b.questions[Q.scenarioConstruct].options[0].measures.targetId = 'con_learning';
    expectIssue(
      validate(b),
      'REPORTED_ONLY_TARGET_MISUSED',
      `questions[${Q.scenarioConstruct}].options[0].measures.targetId`
    );
  });

  it('rejects learning-channel questions that measure a ranked construct', () => {
    const b = bank();
    b.questions[Q.learningRating].measures.targetId = 'con_one';
    expectOnlyIssue(validate(b), 'TARGET_CHANNEL_MISMATCH', `questions[${Q.learningRating}].measures.targetId`);
  });

  it('follows whichever construct the configuration designates as reported only', () => {
    const config = validConfig((cfg) => {
      cfg.evidenceTypes[3].reportedConstructId = 'con_two';
      for (const career of cfg.careers) career.constructTiers = { con_one: 'P' };
    });
    const result = validateQuestionBank(bank(), config);
    const misused = issuesOf(result).filter((i) => i.code === 'REPORTED_ONLY_TARGET_MISUSED');
    expect(misused.map((i) => i.path)).toEqual([`questions[${Q.scenarioConstruct}].options[1].measures.targetId`]);
  });
});

describe('V2 question bank — experience questions', () => {
  it('requires a "not_tried_yet" option', () => {
    const b = bank();
    b.questions[Q.experience].options.shift();
    expectOnlyIssue(validate(b), 'MISSING_NOT_TRIED_YET', `questions[${Q.experience}].options`);
  });

  it('treats "not_tried_yet" as a plain category with no score or value', () => {
    const b = bank();
    b.questions[Q.experience].options[0].score = -1;
    b.questions[Q.experience].options[1].value = 1;
    const result = validate(b);
    expectIssue(result, 'SCORING_FIELD_NOT_ALLOWED', `questions[${Q.experience}].options[0].score`);
    expectIssue(result, 'SCORING_FIELD_NOT_ALLOWED', `questions[${Q.experience}].options[1].value`);
    expect(EXPERIENCE_LEVELS[0]).toBe('not_tried_yet');
  });

  it('rejects unknown and duplicate experience levels', () => {
    const b = bank();
    b.questions[Q.experience].options[1].experienceLevel = 'expert';
    b.questions[Q.experience].options[3].experienceLevel = 'tried_a_few_times';
    const result = validate(b);
    expectIssue(result, 'INVALID_ENUM_VALUE', `questions[${Q.experience}].options[1].experienceLevel`);
    expectIssue(result, 'DUPLICATE_EXPERIENCE_LEVEL', `questions[${Q.experience}].options[3].experienceLevel`);
  });

  it('rejects experience options that try to measure a ranked target', () => {
    const b = bank();
    b.questions[Q.experience].options[3].measures = { targetId: 'dom_alpha', pole: 'high' };
    expectOnlyIssue(validate(b), 'UNEXPECTED_FIELD', `questions[${Q.experience}].options[3].measures`);
  });

  it('accepts an experience question that offers only some levels, as long as "not_tried_yet" is present', () => {
    const b = bank();
    b.questions[Q.experience].options = b.questions[Q.experience].options.slice(0, 2);
    expect(validate(b).ok).toBe(true);
  });
});

describe('V2 question bank — no scoring coefficients or correct answers', () => {
  it.each(['weight', 'loading', 'score', 'signals', 'coefficient', 'careerAffinityHints'])(
    'rejects scoring field "%s" on a question',
    (field) => {
      const b = bank();
      b.questions[Q.ratingDomain][field] = 0.5;
      expectOnlyIssue(validate(b), 'SCORING_FIELD_NOT_ALLOWED', `questions[${Q.ratingDomain}].${field}`);
    }
  );

  it('rejects scoring fields on choice options', () => {
    const b = bank();
    b.questions[Q.singleDomain].options[0].weight = 0.9;
    expectOnlyIssue(validate(b), 'SCORING_FIELD_NOT_ALLOWED', `questions[${Q.singleDomain}].options[0].weight`);
  });

  it('rejects correct-answer markers', () => {
    const b = bank();
    b.questions[Q.scenarioConstruct].correctOptionId = 'a';
    b.questions[Q.singleDomain].options[0].isCorrect = true;
    const result = validate(b);
    expectIssue(result, 'CORRECT_ANSWER_NOT_ALLOWED', `questions[${Q.scenarioConstruct}].correctOptionId`);
    expectIssue(result, 'CORRECT_ANSWER_NOT_ALLOWED', `questions[${Q.singleDomain}].options[0].isCorrect`);
  });
});

describe('V2 question bank — strict unknown-field rejection (regression)', () => {
  it('rejects the reproduced bug: score-like fields that were previously accepted', () => {
    const b = bank();
    b.questions[Q.experience].options[0].scorePenalty = -1; // on the "not_tried_yet" option
    b.questions[Q.ratingDomain].suitabilityWeight = 0.4;
    const result = validate(b);
    expectIssue(result, 'SCORING_FIELD_NOT_ALLOWED', `questions[${Q.experience}].options[0].scorePenalty`);
    expectIssue(result, 'SCORING_FIELD_NOT_ALLOWED', `questions[${Q.ratingDomain}].suitabilityWeight`);
    expect(issuesOf(result)).toHaveLength(2);
  });

  it.each<[string, (b: Mutable) => void, string]>([
    ['bank root', (b) => { b.notes = 'x'; }, '$.notes'],
    ['question', (b) => { b.questions[0].notes = 'x'; }, 'questions[0].notes'],
    ['metadata', (b) => { b.questions[0].metadata.priority = 'high'; }, 'questions[0].metadata.priority'],
    ['review', (b) => { b.questions[0].metadata.reviews[0].comment = 'ok'; }, 'questions[0].metadata.reviews[0].comment'],
    ['rubric', (b) => { b.questions[1].rubric.notes = 'x'; }, 'questions[1].rubric.notes'],
    ['rating measurement', (b) => { b.questions[2].measures.strength = 'strong'; }, 'questions[2].measures.strength'],
    ['rating scale', (b) => { b.questions[0].scale.labels = []; }, 'questions[0].scale.labels'],
    [
      'choice option',
      (b) => { b.questions[Q.singleDomain].options[0].tooltip = 'x'; },
      `questions[${Q.singleDomain}].options[0].tooltip`,
    ],
    [
      'choice-option measurement',
      (b) => { b.questions[Q.scenarioFacet].options[1].measures.note = 'x'; },
      `questions[${Q.scenarioFacet}].options[1].measures.note`,
    ],
    [
      'experience option',
      (b) => { b.questions[Q.experience].options[0].hint = 'x'; },
      `questions[${Q.experience}].options[0].hint`,
    ],
  ])('rejects an unknown field on the %s with its exact path', (_label, mutate, path) => {
    const b = bank();
    mutate(b);
    expectOnlyIssue(validate(b), 'UNKNOWN_FIELD', path);
  });

  it.each<[string, (b: Mutable) => void, string]>([
    ['metadata', (b) => { b.questions[0].metadata.difficultyWeight = 2; }, 'questions[0].metadata.difficultyWeight'],
    ['review', (b) => { b.questions[0].metadata.reviews[1].score = 4; }, 'questions[0].metadata.reviews[1].score'],
    ['measurement', (b) => { b.questions[1].measures.loading = 0.7; }, 'questions[1].measures.loading'],
    ['scale', (b) => { b.questions[0].scale.bonusPoints = 1; }, 'questions[0].scale.bonusPoints'],
    [
      'choice option',
      (b) => { b.questions[Q.multiDomain].options[2].affinityHint = 0.9; },
      `questions[${Q.multiDomain}].options[2].affinityHint`,
    ],
  ])('classifies nested score-like fields on the %s as scoring data', (_label, mutate, path) => {
    const b = bank();
    mutate(b);
    expectOnlyIssue(validate(b), 'SCORING_FIELD_NOT_ALLOWED', path);
  });

  it('classifies unknown correct-answer-like fields as correct-answer markers', () => {
    const b = bank();
    b.questions[Q.scenarioConstruct].options[0].correctness = 'best';
    expectOnlyIssue(
      validate(b),
      'CORRECT_ANSWER_NOT_ALLOWED',
      `questions[${Q.scenarioConstruct}].options[0].correctness`
    );
  });

  it('reports misspelled fields instead of stripping them, listing the allowed fields', () => {
    const b = bank();
    b.questions[Q.scenarioConstruct].scenarioContex = 'typo';
    const result = validate(b);
    expectIssue(result, 'UNKNOWN_FIELD', `questions[${Q.scenarioConstruct}].scenarioContex`);
    const message = issuesOf(result).find((i) => i.code === 'UNKNOWN_FIELD')?.message ?? '';
    expect(message).toContain('"scenarioContext"');
    expect(message).toContain('Remove it or correct the spelling');
    // The original object is not modified.
    expect(b.questions[Q.scenarioConstruct].scenarioContex).toBe('typo');
  });

  it('treats choice-option fields on experience options as misplaced, not unknown', () => {
    const b = bank();
    b.questions[Q.experience].options[1].rationale = 'Should not be here.';
    expectOnlyIssue(validate(b), 'UNEXPECTED_FIELD', `questions[${Q.experience}].options[1].rationale`);
  });

  it('reports every unknown field across many nesting levels in one pass', () => {
    const b = bank();
    b.extra = true;
    b.questions[0].metadata.reviews[0].extra = true;
    b.questions[Q.singleDomain].options[1].measures.extra = true;
    b.questions[Q.experience].options[3].extra = true;
    const issues = issuesOf(validate(b));
    expect(issues.map((i) => [i.code, i.path])).toEqual([
      ['UNKNOWN_FIELD', '$.extra'],
      ['UNKNOWN_FIELD', 'questions[0].metadata.reviews[0].extra'],
      ['UNKNOWN_FIELD', `questions[${Q.singleDomain}].options[1].measures.extra`],
      ['UNKNOWN_FIELD', `questions[${Q.experience}].options[3].extra`],
    ]);
  });

  it('still accepts every documented field, including all optional metadata', () => {
    const b = bank();
    b.questions[Q.ratingDomain].metadata.enemyGroup = 'grp_alpha';
    b.questions[Q.ratingDomain].metadata.reviews.push({
      reviewerId: 'synthetic-approver',
      role: 'approver',
      decision: 'approved',
      date: '2026-01-20',
    });
    const result = validate(b);
    expect(result.ok, result.ok ? '' : formatQuestionBankIssues(result.issues)).toBe(true);
    if (!result.ok) return;
    expect(new Set(result.bank.questions.map((q) => q.type))).toEqual(new Set(QUESTION_TYPES));
  });
});

describe('V2 question bank — review dates are real calendar dates (regression)', () => {
  function withReviewDate(date: string): QuestionBankValidationResult {
    const b = bank();
    b.questions[Q.ratingDomain].metadata.reviews[0].date = date;
    return validate(b);
  }
  const datePath = `questions[${Q.ratingDomain}].metadata.reviews[0].date`;

  it.each([
    ['2025-02-30', 'February 30th'],
    ['2025-13-01', 'month 13'],
    ['2025-00-10', 'month 00'],
    ['2025-04-31', 'April 31st'],
    ['2025-01-00', 'day 00'],
    ['2025-01-32', 'day 32'],
    ['0000-01-01', 'year 0000'],
  ])('rejects impossible date %s (%s)', (date) => {
    expectOnlyIssue(withReviewDate(date), 'INVALID_DATE', datePath);
  });

  it.each([
    ['2024-02-29', 'divisible by 4'],
    ['2028-02-29', 'divisible by 4'],
    ['2000-02-29', 'divisible by 400'],
  ])('accepts valid leap day %s (%s)', (date) => {
    expect(withReviewDate(date).ok).toBe(true);
  });

  it.each([
    ['2025-02-29', 'not divisible by 4'],
    ['2027-02-29', 'not divisible by 4'],
    ['1900-02-29', 'century not divisible by 400'],
    ['2100-02-29', 'century not divisible by 400'],
  ])('rejects invalid leap day %s (%s)', (date) => {
    expectOnlyIssue(withReviewDate(date), 'INVALID_DATE', datePath);
  });

  it.each(['2025-01-01', '2025-02-28', '2025-04-30', '2025-12-31'])('accepts ordinary date %s', (date) => {
    expect(withReviewDate(date).ok).toBe(true);
  });

  it.each(['2025-2-3', '25-02-03', '2025/02/03', '2025-02-03T00:00:00Z', ' 2025-02-03'])(
    'still rejects malformed date text %j',
    (date) => {
      expectOnlyIssue(withReviewDate(date), 'INVALID_DATE', datePath);
    }
  );

  it('checks calendar validity directly', () => {
    expect(isValidCalendarDate('2024-02-29')).toBe(true);
    expect(isValidCalendarDate('2023-02-29')).toBe(false);
    expect(isValidCalendarDate('2025-02-30')).toBe(false);
    expect(isValidCalendarDate('2025-13-01')).toBe(false);
  });
});

describe('V2 question bank — reporting', () => {
  it('collects issues from many questions in one pass with actionable messages', () => {
    const b = bank();
    b.questions[0].type = 'ranking';
    b.questions[Q.experience].options.shift();
    b.questions[Q.ratingConstructLow].measures.targetId = 'con_learning';
    b.questions[Q.multiDomain].maxSelections = 9;
    const issues = issuesOf(validate(b));
    expect(new Set(issues.map((i) => i.code))).toEqual(
      new Set([
        'UNSUPPORTED_QUESTION_TYPE',
        'MISSING_NOT_TRIED_YET',
        'REPORTED_ONLY_TARGET_MISUSED',
        'INVALID_SELECTION_LIMIT',
      ])
    );
    for (const issue of issues) {
      expect(issue.path.length).toBeGreaterThan(0);
      expect(issue.message.length).toBeGreaterThan(20);
    }
    expect(formatQuestionBankIssues(issues).split('\n')).toHaveLength(issues.length);
  });

  it('never throws on unserializable values', () => {
    const circular: Mutable = {};
    circular.self = circular;
    const b = bank();
    b.questions[0].type = circular;
    b.questions[1].metadata.version = 1n;
    b.questions[Q.ratingFacet].measures.pole = circular;
    expect(() => validate(b)).not.toThrow();
    expect(validate(b).ok).toBe(false);
  });
});
