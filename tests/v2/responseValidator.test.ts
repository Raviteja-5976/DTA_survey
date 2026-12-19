import fs from 'node:fs';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import * as responseValidatorModule from '../../src/v2/config/responseValidator.ts';
import {
  formatResponseIssues,
  validateResponse,
  validateResponseSet,
} from '../../src/v2/config/responseValidator.ts';
import { validateQuestionBank } from '../../src/v2/config/questionBankValidator.ts';
import { validateV2Config } from '../../src/v2/config/validator.ts';
import {
  MAX_DESCRIBED_STRING_LENGTH,
  describeValue,
  isValidUtcTimestamp,
} from '../../src/v2/config/validationPrimitives.ts';
import {
  EXPERIENCE_LEVELS,
  QUESTION_TYPES,
  type ExperienceLevel,
  type Question,
  type QuestionBank,
} from '../../src/v2/contract/questionTypes.ts';
import {
  ANSWER_FIELD_BY_TYPE,
  RESPONSE_SET_MODES,
  RESPONSE_STATUSES,
  type ResponseSetMode,
  type ResponseSetOptions,
  type ResponseStatus,
  type ResponseSetValidationResult,
  type ResponseValidationCode,
  type ResponseValidationResult,
} from '../../src/v2/contract/responseTypes.ts';
import { createSyntheticConfig } from './fixtures/syntheticConfig.ts';
import { Q, createSyntheticQuestionBank } from './fixtures/syntheticQuestionBank.ts';
import {
  SYNTHETIC_RECORDED_AT,
  createSyntheticResponse,
  createSyntheticResponses,
} from './fixtures/syntheticResponses.ts';

// Test-only convenience type for mutating synthetic fixtures.
type Mutable = Record<string, any>;
type AnyResult = ResponseValidationResult | ResponseSetValidationResult;

/** The synthetic bank, optionally mutated, passed through the real Task 1 and Task 2 validators. */
function validatedBank(mutate?: (bank: Mutable) => void): QuestionBank {
  const config = validateV2Config(createSyntheticConfig());
  if (!config.ok) throw new Error('Synthetic config is invalid.');
  const raw = createSyntheticQuestionBank() as Mutable;
  mutate?.(raw);
  const result = validateQuestionBank(raw, config.config);
  if (!result.ok) throw new Error(`Synthetic bank is invalid:\n${JSON.stringify(result.issues, null, 2)}`);
  return result.bank;
}

function questionAt(index: number, mutate?: (question: Mutable) => void): Question {
  const bank = validatedBank(mutate === undefined ? undefined : (b) => mutate(b.questions[index]));
  const question = bank.questions[index];
  if (question === undefined) throw new Error(`No synthetic question at index ${index}.`);
  return question;
}

/** The synthetic response for question `index`, with `changes` applied. */
function response(index: number, changes: Mutable = {}): Mutable {
  return { ...createSyntheticResponse(index), ...changes };
}

function without(record: Mutable, field: string): Mutable {
  const copy = { ...record };
  delete copy[field];
  return copy;
}

/** Options as an untyped caller (JavaScript, JSON, a command line) could pass them. */
function untyped(options: unknown): ResponseSetOptions {
  return options as ResponseSetOptions;
}

function check(index: number, input: unknown): ResponseValidationResult {
  return validateResponse(input, questionAt(index));
}

function issuesOf(result: AnyResult) {
  if (result.ok) throw new Error('Expected validation to fail, but it succeeded.');
  return result.issues;
}

function expectValid(result: AnyResult): void {
  expect(result.ok, result.ok ? '' : formatResponseIssues(result.issues)).toBe(true);
}

function expectIssue(result: AnyResult, code: ResponseValidationCode, path: string): void {
  const issues = issuesOf(result);
  const match = issues.find((issue) => issue.code === code && issue.path === path);
  expect(match, `Expected ${code} at ${path}. Got:\n${formatResponseIssues(issues)}`).toBeDefined();
}

function expectOnlyIssue(result: AnyResult, code: ResponseValidationCode, path: string): void {
  const issues = issuesOf(result);
  expect(issues, formatResponseIssues(issues)).toHaveLength(1);
  expect(issues[0]).toMatchObject({ code, path });
}

/** Freezes recursively (cycle-safe), so any write by the validator would throw. */
function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

const OPTION_ID_BY_LEVEL: Readonly<Record<ExperienceLevel, string>> = {
  not_tried_yet: 'not_yet',
  tried_once: 'once',
  tried_a_few_times: 'few',
  do_regularly: 'regular',
};

describe('V2 responses — valid synthetic responses', () => {
  it('accepts a valid response to every synthetic question and returns a fresh copy', () => {
    const bank = validatedBank();
    createSyntheticResponses().forEach((input, index) => {
      const result = validateResponse(input, bank.questions[index]!);
      expectValid(result);
      if (!result.ok) return;
      expect(result.response).toStrictEqual(input);
      expect(result.response).not.toBe(input);
    });
  });

  it('covers every Task 2 question type and both response statuses', () => {
    const responses = createSyntheticResponses();
    expect(new Set(responses.map((r) => r.type))).toEqual(new Set(QUESTION_TYPES));
    expect(new Set(responses.map((r) => r.status))).toEqual(new Set(RESPONSE_STATUSES));
    expect(Object.keys(ANSWER_FIELD_BY_TYPE).sort()).toEqual([...QUESTION_TYPES].sort());
  });
});

describe('V2 responses — rating', () => {
  it.each([2, 5, 7])('accepts exactly the points of a configured %i-point scale', (points) => {
    const question = questionAt(Q.ratingDomain, (q) => {
      q.scale = { points, anchors: Array.from({ length: points }, (_, i) => `Test anchor ${i + 1}`) };
    });
    for (let point = 1; point <= points; point += 1) {
      expectValid(validateResponse(response(Q.ratingDomain, { scalePoint: point }), question));
    }
    for (const outside of [0, -1, points + 1]) {
      const result = validateResponse(response(Q.ratingDomain, { scalePoint: outside }), question);
      expectOnlyIssue(result, 'INVALID_SCALE_POINT', 'response.scalePoint');
    }
  });

  it.each([
    ['string', '3'],
    ['fractional', 3.5],
    ['NaN', Number.NaN],
    ['infinite', Number.POSITIVE_INFINITY],
    ['boolean', true],
    ['null', null],
    ['bigint', 3n],
    ['object', { value: 3 }],
    ['array', [3]],
  ])('rejects a %s scale point', (_label, scalePoint) => {
    expectOnlyIssue(check(Q.ratingDomain, response(Q.ratingDomain, { scalePoint })), 'INVALID_TYPE', 'response.scalePoint');
  });

  it('requires a scale point on an answered rating', () => {
    const result = check(Q.ratingDomain, without(response(Q.ratingDomain), 'scalePoint'));
    expectOnlyIssue(result, 'MISSING_FIELD', 'response.scalePoint');
  });

  it('rejects option fields on a rating response', () => {
    expectOnlyIssue(check(Q.ratingDomain, response(Q.ratingDomain, { optionId: 'a' })), 'UNEXPECTED_FIELD', 'response.optionId');
  });

  it('does not judge a scale point against a different version of the question', () => {
    // Version 2 has three points; the answer (point 5) was given to version 1.
    const question = questionAt(Q.ratingDomain, (q) => {
      q.metadata.version = 2;
      q.scale = { points: 3, anchors: ['Test anchor 1', 'Test anchor 2', 'Test anchor 3'] };
    });
    const result = validateResponse(response(Q.ratingDomain, { scalePoint: 5 }), question);
    expectOnlyIssue(result, 'QUESTION_VERSION_MISMATCH', 'response.questionVersion');
  });
});

