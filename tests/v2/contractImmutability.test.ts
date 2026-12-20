/**
 * Contract immutability (audit regression).
 *
 * The V2 validators read the exported contract lists and tables, so code that
 * imports them must not be able to change them: a changed list would change
 * what the validators accept. Each test attempts the changes a JavaScript
 * consumer could make, then checks the validators' actual behaviour.
 * Response statuses and response-set modes are covered in
 * responseValidator.test.ts.
 */
import { describe, expect, expectTypeOf, it } from 'vitest';
import * as questionBankValidatorModule from '../../src/v2/config/questionBankValidator.ts';
import { validateQuestionBank } from '../../src/v2/config/questionBankValidator.ts';
import * as responseValidatorModule from '../../src/v2/config/responseValidator.ts';
import { validateResponse } from '../../src/v2/config/responseValidator.ts';
import * as primitives from '../../src/v2/config/validationPrimitives.ts';
import { IssueCollector } from '../../src/v2/config/validationPrimitives.ts';
import * as configValidatorModule from '../../src/v2/config/validator.ts';
import { validateV2Config } from '../../src/v2/config/validator.ts';
import * as questionContract from '../../src/v2/contract/questionTypes.ts';
import {
  ALLOWED_TYPES_BY_CHANNEL,
  EXPERIENCE_LEVELS,
  MEASUREMENT_POLES,
  QUESTION_POOLS,
  QUESTION_STATUSES,
  QUESTION_TYPES,
  REVIEW_DECISIONS,
  REVIEW_ROLES,
  type QuestionBank,
  type QuestionBankValidationResult,
  type QuestionType,
} from '../../src/v2/contract/questionTypes.ts';
import * as responseContract from '../../src/v2/contract/responseTypes.ts';
import { ANSWER_FIELD_BY_TYPE, type AnswerField } from '../../src/v2/contract/responseTypes.ts';
import * as configContract from '../../src/v2/contract/types.ts';
import {
  FACET_LEVELS,
  RANKED_CHANNELS,
  SCORING_CHANNELS,
  TIER_LEVELS,
  type ScoringChannel,
  type V2Config,
  type ValidationResult,
} from '../../src/v2/contract/types.ts';
import * as configFixture from './fixtures/syntheticConfig.ts';
import * as bankFixture from './fixtures/syntheticQuestionBank.ts';
import { Q } from './fixtures/syntheticQuestionBank.ts';
import * as responseFixture from './fixtures/syntheticResponses.ts';

// Test-only convenience type for mutating synthetic fixtures and simulating untyped consumers.
type Mutable = Record<string, any>;
type AnyResult = { ok: true } | { ok: false; issues: ReadonlyArray<{ code: string; path: string }> };

function configResult(change?: (cfg: Mutable) => void): ValidationResult {
  const cfg = configFixture.createSyntheticConfig() as Mutable;
  change?.(cfg);
  return validateV2Config(cfg);
}

function validConfig(): V2Config {
  const result = configResult();
  if (!result.ok) throw new Error('Synthetic config is invalid.');
  return result.config;
}

function bankResult(change?: (bank: Mutable) => void): QuestionBankValidationResult {
  const bank = bankFixture.createSyntheticQuestionBank() as Mutable;
  change?.(bank);
  return validateQuestionBank(bank, validConfig());
}

function validBank(): QuestionBank {
  const result = bankResult();
  if (!result.ok) throw new Error('Synthetic bank is invalid.');
  return result.bank;
}

/** The synthetic response for question `index`, with `changes` applied. */
function response(index: number, changes: Mutable = {}): Mutable {
  return { ...responseFixture.createSyntheticResponse(index), ...changes };
}

/** "CODE path" for every issue of a result; empty when the result is valid. */
function issueList(result: AnyResult): string[] {
  return result.ok ? [] : result.issues.map((issue) => `${issue.code} ${issue.path}`);
}

/** The unchanged synthetic configuration, bank and responses are all still valid. */
function expectSyntheticFixturesValid(): void {
  expect(issueList(configResult())).toEqual([]);
  expect(issueList(bankResult())).toEqual([]);
  const bank = validBank();
  responseFixture.createSyntheticResponses().forEach((input, index) => {
    expect(issueList(validateResponse(input, bank.questions[index]!))).toEqual([]);
  });
}

