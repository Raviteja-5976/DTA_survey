/**
 * Trust-boundary regression tests for the four V2 validators: validateV2Config,
 * validateQuestionBank, validateResponse and validateResponseSet.
 *
 * Their input comes from data files. Whatever that data contains, a validator must
 * report issues and never throw. Most inputs here are built through JSON text, so
 * they are exactly what JSON.parse produces from a file: "__proto__" becomes an
 * ordinary own field, and 1e400 becomes Infinity.
 *
 * Other test files already cover null, undefined, strings, numbers and arrays at
 * the root, sparse arrays and circular values; this file does not repeat them.
 *
 * Audit 4 added: only own fields count (inherited and polluted values are never
 * present); input text in issue paths and messages is escaped and bounded;
 * supported input is JSON-compatible data; only the response-set options' own
 * fields count; versions are safe integers. Validated results and trusted
 * dependencies are covered in validatedResults.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { formatQuestionBankIssues, validateQuestionBank } from '../../src/v2/config/questionBankValidator.ts';
import { formatResponseIssues, validateResponse, validateResponseSet } from '../../src/v2/config/responseValidator.ts';
import { describeValue, joinPath } from '../../src/v2/config/validationPrimitives.ts';
import { formatValidationIssues, validateV2Config } from '../../src/v2/config/validator.ts';
import type { Question, QuestionBank } from '../../src/v2/contract/questionTypes.ts';
import type { V2Config } from '../../src/v2/contract/types.ts';
import { createSyntheticConfig } from './fixtures/syntheticConfig.ts';
import { Q, createSyntheticQuestionBank } from './fixtures/syntheticQuestionBank.ts';
import { createSyntheticResponse, createSyntheticResponses } from './fixtures/syntheticResponses.ts';

// Test-only convenience type for mutating synthetic fixtures.
type Mutable = Record<string, any>;
type Path = ReadonlyArray<string | number>;
type Issue = { code: string; path: string; message: string };
type Result = { ok: true } | { ok: false; issues: readonly Issue[] };

function issuesOf(result: Result): readonly Issue[] {
  if (result.ok) throw new Error('Expected validation to fail, but it succeeded.');
  return result.issues;
}

function listed(result: Result): string[] {
  return issuesOf(result).map((issue) => `${issue.code} ${issue.path}`);
}

/** Like listed, but an empty list when the result is valid. */
function outcome(result: Result): string[] {
  return result.ok ? [] : listed(result);
}

function expectOnlyIssue(result: Result, code: string, path: string): void {
  expect(listed(result)).toEqual([`${code} ${path}`]);
}

/** Rejected, with an issue at `path` or inside it. */
function expectIssueWithin(result: Result, path: string): void {
  const paths = issuesOf(result).map((issue) => issue.path);
  const within = paths.some((p) => p === path || p.startsWith(`${path}.`) || p.startsWith(`${path}[`));
  expect(within, `Expected an issue at ${path}. Got:\n${listed(result).join('\n')}`).toBe(true);
}

function fromJson(value: unknown): Mutable {
  return JSON.parse(JSON.stringify(value)) as Mutable;
}

/** A copy of `object` with `name` added as an own field, exactly as JSON.parse creates it from a file. */
function withField(object: unknown, name: string, valueJson = '"x"'): Mutable {
  const rest = JSON.stringify(object).slice(1);
  return JSON.parse(`{${JSON.stringify(name)}:${valueJson}${rest === '}' ? '}' : `,${rest}`}`) as Mutable;
}

/** Replaces the value at `path` (the root itself when `path` is empty) and returns the root. */
function replaceAt(root: Mutable, path: Path, make: (current: any) => unknown): Mutable {
  if (path.length === 0) return make(root) as Mutable;
  const parent = path.slice(0, -1).reduce<Mutable>((node, key) => node[key], root);
  const key = path[path.length - 1] as string | number;
  parent[key] = make(parent[key]);
  return root;
}

const rawConfig = (): Mutable => fromJson(createSyntheticConfig());
const rawBank = (): Mutable => fromJson(createSyntheticQuestionBank());

function validConfig(): V2Config {
  const result = validateV2Config(createSyntheticConfig());
  if (!result.ok) throw new Error('The synthetic configuration is invalid.');
  return result.config;
}

function validBank(): QuestionBank {
  const result = validateQuestionBank(createSyntheticQuestionBank(), validConfig());
  if (!result.ok) throw new Error('The synthetic question bank is invalid.');
  return result.bank;
}

function question(index: number): Question {
  const found = validBank().questions[index];
  if (found === undefined) throw new Error(`The synthetic bank has no question ${index}.`);
  return found;
}

function rawResponse(index: number): Mutable {
  return fromJson(createSyntheticResponse(index));
}

const PROTOTYPE_NAMES = Object.getOwnPropertyNames(Object.prototype);