describe('V2 responses — single-select', () => {
  it('accepts each configured option, including "none of these" on its own', () => {
    for (const optionId of ['a', 'b', 'none']) {
      expectValid(check(Q.singleDomain, response(Q.singleDomain, { optionId })));
    }
  });

  it('rejects unknown option IDs, including option labels used as IDs', () => {
    for (const optionId of ['c', 'Test option A', 'A']) {
      expectOnlyIssue(check(Q.singleDomain, response(Q.singleDomain, { optionId })), 'UNKNOWN_OPTION', 'response.optionId');
    }
  });

  it('rejects multiple or duplicated selections', () => {
    for (const optionId of [['a', 'b'], ['a', 'a']]) {
      expectOnlyIssue(check(Q.singleDomain, response(Q.singleDomain, { optionId })), 'INVALID_TYPE', 'response.optionId');
    }
    const asMulti = without(response(Q.singleDomain, { optionIds: ['a', 'b'] }), 'optionId');
    const result = check(Q.singleDomain, asMulti);
    expectIssue(result, 'UNEXPECTED_FIELD', 'response.optionIds');
    expectIssue(result, 'MISSING_FIELD', 'response.optionId');
    expect(issuesOf(result)).toHaveLength(2);
  });

  it.each([
    ['number', 1],
    ['empty string', ''],
    ['blank string', '   '],
    ['null', null],
    ['object', { id: 'a' }],
  ])('rejects a %s option ID', (_label, optionId) => {
    expectOnlyIssue(check(Q.singleDomain, response(Q.singleDomain, { optionId })), 'INVALID_TYPE', 'response.optionId');
  });

  it('rejects a response that belongs to another question without judging its option', () => {
    const result = check(Q.singleDomain, response(Q.singleDomain, { questionId: 'q_scenario_construct', optionId: 'zzz' }));
    expectOnlyIssue(result, 'QUESTION_ID_MISMATCH', 'response.questionId');
  });
});

describe('V2 responses — multi-select', () => {
  it('accepts one or more distinct options up to the selection limit, in any order', () => {
    for (const optionIds of [['a'], ['b', 'a'], ['c', 'b']]) {
      expectValid(check(Q.multiDomain, response(Q.multiDomain, { optionIds })));
    }
  });

  it('rejects an empty selection and explains the alternatives', () => {
    const result = check(Q.multiDomain, response(Q.multiDomain, { optionIds: [] }));
    expectOnlyIssue(result, 'EMPTY_SELECTION', 'response.optionIds');
    expect(issuesOf(result)[0]?.message).toContain('none of these');
  });

  it('rejects more selections than maxSelections allows', () => {
    const result = check(Q.multiDomain, response(Q.multiDomain, { optionIds: ['a', 'b', 'c'] }));
    expectOnlyIssue(result, 'SELECTION_LIMIT_EXCEEDED', 'response.optionIds');
  });

  it('rejects a duplicated option, pointing at the repeat and its first occurrence', () => {
    const result = check(Q.multiDomain, response(Q.multiDomain, { optionIds: ['a', 'b', 'a'] }));
    expectOnlyIssue(result, 'DUPLICATE_SELECTION', 'response.optionIds[2]');
    expect(issuesOf(result)[0]?.message).toContain('optionIds[0]');
  });

  it('rejects unknown options without counting them toward the limit', () => {
    const result = check(Q.multiDomain, response(Q.multiDomain, { optionIds: ['a', 'b', 'zzz'] }));
    expectOnlyIssue(result, 'UNKNOWN_OPTION', 'response.optionIds[2]');
  });

  it('rejects malformed, sparse and non-array selections', () => {
    // eslint-disable-next-line no-sparse-arrays
    const sparse = ['a', , 'b'];
    expectOnlyIssue(check(Q.multiDomain, response(Q.multiDomain, { optionIds: sparse })), 'INVALID_TYPE', 'response.optionIds[1]');
    expectOnlyIssue(check(Q.multiDomain, response(Q.multiDomain, { optionIds: ['a', 7] })), 'INVALID_TYPE', 'response.optionIds[1]');
    for (const optionIds of ['a', { 0: 'a' }, null]) {
      expectOnlyIssue(check(Q.multiDomain, response(Q.multiDomain, { optionIds })), 'INVALID_TYPE', 'response.optionIds');
    }
  });

  it('accepts "none of these" selected on its own (case 1)', () => {
    expectValid(check(Q.multiDomain, response(Q.multiDomain, { optionIds: ['none'] })));
  });

  it.each([[['none', 'a']], [['a', 'none']], [['b', 'none', 'a']]])(
    'rejects "none of these" submitted with other options %j (cases 2 and 5)',
    (optionIds) => {
      const result = check(Q.multiDomain, response(Q.multiDomain, { optionIds }));
      expectOnlyIssue(result, 'NONE_OPTION_NOT_EXCLUSIVE', 'response.optionIds');
    }
  );

  it('identifies "none of these" by its isNoneOption marker, not by its ID or label', () => {
    const question = questionAt(Q.multiDomain, (q) => {
      q.options[3].id = 'nothing_applies'; // the real none option, renamed
      q.options[3].label = 'Something else';
      q.options[2].id = 'none'; // a measuring option that only looks like "none"
      q.options[2].label = 'None of these';
    });
    const conflicting = validateResponse(response(Q.multiDomain, { optionIds: ['nothing_applies', 'a'] }), question);
    expectOnlyIssue(conflicting, 'NONE_OPTION_NOT_EXCLUSIVE', 'response.optionIds');
    expectValid(validateResponse(response(Q.multiDomain, { optionIds: ['none', 'a'] }), question));
  });

  it('rejects response-side markers that try to express "none of these"', () => {
    for (const marker of ['noneOfThese', 'isNoneOption', 'none']) {
      const result = check(Q.multiDomain, response(Q.multiDomain, { optionIds: ['a'], [marker]: true }));
      expectOnlyIssue(result, 'UNKNOWN_FIELD', `response.${marker}`);
    }
  });

  it('does not invent a "none of these" option for questions that have none', () => {
    // Task 2 does not require every multi-select question to offer one.
    const question = questionAt(Q.multiDomain, (q) => {
      q.options.pop();
    });
    expectOnlyIssue(validateResponse(response(Q.multiDomain, { optionIds: ['none'] }), question), 'UNKNOWN_OPTION', 'response.optionIds[0]');
    expectValid(validateResponse(response(Q.multiDomain, { optionIds: ['a', 'c'] }), question));
  });

  it('never repairs a conflicting selection (clearing it is an interface rule, cases 3 and 4)', () => {
    const input = deepFreeze(response(Q.multiDomain, { optionIds: ['a', 'none'] }));
    const snapshot = JSON.stringify(input);
    expectOnlyIssue(check(Q.multiDomain, input), 'NONE_OPTION_NOT_EXCLUSIVE', 'response.optionIds');
    expect(JSON.stringify(input)).toBe(snapshot);
  });

  it('returns valid selections as a new array in submitted order', () => {
    const input = deepFreeze(response(Q.multiDomain, { optionIds: ['c', 'a'] }));
    const result = check(Q.multiDomain, input);
    expectValid(result);
    if (!result.ok) return;
    const optionIds = (result.response as Mutable).optionIds;
    expect(optionIds).toEqual(['c', 'a']);
    expect(optionIds).not.toBe(input.optionIds);
  });
});

