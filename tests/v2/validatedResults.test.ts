/**
 * Validated results and trusted dependencies (audit 4 regression).
 *
 * validateV2Config and validateQuestionBank used to return the caller's own
 * object. Code holding that object could change the "validated" data afterwards,
 * and a getter could return one value during validation and another later.
 * Changing the input after validation made validateQuestionBank and
 * validateResponse throw unrelated errors. Both validators now validate a copy
 * and return it deeply frozen.
 *
 * The configuration, bank and question passed to the later validators are
 * trusted dependencies: a missing or malformed one throws a TypeError that
 * names the problem, instead of an unrelated error or a silently wrong result.
 */
import { describe, expect, it } from 'vitest';
import { validateQuestionBank } from '../../src/v2/config/questionBankValidator.ts';
import { validateResponse, validateResponseSet } from '../../src/v2/config/responseValidator.ts';
import { copyData } from '../../src/v2/config/validationPrimitives.ts';
import { assertValidV2Config, validateV2Config } from '../../src/v2/config/validator.ts';
import type { Question, QuestionBank } from '../../src/v2/contract/questionTypes.ts';
import type { V2Config } from '../../src/v2/contract/types.ts';
import { createSyntheticConfig } from './fixtures/syntheticConfig.ts';
import { Q, createSyntheticQuestionBank } from './fixtures/syntheticQuestionBank.ts';
import { createSyntheticResponse, createSyntheticResponses } from './fixtures/syntheticResponses.ts';

// Test-only convenience type for building and changing inputs.
type Mutable = Record<string, any>;
type Result = { ok: true } | { ok: false; issues: ReadonlyArray<{ code: string; path: string }> };

function listed(result: Result): string[] {
  return result.ok ? [] : result.issues.map((issue) => `${issue.code} ${issue.path}`);
}

const fromJson = (value: unknown): Mutable => JSON.parse(JSON.stringify(value)) as Mutable;
const rawConfig = (): Mutable => fromJson(createSyntheticConfig());
const rawBank = (): Mutable => fromJson(createSyntheticQuestionBank());

function configFrom(input: unknown): V2Config {
  const result = validateV2Config(input);
  if (!result.ok) throw new Error(`Expected a valid configuration:\n${listed(result).join('\n')}`);
  return result.config;
}

function bankFrom(input: unknown, config: V2Config = configFrom(createSyntheticConfig())): QuestionBank {
  const result = validateQuestionBank(input, config);
  if (!result.ok) throw new Error(`Expected a valid question bank:\n${listed(result).join('\n')}`);
  return result.bank;
}

function questionAt(bank: QuestionBank, index: number): Question {
  const found = bank.questions[index];
  if (found === undefined) throw new Error(`No question at index ${index}.`);
  return found;
}

/** Number of objects and arrays reachable from `value`, each counted once. */
function countContainers(value: unknown): number {
  const seen = new Set<object>();
  const stack: unknown[] = [value];
  while (stack.length > 0) {
    const next = stack.pop();
    if (typeof next !== 'object' || next === null || seen.has(next)) continue;
    seen.add(next);
    stack.push(...Object.values(next));
  }
  return seen.size;
}

/**
 * Attempts every kind of write on every object and array reachable from
 * `root`, expecting each to throw a TypeError and change nothing. Returns the
 * number of objects and arrays checked.
 */
function expectWritesRejectedEverywhere(root: unknown): number {
  const seen = new Set<object>();
  const stack: Array<[unknown, string]> = [[root, 'result']];
  while (stack.length > 0) {
    const [value, label] = stack.pop()!;
    if (typeof value !== 'object' || value === null || seen.has(value)) continue;
    seen.add(value);
    const target = value as Mutable;
    expect(() => { target.injected = true; }, `${label}: adding a field`).toThrow(TypeError);
    expect(Object.keys(target), `${label}: adding a field`).not.toContain('injected');
    expect(() => Object.setPrototypeOf(target, { injected: true }), `${label}: replacing its prototype`).toThrow(TypeError);
    if (Array.isArray(value)) {
      const length = value.length;
      expect(() => value.push('injected'), `${label}: push`).toThrow(TypeError);
      expect(value.length, `${label}: push`).toBe(length);
    }
    for (const key of Object.keys(target)) {
      const before: unknown = target[key];
      expect(() => { target[key] = 'changed'; }, `${label}.${key}: overwriting`).toThrow(TypeError);
      expect(() => { delete target[key]; }, `${label}.${key}: deleting`).toThrow(TypeError);
      expect(target[key], `${label}.${key}`).toBe(before);
      stack.push([before, `${label}.${key}`]);
    }
  }
  return seen.size;
}