/** The changes a JavaScript consumer could try on an exported list. */
const LIST_MUTATIONS: ReadonlyArray<readonly [string, (list: any[]) => unknown]> = [
  ['push', (list) => list.push('injected')],
  ['unshift', (list) => list.unshift('injected')],
  ['splice', (list) => list.splice(0, 1, 'injected')],
  ['pop', (list) => list.pop()],
  ['assigning a new index', (list) => { list[list.length] = 'injected'; }],
  ['overwriting an entry', (list) => { list[0] = 'injected'; }],
  ['deleting an entry', (list) => { delete list[0]; }],
  ['changing the length', (list) => { list.length = 0; }],
  ['fill', (list) => list.fill('injected')],
  ['Object.defineProperty', (list) => Object.defineProperty(list, String(list.length), { value: 'injected' })],
  ['replacing its prototype', (list) => Object.setPrototypeOf(list, { includes: () => true })],
  ['shadowing its includes method', (list) => { list.includes = () => true; }],
];

/** The changes a JavaScript consumer could try on an exported lookup table. */
const TABLE_MUTATIONS: ReadonlyArray<readonly [string, (table: Mutable, key: string) => unknown]> = [
  ['replacing an entry', (table, key) => { table[key] = 'injected'; }],
  ['deleting an entry', (table, key) => { delete table[key]; }],
  ['adding an entry', (table) => { table.injected = 'injected'; }],
  ['Object.defineProperty', (table, key) => Object.defineProperty(table, key, { value: 'injected' })],
  ['replacing its prototype', (table) => Object.setPrototypeOf(table, { injected: 'injected' })],
];

/** Tries every list change: each must throw a TypeError and leave the list as it was. */
function expectListUnchangeable(list: readonly unknown[], name: string): void {
  const before = [...list];
  for (const [label, mutate] of LIST_MUTATIONS) {
    expect(() => mutate(list as unknown as any[]), `${name}: ${label}`).toThrow(TypeError);
  }
  expect([...list]).toEqual(before);
}

/** Tries every table change on `key`: each must throw a TypeError and leave the table as it was. */
function expectTableUnchangeable(table: object, key: string, name: string): void {
  const before = JSON.stringify(table);
  for (const [label, mutate] of TABLE_MUTATIONS) {
    expect(() => mutate(table as Mutable, key), `${name}: ${label}`).toThrow(TypeError);
  }
  expect(JSON.stringify(table)).toBe(before);
}