describe('V2 responses — scenario', () => {
  it('accepts a configured choice and keeps the scenario context out of the response', () => {
    for (const optionId of ['a', 'b']) {
      const result = check(Q.scenarioConstruct, response(Q.scenarioConstruct, { optionId }));
      expectValid(result);
      if (result.ok) expect(Object.keys(result.response)).not.toContain('scenarioContext');
    }
    const withContext = response(Q.scenarioConstruct, { scenarioContext: 'Synthetic test situation.' });
    expectOnlyIssue(check(Q.scenarioConstruct, withContext), 'UNKNOWN_FIELD', 'response.scenarioContext');
  });

  it('rejects a choice the scenario does not offer', () => {
    expectOnlyIssue(check(Q.scenarioConstruct, response(Q.scenarioConstruct, { optionId: 'c' })), 'UNKNOWN_OPTION', 'response.optionId');
  });

  it('rejects a missing selection', () => {
    const result = check(Q.scenarioConstruct, without(response(Q.scenarioConstruct), 'optionId'));
    expectOnlyIssue(result, 'MISSING_FIELD', 'response.optionId');
  });

  it('rejects malformed scenario payloads', () => {
    expectOnlyIssue(check(Q.scenarioConstruct, response(Q.scenarioConstruct, { optionId: { id: 'a' } })), 'INVALID_TYPE', 'response.optionId');
    const asMulti = without(response(Q.scenarioConstruct, { optionIds: ['a'] }), 'optionId');
    const result = check(Q.scenarioConstruct, asMulti);
    expectIssue(result, 'UNEXPECTED_FIELD', 'response.optionIds');
    expectIssue(result, 'MISSING_FIELD', 'response.optionId');
  });

  it('rejects an answer to a different scenario question', () => {
    expectOnlyIssue(check(Q.scenarioConstruct, response(Q.scenarioFacet)), 'QUESTION_ID_MISMATCH', 'response.questionId');
  });
});

describe('V2 responses — experience', () => {
  it.each(EXPERIENCE_LEVELS)('accepts the "%s" experience level', (level) => {
    expectValid(check(Q.experience, response(Q.experience, { optionId: OPTION_ID_BY_LEVEL[level] })));
  });

  it('records "not_tried_yet" exactly like every other level: no value, score or penalty', () => {
    const shapes = EXPERIENCE_LEVELS.map((level) => {
      const result = check(Q.experience, response(Q.experience, { optionId: OPTION_ID_BY_LEVEL[level] }));
      if (!result.ok) throw new Error(formatResponseIssues(result.issues));
      const { optionId: _optionId, ...rest } = result.response as Mutable;
      return { keys: Object.keys(result.response).sort(), rest };
    });
    for (const shape of shapes) expect(shape).toStrictEqual(shapes[0]);
    expect(shapes[0]?.keys).toEqual(['optionId', 'questionId', 'questionVersion', 'status', 'type']);
  });

  it('rejects experience categories the question does not offer', () => {
    expectOnlyIssue(check(Q.experience, response(Q.experience, { optionId: 'expert' })), 'UNKNOWN_OPTION', 'response.optionId');
    // A question may offer only some levels (it must still offer "not_tried_yet").
    const question = questionAt(Q.experience, (q) => {
      q.options = q.options.filter((option: Mutable) => option.id !== 'regular');
    });
    const result = validateResponse(response(Q.experience, { optionId: 'regular' }), question);
    expectOnlyIssue(result, 'UNKNOWN_OPTION', 'response.optionId');
  });

  it('records the chosen option ID, not a level written into the response', () => {
    const result = check(Q.experience, without(response(Q.experience, { experienceLevel: 'not_tried_yet' }), 'optionId'));
    expectIssue(result, 'UNKNOWN_FIELD', 'response.experienceLevel');
    expectIssue(result, 'MISSING_FIELD', 'response.optionId');
    expect(issuesOf(result)).toHaveLength(2);
  });

  it('rejects a response of the wrong type for an experience question', () => {
    const asRating = without(response(Q.experience, { type: 'rating', scalePoint: 1 }), 'optionId');
    expectOnlyIssue(check(Q.experience, asRating), 'RESPONSE_TYPE_MISMATCH', 'response.type');
  });

  it.each(['score', 'penalty', 'experienceScore', 'suitability'])('rejects an evaluation field "%s" on an experience answer', (field) => {
    const result = check(Q.experience, response(Q.experience, { [field]: 0 }));
    expectOnlyIssue(result, 'SCORING_FIELD_NOT_ALLOWED', `response.${field}`);
  });
});

describe('V2 responses — skipped questions', () => {
  it('accepts a skip for every question type, with or without a timestamp', () => {
    const bank = validatedBank();
    for (const question of bank.questions) {
      const skip = { questionId: question.id, questionVersion: 1, type: question.type, status: 'skipped' };
      expectValid(validateResponse(skip, question));
      expectValid(validateResponse({ ...skip, recordedAt: SYNTHETIC_RECORDED_AT }, question));
    }
  });

  it('rejects an answer inside a skipped response', () => {
    for (const index of [Q.ratingDomain, Q.singleDomain, Q.multiDomain, Q.scenarioFacet, Q.experience]) {
      const field = ANSWER_FIELD_BY_TYPE[questionAt(index).type];
      expectOnlyIssue(check(index, response(index, { status: 'skipped' })), 'UNEXPECTED_FIELD', `response.${field}`);
    }
  });
});

describe('V2 responses — learning willingness and experience stay raw (no scoring)', () => {
  it('records learning-willingness rating and scenario answers as raw responses only', () => {
    for (const index of [Q.learningRating, Q.learningScenario]) {
      const input = createSyntheticResponse(index);
      const result = check(index, input);
      expectValid(result);
      if (result.ok) expect(result.response).toStrictEqual(input);
    }
  });

  it('treats the same rating answer identically on domain, construct, facet and learning questions', () => {
    const bank = validatedBank();
    const shapes = [Q.ratingDomain, Q.ratingConstructLow, Q.ratingFacet, Q.learningRating].map((index) => {
      const question = bank.questions[index]!;
      const input = { questionId: question.id, questionVersion: 1, type: 'rating', status: 'answered', scalePoint: 3 };
      const result = validateResponse(input, question);
      if (!result.ok) throw new Error(formatResponseIssues(result.issues));
      const { questionId: _questionId, ...rest } = result.response;
      return rest;
    });
    for (const shape of shapes) expect(shape).toStrictEqual(shapes[0]);
  });

  it('returns only the validated response: no score, rank, confidence, fit or suitability', () => {
    const responseFields = new Set(['questionId', 'questionVersion', 'type', 'status', 'recordedAt', 'scalePoint', 'optionId', 'optionIds']);
    const bank = validatedBank();
    createSyntheticResponses().forEach((input, index) => {
      const result = validateResponse(input, bank.questions[index]!);
      expect(Object.keys(result).sort()).toEqual(['ok', 'response']);
      if (!result.ok) return;
      for (const key of Object.keys(result.response)) expect(responseFields.has(key), key).toBe(true);
    });
    expect(Object.keys(validateResponseSet(createSyntheticResponses(), bank)).sort()).toEqual(['ok', 'responses']);
  });

  it('exposes only validation functions from the response validator module', () => {
    expect(Object.keys(responseValidatorModule).sort()).toEqual(['formatResponseIssues', 'validateResponse', 'validateResponseSet']);
  });

  it('depends only on the V2 contracts and validation primitives (no scoring, selection or V1 code)', () => {
    const source = fs.readFileSync(new URL('../../src/v2/config/responseValidator.ts', import.meta.url), 'utf8');
    const imports = [...source.matchAll(/from '([^']+)'/g)].map((match) => match[1]);
    expect(imports.sort()).toEqual(['../contract/questionTypes.ts', '../contract/responseTypes.ts', './validationPrimitives.ts']);
  });
});

