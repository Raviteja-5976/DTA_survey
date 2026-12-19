import { describe, expect, it } from 'vitest';
import { formatValidationIssues, validateV2Config } from '../../src/v2/config/validator.ts';
import {
  RANKED_CHANNELS,
  SCORING_CHANNELS,
  type ValidationCode,
  type ValidationResult,
} from '../../src/v2/contract/types.ts';
import { createSyntheticCareer, createSyntheticConfig } from './fixtures/syntheticConfig.ts';

// Test-only convenience type for mutating synthetic fixtures.
type Mutable = Record<string, any>;

function config(): Mutable {
  return createSyntheticConfig() as Mutable;
}

function issuesOf(result: ValidationResult) {
  if (result.ok) {
    throw new Error('Expected validation to fail, but it succeeded.');
  }
  return result.issues;
}

function expectIssue(result: ValidationResult, code: ValidationCode, path: string): void {
  const issues = issuesOf(result);
  const match = issues.find((issue) => issue.code === code && issue.path === path);
  expect(match, `Expected ${code} at ${path}. Got:\n${formatValidationIssues(issues)}`).toBeDefined();
}

describe('V2 configuration validator — valid synthetic configuration', () => {
  it('accepts the synthetic configuration and returns it typed', () => {
    const result = validateV2Config(config());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.careers).toHaveLength(3);
    expect(result.config.evidenceTypes.map((e) => e.channel).sort()).toEqual([...SCORING_CHANNELS].sort());
  });

  it('does not require a fixed number of careers', () => {
    const single = config();
    single.careers = [createSyntheticCareer('only-career')];
    expect(validateV2Config(single).ok).toBe(true);

    const many = config();
    many.careers = Array.from({ length: 25 }, (_, i) => createSyntheticCareer(`career-${i}`));
    expect(validateV2Config(many).ok).toBe(true);
  });

  it('keeps learning and experience out of the ranked channels', () => {
    expect(RANKED_CHANNELS).toEqual(['domain', 'construct', 'facet']);
    expect(RANKED_CHANNELS).not.toContain('learning');
    expect(RANKED_CHANNELS).not.toContain('experience');
  });
});

describe('V2 configuration validator — empty and malformed configurations', () => {
  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an array', []],
    ['a string', 'config'],
    ['a number', 42],
  ])('rejects %s at the root', (_label, input) => {
    const issues = issuesOf(validateV2Config(input));
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ code: 'INVALID_TYPE', path: '$' });
  });

  it('reports every missing collection and the schema version for an empty object', () => {
    const result = validateV2Config({});
    for (const path of ['domains', 'constructs', 'facets', 'evidenceTypes', 'careers']) {
      expectIssue(result, 'MISSING_FIELD', path);
    }
    expectIssue(result, 'MISSING_FIELD', '$.schemaVersion');
  });

  it('rejects empty collections', () => {
    const cfg = config();
    cfg.domains = [];
    cfg.careers = [];
    const result = validateV2Config(cfg);
    expectIssue(result, 'EMPTY_COLLECTION', 'domains');
    expectIssue(result, 'EMPTY_COLLECTION', 'careers');
  });

  it('rejects collections that are not arrays', () => {
    const cfg = config();
    cfg.facets = { fac_x: {} };
    expectIssue(validateV2Config(cfg), 'INVALID_TYPE', 'facets');
  });

  it('rejects sparse collections instead of silently skipping missing entries', () => {
    const cfg = config();
    cfg.careers = new Array(1);
    expectIssue(validateV2Config(cfg), 'INVALID_TYPE', 'careers[0]');
  });

  it('rejects non-object entries, missing names and malformed IDs', () => {
    const cfg = config();
    cfg.domains[0] = 'dom_alpha';
    delete cfg.constructs[0].name;
    cfg.facets[0].id = 'has space';
    cfg.careers[0].id = 17;
    const result = validateV2Config(cfg);
    expectIssue(result, 'INVALID_TYPE', 'domains[0]');
    expectIssue(result, 'MISSING_FIELD', 'constructs[0].name');
    expectIssue(result, 'INVALID_ID', 'facets[0].id');
    expectIssue(result, 'INVALID_TYPE', 'careers[0].id');
  });

  it('rejects tier and facet mappings that are not objects', () => {
    const cfg = config();
    cfg.careers[0].domainTiers = ['dom_alpha'];
    delete cfg.careers[1].facetTargets;
    const result = validateV2Config(cfg);
    expectIssue(result, 'INVALID_TYPE', 'careers[0].domainTiers');
    expectIssue(result, 'MISSING_FIELD', 'careers[1].facetTargets');
  });

  it('collects multiple independent issues in a single pass', () => {
    const cfg = config();
    cfg.careers[0].domainTiers.dom_beta = 'X';
    cfg.careers[1].facetTargets.fac_x = 'Z';
    cfg.evidenceTypes.pop();
    const issues = issuesOf(validateV2Config(cfg));
    const codes = new Set(issues.map((i) => i.code));
    expect(codes).toEqual(new Set(['INVALID_TIER', 'INVALID_FACET_TARGET', 'MISSING_CHANNEL_ROUTE']));
  });
});