describe('V2 validated results — validateV2Config and validateQuestionBank return frozen snapshots (audit 4 regression)', () => {
  it('return a copy equal to the input, never the input itself, and leave the input unchanged and writable', () => {
    const config = createSyntheticConfig() as Mutable;
    const bank = createSyntheticQuestionBank() as Mutable;
    const before = JSON.stringify([config, bank]);

    const validatedConfig = configFrom(config);
    const validatedBank = bankFrom(bank, validatedConfig);

    expect(validatedConfig).not.toBe(config);
    expect(validatedBank).not.toBe(bank);
    expect(validatedConfig).toStrictEqual(config);
    expect(validatedBank).toStrictEqual(bank);
    expect(validatedConfig.careers[0]).not.toBe(config.careers[0]);
    expect(validatedBank.questions[0]!.metadata).not.toBe(bank.questions[0].metadata);
    expect(JSON.stringify([config, bank])).toBe(before);
    // The caller's objects are neither frozen nor otherwise changed by validation.
    config.careers[0].domainTiers.dom_alpha = 'S';
    bank.questions[0].metadata.version = 2;
    expect(config.careers[0].domainTiers.dom_alpha).toBe('S');
    expect(bank.questions[0].metadata.version).toBe(2);
  });

  it('reject every write at every depth, so validated data cannot be changed after it was checked', () => {
    const config = configFrom(createSyntheticConfig());
    const bank = bankFrom(createSyntheticQuestionBank(), config);
    expect(expectWritesRejectedEverywhere(config)).toBe(countContainers(createSyntheticConfig()));
    expect(expectWritesRejectedEverywhere(bank)).toBe(countContainers(createSyntheticQuestionBank()));
  });

  // The reproduced defects: after these changes to the caller's objects, the next
  // validator threw "ALLOWED_TYPES_BY_CHANNEL[channel].includes is not a function"
  // and "Cannot read properties of null (reading 'map')".
  it('are not affected by later changes to the input', () => {
    const configInput = createSyntheticConfig() as Mutable;
    const config = configFrom(configInput);
    configInput.evidenceTypes[0].channel = 'constructor';
    configInput.careers.length = 0;
    expect(config).toStrictEqual(createSyntheticConfig());
    expect(listed(validateQuestionBank(rawBank(), config))).toEqual([]);

    const bankInput = createSyntheticQuestionBank() as Mutable;
    const bank = bankFrom(bankInput, config);
    bankInput.questions[Q.singleDomain].options = null;
    bankInput.questions[Q.ratingDomain].scale.points = 0;
    expect(bank).toStrictEqual(createSyntheticQuestionBank());
    expect(listed(validateResponse(createSyntheticResponse(Q.singleDomain), questionAt(bank, Q.singleDomain)))).toEqual([]);
    expect(listed(validateResponse(createSyntheticResponse(Q.ratingDomain), questionAt(bank, Q.ratingDomain)))).toEqual([]);
  });

  it('read each field of the input once, so a getter cannot return one value for validation and another later', () => {
    const configInput = rawConfig();
    let nameReads = 0;
    Object.defineProperty(configInput.domains[0], 'name', {
      enumerable: true,
      get: () => (++nameReads === 1 ? 'Alpha' : 42),
    });
    const config = configFrom(configInput);
    expect(config.domains[0]!.name).toBe('Alpha');
    expect(config.domains[0]!.name).toBe('Alpha');
    expect(nameReads).toBe(1);

    const bankInput = rawBank();
    let pointReads = 0;
    Object.defineProperty(bankInput.questions[Q.ratingDomain].scale, 'points', {
      enumerable: true,
      get: () => (++pointReads === 1 ? 5 : 0),
    });
    const bank = bankFrom(bankInput, config);
    const rating = questionAt(bank, Q.ratingDomain);
    expect(rating.type === 'rating' && rating.scale.points).toBe(5);
    expect(pointReads).toBe(1);
    expect(listed(validateResponse({ ...createSyntheticResponse(Q.ratingDomain), scalePoint: 6 }, rating))).toEqual([
      'INVALID_SCALE_POINT response.scalePoint',
    ]);
  });

  it('hold only own enumerable string-keyed fields, as JSON.stringify sees them: a hidden "weight" does not survive', () => {
    const bankInput = rawBank();
    Object.defineProperty(bankInput.questions[Q.ratingDomain], 'weight', { value: 0.5, enumerable: false });
    bankInput.questions[Q.ratingDomain][Symbol('weight')] = 0.5;
    const rating = questionAt(bankFrom(bankInput), Q.ratingDomain) as unknown as Mutable;
    expect('weight' in rating).toBe(false);
    expect(Object.getOwnPropertySymbols(rating)).toEqual([]);

    const configInput = rawConfig();
    Object.defineProperty(configInput.careers[0], 'careerWeights', { value: { dom_alpha: 9 }, enumerable: false });
    expect('careerWeights' in configFrom(configInput).careers[0]!).toBe(false);
  });

  it('treat a non-enumerable required field as missing, as JSON.stringify would', () => {
    const configInput = rawConfig();
    Object.defineProperty(configInput, 'schemaVersion', { value: 'test-0', enumerable: false });
    expect(listed(validateV2Config(configInput))).toEqual(['MISSING_FIELD $.schemaVersion']);

    const bankInput = rawBank();
    Object.defineProperty(bankInput.questions[0], 'text', { value: 'Hidden text.', enumerable: false });
    expect(listed(validateQuestionBank(bankInput, configFrom(createSyntheticConfig())))).toEqual(['MISSING_FIELD questions[0].text']);
  });

  it('copy fields that validateV2Config does not check into the frozen snapshot, including "__proto__", shared and circular values', () => {
    const shared = { note: 'shared' };
    const circular: Mutable = { shared };
    circular.self = circular;
    const input = JSON.parse(`{"__proto__":{"schemaVersion":"from-proto"},${JSON.stringify(createSyntheticConfig()).slice(1)}`) as Mutable;
    input.notes = circular;
    input.alsoShared = shared;

    const config = configFrom(input) as unknown as Mutable;
    expect(Object.getPrototypeOf(config)).toBe(Object.prototype);
    expect(Object.prototype.hasOwnProperty.call(config, '__proto__')).toBe(true);
    expect(Object.getOwnPropertyDescriptor(config, '__proto__')?.value).toEqual({ schemaVersion: 'from-proto' });
    expect(config.notes).not.toBe(circular);
    expect(config.notes.self).toBe(config.notes);
    expect(config.notes.shared).toBe(config.alsoShared);
    expect(config.notes.shared).not.toBe(shared);
    expect(() => { config.notes.shared.note = 'changed'; }).toThrow(TypeError);
    expect(() => { config.notes.self.extra = true; }).toThrow(TypeError);
    expect(shared.note).toBe('shared');
  });

  it('copy unchecked values nested 100,000 levels deep without recursion, and freeze them to the deepest level', () => {
    const depth = 100_000;
    const input = rawConfig();
    input.notes = JSON.parse('['.repeat(depth) + ']'.repeat(depth));
    const config = configFrom(input) as unknown as Mutable;
    let innermost = config.notes;
    for (let level = 1; level < depth; level += 1) innermost = innermost[0];
    expect(innermost).toEqual([]);
    expect(() => innermost.push(1)).toThrow(TypeError);
  });
});