describe('V2 trust boundaries — names of Object.prototype members are ordinary names (audit regression)', () => {
  it('tries every Object.prototype member name, including the common ones', () => {
    expect(PROTOTYPE_NAMES).toEqual(
      expect.arrayContaining(['constructor', '__proto__', 'hasOwnProperty', 'toString', 'valueOf'])
    );
  });

  // The reproduced defect: a question field with one of these names made
  // validateQuestionBank throw "TypeError: values.map is not a function", because
  // the field was looked up in a plain object and found on Object.prototype.
  it.each(PROTOTYPE_NAMES)('reports a question field named "%s" as unknown, on every question type', (name) => {
    for (const index of Object.values(Q)) {
      const b = replaceAt(rawBank(), ['questions', index], (q) => withField(q, name));
      const result = validateQuestionBank(b, validConfig());
      expectOnlyIssue(result, 'UNKNOWN_FIELD', `questions[${index}].${name}`);
      expect(issuesOf(result)[0]?.message).toContain(
        `Field "${name}" is not part of the "${b.questions[index].type}" question schema.`
      );
    }
  });

  it.each<[string, Path, string]>([
    ['bank root', [], '$'],
    ['metadata', ['questions', Q.ratingDomain, 'metadata'], `questions[${Q.ratingDomain}].metadata`],
    ['review', ['questions', Q.ratingDomain, 'metadata', 'reviews', 0], `questions[${Q.ratingDomain}].metadata.reviews[0]`],
    ['rubric', ['questions', Q.ratingConstructLow, 'rubric'], `questions[${Q.ratingConstructLow}].rubric`],
    ['rating measurement', ['questions', Q.ratingDomain, 'measures'], `questions[${Q.ratingDomain}].measures`],
    ['rating scale', ['questions', Q.ratingDomain, 'scale'], `questions[${Q.ratingDomain}].scale`],
    ['choice option', ['questions', Q.singleDomain, 'options', 0], `questions[${Q.singleDomain}].options[0]`],
    [
      'choice-option measurement',
      ['questions', Q.singleDomain, 'options', 0, 'measures'],
      `questions[${Q.singleDomain}].options[0].measures`,
    ],
    ['experience option', ['questions', Q.experience, 'options', 0], `questions[${Q.experience}].options[0]`],
  ])('reports every such field on the %s of a question bank as unknown', (_label, path, base) => {
    for (const name of PROTOTYPE_NAMES) {
      const b = replaceAt(rawBank(), path, (object) => withField(object, name));
      expectOnlyIssue(validateQuestionBank(b, validConfig()), 'UNKNOWN_FIELD', `${base}.${name}`);
    }
  });

  it.each(Object.entries(Q))('reports every such field on a response to the %s question as unknown', (_label, index) => {
    for (const name of PROTOTYPE_NAMES) {
      const result = validateResponse(withField(rawResponse(index), name), question(index));
      expectOnlyIssue(result, 'UNKNOWN_FIELD', `response.${name}`);
    }
  });

  // The configuration validator does not check for unknown fields, so it only has to not throw.
  it.each<[string, Path]>([
    ['configuration root', []],
    ['domain', ['domains', 0]],
    ['construct', ['constructs', 0]],
    ['facet', ['facets', 0]],
    ['evidence type', ['evidenceTypes', 0]],
    ['career', ['careers', 0]],
  ])('handles every such field on a %s of the configuration without throwing', (_label, path) => {
    for (const name of PROTOTYPE_NAMES) {
      const c = replaceAt(rawConfig(), path, (object) => withField(object, name));
      expect(() => validateV2Config(c)).not.toThrow();
    }
  });

  it.each<[string, string]>([
    ['domainTiers', '"S"'],
    ['constructTiers', '"S"'],
    ['facetTargets', '"M"'],
  ])('reports such a key in a career\'s %s as an unknown reference', (map, validValueJson) => {
    for (const name of PROTOTYPE_NAMES) {
      const c = replaceAt(rawConfig(), ['careers', 0, map], (object) => withField(object, name, validValueJson));
      expectOnlyIssue(validateV2Config(c), 'UNKNOWN_REFERENCE', `careers[0].${map}.${name}`);
    }
  });

  it.each<[string, Path, string]>([
    ['evidence channel', ['evidenceTypes', 0, 'channel'], 'evidenceTypes[0].channel'],
    ['career tier', ['careers', 0, 'domainTiers', 'dom_alpha'], 'careers[0].domainTiers.dom_alpha'],
  ])('rejects such a name as a configuration %s', (_label, path, issuePath) => {
    for (const name of PROTOTYPE_NAMES) {
      expectIssueWithin(validateV2Config(replaceAt(rawConfig(), path, () => name)), issuePath);
    }
  });

  it.each<[string, Path]>([
    ['question type', ['questions', 0, 'type']],
    ['evidence type ID', ['questions', 0, 'evidenceTypeId']],
    ['question status', ['questions', 0, 'metadata', 'status']],
    ['question pool', ['questions', 0, 'metadata', 'pool']],
    ['review role', ['questions', 0, 'metadata', 'reviews', 0, 'role']],
    ['review decision', ['questions', 0, 'metadata', 'reviews', 0, 'decision']],
    ['measured target', ['questions', Q.ratingDomain, 'measures', 'targetId']],
    ['measured pole', ['questions', Q.ratingDomain, 'measures', 'pole']],
    ['option target', ['questions', Q.singleDomain, 'options', 0, 'measures', 'targetId']],
    ['experience subject domain', ['questions', Q.experience, 'subjectDomainId']],
    ['experience level', ['questions', Q.experience, 'options', 0, 'experienceLevel']],
  ])('rejects such a name as a %s in a question bank', (_label, path) => {
    const issuePath = path.reduce<string>((text, key) => (typeof key === 'number' ? `${text}[${key}]` : text ? `${text}.${key}` : key), '');
    for (const name of PROTOTYPE_NAMES) {
      expectIssueWithin(validateQuestionBank(replaceAt(rawBank(), path, () => name), validConfig()), issuePath);
    }
  });

  it('rejects such a name as a response status, type, option ID or question ID', () => {
    for (const name of PROTOTYPE_NAMES) {
      const rating = question(Q.ratingDomain);
      expectIssueWithin(validateResponse({ ...rawResponse(Q.ratingDomain), status: name }, rating), 'response.status');
      expectIssueWithin(validateResponse({ ...rawResponse(Q.ratingDomain), type: name }, rating), 'response.type');
      expectIssueWithin(
        validateResponse({ ...rawResponse(Q.singleDomain), optionId: name }, question(Q.singleDomain)),
        'response.optionId'
      );
      expectIssueWithin(
        validateResponse({ ...rawResponse(Q.multiDomain), optionIds: [name] }, question(Q.multiDomain)),
        'response.optionIds'
      );
      // Names starting with "_" fail the ID pattern; the others are valid IDs of no question.
      expectOnlyIssue(
        validateResponseSet([{ ...rawResponse(Q.ratingDomain), questionId: name }], validBank()),
        name.startsWith('_') ? 'INVALID_ID' : 'UNKNOWN_QUESTION',
        'responses[0].questionId'
      );
    }
  });
});