describe('V2 configuration validator — duplicate IDs', () => {
  it('rejects duplicate IDs within a collection and names the first definition', () => {
    const cfg = config();
    cfg.careers[2].id = 'career-a';
    cfg.domains[1].id = 'dom_alpha';
    const result = validateV2Config(cfg);
    expectIssue(result, 'DUPLICATE_ID', 'careers[2].id');
    expectIssue(result, 'DUPLICATE_ID', 'domains[1].id');
    const message = issuesOf(result).find((i) => i.path === 'careers[2].id')?.message ?? '';
    expect(message).toContain('careers[0]');
  });

  it('rejects IDs shared between domains, constructs and facets', () => {
    const cfg = config();
    cfg.constructs[0].id = 'dom_alpha';
    expectIssue(validateV2Config(cfg), 'ID_COLLISION', 'constructs[0].id');
  });

  it.each([
    ['constructs', (cfg: Mutable) => { cfg.constructs[1].id = 'con_one'; }],
    ['facets', (cfg: Mutable) => { cfg.facets[1].id = 'fac_x'; }],
    ['evidenceTypes', (cfg: Mutable) => { cfg.evidenceTypes[1].id = 'ev_interest'; }],
  ])('rejects duplicate IDs in %s', (_collection, mutate) => {
    const cfg = config();
    mutate(cfg);
    expectIssue(validateV2Config(cfg), 'DUPLICATE_ID', `${_collection}[1].id`);
  });
});

describe('V2 configuration validator — missing references', () => {
  it('rejects unknown domain, construct and facet references in careers', () => {
    const cfg = config();
    cfg.careers[0].domainTiers.dom_missing = 'S';
    cfg.careers[0].constructTiers.con_missing = 'S';
    cfg.careers[0].facetTargets.fac_missing = 'M';
    const result = validateV2Config(cfg);
    expectIssue(result, 'UNKNOWN_REFERENCE', 'careers[0].domainTiers.dom_missing');
    expectIssue(result, 'UNKNOWN_REFERENCE', 'careers[0].constructTiers.con_missing');
    expectIssue(result, 'UNKNOWN_REFERENCE', 'careers[0].facetTargets.fac_missing');
  });

  it('rejects a learning route that references an unknown construct', () => {
    const cfg = config();
    cfg.evidenceTypes[3].reportedConstructId = 'con_missing';
    expectIssue(validateV2Config(cfg), 'UNKNOWN_REFERENCE', 'evidenceTypes[3].reportedConstructId');
  });

  it('does not cascade reference errors when the referenced collection is malformed', () => {
    const cfg = config();
    cfg.domains = 'not-an-array';
    const issues = issuesOf(validateV2Config(cfg));
    expect(issues.filter((i) => i.code === 'UNKNOWN_REFERENCE')).toHaveLength(0);
    expectIssue(validateV2Config(cfg), 'INVALID_TYPE', 'domains');
  });
});