describe('V2 contracts — exported lists cannot be changed, so the validators that read them cannot be weakened', () => {
  it.each<[string, readonly string[], readonly string[], () => void]>([
    [
      'SCORING_CHANNELS',
      SCORING_CHANNELS,
      ['domain', 'construct', 'facet', 'learning', 'experience'],
      () => {
        const injected = configResult((cfg) => cfg.evidenceTypes.push({ id: 'ev_injected', name: 'Injected', channel: 'injected' }));
        expect(issueList(injected)).toEqual(['INVALID_CHANNEL evidenceTypes[5].channel']);
        // Every channel, including learning, still needs an evidence type.
        const noLearningRoute = configResult((cfg) => {
          cfg.evidenceTypes = cfg.evidenceTypes.filter((e: Mutable) => e.channel !== 'learning');
        });
        expect(issueList(noLearningRoute)).toEqual(['MISSING_CHANNEL_ROUTE evidenceTypes']);
      },
    ],
    [
      'RANKED_CHANNELS',
      RANKED_CHANNELS,
      ['domain', 'construct', 'facet'],
      () => {
        // No validator reads it yet; it must still never rank learning or experience.
        expect(RANKED_CHANNELS).not.toContain('learning');
        expect(RANKED_CHANNELS).not.toContain('experience');
      },
    ],
    [
      'TIER_LEVELS',
      TIER_LEVELS,
      ['P', 'S'],
      () => {
        const result = configResult((cfg) => { cfg.careers[0].domainTiers.dom_beta = 'injected'; });
        expect(issueList(result)).toEqual(['INVALID_TIER careers[0].domainTiers.dom_beta']);
      },
    ],
    [
      'FACET_LEVELS',
      FACET_LEVELS,
      ['L', 'M', 'H'],
      () => {
        const result = configResult((cfg) => { cfg.careers[0].facetTargets.fac_x = 'injected'; });
        expect(issueList(result)).toEqual(['INVALID_FACET_TARGET careers[0].facetTargets.fac_x']);
      },
    ],
    [
      'QUESTION_TYPES',
      QUESTION_TYPES,
      ['rating', 'single_select', 'multi_select', 'scenario', 'experience'],
      () => {
        expect(issueList(bankResult((b) => { b.questions[0].type = 'injected'; }))).toEqual(['UNSUPPORTED_QUESTION_TYPE questions[0].type']);
        const answer = validateResponse(response(Q.ratingDomain, { type: 'injected' }), validBank().questions[Q.ratingDomain]!);
        expect(issueList(answer)).toEqual(['INVALID_ENUM_VALUE response.type']);
      },
    ],
    [
      'QUESTION_STATUSES',
      QUESTION_STATUSES,
      ['draft', 'reviewed', 'active', 'retired'],
      () => {
        const result = bankResult((b) => { b.questions[0].metadata.status = 'injected'; });
        expect(issueList(result)).toEqual(['INVALID_ENUM_VALUE questions[0].metadata.status']);
      },
    ],
    [
      'QUESTION_POOLS',
      QUESTION_POOLS,
      ['core', 'adaptive'],
      () => {
        const result = bankResult((b) => { b.questions[1].metadata.pool = 'injected'; });
        expect(issueList(result)).toEqual(['INVALID_ENUM_VALUE questions[1].metadata.pool']);
      },
    ],
    [
      'MEASUREMENT_POLES',
      MEASUREMENT_POLES,
      ['high', 'low'],
      () => {
        const result = bankResult((b) => { b.questions[Q.ratingFacet].measures.pole = 'injected'; });
        expect(issueList(result)).toEqual([`INVALID_ENUM_VALUE questions[${Q.ratingFacet}].measures.pole`]);
      },
    ],
    [
      'EXPERIENCE_LEVELS',
      EXPERIENCE_LEVELS,
      ['not_tried_yet', 'tried_once', 'tried_a_few_times', 'do_regularly'],
      () => {
        const result = bankResult((b) => { b.questions[Q.experience].options[1].experienceLevel = 'injected'; });
        expect(issueList(result)).toEqual([`INVALID_ENUM_VALUE questions[${Q.experience}].options[1].experienceLevel`]);
      },
    ],
    [
      'REVIEW_ROLES',
      REVIEW_ROLES,
      ['content', 'language_fairness', 'approver'],
      () => {
        const result = bankResult((b) => { b.questions[0].metadata.reviews[0].role = 'injected'; });
        expect(issueList(result)).toEqual(['INVALID_ENUM_VALUE questions[0].metadata.reviews[0].role']);
      },
    ],
    [
      'REVIEW_DECISIONS',
      REVIEW_DECISIONS,
      ['approved', 'changes_requested'],
      () => {
        const result = bankResult((b) => { b.questions[0].metadata.reviews[0].decision = 'injected'; });
        expect(issueList(result)).toEqual(['INVALID_ENUM_VALUE questions[0].metadata.reviews[0].decision']);
      },
    ],
  ])('%s cannot be changed by importing code, and validation is unchanged', (name, list, values, expectValidationUnchanged) => {
    expectListUnchangeable(list, name);
    expect(list).toEqual(values);
    expectValidationUnchanged();
    expectSyntheticFixturesValid();
  });

  it('ALLOWED_TYPES_BY_CHANNEL: neither the table nor any channel list can be changed, and validation is unchanged', () => {
    expectTableUnchangeable(ALLOWED_TYPES_BY_CHANNEL, 'domain', 'ALLOWED_TYPES_BY_CHANNEL');
    for (const channel of SCORING_CHANNELS) {
      expectListUnchangeable(ALLOWED_TYPES_BY_CHANNEL[channel], `ALLOWED_TYPES_BY_CHANNEL.${channel}`);
    }
    expect(ALLOWED_TYPES_BY_CHANNEL).toEqual({
      domain: ['rating', 'single_select', 'multi_select', 'scenario'],
      construct: ['rating', 'single_select', 'multi_select', 'scenario'],
      facet: ['rating', 'single_select', 'multi_select', 'scenario'],
      learning: ['rating', 'single_select', 'multi_select', 'scenario'],
      experience: ['experience'],
    });
    // A rating still may not use the experience channel, nor an experience question a ranked channel.
    const ratingOnExperience = bankResult((b) => { b.questions[Q.ratingDomain].evidenceTypeId = 'ev_experience'; });
    expect(issueList(ratingOnExperience)).toEqual([`TYPE_CHANNEL_MISMATCH questions[${Q.ratingDomain}].type`]);
    const experienceOnDomain = bankResult((b) => { b.questions[Q.experience].evidenceTypeId = 'ev_interest'; });
    expect(issueList(experienceOnDomain)).toEqual([`TYPE_CHANNEL_MISMATCH questions[${Q.experience}].type`]);
    expectSyntheticFixturesValid();
  });

  it('ANSWER_FIELD_BY_TYPE: no question type can be given another answer field, and validation is unchanged', () => {
    expectTableUnchangeable(ANSWER_FIELD_BY_TYPE, 'rating', 'ANSWER_FIELD_BY_TYPE');
    expect(ANSWER_FIELD_BY_TYPE).toEqual({
      rating: 'scalePoint',
      single_select: 'optionId',
      scenario: 'optionId',
      experience: 'optionId',
      multi_select: 'optionIds',
    });
    const rating = validBank().questions[Q.ratingDomain]!;
    expect(issueList(validateResponse(response(Q.ratingDomain), rating))).toEqual([]);
    const { scalePoint, ...withoutScalePoint } = response(Q.ratingDomain);
    expect(issueList(validateResponse({ ...withoutScalePoint, injected: scalePoint }, rating))).toEqual([
      'UNKNOWN_FIELD response.injected',
      'MISSING_FIELD response.scalePoint',
    ]);
  });
});