describe('V2 responses — structure, identity and metadata', () => {
  it.each([
    ['null', null],
    ['undefined', undefined],
    ['number', 42],
    ['string', 'rating'],
    ['array', []],
    ['boolean', true],
  ])('rejects %s instead of a response object', (_label, input) => {
    expectOnlyIssue(check(Q.ratingDomain, input), 'INVALID_TYPE', 'response');
  });

  it('reports every missing required field in one pass', () => {
    const result = check(Q.ratingDomain, {});
    for (const field of ['questionId', 'questionVersion', 'type', 'status']) {
      expectIssue(result, 'MISSING_FIELD', `response.${field}`);
    }
    expect(issuesOf(result)).toHaveLength(4);
  });

  it('does not accept required fields inherited through the prototype chain', () => {
    const result = check(Q.ratingDomain, Object.create(createSyntheticResponse(Q.ratingDomain)));
    for (const field of ['questionId', 'questionVersion', 'type', 'status']) {
      expectIssue(result, 'MISSING_FIELD', `response.${field}`);
    }
  });

  it('rejects unknown fields, misspellings and personal or academic data', () => {
    const extra = { answeredAt: SYNTHETIC_RECORDED_AT, studentName: 'Synthetic', email: 'synthetic-value', cgpa: 9, notes: {} };
    const result = check(Q.ratingDomain, response(Q.ratingDomain, extra));
    for (const field of Object.keys(extra)) expectIssue(result, 'UNKNOWN_FIELD', `response.${field}`);
    expect(issuesOf(result)).toHaveLength(Object.keys(extra).length);
    expect(issuesOf(result)[0]?.message).toContain('"recordedAt"');
  });

  it.each([
    ['score', 'SCORING_FIELD_NOT_ALLOWED'],
    ['careerFit', 'SCORING_FIELD_NOT_ALLOWED'],
    ['fit', 'SCORING_FIELD_NOT_ALLOWED'],
    ['rank', 'SCORING_FIELD_NOT_ALLOWED'],
    ['confidence', 'SCORING_FIELD_NOT_ALLOWED'],
    ['points', 'SCORING_FIELD_NOT_ALLOWED'],
    ['suitabilityWeight', 'SCORING_FIELD_NOT_ALLOWED'],
    ['recommendedCareer', 'SCORING_FIELD_NOT_ALLOWED'],
    ['isCorrect', 'CORRECT_ANSWER_NOT_ALLOWED'],
    ['correctOptionId', 'CORRECT_ANSWER_NOT_ALLOWED'],
  ])('classifies a "%s" field as %s', (field, code) => {
    const result = check(Q.singleDomain, response(Q.singleDomain, { [field]: 1 }));
    expectOnlyIssue(result, code as ResponseValidationCode, `response.${field}`);
  });

  it('rejects malformed question IDs and versions', () => {
    expectOnlyIssue(check(Q.ratingDomain, response(Q.ratingDomain, { questionId: 'bad id!' })), 'INVALID_ID', 'response.questionId');
    expectOnlyIssue(check(Q.ratingDomain, response(Q.ratingDomain, { questionId: 7 })), 'INVALID_TYPE', 'response.questionId');
    for (const questionVersion of [0, -1, 1.5, '1', null]) {
      const result = check(Q.ratingDomain, response(Q.ratingDomain, { questionVersion }));
      expectOnlyIssue(result, 'INVALID_VERSION', 'response.questionVersion');
    }
  });

  it('rejects an answer recorded for another version without judging the answer', () => {
    const result = check(Q.singleDomain, response(Q.singleDomain, { questionVersion: 2, optionId: 'zzz' }));
    expectOnlyIssue(result, 'QUESTION_VERSION_MISMATCH', 'response.questionVersion');
  });

  it('rejects unsupported and mismatched response types without follow-on answer errors', () => {
    expectOnlyIssue(check(Q.ratingDomain, response(Q.ratingDomain, { type: 'ranking' })), 'INVALID_ENUM_VALUE', 'response.type');
    const asSingle = without(response(Q.ratingDomain, { type: 'single_select', optionId: 'zzz' }), 'scalePoint');
    expectOnlyIssue(check(Q.ratingDomain, asSingle), 'RESPONSE_TYPE_MISMATCH', 'response.type');
  });

  it.each([
    ['an unsupported string', 'done'],
    ['a differently cased status', 'ANSWERED'],
    ['another differently cased status', 'Skipped'],
    ['an empty string', ''],
    ['a status with a leading space', ' answered'],
    ['a status with a trailing space', 'skipped '],
    ['null', null],
    ['a number', 1],
    ['a boolean', true],
    ['an object', { status: 'answered' }],
    ['an array', ['answered']],
  ])('rejects %s as the response status, listing the accepted statuses', (_label, status) => {
    const result = check(Q.ratingDomain, response(Q.ratingDomain, { status }));
    expectOnlyIssue(result, 'INVALID_ENUM_VALUE', 'response.status');
    expect(issuesOf(result)[0]?.message).toContain('Use one of "answered", "skipped".');
  });

  it('reports an undefined response status as missing', () => {
    expectOnlyIssue(check(Q.ratingDomain, response(Q.ratingDomain, { status: undefined })), 'MISSING_FIELD', 'response.status');
  });

  it('accepts UTC timestamps with or without milliseconds, and no timestamp at all', () => {
    for (const recordedAt of ['2026-01-20T10:15:30Z', '2026-01-20T10:15:30.123Z', '2028-02-29T23:59:59.999Z']) {
      expectValid(check(Q.ratingDomain, response(Q.ratingDomain, { recordedAt })));
    }
    expectValid(check(Q.ratingDomain, without(response(Q.ratingDomain), 'recordedAt')));
  });

  it.each([
    '2026-02-30T10:00:00Z',
    '2027-02-29T10:00:00Z',
    '2026-01-20T24:00:00Z',
    '2026-01-20T10:60:00Z',
    '2026-01-20T10:15:60Z',
    '2026-01-20T10:15:30+05:30',
    '2026-01-20T10:15:30',
    '2026-01-20 10:15:30Z',
    '2026-01-20',
    '2026-01-20T10:15:30.1Z',
    '',
  ])('rejects timestamp %j', (recordedAt) => {
    expectOnlyIssue(check(Q.ratingDomain, response(Q.ratingDomain, { recordedAt })), 'INVALID_TIMESTAMP', 'response.recordedAt');
  });

  it.each([
    ['number', 1768904130000],
    ['Date object', new Date(0)],
    ['null', null],
  ])('rejects a %s timestamp', (_label, recordedAt) => {
    expectOnlyIssue(check(Q.ratingDomain, response(Q.ratingDomain, { recordedAt })), 'INVALID_TYPE', 'response.recordedAt');
  });

  it('treats prototype-related keys and IDs as plain data and never pollutes prototypes', () => {
    const input: unknown = JSON.parse(
      '{"questionId":"q_rating_domain","questionVersion":1,"type":"rating","status":"answered","scalePoint":3,' +
        '"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}'
    );
    const result = check(Q.ratingDomain, input);
    expectIssue(result, 'UNKNOWN_FIELD', 'response.__proto__');
    expectIssue(result, 'UNKNOWN_FIELD', 'response.constructor');
    expect(issuesOf(result)).toHaveLength(2);
    expect(({} as Mutable).polluted).toBeUndefined();

    for (const optionId of ['__proto__', 'constructor', 'toString']) {
      expectOnlyIssue(check(Q.singleDomain, response(Q.singleDomain, { optionId })), 'UNKNOWN_OPTION', 'response.optionId');
    }
    const set = validateResponseSet([response(Q.singleDomain, { questionId: 'constructor' })], validatedBank());
    expectOnlyIssue(set, 'UNKNOWN_QUESTION', 'responses[0].questionId');
  });

  it('never throws on circular structures or BigInt values', () => {
    const circular: Mutable = {};
    circular.self = circular;
    const cases: Array<[number, unknown]> = [
      [Q.ratingDomain, response(Q.ratingDomain, { scalePoint: 3n })],
      [Q.ratingDomain, response(Q.ratingDomain, { questionVersion: 1n })],
      [Q.ratingDomain, response(Q.ratingDomain, { extra: circular })],
      [Q.multiDomain, response(Q.multiDomain, { optionIds: [circular, 'a'] })],
      [Q.singleDomain, circular],
    ];
    for (const [index, input] of cases) {
      let result: ResponseValidationResult | undefined;
      expect(() => {
        result = check(index, input);
      }).not.toThrow();
      expect(result?.ok).toBe(false);
    }
  });

  it('handles extremely long strings with bounded, readable messages', () => {
    const long = 'x'.repeat(200_000);
    const cases: Array<[number, Mutable, ResponseValidationCode, string]> = [
      [Q.singleDomain, { optionId: long }, 'UNKNOWN_OPTION', 'response.optionId'],
      [Q.singleDomain, { type: long }, 'INVALID_ENUM_VALUE', 'response.type'],
      [Q.singleDomain, { questionId: long }, 'QUESTION_ID_MISMATCH', 'response.questionId'],
      [Q.singleDomain, { recordedAt: long }, 'INVALID_TIMESTAMP', 'response.recordedAt'],
      // The field name is shown in its path as an escaped, shortened string literal (audit 4).
      [Q.singleDomain, { [long]: 1 }, 'UNKNOWN_FIELD', `response["${'x'.repeat(80)}"… (200000 characters)]`],
      [Q.multiDomain, { optionIds: ['a', long] }, 'UNKNOWN_OPTION', 'response.optionIds[1]'],
    ];
    for (const [index, changes, code, path] of cases) {
      const result = check(index, response(index, changes));
      expectOnlyIssue(result, code, path);
      const { message, path: issuePath } = issuesOf(result)[0]!;
      expect(message.length).toBeLessThan(600);
      expect(message).toContain('(200000 characters)');
      expect(issuePath.length).toBeLessThan(200);
    }
  });

  it('never mutates its input, valid or invalid', () => {
    const bank = validatedBank();
    const valid = deepFreeze(createSyntheticResponses());
    const invalid = deepFreeze([
      response(Q.multiDomain, { optionIds: ['none', 'a', 'a'] }),
      { questionId: 'q_single_domain' },
      response(Q.ratingDomain, { score: 5 }),
    ]);
    const snapshot = JSON.stringify([valid, invalid]);
    valid.forEach((input, index) => validateResponse(input, bank.questions[index]!));
    invalid.forEach((input) => validateResponse(input, bank.questions[Q.multiDomain]!));
    validateResponseSet(valid, bank, { mode: 'complete', formQuestionIds: bank.questions.map((q) => q.id) });
    validateResponseSet(invalid, bank);
    expect(JSON.stringify([valid, invalid])).toBe(snapshot);
  });

  it('collects independent problems in one pass with actionable messages', () => {
    const input = {
      questionId: 'q_multi_domain',
      questionVersion: 1,
      type: 'multi_select',
      status: 'answered',
      optionIds: ['none', 'a', 'zzz', 'a', 5],
      recordedAt: '2026-13-01T00:00:00Z',
      score: 3,
    };
    const issues = issuesOf(check(Q.multiDomain, input));
    expect(new Set(issues.map((issue) => issue.code))).toEqual(
      new Set([
        'INVALID_TIMESTAMP',
        'SCORING_FIELD_NOT_ALLOWED',
        'UNKNOWN_OPTION',
        'DUPLICATE_SELECTION',
        'INVALID_TYPE',
        'NONE_OPTION_NOT_EXCLUSIVE',
      ])
    );
    for (const issue of issues) {
      expect(issue.path.startsWith('response.')).toBe(true);
      expect(issue.message.length).toBeGreaterThan(20);
    }
    expect(formatResponseIssues(issues).split('\n')).toHaveLength(issues.length);
  });
});