describe('V2 configuration validator — tier references', () => {
  it('rejects tiers other than P or S', () => {
    const cfg = config();
    cfg.careers[0].domainTiers.dom_beta = 'primary';
    cfg.careers[1].constructTiers.con_two = 3;
    const result = validateV2Config(cfg);
    expectIssue(result, 'INVALID_TIER', 'careers[0].domainTiers.dom_beta');
    expectIssue(result, 'INVALID_TIER', 'careers[1].constructTiers.con_two');
  });

  it('requires at least one primary tier per mapping', () => {
    const cfg = config();
    cfg.careers[1].domainTiers = { dom_beta: 'S' };
    cfg.careers[1].constructTiers = {};
    const result = validateV2Config(cfg);
    expectIssue(result, 'NO_PRIMARY_TIER', 'careers[1].domainTiers');
    expectIssue(result, 'NO_PRIMARY_TIER', 'careers[1].constructTiers');
  });

  it.each([
    ['bigint', 1n],
    ['circular object', (() => { const value: Mutable = {}; value.self = value; return value; })()],
  ])('returns an issue instead of throwing for an unserializable tier (%s)', (_label, value) => {
    const cfg = config();
    cfg.careers[0].domainTiers.dom_alpha = value;
    expect(() => validateV2Config(cfg)).not.toThrow();
    expectIssue(validateV2Config(cfg), 'INVALID_TIER', 'careers[0].domainTiers.dom_alpha');
  });
});

describe('V2 configuration validator — reported-only learning construct', () => {
  it.each(['P', 'S'])('rejects the learning construct weighted as tier %s', (tier) => {
    const cfg = config();
    cfg.careers[0].constructTiers.con_learning = tier;
    const result = validateV2Config(cfg);
    expectIssue(result, 'REPORTED_ONLY_CONSTRUCT_WEIGHTED', 'careers[0].constructTiers.con_learning');
    const message = issuesOf(result)[0]?.message ?? '';
    expect(message).toContain('career-a');
    expect(message).toContain('con_learning');
  });

  it('protects whichever construct the learning route names, not a fixed ID', () => {
    const cfg = config();
    cfg.evidenceTypes[3].reportedConstructId = 'con_two';
    const result = validateV2Config(cfg);
    // con_two is weighted by all three synthetic careers.
    const weighted = issuesOf(result).filter((i) => i.code === 'REPORTED_ONLY_CONSTRUCT_WEIGHTED');
    expect(weighted.map((i) => i.path).sort()).toEqual([
      'careers[0].constructTiers.con_two',
      'careers[1].constructTiers.con_two',
      'careers[2].constructTiers.con_two',
    ]);
  });

  it('keeps every learning-reported construct out of career suitability tiers', () => {
    const cfg = config();
    cfg.evidenceTypes.push({
      id: 'ev_learning_2',
      name: 'Second Synthetic Learning',
      channel: 'learning',
      reportedConstructId: 'con_one',
    });
    const result = validateV2Config(cfg);
    const weighted = issuesOf(result).filter((i) => i.code === 'REPORTED_ONLY_CONSTRUCT_WEIGHTED');
    expect(weighted.some((issue) => issue.path === 'careers[0].constructTiers.con_one')).toBe(true);
    expect(RANKED_CHANNELS).not.toContain('learning');
  });
});