describe('V2 validation primitives — shared helpers cannot be changed by importing code', () => {
  it('IssueCollector: no module can replace or remove "add" to silence the validators that use it', () => {
    const prototype = IssueCollector.prototype as unknown as Mutable;
    const attempts: ReadonlyArray<readonly [string, () => unknown]> = [
      ['replacing add', () => { prototype.add = () => undefined; }],
      ['redefining add', () => Object.defineProperty(prototype, 'add', { value: () => undefined })],
      ['deleting add', () => { delete prototype.add; }],
      ['replacing the prototype chain', () => Object.setPrototypeOf(prototype, { add: () => undefined })],
    ];
    for (const [label, attempt] of attempts) expect(attempt, label).toThrow(TypeError);
    // Both validators that collect their issues with it still report them.
    const scoredQuestion = bankResult((b) => { b.questions[Q.ratingDomain].weight = 0.5; });
    expect(issueList(scoredQuestion)).toEqual([`SCORING_FIELD_NOT_ALLOWED questions[${Q.ratingDomain}].weight`]);
    const scoredAnswer = validateResponse(response(Q.ratingDomain, { score: 5 }), validBank().questions[Q.ratingDomain]!);
    expect(issueList(scoredAnswer)).toEqual(['SCORING_FIELD_NOT_ALLOWED response.score']);
  });

  it('exports no RegExp, because freezing cannot stop compile() from rewriting one in place', () => {
    // The platform behaviour behind this rule: compile() throws on a frozen
    // RegExp, but only after it has already replaced the pattern.
    const frozen: RegExp = Object.freeze(/^[a-z]+$/);
    expect(() => frozen.compile('^x$')).toThrow(TypeError);
    expect(frozen.test('abc')).toBe(false);
    expect(frozen.test('x')).toBe(true);
    for (const [name, value] of Object.entries(primitives)) {
      expect(value instanceof RegExp, `${name} is a RegExp`).toBe(false);
    }
    // The ID, date and timestamp rules that the private patterns implement are unchanged.
    expect(issueList(bankResult((b) => { b.questions[0].id = 'bad id!'; }))).toEqual(['INVALID_ID questions[0].id']);
    expect(primitives.isValidCalendarDate('2026-01-15')).toBe(true);
    expect(primitives.isValidCalendarDate('2026-01-15 (not a date)')).toBe(false);
    expect(primitives.isValidUtcTimestamp('2026-01-20T10:15:30Z')).toBe(true);
    expect(primitives.isValidUtcTimestamp('note 2026-01-20T10:15:30Z')).toBe(false);
  });
});

/**
 * Checks that `value`, and everything reachable from it, rejects changes.
 * Returns true when there was something to protect (an object or a class).
 */