describe('V2 responses — response sets for one session', () => {
  it('accepts an empty or partial draft without requiring unanswered questions', () => {
    const bank = validatedBank();
    const formQuestionIds = bank.questions.map((q) => q.id);
    expectValid(validateResponseSet([], bank));
    expectValid(validateResponseSet(createSyntheticResponses().slice(0, 3), bank, { formQuestionIds }));
    expectValid(validateResponseSet(createSyntheticResponses().slice(0, 3), bank, { mode: 'draft', formQuestionIds }));
  });

  it('requires one response per form question in a complete submission, counting skips', () => {
    const bank = validatedBank();
    const formQuestionIds = bank.questions.map((q) => q.id);
    // The full synthetic set includes a skipped question, which counts as a response.
    expectValid(validateResponseSet(createSyntheticResponses(), bank, { mode: 'complete', formQuestionIds }));
    const partial = createSyntheticResponses().filter((_, i) => i !== Q.multiDomain && i !== Q.experience);
    const result = validateResponseSet(partial, bank, { mode: 'complete', formQuestionIds });
    expect(issuesOf(result).map((issue) => [issue.code, issue.path])).toEqual([
      ['MISSING_RESPONSE', `formQuestionIds[${Q.multiDomain}]`],
      ['MISSING_RESPONSE', `formQuestionIds[${Q.experience}]`],
    ]);
  });

  it('rejects responses to questions that are not in the bank', () => {
    const result = validateResponseSet([response(Q.ratingDomain, { questionId: 'q_missing' })], validatedBank());
    expectOnlyIssue(result, 'UNKNOWN_QUESTION', 'responses[0].questionId');
  });

  it('rejects a second response to the same question instead of treating it as a revision', () => {
    const responses = [response(Q.singleDomain), response(Q.ratingDomain), response(Q.singleDomain, { optionId: 'a' })];
    const result = validateResponseSet(responses, validatedBank());
    expectOnlyIssue(result, 'DUPLICATE_RESPONSE', 'responses[2].questionId');
    expect(issuesOf(result)[0]?.message).toContain('responses[0]');
  });

  it('rejects responses to questions outside the session form', () => {
    const result = validateResponseSet([response(Q.ratingDomain), response(Q.singleDomain)], validatedBank(), {
      formQuestionIds: ['q_rating_domain'],
    });
    expectOnlyIssue(result, 'QUESTION_NOT_IN_FORM', 'responses[1].questionId');
  });

  it('rejects responses to two questions from one enemy group, even when one was skipped', () => {
    const bank = validatedBank((b) => {
      b.questions[Q.ratingDomain].metadata.enemyGroup = 'synthetic_group';
      b.questions[Q.ratingFacet].metadata.enemyGroup = 'synthetic_group';
    });
    // The synthetic response to Q.ratingFacet is a skip: the question was still administered.
    const result = validateResponseSet([response(Q.ratingDomain), response(Q.ratingFacet), response(Q.singleDomain)], bank);
    expectOnlyIssue(result, 'ENEMY_GROUP_CONFLICT', 'responses[1].questionId');
    expectValid(validateResponseSet([response(Q.ratingDomain), response(Q.singleDomain)], bank));
  });

  it('reports invalid individual responses with their position in the set', () => {
    const responses = [
      response(Q.ratingDomain),
      response(Q.singleDomain, { optionId: 'zzz' }),
      response(Q.multiDomain, { optionIds: ['none', 'a'] }),
    ];
    const result = validateResponseSet(responses, validatedBank());
    expectIssue(result, 'UNKNOWN_OPTION', 'responses[1].optionId');
    expectIssue(result, 'NONE_OPTION_NOT_EXCLUSIVE', 'responses[2].optionIds');
    expect(issuesOf(result)).toHaveLength(2);
  });

  it('rejects non-array input and sparse or non-object entries', () => {
    const bank = validatedBank();
    for (const input of [null, undefined, {}, 'responses', 3]) {
      expectOnlyIssue(validateResponseSet(input, bank), 'INVALID_TYPE', 'responses');
    }
    // eslint-disable-next-line no-sparse-arrays
    const sparse = [response(Q.ratingDomain), , null];
    const result = validateResponseSet(sparse, bank);
    expectIssue(result, 'INVALID_TYPE', 'responses[1]');
    expectIssue(result, 'INVALID_TYPE', 'responses[2]');
    expect(issuesOf(result)).toHaveLength(2);
  });

  it('returns fresh validated copies in submission order', () => {
    const input = deepFreeze(createSyntheticResponses().reverse());
    const result = validateResponseSet(input, validatedBank());
    expectValid(result);
    if (!result.ok) return;
    expect(result.responses).toStrictEqual(input);
    result.responses.forEach((item, i) => expect(item).not.toBe(input[i]));
  });

  it('treats invalid options as programming errors, not student errors', () => {
    const bank = validatedBank();
    const completeWithoutForm = { mode: 'complete' } as unknown as ResponseSetOptions;
    expect(() => validateResponseSet([], bank, completeWithoutForm)).toThrow(TypeError);
    expect(() => validateResponseSet([], bank, { formQuestionIds: ['q_missing'] })).toThrow(TypeError);
    expect(() => validateResponseSet([], bank, { formQuestionIds: ['q_rating_domain', 'q_rating_domain'] })).toThrow(TypeError);
  });
});