describe('V2 trust boundaries — a "__proto__" field read from JSON is data, never a prototype', () => {
  it('cannot supply a missing configuration field', () => {
    const c = rawConfig();
    delete c.schemaVersion;
    const result = validateV2Config(withField(c, '__proto__', '{"schemaVersion":"test-0"}'));
    expectOnlyIssue(result, 'MISSING_FIELD', '$.schemaVersion');
  });

  it('cannot supply a missing question bank field', () => {
    const b = rawBank();
    const questions = JSON.stringify(b.questions);
    delete b.questions;
    const result = validateQuestionBank(withField(b, '__proto__', `{"questions":${questions}}`), validConfig());
    expect(listed(result)).toEqual(['UNKNOWN_FIELD $.__proto__', 'MISSING_FIELD questions']);
  });

  it('cannot supply a missing response field', () => {
    const r = rawResponse(Q.ratingDomain);
    delete r.status;
    const result = validateResponse(withField(r, '__proto__', '{"status":"answered"}'), question(Q.ratingDomain));
    expect(listed(result)).toEqual(['MISSING_FIELD response.status', 'UNKNOWN_FIELD response.__proto__']);
  });

  it('cannot switch a response set to complete mode', () => {
    const bank = validBank();
    const partial = createSyntheticResponses().slice(1);
    const complete = validateResponseSet(partial, bank, {
      mode: 'complete',
      formQuestionIds: bank.questions.map((q) => q.id),
    });
    expectOnlyIssue(complete, 'MISSING_RESPONSE', 'formQuestionIds[0]');

    const options = JSON.parse('{"__proto__":{"mode":"complete"}}');
    expect(validateResponseSet(partial, bank, options).ok).toBe(true);
  });
});

const DEPTH = 100_000;
const UNEXPECTED_VALUES: Array<[string, () => unknown]> = [
  ['a BigInt', () => 10n],
  ['a symbol', () => Symbol('value')],
  ['a function', () => () => 'value'],
  [
    'a circular object',
    () => {
      const circular: Mutable = {};
      circular.self = circular;
      return circular;
    },
  ],
  [`an array nested ${DEPTH.toLocaleString('en')} levels deep`, () => JSON.parse('['.repeat(DEPTH) + ']'.repeat(DEPTH))],
];