describe('V2 validation primitives — copyData', () => {
  it('copies arrays and objects into new plain ones, keeping gaps, values it cannot copy and references between copies', () => {
    class Point {
      x: number;
      constructor(x: number) {
        this.x = x;
      }
      get doubled(): number {
        return this.x * 2;
      }
    }
    const fn = (): number => 1;
    const sparse: unknown[] = [1, , 3];
    (sparse as unknown as Mutable).label = 'not an element';
    const input = { sparse, point: new Point(2), date: new Date(0), map: new Map([['a', 1]]), fn, big: 10n, none: undefined };

    const copy = copyData(input).value as Mutable;
    expect(copy).not.toBe(input);
    expect(copy.sparse).toHaveLength(3);
    expect(Object.keys(copy.sparse)).toEqual(['0', '2']);
    expect(copy.point).toStrictEqual({ x: 2 });
    expect(Object.getPrototypeOf(copy.point)).toBe(Object.prototype);
    expect(copy.date).toStrictEqual({});
    expect(copy.map).toStrictEqual({});
    expect(copy.fn).toBe(fn);
    expect(copy.big).toBe(10n);
    expect(Object.prototype.hasOwnProperty.call(copy, 'none')).toBe(true);
  });

  it('reads every own enumerable field exactly once and neither changes nor freezes the input', () => {
    let reads = 0;
    const input: Mutable = { nested: { list: [1, 2] } };
    Object.defineProperty(input, 'counted', { enumerable: true, get: () => ++reads });
    const result = copyData(input);
    expect(reads).toBe(1);
    result.freeze();
    expect((result.value as Mutable).counted).toBe(1);
    expect(reads).toBe(1);
    expect(Object.keys(input)).toEqual(['nested', 'counted']);
    input.nested.list.push(3);
    input.added = true;
    expect(input.nested.list).toEqual([1, 2, 3]);
    expect((result.value as Mutable).nested.list).toEqual([1, 2]);
  });

  it('freezes only the copies: functions kept by reference stay writable', () => {
    const fn = (): number => 1;
    const result = copyData({ fn, list: [{ a: 1 }] });
    result.freeze();
    const copy = result.value as Mutable;
    expect(() => { copy.list[0].a = 2; }).toThrow(TypeError);
    (fn as unknown as Mutable).tag = 'still writable';
    expect((fn as unknown as Mutable).tag).toBe('still writable');
  });

  it('propagates an exception thrown while reading the input', () => {
    const failure = new Error('getter failed');
    const input = Object.defineProperty({}, 'broken', { enumerable: true, get: () => { throw failure; } });
    expect(() => copyData(input)).toThrow(failure);
  });
});