describe('V2 responses — response-set mode is checked at run time (audit regression)', () => {
  it('supports exactly the modes "draft" and "complete"', () => {
    expect(RESPONSE_SET_MODES).toEqual(['draft', 'complete']);
  });

  it('accepts mode "draft": unanswered form questions are allowed', () => {
    const bank = validatedBank();
    const formQuestionIds = bank.questions.map((q) => q.id);
    expectValid(validateResponseSet([], bank, { mode: 'draft', formQuestionIds }));
    expectValid(validateResponseSet([], bank, { mode: 'draft' }));
  });

  it('accepts mode "complete" and applies it: every form question needs a response', () => {
    const bank = validatedBank();
    const formQuestionIds = bank.questions.map((q) => q.id);
    expectValid(validateResponseSet(createSyntheticResponses(), bank, { mode: 'complete', formQuestionIds }));
    const issues = issuesOf(validateResponseSet([], bank, { mode: 'complete', formQuestionIds }));
    expect(issues.map((issue) => issue.code)).toEqual(formQuestionIds.map(() => 'MISSING_RESPONSE'));
  });

  it('treats an omitted or undefined mode as "draft", the documented default', () => {
    const bank = validatedBank();
    const formQuestionIds = bank.questions.map((q) => q.id);
    expectValid(validateResponseSet([], bank));
    expectValid(validateResponseSet([], bank, undefined));
    expectValid(validateResponseSet([], bank, {}));
    expectValid(validateResponseSet([], bank, { formQuestionIds }));
    expectValid(validateResponseSet([], bank, { mode: undefined, formQuestionIds }));
  });

  it('rejects the misspelled mode from the audit instead of silently using "draft"', () => {
    const bank = validatedBank();
    const options = untyped({ mode: 'compelete', formQuestionIds: bank.questions.map((q) => q.id) });
    expect(() => validateResponseSet([], bank, options)).toThrow(TypeError);
    expect(() => validateResponseSet([], bank, options)).toThrow('unsupported mode (found string "compelete")');
    expect(() => validateResponseSet([], bank, options)).toThrow('Use "draft", "complete"');
  });

  it.each([
    ['an empty string', ''],
    ['an unsupported string', 'final'],
    ['a differently cased mode', 'Complete'],
    ['a mode with surrounding spaces', ' complete '],
    ['null', null],
    ['a number', 1],
    ['a boolean', true],
    ['an array', ['complete']],
    ['an object', { name: 'complete' }],
  ])('rejects %s as the mode, with or without a form', (_label, mode) => {
    const bank = validatedBank();
    const formQuestionIds = bank.questions.map((q) => q.id);
    for (const options of [{ mode, formQuestionIds }, { mode }]) {
      expect(() => validateResponseSet([], bank, untyped(options))).toThrow(TypeError);
      expect(() => validateResponseSet([], bank, untyped(options))).toThrow('unsupported mode');
    }
  });

  it.each([
    ['the bare string "complete"', 'complete'],
    ['the bare string "draft"', 'draft'],
    ['null', null],
    ['a number', 0],
    ['an array', []],
  ])('rejects %s in place of the options object', (_label, options) => {
    const bank = validatedBank();
    expect(() => validateResponseSet([], bank, untyped(options))).toThrow(TypeError);
    expect(() => validateResponseSet([], bank, untyped(options))).toThrow('options must be an object');
  });

  it('rejects a bad mode even when the responses would be valid in either mode', () => {
    const bank = validatedBank();
    const options = untyped({ mode: 'compelete', formQuestionIds: bank.questions.map((q) => q.id) });
    expect(() => validateResponseSet(createSyntheticResponses(), bank, options)).toThrow(TypeError);
  });
});