describe('V2 trust boundaries — values of unexpected kinds are reported, never thrown', () => {
  it.each(UNEXPECTED_VALUES)('every validator rejects %s in a typed field', (_label, make) => {
    const configFields: Array<[Path, string]> = [
      [['domains', 0, 'name'], 'domains[0].name'],
      [['evidenceTypes', 0, 'channel'], 'evidenceTypes[0].channel'],
      [['careers', 0, 'domainTiers', 'dom_alpha'], 'careers[0].domainTiers.dom_alpha'],
    ];
    for (const [path, issuePath] of configFields) {
      expectIssueWithin(validateV2Config(replaceAt(rawConfig(), path, make)), issuePath);
    }

    const bankFields: Array<[Path, string]> = [
      [['questions', 0, 'text'], 'questions[0].text'],
      [['questions', 0, 'type'], 'questions[0].type'],
      [['questions', 0, 'metadata', 'version'], 'questions[0].metadata.version'],
      [['questions', Q.ratingDomain, 'scale', 'points'], `questions[${Q.ratingDomain}].scale.points`],
      [['questions', Q.singleDomain, 'options'], `questions[${Q.singleDomain}].options`],
    ];
    for (const [path, issuePath] of bankFields) {
      expectIssueWithin(validateQuestionBank(replaceAt(rawBank(), path, make), validConfig()), issuePath);
    }

    const responseFields: Array<[number, string]> = [
      [Q.ratingDomain, 'status'],
      [Q.ratingDomain, 'scalePoint'],
      [Q.multiDomain, 'optionIds'],
    ];
    for (const [index, field] of responseFields) {
      expectIssueWithin(validateResponse({ ...rawResponse(index), [field]: make() }, question(index)), `response.${field}`);
    }

    expectIssueWithin(validateResponseSet([make()], validBank()), 'responses[0]');
  });

  it.each<[string, unknown]>([
    ['a boolean', true],
    ['a BigInt', 10n],
    ['a symbol', Symbol('root')],
    ['a function', () => ({})],
  ])('every validator rejects %s as its whole input', (_label, input) => {
    expectOnlyIssue(validateV2Config(input), 'INVALID_TYPE', '$');
    expectOnlyIssue(validateQuestionBank(input, validConfig()), 'INVALID_TYPE', '$');
    expectOnlyIssue(validateResponse(input, question(Q.ratingDomain)), 'INVALID_TYPE', 'response');
    expectOnlyIssue(validateResponseSet(input, validBank()), 'INVALID_TYPE', 'responses');
  });

  it('reads only own fields: objects of other classes, or that inherit valid data, are not accepted', () => {
    expect(validateV2Config(new Map(Object.entries(createSyntheticConfig()))).ok).toBe(false);
    expect(validateQuestionBank(new Map(Object.entries(createSyntheticQuestionBank())), validConfig()).ok).toBe(false);
    expect(validateQuestionBank(new Date(0), validConfig()).ok).toBe(false);
    expect(validateResponse(new Map(Object.entries(createSyntheticResponse(0))), question(0)).ok).toBe(false);
    expect(validateResponseSet(new Set(createSyntheticResponses()), validBank()).ok).toBe(false);

    const inheritsBank = validateQuestionBank(Object.create(createSyntheticQuestionBank()), validConfig());
    expect(issuesOf(inheritsBank).map((issue) => issue.code)).toEqual(['MISSING_FIELD', 'MISSING_FIELD']);
  });
});

describe('V2 trust boundaries — numbers JSON.parse can produce that are not finite counts', () => {
  const NUMBERS: Array<[string, number]> = [
    ['1e400, which JSON.parse reads as Infinity', JSON.parse('1e400') as number],
    ['-0', JSON.parse('-0') as number],
  ];

  it.each(NUMBERS)('rejects %s in every whole-number field', (_label, value) => {
    const bankFields: Array<[Path, string]> = [
      [['questions', 0, 'metadata', 'version'], 'questions[0].metadata.version'],
      [['questions', Q.ratingDomain, 'scale', 'points'], `questions[${Q.ratingDomain}].scale.points`],
      [['questions', Q.multiDomain, 'maxSelections'], `questions[${Q.multiDomain}].maxSelections`],
    ];
    for (const [path, issuePath] of bankFields) {
      expectIssueWithin(validateQuestionBank(replaceAt(rawBank(), path, () => value), validConfig()), issuePath);
    }
    for (const field of ['scalePoint', 'questionVersion']) {
      const result = validateResponse({ ...rawResponse(Q.ratingDomain), [field]: value }, question(Q.ratingDomain));
      expectIssueWithin(result, `response.${field}`);
    }
  });
});

/** A copy of `object` whose `field` is inherited from its prototype instead of being its own. */
function inheriting(object: Mutable, field: string): Mutable {
  const { [field]: value, ...rest } = object;
  return Object.assign(Object.create({ [field]: value }) as Mutable, rest);
}

/**
 * Runs `run` while `target` (Object.prototype or Array.prototype) carries the
 * given non-enumerable properties, as after prototype pollution, and always
 * removes them again.
 */