function expectProtected(value: unknown, label: string, seen = new Set<unknown>()): boolean {
  if (value instanceof RegExp) {
    throw new Error(`${label} is a RegExp. Object.freeze cannot stop compile() from rewriting it; keep patterns module-private.`);
  }
  if (typeof value === 'function') {
    const methods = Object.getOwnPropertyNames(value.prototype ?? {}).filter((key) => key !== 'constructor');
    if (methods.length === 0) return false; // a plain function: its behaviour cannot be changed
    expectProtected(value.prototype, `${label}.prototype`, seen);
    return true;
  }
  if (typeof value !== 'object' || value === null) return false; // primitives and bindings are immutable
  if (seen.has(value)) return true;
  seen.add(value);
  const target = value as Mutable;
  expect(() => { target.injected = true; }, `${label}: adding a property`).toThrow(TypeError);
  expect(() => Object.setPrototypeOf(target, null), `${label}: replacing its prototype`).toThrow(TypeError);
  for (const key of Reflect.ownKeys(target)) {
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    if (descriptor === undefined || !('value' in descriptor)) continue;
    const name = `${label}.${String(key)}`;
    expect(() => { target[key as string] = key === 'length' ? 0 : 'injected'; }, `${name}: overwriting`).toThrow(TypeError);
    expect(() => { delete target[key as string]; }, `${name}: deleting`).toThrow(TypeError);
    expectProtected(descriptor.value, name, seen);
  }
  return true;
}

describe('V2 exports — inventory guard', () => {
  const MODULES = {
    'contract/types': configContract,
    'contract/questionTypes': questionContract,
    'contract/responseTypes': responseContract,
    'config/validationPrimitives': primitives,
    'config/validator': configValidatorModule,
    'config/questionBankValidator': questionBankValidatorModule,
    'config/responseValidator': responseValidatorModule,
    'fixtures/syntheticConfig': configFixture,
    'fixtures/syntheticQuestionBank': bankFixture,
    'fixtures/syntheticResponses': responseFixture,
  };

  it('protects every exported object at every level and every exported class, and exports no RegExp', () => {
    const protectedExports: string[] = [];
    for (const [moduleName, namespace] of Object.entries(MODULES)) {
      for (const [name, value] of Object.entries(namespace)) {
        if (expectProtected(value, `${moduleName}.${name}`)) protectedExports.push(`${moduleName}.${name}`);
      }
    }
    // A new exported object or class belongs in this list only once it is unchangeable.
    expect(protectedExports.sort()).toEqual(
      [
        'contract/types.SCORING_CHANNELS',
        'contract/types.RANKED_CHANNELS',
        'contract/types.TIER_LEVELS',
        'contract/types.FACET_LEVELS',
        'contract/questionTypes.QUESTION_TYPES',
        'contract/questionTypes.QUESTION_STATUSES',
        'contract/questionTypes.QUESTION_POOLS',
        'contract/questionTypes.MEASUREMENT_POLES',
        'contract/questionTypes.EXPERIENCE_LEVELS',
        'contract/questionTypes.REVIEW_ROLES',
        'contract/questionTypes.REVIEW_DECISIONS',
        'contract/questionTypes.REVISION_STATUSES',
        'contract/questionTypes.ALLOWED_TYPES_BY_CHANNEL',
        'contract/responseTypes.RESPONSE_STATUSES',
        'contract/responseTypes.ANSWER_FIELD_BY_TYPE',
        'contract/responseTypes.RESPONSE_SET_MODES',
        'config/validationPrimitives.IssueCollector',
        'fixtures/syntheticQuestionBank.Q',
      ].sort()
    );
  });
});