/** Expects `run` to throw a TypeError whose message contains each of `parts`. */
function expectTypeError(run: () => unknown, ...parts: string[]): void {
  let thrown: unknown;
  try {
    run();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(TypeError);
  for (const part of parts) expect((thrown as TypeError).message).toContain(part);
}

describe('V2 trusted dependencies — a missing or malformed one throws a clear TypeError (audit 4 regression)', () => {
  const CONFIG_ERROR = 'assertValidV2Config: configuration failed Task 1 validation';

  it.each<[string, () => unknown, string]>([
    ['null', () => null, 'Configuration must be an object'],
    ['undefined', () => undefined, 'Configuration must be an object'],
    ['an array', () => [], 'Configuration must be an object'],
    ['an empty object', () => ({}), 'Missing required collection "domains"'],
    ['a configuration with a null domain', () => { const c = rawConfig(); c.domains[1] = null; return c; }, 'domains[1]'],
    ['a configuration with a gap in its facets', () => { const c = rawConfig(); delete c.facets[0]; return c; }, 'facets[0]'],
    ['an evidence channel named "toString"', () => { const c = rawConfig(); c.evidenceTypes[0].channel = 'toString'; return c; }, 'evidenceTypes[0].channel'],
    ['an evidence channel named "__proto__"', () => { const c = rawConfig(); c.evidenceTypes[2].channel = '__proto__'; return c; }, 'evidenceTypes[2].channel'],
    ['a numeric reportedConstructId', () => { const c = rawConfig(); c.evidenceTypes[3].reportedConstructId = 7; return c; }, 'evidenceTypes[3].reportedConstructId'],
  ])('validateQuestionBank rejects %s as its configuration', (_label, makeConfig, problem) => {
    expectTypeError(() => validateQuestionBank(rawBank(), makeConfig() as V2Config), CONFIG_ERROR, problem);
    // A programming error is reported even when the bank itself is invalid.
    expectTypeError(() => validateQuestionBank(42, makeConfig() as V2Config), CONFIG_ERROR, problem);
  });

  it('validateQuestionBank checks the configuration\'s structure, not where it came from: a JSON copy of a validated one works', () => {
    const copy = fromJson(configFrom(createSyntheticConfig())) as V2Config;
    expect(validateQuestionBank(rawBank(), copy)).toStrictEqual(validateQuestionBank(rawBank(), configFrom(createSyntheticConfig())));
  });

  const QUESTION_ERROR = 'validateResponse: "question" must be a question from a bank returned by validateQuestionBank, but';
  const validQuestion = (index: number): Mutable => fromJson(questionAt(bankFrom(createSyntheticQuestionBank()), index));

  it.each<[string, () => unknown, string]>([
    ['null', () => null, 'question is not a question object (found null)'],
    ['an empty object', () => ({}), 'question.id is not a string'],
    ['an unknown type', () => ({ ...validQuestion(Q.ratingDomain), type: 'essay' }), 'question.type is not a question type'],
    ['a version of 0', () => { const q = validQuestion(Q.ratingDomain); q.metadata.version = 0; return q; }, 'question.metadata.version is not a positive integer'],
    ['a version above the largest safe integer', () => { const q = validQuestion(Q.ratingDomain); q.metadata.version = 2 ** 53; return q; }, 'question.metadata.version is not a positive integer no greater than 9007199254740991'],
    ['a numeric enemy group', () => { const q = validQuestion(Q.ratingDomain); q.metadata.enemyGroup = 3; return q; }, 'question.metadata.enemyGroup is not a string'],
    ['a rating scale without points', () => { const q = validQuestion(Q.ratingDomain); delete q.scale.points; return q; }, 'question.scale.points is not an integer of at least 2'],
    ['options that are not an array', () => ({ ...validQuestion(Q.singleDomain), options: 'a,b' }), 'question.options is not an array'],
    ['an option without an ID', () => { const q = validQuestion(Q.singleDomain); delete q.options[1].id; return q; }, 'question.options[1] is not an option with a string "id"'],
    ['an isNoneOption that is not a boolean', () => { const q = validQuestion(Q.multiDomain); q.options[0].isNoneOption = 'yes'; return q; }, 'question.options[0].isNoneOption is not true or false'],
    ['a multi-select question without maxSelections', () => { const q = validQuestion(Q.multiDomain); delete q.maxSelections; return q; }, 'question.maxSelections is not a positive integer'],
  ])('validateResponse rejects %s as its question', (_label, makeQuestion, problem) => {
    expectTypeError(() => validateResponse(createSyntheticResponse(Q.ratingDomain), makeQuestion() as Question), QUESTION_ERROR, problem);
  });

  // The reproduced defects: with these malformed questions an out-of-range answer
  // was accepted silently, because comparisons with undefined are always false.
  it('no longer accepts out-of-range answers against a question that lacks its scale or selection limit', () => {
    const rating = validQuestion(Q.ratingDomain);
    rating.scale = {};
    expectTypeError(() => validateResponse({ ...createSyntheticResponse(Q.ratingDomain), scalePoint: 1000 }, rating as Question), QUESTION_ERROR);
    const multi = validQuestion(Q.multiDomain);
    delete multi.maxSelections;
    expectTypeError(() => validateResponse({ ...createSyntheticResponse(Q.multiDomain), optionIds: ['a', 'b', 'c'] }, multi as Question), QUESTION_ERROR);
  });

  const BANK_ERROR = 'validateResponseSet: "bank" must be a question bank returned by validateQuestionBank, but';

  it.each<[string, () => unknown, string]>([
    ['null', () => null, 'it is not an object (found null)'],
    ['an object without questions', () => ({}), 'bank.questions is not an array (found undefined)'],
    ['a null question', () => ({ questions: [null] }), 'bank.questions[0] is not a question object (found null)'],
    ['a malformed question', () => { const b = fromJson(bankFrom(createSyntheticQuestionBank())); b.questions[Q.multiDomain].maxSelections = '2'; return b; }, `bank.questions[${Q.multiDomain}].maxSelections is not a positive integer`],
    ['two questions with one ID', () => { const b = fromJson(bankFrom(createSyntheticQuestionBank())); b.questions[1].id = b.questions[0].id; return b; }, 'bank.questions[1].id repeats the question ID "q_rating_domain"'],
  ])('validateResponseSet rejects %s as its bank', (_label, makeBank, problem) => {
    expectTypeError(() => validateResponseSet(createSyntheticResponses(), makeBank() as QuestionBank), BANK_ERROR, problem);
    // The bank is checked before the options.
    expectTypeError(() => validateResponseSet([], makeBank() as QuestionBank, { mode: 'surprise' } as never), BANK_ERROR, problem);
  });

  it('every question of a validated bank, and a JSON copy of one, is accepted', () => {
    const bank = bankFrom(createSyntheticQuestionBank());
    createSyntheticResponses().forEach((response, index) => {
      expect(listed(validateResponse(response, questionAt(bank, index)))).toEqual([]);
      expect(listed(validateResponse(response, fromJson(questionAt(bank, index)) as Question))).toEqual([]);
    });
    expect(listed(validateResponseSet(createSyntheticResponses(), fromJson(bank) as QuestionBank))).toEqual([]);
  });
});

/**
 * Copilot audit regression. (1) validateResponseSet accepted { questions: [] }
 * as a validated bank, although validateQuestionBank never returns an empty
 * bank. (2) validateQuestionBank accepted a configuration whose learning
 * evidence type had lost its reportedConstructId, because that field was read
 * only when the bank had a learning question.
 */
describe('V2 trusted dependencies — empty banks and learning safeguards (Copilot audit regression)', () => {
  const BANK_ERROR = 'validateResponseSet: "bank" must be a question bank returned by validateQuestionBank, but';
  const EMPTY = 'bank.questions is empty (a validated bank has at least one question)';

  it.each<[string, () => unknown]>([
    ['omitted (draft)', () => validateResponseSet([], { questions: [] } as unknown as QuestionBank)],
    ['explicit draft', () => validateResponseSet([], { questions: [] } as unknown as QuestionBank, { mode: 'draft' })],
    ['complete with an empty form', () => validateResponseSet([], { questions: [] } as unknown as QuestionBank, { mode: 'complete', formQuestionIds: [] })],
    ['draft with responses', () => validateResponseSet(createSyntheticResponses(), { questions: [] } as unknown as QuestionBank)],
    ['a validated bank emptied afterwards (JSON copy)', () => { const b = fromJson(bankFrom(createSyntheticQuestionBank())); b.questions = []; return validateResponseSet([], b as QuestionBank, { mode: 'complete', formQuestionIds: [] }); }],
  ])('validateResponseSet rejects an empty bank: %s', (_label, run) => {
    expectTypeError(run, BANK_ERROR, EMPTY);
  });

  it.each<[string, () => unknown, string]>([
    ['questions as a string', () => ({ questions: 'q1' }), 'bank.questions is not an array (found string)'],
    ['questions as an array-like object', () => ({ questions: { length: 0 } }), 'bank.questions is not an array (found object)'],
    ['inherited questions', () => Object.create({ questions: [] }), 'bank.questions is not an array (found undefined)'],
    ['a one-slot sparse array', () => ({ questions: new Array(1) }), 'bank.questions[0] is not a question object (found undefined)'],
  ])('validateResponseSet rejects a malformed bank shape: %s', (_label, makeBank, problem) => {
    expectTypeError(() => validateResponseSet([], makeBank() as QuestionBank), BANK_ERROR, problem);
    expectTypeError(() => validateResponseSet([], makeBank() as QuestionBank, { mode: 'complete', formQuestionIds: [] }), BANK_ERROR, problem);
  });

  it('accepts the smallest valid bank (one question) in draft and complete mode', () => {
    const raw = rawBank();
    raw.questions = [raw.questions[Q.ratingDomain]];
    const bank = bankFrom(raw);
    const id = questionAt(bank, 0).id;
    expect(validateResponseSet([], bank)).toStrictEqual({ ok: true, responses: [] });
    const response = createSyntheticResponse(Q.ratingDomain);
    const complete = validateResponseSet([response], bank, { mode: 'complete', formQuestionIds: [id] });
    expect(listed(complete)).toEqual([]);
    expect(complete.ok && complete.responses).toEqual([response]);
  });

  const CONFIG_ERROR = 'assertValidV2Config: configuration failed Task 1 validation';
  const LEARNING = 3; // index of ev_learning in the synthetic configuration
  const bankWithoutLearning = (): Mutable => {
    const b = rawBank();
    b.questions = b.questions.filter((q: Mutable) => q.evidenceTypeId !== 'ev_learning');
    return b;
  };
  /** A JSON copy of a validated configuration, changed by `mutate`. */
  const configWith = (mutate: (c: Mutable) => void): V2Config => {
    const c = fromJson(configFrom(createSyntheticConfig()));
    mutate(c);
    return c as V2Config;
  };
  const RLO = String.fromCodePoint(0x202e);

  it('the learning-free bank used below really has no learning questions and is otherwise valid', () => {
    const b = bankWithoutLearning();
    expect(b.questions.length).toBeGreaterThan(0);
    expect(b.questions.some((q: Mutable) => q.evidenceTypeId === 'ev_learning')).toBe(false);
    expect(listed(validateQuestionBank(b, configFrom(createSyntheticConfig())))).toEqual([]);
  });

  it.each<[string, (c: Mutable) => void, string]>([
    ['a missing reportedConstructId', (c) => { delete c.evidenceTypes[LEARNING].reportedConstructId; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['an undefined reportedConstructId', (c) => { c.evidenceTypes[LEARNING].reportedConstructId = undefined; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['an inherited reportedConstructId', (c) => { const e = c.evidenceTypes[LEARNING]; delete e.reportedConstructId; c.evidenceTypes[LEARNING] = Object.assign(Object.create({ reportedConstructId: 'con_learning' }), e); }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['an unknown reportedConstructId', (c) => { c.evidenceTypes[LEARNING].reportedConstructId = 'con_nowhere'; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['a domain ID as reportedConstructId', (c) => { c.evidenceTypes[LEARNING].reportedConstructId = 'dom_alpha'; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['a facet ID as reportedConstructId', (c) => { c.evidenceTypes[LEARNING].reportedConstructId = 'fac_x'; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['an Object.prototype name as reportedConstructId', (c) => { c.evidenceTypes[LEARNING].reportedConstructId = 'constructor'; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['a number as reportedConstructId', (c) => { c.evidenceTypes[LEARNING].reportedConstructId = 7; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['null as reportedConstructId', (c) => { c.evidenceTypes[LEARNING].reportedConstructId = null; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['an array as reportedConstructId', (c) => { c.evidenceTypes[LEARNING].reportedConstructId = ['con_learning']; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['an empty reportedConstructId', (c) => { c.evidenceTypes[LEARNING].reportedConstructId = ''; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['a blank reportedConstructId', (c) => { c.evidenceTypes[LEARNING].reportedConstructId = ' \t '; }, `evidenceTypes[${LEARNING}].reportedConstructId`],
    ['a career weighting the reported-only construct', (c) => { c.careers[1].constructTiers.con_learning = 'S'; }, 'careers[1].constructTiers.con_learning'],
    ['a career weighting it as primary', (c) => { c.careers[0].constructTiers = { con_learning: 'P' }; }, 'careers[0].constructTiers.con_learning'],
    ['a career without constructTiers', (c) => { delete c.careers[2].constructTiers; }, 'careers[2].constructTiers'],
    ['careers missing', (c) => { delete c.careers; }, 'Missing required collection "careers"'],
  ])('validateQuestionBank rejects a configuration with %s, with or without learning questions', (_label, mutate, problem) => {
    expectTypeError(() => validateQuestionBank(bankWithoutLearning(), configWith(mutate)), CONFIG_ERROR, problem);
    expectTypeError(() => validateQuestionBank(rawBank(), configWith(mutate)), CONFIG_ERROR, problem);
  });

  it('every one of those configurations is also rejected by validateV2Config (the boundary matches Task 1)', () => {
    const mutations: Array<(c: Mutable) => void> = [
      (c) => { delete c.evidenceTypes[LEARNING].reportedConstructId; },
      (c) => { c.evidenceTypes[LEARNING].reportedConstructId = 'con_nowhere'; },
      (c) => { c.evidenceTypes[LEARNING].reportedConstructId = 7; },
      (c) => { c.evidenceTypes[LEARNING].reportedConstructId = ' '; },
      (c) => { c.careers[1].constructTiers.con_learning = 'S'; },
    ];
    for (const mutate of mutations) expect(validateV2Config(configWith(mutate)).ok).toBe(false);
  });

  it('a second learning evidence type is checked too, and its construct is protected', () => {
    const second = { id: 'ev_learning_2', name: 'Synthetic Learning 2', channel: 'learning', reportedConstructId: 'con_two' };
    // con_two is weighted by careers, so the configuration is invalid in Task 1 and here.
    expect(validateV2Config({ ...rawConfig(), evidenceTypes: [...rawConfig().evidenceTypes, second] }).ok).toBe(false);
    expectTypeError(
      () => validateQuestionBank(bankWithoutLearning(), configWith((c) => { c.evidenceTypes.push(second); })),
      CONFIG_ERROR,
      'careers[0].constructTiers.con_two'
    );
    expectTypeError(
      () => validateQuestionBank(bankWithoutLearning(), configWith((c) => { c.evidenceTypes.push({ ...second, reportedConstructId: undefined }); })),
      CONFIG_ERROR,
      'evidenceTypes[5].reportedConstructId'
    );
  });

  it('shows hostile construct IDs escaped in the error message', () => {
    let thrown: unknown;
    try {
      validateQuestionBank(bankWithoutLearning(), configWith((c) => { c.evidenceTypes[LEARNING].reportedConstructId = `con${RLO}x`; }));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(TypeError);
    expect((thrown as TypeError).message).not.toContain(RLO);
    expect((thrown as TypeError).message).toContain('references unknown construct');
  });

  it('accepts a valid configuration, with and without learning questions, and leaves it unchanged', () => {
    const config = configFrom(createSyntheticConfig());
    const before = JSON.stringify(config);
    const withoutLearning = validateQuestionBank(bankWithoutLearning(), config);
    expect(listed(withoutLearning)).toEqual([]);
    const withLearning = validateQuestionBank(rawBank(), config);
    expect(listed(withLearning)).toEqual([]);
    expect(withLearning.ok && withLearning.bank.questions.filter((q) => q.evidenceTypeId === 'ev_learning').length).toBe(2);
    expect(JSON.stringify(config)).toBe(before);
    // A JSON copy of the validated configuration still works.
    expect(listed(validateQuestionBank(bankWithoutLearning(), fromJson(config) as V2Config))).toEqual([]);
    // And the response flow on top of it is unchanged.
    expect(listed(validateResponseSet(createSyntheticResponses(), bankFrom(createSyntheticQuestionBank(), config)))).toEqual([]);
  });

  it('still reports learning-question problems as bank issues when the configuration is valid', () => {
    const b = rawBank();
    b.questions[Q.learningRating].measures = { targetId: 'con_one', pole: 'high' };
    expect(listed(validateQuestionBank(b, configFrom(createSyntheticConfig())))).toContain(`TARGET_CHANNEL_MISMATCH questions[${Q.learningRating}].measures.targetId`);
  });
});

describe('V2 shared Task 1 trusted-config assertion (implementation regression)', () => {
  it('returns the valid normalized configuration and rejects deep writes', () => {
    const caller = createSyntheticConfig();
    const before = JSON.stringify(caller);
    const trusted = assertValidV2Config(caller);
    expect(trusted).not.toBe(caller);
    expect(trusted).toStrictEqual(caller);
    expect(JSON.stringify(caller)).toBe(before);
    expect(() => { (trusted.careers[0] as unknown as Mutable).name = 'changed'; }).toThrow(TypeError);
  });

  it('returns a valid JSON clone and leaves the clone unchanged', () => {
    const original = createSyntheticConfig();
    const clone = JSON.parse(JSON.stringify(original)) as Record<string, unknown>;
    const before = JSON.stringify(clone);
    const trusted = assertValidV2Config(clone);
    expect(trusted).not.toBe(clone);
    expect(trusted).toStrictEqual(original);
    expect(JSON.stringify(clone)).toBe(before);
  });

  it('throws Task 1 issue details for invalid configurations', () => {
    const missing = createSyntheticConfig();
    delete (missing as Mutable).evidenceTypes[3].reportedConstructId;
    let thrown: unknown;
    try {
      assertValidV2Config(missing);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(TypeError);
    expect((thrown as TypeError).message).toContain('assertValidV2Config');
    expect((thrown as TypeError).message).toContain('[MISSING_FIELD]');
    expect((thrown as TypeError).message).toContain('evidenceTypes[3].reportedConstructId');
  });

  it.each<[string, (c: Mutable) => void, string]>([
    ['empty careers', (c) => { c.careers = []; }, 'EMPTY_COLLECTION careers'],
    ['empty constructs', (c) => { c.constructs = []; }, 'EMPTY_COLLECTION constructs'],
    ['empty domains', (c) => { c.domains = []; }, 'EMPTY_COLLECTION domains'],
    ['empty facets', (c) => { c.facets = []; }, 'EMPTY_COLLECTION facets'],
    ['empty evidence types', (c) => { c.evidenceTypes = []; }, 'EMPTY_COLLECTION evidenceTypes'],
    ['missing learning route', (c) => { c.evidenceTypes = c.evidenceTypes.filter((e: Mutable) => e.channel !== 'learning'); }, 'MISSING_CHANNEL_ROUTE evidenceTypes'],
    ['reportedConstructId on domain evidence', (c) => { c.evidenceTypes[0].reportedConstructId = 'con_learning'; }, 'UNEXPECTED_FIELD evidenceTypes[0].reportedConstructId'],
    ['missing primary domain tier', (c) => { c.careers[0].domainTiers = { dom_beta: 'S' }; }, 'NO_PRIMARY_TIER careers[0].domainTiers'],
    ['missing primary construct tier', (c) => { c.careers[0].constructTiers = {}; }, 'NO_PRIMARY_TIER careers[0].constructTiers'],
    ['missing facet target', (c) => { delete c.careers[0].facetTargets.fac_x; }, 'MISSING_FACET_TARGET careers[0].facetTargets.fac_x'],
    ['unknown domain tier reference', (c) => { c.careers[0].domainTiers.dom_missing = 'P'; }, 'UNKNOWN_REFERENCE careers[0].domainTiers.dom_missing'],
    ['unknown construct tier reference', (c) => { c.careers[0].constructTiers.con_missing = 'P'; }, 'UNKNOWN_REFERENCE careers[0].constructTiers.con_missing'],
    ['unknown facet target reference', (c) => { c.careers[0].facetTargets.fac_missing = 'M'; }, 'UNKNOWN_REFERENCE careers[0].facetTargets.fac_missing'],
    ['duplicate IDs', (c) => { c.careers[1].id = c.careers[0].id; }, 'DUPLICATE_ID careers[1].id'],
    ['domain/construct namespace collision', (c) => { c.constructs[0].id = c.domains[0].id; }, 'ID_COLLISION constructs[0].id'],
  ])('validateQuestionBank rejects %s through Task 1 trusted-config validation', (_label, mutate, expected) => {
    const c = fromJson(configFrom(createSyntheticConfig()));
    mutate(c);
    let thrown: unknown;
    try {
      validateQuestionBank(rawBank(), c as V2Config);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(TypeError);
    expect((thrown as TypeError).message).toContain('assertValidV2Config');
    expect((thrown as TypeError).message).toContain(expected.split(' ')[0]!);
    expect((thrown as TypeError).message).toContain(expected.split(' ').slice(1).join(' '));
  });
});