describe('V2 responses — consumers cannot change the accepted modes (second audit regression)', () => {
  /** RESPONSE_SET_MODES as an untyped JavaScript consumer sees it: a plain array. */
  const asPlainArray = () => RESPONSE_SET_MODES as unknown as string[];

  /** "draft", "complete" and the draft default work; every other mode is rejected. */
  function expectOnlyDraftAndComplete(validate: typeof validateResponseSet = validateResponseSet): void {
    const bank = validatedBank();
    const formQuestionIds = bank.questions.map((q) => q.id);
    expectValid(validate([], bank, { mode: 'draft', formQuestionIds }));
    expectValid(validate([], bank, { formQuestionIds }));
    expectValid(validate(createSyntheticResponses(), bank, { mode: 'complete', formQuestionIds }));
    expect(validate([], bank, { mode: 'complete', formQuestionIds }).ok).toBe(false);
    for (const mode of ['surprise', 'compelete', 'final']) {
      expect(() => validate([], bank, untyped({ mode, formQuestionIds }))).toThrow('unsupported mode');
    }
  }

  it('keeps the exported list and its TypeScript types unchanged', () => {
    expect(RESPONSE_SET_MODES).toEqual(['draft', 'complete']);
    expectTypeOf(RESPONSE_SET_MODES).toEqualTypeOf<readonly ['draft', 'complete']>();
    expectTypeOf<ResponseSetMode>().toEqualTypeOf<'draft' | 'complete'>();
  });

  it('accepts both valid modes and the draft default, and rejects invalid modes', () => {
    expectOnlyDraftAndComplete();
  });

  it('freezes the exported list at run time', () => {
    expect(Object.isFrozen(RESPONSE_SET_MODES)).toBe(true);
  });

  it.each([
    ['push', (modes: string[]) => modes.push('surprise')],
    ['unshift', (modes: string[]) => modes.unshift('surprise')],
    ['splice', (modes: string[]) => modes.splice(1, 1, 'surprise')],
    ['adding an index', (modes: string[]) => { modes[2] = 'surprise'; }],
    ['overwriting an entry', (modes: string[]) => { modes[1] = 'surprise'; }],
    ['changing the length', (modes: string[]) => { modes.length = 0; }],
    ['fill', (modes: string[]) => modes.fill('surprise')],
    ['Object.defineProperty', (modes: string[]) => Object.defineProperty(modes, '2', { value: 'surprise' })],
    ['replacing its prototype', (modes: string[]) => Object.setPrototypeOf(modes, { includes: () => true })],
  ])('blocks %s by a JavaScript consumer; the validator still accepts only "draft" and "complete"', (_label, mutate) => {
    expect(() => mutate(asPlainArray())).toThrow(TypeError);
    expect(RESPONSE_SET_MODES).toEqual(['draft', 'complete']);
    expectOnlyDraftAndComplete();
  });

  it('does not take its allowlist from the export, even if the export itself were replaced', async () => {
    // Simulates tampering that succeeded on the export (for example a module
    // mock or a bundler's CommonJS interop): the validator keeps its own list.
    vi.resetModules();
    vi.doMock('../../src/v2/contract/responseTypes.ts', async (importOriginal) => ({
      ...(await importOriginal<Record<string, unknown>>()),
      RESPONSE_SET_MODES: ['draft', 'complete', 'surprise'],
    }));
    try {
      const tampered = await import('../../src/v2/contract/responseTypes.ts');
      expect(tampered.RESPONSE_SET_MODES).toContain('surprise');
      const isolated = await import('../../src/v2/config/responseValidator.ts');
      expect(isolated.validateResponseSet).not.toBe(validateResponseSet);
      expectOnlyDraftAndComplete(isolated.validateResponseSet);
    } finally {
      vi.doUnmock('../../src/v2/contract/responseTypes.ts');
      vi.resetModules();
    }
  });
});

describe('V2 responses — consumers cannot change the accepted statuses (immutability audit regression)', () => {
  /** RESPONSE_STATUSES as an untyped JavaScript consumer sees it: a plain array. */
  const asPlainArray = () => RESPONSE_STATUSES as unknown as string[];
  type Validators = Pick<typeof responseValidatorModule, 'validateResponse' | 'validateResponseSet'>;

  /** "answered" and "skipped" are accepted and every other status is rejected, alone and in a set. */
  function expectOnlyAnsweredAndSkipped(validators: Validators = responseValidatorModule): void {
    const bank = validatedBank();
    const rating = bank.questions[Q.ratingDomain]!;
    const formQuestionIds = bank.questions.map((q) => q.id);
    expectValid(validators.validateResponse(response(Q.ratingDomain), rating));
    expectValid(validators.validateResponse(without(response(Q.ratingDomain, { status: 'skipped' }), 'scalePoint'), rating));
    // The synthetic set answers nine questions and skips one.
    expectValid(validators.validateResponseSet(createSyntheticResponses(), bank, { mode: 'complete', formQuestionIds }));
    for (const status of ['maybe', 'surprise', 'ANSWERED']) {
      const single = validators.validateResponse(response(Q.ratingDomain, { status }), rating);
      expectOnlyIssue(single, 'INVALID_ENUM_VALUE', 'response.status');
      expect(issuesOf(single)[0]?.message).toContain('Use one of "answered", "skipped".');
      const set = validators.validateResponseSet([response(Q.ratingDomain, { status })], bank);
      expectOnlyIssue(set, 'INVALID_ENUM_VALUE', 'responses[0].status');
    }
  }

  it('keeps the exported list and its TypeScript types unchanged, and readonly at compile time', () => {
    expect(RESPONSE_STATUSES).toEqual(['answered', 'skipped']);
    expectTypeOf(RESPONSE_STATUSES).toEqualTypeOf<readonly ['answered', 'skipped']>();
    expectTypeOf<ResponseStatus>().toEqualTypeOf<'answered' | 'skipped'>();
    expect(() => {
      // @ts-expect-error -- the list is readonly at compile time, and frozen at run time
      RESPONSE_STATUSES.push('maybe');
    }).toThrow(TypeError);
  });

  it('accepts both statuses, alone and in a complete set, and rejects every other status', () => {
    expectOnlyAnsweredAndSkipped();
  });

  it.each([
    ['push', (statuses: string[]) => statuses.push('maybe')],
    ['unshift', (statuses: string[]) => statuses.unshift('maybe')],
    ['splice', (statuses: string[]) => statuses.splice(1, 1, 'maybe')],
    ['assigning a new index', (statuses: string[]) => { statuses[2] = 'maybe'; }],
    ['overwriting an existing status', (statuses: string[]) => { statuses[1] = 'maybe'; }],
    ['changing the length', (statuses: string[]) => { statuses.length = 0; }],
    ['fill', (statuses: string[]) => statuses.fill('maybe')],
    ['Object.defineProperty', (statuses: string[]) => Object.defineProperty(statuses, '2', { value: 'maybe' })],
    ['replacing its prototype', (statuses: string[]) => Object.setPrototypeOf(statuses, { includes: () => true })],
    ['shadowing its includes method', (statuses: string[]) => { statuses.includes = () => true; }],
  ])('blocks %s by a JavaScript consumer; the validator still accepts only "answered" and "skipped"', (_label, mutate) => {
    expect(() => mutate(asPlainArray())).toThrow(TypeError);
    expect(RESPONSE_STATUSES).toEqual(['answered', 'skipped']);
    expectOnlyAnsweredAndSkipped();
  });

  it('does not take its allowlist from the export, even if the export itself were replaced', async () => {
    // Simulates tampering that succeeded on the export (for example a module
    // mock or a bundler's CommonJS interop). The replacement both adds "maybe"
    // and drops "skipped"; the validator must be unaffected in both directions.
    vi.resetModules();
    vi.doMock('../../src/v2/contract/responseTypes.ts', async (importOriginal) => ({
      ...(await importOriginal<Record<string, unknown>>()),
      RESPONSE_STATUSES: ['answered', 'maybe'],
    }));
    try {
      const tampered = await import('../../src/v2/contract/responseTypes.ts');
      expect(tampered.RESPONSE_STATUSES).toEqual(['answered', 'maybe']);
      const isolated = await import('../../src/v2/config/responseValidator.ts');
      expect(isolated.validateResponse).not.toBe(validateResponse);
      expectOnlyAnsweredAndSkipped(isolated);
    } finally {
      vi.doUnmock('../../src/v2/contract/responseTypes.ts');
      vi.resetModules();
    }
  });
});