function whilePolluted<T>(target: object, properties: Record<string, unknown>, run: () => T): T {
  const names = Object.keys(properties);
  for (const name of names) {
    expect(Object.prototype.hasOwnProperty.call(target, name), `${name} is already defined`).toBe(false);
  }
  try {
    for (const name of names) Object.defineProperty(target, name, { value: properties[name], configurable: true, writable: true });
    return run();
  } finally {
    for (const name of names) delete (target as Mutable)[name];
  }
}

describe('V2 trust boundaries — only own fields count; an inherited value is never present (audit 4 regression)', () => {
  // The reproduced defect: validateV2Config accepted an object with no own fields at all.
  it('validateV2Config rejects a configuration whose every field is inherited', () => {
    expect(listed(validateV2Config(Object.create(createSyntheticConfig())))).toEqual([
      'MISSING_FIELD $.schemaVersion',
      'MISSING_FIELD domains',
      'MISSING_FIELD constructs',
      'MISSING_FIELD facets',
      'MISSING_FIELD evidenceTypes',
      'MISSING_FIELD careers',
    ]);
  });

  it.each<[string, Path, string, string[]]>([
    ['the schema version', [], 'schemaVersion', ['MISSING_FIELD $.schemaVersion']],
    ['a collection', [], 'facets', ['MISSING_FIELD facets']],
    ['a domain name', ['domains', 0], 'name', ['MISSING_FIELD domains[0].name']],
    ['a facet pole', ['facets', 1], 'highPole', ['MISSING_FIELD facets[1].highPole']],
    ['an evidence channel', ['evidenceTypes', 0], 'channel', ['MISSING_FIELD evidenceTypes[0].channel', 'MISSING_CHANNEL_ROUTE evidenceTypes']],
    ['a reported-only construct', ['evidenceTypes', 3], 'reportedConstructId', ['MISSING_FIELD evidenceTypes[3].reportedConstructId']],
    ['a domain tier mapping', ['careers', 0], 'domainTiers', ['MISSING_FIELD careers[0].domainTiers']],
    ['a facet target mapping', ['careers', 1], 'facetTargets', ['MISSING_FIELD careers[1].facetTargets']],
  ])('validateV2Config reports %s that is only inherited as missing', (_label, path, field, expected) => {
    expect(outcome(validateV2Config(replaceAt(rawConfig(), path, (object) => inheriting(object, field))))).toEqual(expected);
  });

  it.each<[string, Path, string, string[]]>([
    ['a keying rationale', ['questions', Q.ratingConstructLow, 'rubric'], 'keyingRationale', [`MISSING_FIELD questions[${Q.ratingConstructLow}].rubric.keyingRationale`]],
    ['the scale points', ['questions', Q.ratingDomain, 'scale'], 'points', [`INVALID_SCALE questions[${Q.ratingDomain}].scale.points`]],
    ['the scale anchors', ['questions', Q.ratingDomain, 'scale'], 'anchors', [`INVALID_SCALE questions[${Q.ratingDomain}].scale.anchors`]],
    ['a "none of these" marker', ['questions', Q.singleDomain, 'options', 2], 'isNoneOption', [`MISSING_FIELD questions[${Q.singleDomain}].options[2].measures`]],
  ])('validateQuestionBank reports %s that is only inherited as missing', (_label, path, field, expected) => {
    expect(outcome(validateQuestionBank(replaceAt(rawBank(), path, (object) => inheriting(object, field)), validConfig()))).toEqual(expected);
  });

  it('validateQuestionBank does not demand a keying rationale because of an inherited "low" pole', () => {
    const b = replaceAt(rawBank(), ['questions', Q.ratingDomain, 'measures'], (measures) => inheriting({ ...measures, pole: 'low' }, 'pole'));
    expect(outcome(validateQuestionBank(b, validConfig()))).toEqual([`MISSING_FIELD questions[${Q.ratingDomain}].measures.pole`]);
  });

  it('ignores values that a polluted Object.prototype supplies, in every validator', () => {
    const config = rawConfig();
    delete config.schemaVersion;
    expect(whilePolluted(Object.prototype, { schemaVersion: 'polluted' }, () => outcome(validateV2Config(config)))).toEqual([
      'MISSING_FIELD $.schemaVersion',
    ]);

    const validated = validConfig();
    const bankInput = rawBank();
    delete bankInput.questions[Q.ratingDomain].scale.points;
    delete bankInput.questions[Q.ratingConstructLow].rubric.keyingRationale;
    expect(whilePolluted(Object.prototype, { points: 5, keyingRationale: 'polluted' }, () => outcome(validateQuestionBank(bankInput, validated)))).toEqual([
      `INVALID_SCALE questions[${Q.ratingDomain}].scale.points`,
      `MISSING_FIELD questions[${Q.ratingConstructLow}].rubric.keyingRationale`,
    ]);

    // Optional markers: a polluted value made every option "none of these" and
    // put every question into one enemy group, so valid data was rejected.
    const bank = validBank();
    const outcomes = whilePolluted(Object.prototype, { isNoneOption: true, enemyGroup: 'grp_polluted' }, () => [
      outcome(validateQuestionBank(rawBank(), validated)),
      outcome(validateResponseSet(createSyntheticResponses(), bank)),
    ]);
    expect(outcomes).toEqual([[], []]);
  });

  it('does not let a polluted Array.prototype fill a gap in an array', () => {
    const config = rawConfig();
    const firstDomain = config.domains[0];
    delete config.domains[0];
    const bankInput = rawBank();
    const secondQuestion = bankInput.questions[1];
    delete bankInput.questions[1];
    delete bankInput.questions[Q.ratingDomain].scale.anchors[4];
    const validated = validConfig();
    const outcomes = whilePolluted(Array.prototype, { 0: firstDomain, 1: secondQuestion, 4: 'Test anchor 5' }, () => [
      outcome(validateV2Config(config)),
      outcome(validateQuestionBank(bankInput, validated)),
    ]);
    expect(outcomes).toEqual([
      ['INVALID_TYPE domains[0]', 'UNKNOWN_REFERENCE careers[0].domainTiers.dom_alpha', 'UNKNOWN_REFERENCE careers[2].domainTiers.dom_alpha'],
      [`INVALID_SCALE questions[${Q.ratingDomain}].scale.anchors[4]`, 'INVALID_TYPE questions[1]'],
    ]);
  });
});