describe('V2 configuration validator — facet targets', () => {
  it.each(['h', 'High', 'X', '', 0.8, null])('rejects facet target %j', (value) => {
    const cfg = config();
    cfg.careers[0].facetTargets.fac_x = value;
    expectIssue(validateV2Config(cfg), 'INVALID_FACET_TARGET', 'careers[0].facetTargets.fac_x');
  });

  it('requires a target for every configured facet', () => {
    const cfg = config();
    delete cfg.careers[2].facetTargets.fac_y;
    expectIssue(validateV2Config(cfg), 'MISSING_FACET_TARGET', 'careers[2].facetTargets.fac_y');
  });

  it('requires an own mapping entry for facet IDs that match object prototype properties', () => {
    const cfg = config();
    cfg.facets[0].id = 'constructor';
    for (const career of cfg.careers) {
      delete career.facetTargets.fac_x;
    }
    const result = validateV2Config(cfg);
    for (const index of [0, 1, 2]) {
      expectIssue(result, 'MISSING_FACET_TARGET', `careers[${index}].facetTargets.constructor`);
    }
  });

  it.each([
    ['bigint', 1n],
    ['circular object', (() => { const value: Mutable = {}; value.self = value; return value; })()],
  ])('returns an issue instead of throwing for an unserializable facet target (%s)', (_label, value) => {
    const cfg = config();
    cfg.careers[0].facetTargets.fac_x = value;
    expect(() => validateV2Config(cfg)).not.toThrow();
    expectIssue(validateV2Config(cfg), 'INVALID_FACET_TARGET', 'careers[0].facetTargets.fac_x');
  });
});

describe('V2 configuration validator — evidence routing', () => {
  it.each(SCORING_CHANNELS.map((channel) => [channel]))(
    'requires an evidence type routed to the %s channel',
    (channel) => {
      const cfg = config();
      cfg.evidenceTypes = cfg.evidenceTypes.filter((e: Mutable) => e.channel !== channel);
      expectIssue(validateV2Config(cfg), 'MISSING_CHANNEL_ROUTE', 'evidenceTypes');
    }
  );

  it('allows multiple evidence types to route to the same channel', () => {
    const cfg = config();
    cfg.evidenceTypes.push({ id: 'ev_interest_2', name: 'Second Interest', channel: 'domain' });
    expect(validateV2Config(cfg).ok).toBe(true);
  });

  it('rejects unknown and missing channels', () => {
    const cfg = config();
    cfg.evidenceTypes[0].channel = 'skills';
    delete cfg.evidenceTypes[1].channel;
    const result = validateV2Config(cfg);
    expectIssue(result, 'INVALID_CHANNEL', 'evidenceTypes[0].channel');
    expectIssue(result, 'MISSING_FIELD', 'evidenceTypes[1].channel');
  });

  it.each([
    ['bigint', 1n],
    ['circular object', (() => { const value: Mutable = {}; value.self = value; return value; })()],
  ])('returns an issue instead of throwing for an unserializable channel (%s)', (_label, value) => {
    const cfg = config();
    cfg.evidenceTypes[0].channel = value;
    expect(() => validateV2Config(cfg)).not.toThrow();
    expectIssue(validateV2Config(cfg), 'INVALID_CHANNEL', 'evidenceTypes[0].channel');
  });

  it('requires the learning route to name its reported-only construct', () => {
    const cfg = config();
    delete cfg.evidenceTypes[3].reportedConstructId;
    expectIssue(validateV2Config(cfg), 'MISSING_FIELD', 'evidenceTypes[3].reportedConstructId');
  });

  it('rejects reportedConstructId on non-learning evidence types', () => {
    const cfg = config();
    cfg.evidenceTypes[1].reportedConstructId = 'con_one';
    expectIssue(validateV2Config(cfg), 'UNEXPECTED_FIELD', 'evidenceTypes[1].reportedConstructId');
  });
});

describe('V2 configuration validator — actionable messages', () => {
  it('gives every issue a code, a path and a non-empty message', () => {
    const cfg = config();
    cfg.careers[0].constructTiers.con_learning = 'S';
    cfg.careers[1].domainTiers.dom_missing = 'P';
    cfg.evidenceTypes[0].channel = 'skills';
    const issues = issuesOf(validateV2Config(cfg));
    expect(issues.length).toBeGreaterThan(0);
    for (const issue of issues) {
      expect(issue.path.length).toBeGreaterThan(0);
      expect(issue.message.length).toBeGreaterThan(20);
    }
    const formatted = formatValidationIssues(issues);
    expect(formatted.split('\n')).toHaveLength(issues.length);
    expect(formatted).toContain('[REPORTED_ONLY_CONSTRUCT_WEIGHTED] careers[0].constructTiers.con_learning');
  });
});