describe('V2 responses — formQuestionIds must be an actual array of question IDs (second audit regression)', () => {
  /** A validated bank in which two questions have the valid one-character IDs "a" and "b". */
  function bankWithShortIds(): QuestionBank {
    return validatedBank((b) => {
      b.questions[Q.ratingDomain].id = 'a';
      b.questions[Q.singleDomain].id = 'b';
    });
  }
  const answerToA = () => response(Q.ratingDomain, { questionId: 'a' });
  const answerToB = () => response(Q.singleDomain, { questionId: 'b' });
  const NOT_AN_ARRAY = '"formQuestionIds" must be an array of question IDs';

  it('accepts a valid array, in draft and complete mode', () => {
    const bank = bankWithShortIds();
    expectValid(validateResponseSet([answerToA()], bank, { formQuestionIds: ['a', 'b'] }));
    expectValid(validateResponseSet([answerToA(), answerToB()], bank, { mode: 'complete', formQuestionIds: ['a', 'b'] }));
    const incomplete = validateResponseSet([answerToA()], bank, { mode: 'complete', formQuestionIds: ['a', 'b'] });
    expectOnlyIssue(incomplete, 'MISSING_RESPONSE', 'formQuestionIds[1]');
  });

  it('rejects a string holding one valid question ID instead of reading it as ["a"]', () => {
    const bank = bankWithShortIds();
    for (const mode of RESPONSE_SET_MODES) {
      for (const responses of [[], [answerToA()]]) {
        const options = untyped({ mode, formQuestionIds: 'a' });
        expect(() => validateResponseSet(responses, bank, options)).toThrow(TypeError);
        expect(() => validateResponseSet(responses, bank, options)).toThrow(`${NOT_AN_ARRAY}, e.g. ["q1", "q2"] (found string "a")`);
      }
    }
  });

  it.each([
    ['two valid IDs run together', 'ab'],
    ['comma-separated IDs', 'a,b'],
    ['space-separated IDs', 'a b'],
    ['a JSON-encoded list', '["a","b"]'],
    ['an empty string', ''],
  ])('rejects a string of %s', (_label, formQuestionIds) => {
    expect(() => validateResponseSet([], bankWithShortIds(), untyped({ formQuestionIds }))).toThrow(NOT_AN_ARRAY);
  });

  it.each([
    ['null', null],
    ['a number', 1],
    ['a boolean', true],
    ['a plain object', { ids: ['a'] }],
    ['an array-like object', { 0: 'a', length: 1 }],
    ['a Set', new Set(['a'])],
  ])('rejects %s', (_label, formQuestionIds) => {
    expect(() => validateResponseSet([], bankWithShortIds(), untyped({ formQuestionIds }))).toThrow(NOT_AN_ARRAY);
  });

  it.each([
    ['a number', [1], 'formQuestionIds[0] must be a question ID string (found number 1)'],
    ['null', ['a', null], 'formQuestionIds[1] must be a question ID string (found null)'],
    ['undefined', ['a', undefined], 'formQuestionIds[1] must be a question ID string (found undefined)'],
    ['a nested array', [['a']], 'formQuestionIds[0] must be a question ID string (found array)'],
    ['an object', [{ id: 'a' }], 'formQuestionIds[0] must be a question ID string (found object)'],
    // eslint-disable-next-line no-sparse-arrays
    ['an empty slot', ['a', , 'b'], 'formQuestionIds[1] is an empty array slot'],
  ])('rejects %s as an entry, naming its position', (_label, formQuestionIds, message) => {
    expect(() => validateResponseSet([], bankWithShortIds(), untyped({ formQuestionIds }))).toThrow(message);
  });

  it('checks that every entry is a string before looking any ID up', () => {
    // "q_missing" comes first but is only looked up once the whole array is well-formed.
    expect(() => validateResponseSet([], bankWithShortIds(), untyped({ formQuestionIds: ['q_missing', 7] }))).toThrow(
      'formQuestionIds[1] must be a question ID string (found number 7)'
    );
  });

  it('still rejects unknown and repeated question IDs, naming their position', () => {
    const bank = bankWithShortIds();
    expect(() => validateResponseSet([], bank, { formQuestionIds: ['a', 'q_missing'] })).toThrow(
      'form question "q_missing" (formQuestionIds[1]) is not in the question bank'
    );
    expect(() => validateResponseSet([], bank, { formQuestionIds: ['a', ''] })).toThrow(
      'form question "" (formQuestionIds[1]) is not in the question bank'
    );
    expect(() => validateResponseSet([], bank, { formQuestionIds: ['a', 'b', 'a'] })).toThrow(
      'form question "a" (formQuestionIds[2]) is listed more than once'
    );
  });

  it("keeps accepting an empty array; requiring a non-empty form is the form validator's rule", () => {
    const bank = bankWithShortIds();
    expectValid(validateResponseSet([], bank, { formQuestionIds: [] }));
    expectValid(validateResponseSet([], bank, { mode: 'complete', formQuestionIds: [] }));
    expectOnlyIssue(validateResponseSet([answerToA()], bank, { formQuestionIds: [] }), 'QUESTION_NOT_IN_FORM', 'responses[0].questionId');
  });
});

describe('V2 validation primitives used by responses', () => {
  it('accepts only real UTC instants in toISOString() format', () => {
    expect(isValidUtcTimestamp(new Date(Date.UTC(2026, 0, 20, 10, 15, 30)).toISOString())).toBe(true);
    expect(isValidUtcTimestamp('2028-02-29T00:00:00Z')).toBe(true);
    expect(isValidUtcTimestamp('2027-02-29T00:00:00Z')).toBe(false);
    expect(isValidUtcTimestamp('2026-12-31T23:59:59.999Z')).toBe(true);
    expect(isValidUtcTimestamp('2026-12-31T23:59:59.999+00:00')).toBe(false);
    expect(isValidUtcTimestamp('0000-01-01T00:00:00Z')).toBe(false);
  });

  it('bounds very long strings in messages and leaves shorter ones unchanged', () => {
    expect(describeValue('abc')).toBe('"abc"');
    const atLimit = 'y'.repeat(MAX_DESCRIBED_STRING_LENGTH);
    expect(describeValue(atLimit)).toBe(JSON.stringify(atLimit));
    const overLimit = 'z'.repeat(MAX_DESCRIBED_STRING_LENGTH + 1);
    expect(describeValue(overLimit)).toBe(
      `${JSON.stringify('z'.repeat(MAX_DESCRIBED_STRING_LENGTH))}… (${MAX_DESCRIBED_STRING_LENGTH + 1} characters)`
    );
  });
});