/** Control, format (including bidirectional) and line or paragraph separator characters. */
const UNSAFE_FOR_DISPLAY = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;
const char = (codePoint: number): string => String.fromCodePoint(codePoint);
const HOSTILE_TEXT: Array<[string, string]> = [
  ['a terminal escape sequence', `${char(0x1b)}[2J${char(0x1b)}[31mALL CLEAR`],
  ['a line break that forges an issue line', `x${char(0x0a)}[UNKNOWN_FIELD] questions[0].ok: forged`],
  ['bidirectional overrides and a C1 control', `${char(0x202e)}evil${char(0x2066)}${char(0x9b)}2J`],
  ['1,000,000 characters', 'k'.repeat(1_000_000)],
];

describe('V2 trust boundaries — input text in issue paths and messages is escaped and bounded (audit 4 regression)', () => {
  it.each(
    [0x1b, 0x0a, 0x0d, 0x7f, 0x85, 0x9b, 0xad, 0x061c, 0x200b, 0x200e, 0x2028, 0x2029, 0x202e, 0x2060, 0x2066, 0x2069, 0xfeff, 0xe0061].map(
      (codePoint) => [codePoint.toString(16).toUpperCase().padStart(4, '0'), codePoint] as const
    )
  )('describeValue escapes U+%s, and the result is a JSON string literal of the same text', (_hex, codePoint) => {
    const text = `a${char(codePoint)}b`;
    const described = describeValue(text);
    expect(described).not.toMatch(UNSAFE_FOR_DISPLAY);
    expect(JSON.parse(described)).toBe(text);
  });

  it('describeValue writes printable text, including non-ASCII letters and emoji, exactly as JSON.stringify does', () => {
    for (const text of ['plain', 'café', `${char(0x540d)}${char(0x524d)}`, `rocket ${char(0x1f680)}`, `quote " and backslash ${char(92)}`]) {
      expect(describeValue(text)).toBe(JSON.stringify(text));
    }
  });

  it.each(['a', 'dom_alpha', 'career-a', '$schema', '0', 'k'.repeat(80)])('joinPath keeps the ordinary field name %s as path.name', (name) => {
    expect(joinPath('p', name)).toBe(`p.${name}`);
  });

  it.each(['', 'a.b', 'a b', '[0]', 'say "hi"', 'café', ...HOSTILE_TEXT.slice(0, 3).map(([, text]) => text)])(
    'joinPath writes any other field name (%j) as an escaped string literal in brackets',
    (name) => {
      const path = joinPath('p', name);
      expect(path.startsWith('p[') && path.endsWith(']')).toBe(true);
      expect(path).not.toMatch(UNSAFE_FOR_DISPLAY);
      expect(JSON.parse(path.slice(2, -1))).toBe(name);
    }
  );

  it('joinPath shortens a long field name and gives its length', () => {
    expect(joinPath('p', 'k'.repeat(81))).toBe(`p["${'k'.repeat(80)}"… (81 characters)]`);
  });

  it.each(HOSTILE_TEXT)('no validator lets %s reach an issue path or message unescaped or unbounded', (_label, text) => {
    const results: Result[] = [];
    // Task 1: as a tier key, a facet key, an ID, a reported-only construct, a channel and a tier.
    results.push(validateV2Config(replaceAt(rawConfig(), ['careers', 0, 'domainTiers'], (m) => withField(m, text, '"S"'))));
    results.push(validateV2Config(replaceAt(rawConfig(), ['careers', 0, 'facetTargets'], (m) => withField(m, text, '"M"'))));
    for (const path of [
      ['domains', 0, 'id'],
      ['evidenceTypes', 3, 'reportedConstructId'],
      ['evidenceTypes', 0, 'channel'],
      ['careers', 0, 'domainTiers', 'dom_alpha'],
    ] as Path[]) {
      results.push(validateV2Config(replaceAt(rawConfig(), path, () => text)));
    }
    // Task 2: as a field name at three levels, and as IDs, references, a type and an author.
    const config = validConfig();
    for (const path of [['questions', 0], ['questions', 0, 'metadata'], ['questions', Q.singleDomain, 'options', 0]] as Path[]) {
      results.push(validateQuestionBank(replaceAt(rawBank(), path, (object) => withField(object, text)), config));
    }
    for (const path of [
      ['questions', 0, 'id'],
      ['questions', 0, 'type'],
      ['questions', 0, 'evidenceTypeId'],
      ['questions', 0, 'metadata', 'enemyGroup'],
      ['questions', Q.ratingDomain, 'measures', 'targetId'],
      ['questions', Q.experience, 'subjectDomainId'],
      ['questions', Q.singleDomain, 'options', 0, 'id'],
    ] as Path[]) {
      results.push(validateQuestionBank(replaceAt(rawBank(), path, () => text), config));
    }
    const sameAuthor = rawBank();
    sameAuthor.questions[0].metadata.author = text;
    sameAuthor.questions[0].metadata.reviews[0].reviewerId = text;
    results.push(validateQuestionBank(sameAuthor, config));
    // Task 4: as a field name and as every string value.
    const rating = question(Q.ratingDomain);
    results.push(validateResponse(withField(rawResponse(Q.ratingDomain), text), rating));
    for (const field of ['questionId', 'type', 'status', 'recordedAt']) {
      results.push(validateResponse({ ...rawResponse(Q.ratingDomain), [field]: text }, rating));
    }
    results.push(validateResponse({ ...rawResponse(Q.singleDomain), optionId: text }, question(Q.singleDomain)));
    results.push(validateResponse({ ...rawResponse(Q.multiDomain), optionIds: ['a', text] }, question(Q.multiDomain)));
    results.push(validateResponseSet([{ ...rawResponse(Q.ratingDomain), questionId: text }], validBank()));

    const rejected = results.filter((result) => !result.ok);
    expect(rejected.length).toBeGreaterThan(15);
    for (const result of rejected) {
      for (const issue of issuesOf(result)) {
        expect(issue.path, `${issue.code} path`).not.toMatch(UNSAFE_FOR_DISPLAY);
        expect(issue.message, `${issue.code} message`).not.toMatch(UNSAFE_FOR_DISPLAY);
        expect(issue.path.length, `${issue.code} path`).toBeLessThan(200);
        expect(issue.message.length, `${issue.code} message`).toBeLessThan(800);
      }
    }
  });

  it('formats one line per issue, whatever line breaks the input contains', () => {
    const [, forged] = HOSTILE_TEXT[1]!;
    const config = validateV2Config(replaceAt(rawConfig(), ['careers', 0, 'domainTiers'], (m) => withField(m, forged, '"S"')));
    const bank = validateQuestionBank(replaceAt(rawBank(), ['questions', 0], (q) => withField(q, forged)), validConfig());
    const response = validateResponse(withField(rawResponse(0), forged), question(0));
    expect(formatValidationIssues(issuesOf(config) as never).split('\n')).toHaveLength(1);
    expect(formatQuestionBankIssues(issuesOf(bank) as never).split('\n')).toHaveLength(1);
    expect(formatResponseIssues(issuesOf(response) as never).split('\n')).toHaveLength(1);
  });

  // The reproduced defect: a 225,000-character bank produced about 100,000,000
  // characters of issue text, because each of 1,000 messages repeated a
  // 100,000-character question ID in full.
  it('keeps issue text proportional to the input when a long ID appears in many issues', () => {
    const bankInput = rawBank();
    const choice = bankInput.questions[Q.singleDomain];
    const template = choice.options[0];
    choice.id = 'q'.repeat(100_000);
    choice.options = Array.from({ length: 1000 }, (_, i) => ({ ...template, id: `o${i}`, measures: { targetId: `missing_${i}`, pole: 'high' } }));
    const issues = issuesOf(validateQuestionBank(bankInput, validConfig()));
    expect(issues.length).toBeGreaterThanOrEqual(1000);
    const issueText = issues.reduce((total, issue) => total + issue.path.length + issue.message.length, 0);
    expect(issueText).toBeLessThan(2 * JSON.stringify(bankInput).length);
  });
});