describe('V2 contracts — TypeScript types are unchanged and readonly', () => {
  it('keeps every exported type exactly as before', () => {
    expectTypeOf(SCORING_CHANNELS).toEqualTypeOf<readonly ['domain', 'construct', 'facet', 'learning', 'experience']>();
    expectTypeOf<ScoringChannel>().toEqualTypeOf<'domain' | 'construct' | 'facet' | 'learning' | 'experience'>();
    expectTypeOf(RANKED_CHANNELS).toEqualTypeOf<readonly ScoringChannel[]>();
    expectTypeOf(TIER_LEVELS).toEqualTypeOf<readonly ['P', 'S']>();
    expectTypeOf(FACET_LEVELS).toEqualTypeOf<readonly ['L', 'M', 'H']>();
    expectTypeOf(QUESTION_TYPES).toEqualTypeOf<readonly ['rating', 'single_select', 'multi_select', 'scenario', 'experience']>();
    expectTypeOf(QUESTION_STATUSES).toEqualTypeOf<readonly ['draft', 'reviewed', 'active', 'retired']>();
    expectTypeOf(QUESTION_POOLS).toEqualTypeOf<readonly ['core', 'adaptive']>();
    expectTypeOf(MEASUREMENT_POLES).toEqualTypeOf<readonly ['high', 'low']>();
    expectTypeOf(EXPERIENCE_LEVELS).toEqualTypeOf<readonly ['not_tried_yet', 'tried_once', 'tried_a_few_times', 'do_regularly']>();
    expectTypeOf(REVIEW_ROLES).toEqualTypeOf<readonly ['content', 'language_fairness', 'approver']>();
    expectTypeOf(REVIEW_DECISIONS).toEqualTypeOf<readonly ['approved', 'changes_requested']>();
    expectTypeOf(ALLOWED_TYPES_BY_CHANNEL).toEqualTypeOf<Readonly<Record<ScoringChannel, readonly QuestionType[]>>>();
    expectTypeOf(ANSWER_FIELD_BY_TYPE).toEqualTypeOf<{
      readonly rating: 'scalePoint';
      readonly single_select: 'optionId';
      readonly scenario: 'optionId';
      readonly experience: 'optionId';
      readonly multi_select: 'optionIds';
    }>();
    expectTypeOf<AnswerField>().toEqualTypeOf<'scalePoint' | 'optionId' | 'optionIds'>();
  });

  it('rejects changes at compile time as well as at run time', () => {
    const attempts: ReadonlyArray<readonly [string, () => unknown]> = [
      // @ts-expect-error -- readonly list
      ['SCORING_CHANNELS', () => SCORING_CHANNELS.push('injected')],
      // @ts-expect-error -- readonly list
      ['RANKED_CHANNELS', () => RANKED_CHANNELS.push('learning')],
      // @ts-expect-error -- readonly list
      ['TIER_LEVELS', () => TIER_LEVELS.push('X')],
      // @ts-expect-error -- readonly list
      ['FACET_LEVELS', () => FACET_LEVELS.push('Z')],
      // @ts-expect-error -- readonly list
      ['QUESTION_TYPES', () => QUESTION_TYPES.push('essay')],
      // @ts-expect-error -- readonly list
      ['QUESTION_STATUSES', () => QUESTION_STATUSES.push('published')],
      // @ts-expect-error -- readonly list
      ['QUESTION_POOLS', () => QUESTION_POOLS.push('bonus')],
      // @ts-expect-error -- readonly list
      ['MEASUREMENT_POLES', () => MEASUREMENT_POLES.push('medium')],
      // @ts-expect-error -- readonly list
      ['EXPERIENCE_LEVELS', () => EXPERIENCE_LEVELS.push('expert')],
      // @ts-expect-error -- readonly list
      ['REVIEW_ROLES', () => REVIEW_ROLES.push('self')],
      // @ts-expect-error -- readonly list
      ['REVIEW_DECISIONS', () => REVIEW_DECISIONS.push('rejected')],
      // @ts-expect-error -- readonly table
      ['ALLOWED_TYPES_BY_CHANNEL', () => { ALLOWED_TYPES_BY_CHANNEL.domain = []; }],
      // @ts-expect-error -- readonly nested list
      ['ALLOWED_TYPES_BY_CHANNEL.experience', () => ALLOWED_TYPES_BY_CHANNEL.experience.push('rating')],
      // @ts-expect-error -- readonly table
      ['ANSWER_FIELD_BY_TYPE', () => { ANSWER_FIELD_BY_TYPE.rating = 'scalePoint'; }],
      // @ts-expect-error -- readonly fixture index map
      ['Q', () => { Q.ratingDomain = 0; }],
    ];
    for (const [name, attempt] of attempts) expect(attempt, name).toThrow(TypeError);
  });
});

describe('V2 test fixtures — intentionally mutable copies', () => {
  it('hand out a fresh, independent object on every call, so each test edits only its own copy', () => {
    const config = configFixture.createSyntheticConfig() as Mutable;
    const bank = bankFixture.createSyntheticQuestionBank() as Mutable;
    const responses = responseFixture.createSyntheticResponses();
    config.careers.length = 0;
    bank.questions[0].metadata.version = 99;
    responses[0]!.status = 'changed';
    expect((configFixture.createSyntheticConfig() as Mutable).careers).toHaveLength(3);
    expect((bankFixture.createSyntheticQuestionBank() as Mutable).questions[0].metadata.version).toBe(1);
    expect(responseFixture.createSyntheticResponses()[0]?.status).toBe('answered');
    expectSyntheticFixturesValid();
  });
});