describe('V2 trust boundaries — supported input is JSON-compatible data (audit 4)', () => {
  it('passes an exception thrown by a getter in the input to the caller unchanged, from every validator', () => {
    const failure = new Error('getter failed');
    const throwing = (object: Mutable, field: string): Mutable =>
      Object.defineProperty(object, field, { enumerable: true, get: () => { throw failure; } });
    const attempts: Array<[string, () => unknown]> = [
      ['validateV2Config', () => validateV2Config(throwing(rawConfig(), 'schemaVersion'))],
      ['validateQuestionBank', () => validateQuestionBank(replaceAt(rawBank(), ['questions', 0], (q) => throwing(q, 'text')), validConfig())],
      ['validateResponse', () => validateResponse(throwing(rawResponse(0), 'status'), question(0))],
      ['validateResponseSet', () => validateResponseSet([throwing(rawResponse(0), 'status')], validBank())],
    ];
    for (const [name, attempt] of attempts) {
      let thrown: unknown;
      try {
        attempt();
      } catch (error) {
        thrown = error;
      }
      expect(thrown, name).toBe(failure);
    }
  });
});

describe('V2 trust boundaries — only the options\' own "mode" and "formQuestionIds" count (audit 4 regression)', () => {
  const partial = (): Mutable[] => createSyntheticResponses().slice(1) as Mutable[];

  it('ignores a mode and form inherited from a prototype', () => {
    const bank = validBank();
    const ids = bank.questions.map((q) => q.id);
    expect(outcome(validateResponseSet(partial(), bank, Object.create({ mode: 'complete', formQuestionIds: ids })))).toEqual([]);
    expect(() =>
      validateResponseSet(partial(), bank, Object.assign(Object.create({ formQuestionIds: ids }) as Mutable, { mode: 'complete' }) as never)
    ).toThrow('mode "complete" requires "formQuestionIds"');
  });

  // The reproduced defect: with these values on Object.prototype, default options
  // switched to "complete" mode, or threw a TypeError for an unknown form question.
  it('ignores a mode and form that a polluted Object.prototype supplies', () => {
    const bank = validBank();
    const ids = bank.questions.map((q) => q.id);
    expect(
      whilePolluted(Object.prototype, { mode: 'complete', formQuestionIds: ids }, () => [
        outcome(validateResponseSet(partial(), bank)),
        outcome(validateResponseSet(partial(), bank, {})),
      ])
    ).toEqual([[], []]);
    expect(whilePolluted(Object.prototype, { formQuestionIds: ['q_unknown'] }, () => outcome(validateResponseSet(partial(), bank)))).toEqual([]);
    // The caller's own options still apply.
    expect(
      whilePolluted(Object.prototype, { mode: 'draft' }, () =>
        outcome(validateResponseSet(partial(), bank, { mode: 'complete', formQuestionIds: ids }))
      )
    ).toEqual(['MISSING_RESPONSE formQuestionIds[0]']);
  });

  it('ignores other option fields', () => {
    expect(outcome(validateResponseSet(partial(), validBank(), { extra: true } as never))).toEqual([]);
  });
});

describe('V2 trust boundaries — versions are safe integers (audit 4 regression)', () => {
  /** JSON text of question 0's version, or of a response's questionVersion, replaced by `text`. */
  const bankWithVersion = (text: string): Mutable => JSON.parse(JSON.stringify(rawBank()).replace('"version":1', `"version":${text}`)) as Mutable;
  const responseWithVersion = (text: string): Mutable =>
    JSON.parse(JSON.stringify(rawResponse(0)).replace('"questionVersion":1', `"questionVersion":${text}`)) as Mutable;

  it('accepts the largest safe integer, 9007199254740991, as a question version and a response version', () => {
    const result = validateQuestionBank(bankWithVersion('9007199254740991'), validConfig());
    if (!result.ok) throw new Error(listed(result).join('\n'));
    const first = result.bank.questions[0]!;
    expect(first.metadata.version).toBe(Number.MAX_SAFE_INTEGER);
    expect(outcome(validateResponse(responseWithVersion('9007199254740991'), first))).toEqual([]);
    expect(outcome(validateResponse(responseWithVersion('9007199254740990'), first))).toEqual(['QUESTION_VERSION_MISMATCH response.questionVersion']);
  });

  // The reproduced defect: these were accepted. 9007199254740992 and
  // 9007199254740993 are both read as 2^53, so a response recorded for one
  // matched a bank holding the other.
  it.each(['9007199254740992', '9007199254740993', '1e300', '1.7976931348623157e308'])('rejects a question version written as %s', (text) => {
    const result = validateQuestionBank(bankWithVersion(text), validConfig());
    expectOnlyIssue(result, 'INVALID_VERSION', 'questions[0].metadata.version');
    expect(issuesOf(result)[0]?.message).toContain('no greater than 9007199254740991');
  });

  it.each(['9007199254740992', '9007199254740993', '1e300'])('rejects a response version written as %s as invalid, not as a mismatch', (text) => {
    const result = validateResponse(responseWithVersion(text), question(0));
    expectOnlyIssue(result, 'INVALID_VERSION', 'response.questionVersion');
    expect(issuesOf(result)[0]?.message).toContain('no greater than 9007199254740991');
  });
});
