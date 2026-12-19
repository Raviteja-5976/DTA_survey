import {
  FACET_LEVELS,
  SCORING_CHANNELS,
  TIER_LEVELS,
  type ScoringChannel,
  type V2Config,
  type ValidationCode,
  type ValidationIssue,
  type ValidationResult,
} from '../contract/types.ts';
import { copyData, describeValue, hasOwn, hasOwnIndex, joinPath, quoteList } from './validationPrimitives.ts';

/**
 * Hand-written validator for DevTrack V2 configuration.
 *
 * - Collects every issue instead of stopping at the first one.
 * - Imposes no fixed number of careers or question-bank size.
 * - Cross-reference checks run only against collections that could be read,
 *   so one malformed collection does not cascade into many misleading errors.
 * - Reads only own fields: an inherited value never counts as present.
 * - Input is expected to be JSON-compatible data. An exception thrown while
 *   reading it (for example by a getter) propagates unchanged; it is not
 *   turned into an issue.
 */

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

type UnknownRecord = Record<string, unknown>;

interface IdentifiedEntry {
  index: number;
  path: string;
  record: UnknownRecord;
  id: string;
}

class IssueCollector {
  readonly issues: ValidationIssue[] = [];

  add(code: ValidationCode, path: string, message: string): void {
    this.issues.push({ code, path, message });
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function describeType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function readString(
  record: UnknownRecord,
  key: string,
  path: string,
  issues: IssueCollector
): string | undefined {
  const value = hasOwn(record, key) ? record[key] : undefined;
  const fieldPath = `${path}.${key}`;
  if (value === undefined) {
    issues.add('MISSING_FIELD', fieldPath, `Missing required field "${key}". Add a non-empty string.`);
    return undefined;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    issues.add(
      'INVALID_TYPE',
      fieldPath,
      `Field "${key}" must be a non-empty string (found ${describeType(value)}).`
    );
    return undefined;
  }
  return value;
}

function readId(record: UnknownRecord, path: string, issues: IssueCollector): string | undefined {
  const id = readString(record, 'id', path, issues);
  if (id === undefined) return undefined;
  if (!ID_PATTERN.test(id)) {
    issues.add(
      'INVALID_ID',
      `${path}.id`,
      `ID ${describeValue(id)} is invalid. Use letters, digits, "_" or "-", starting with a letter or digit.`
    );
    return undefined;
  }
  return id;
}

function readCollection(
  root: UnknownRecord,
  key: string,
  issues: IssueCollector
): unknown[] | undefined {
  const value = hasOwn(root, key) ? root[key] : undefined;
  if (value === undefined) {
    issues.add('MISSING_FIELD', key, `Missing required collection "${key}". Add an array with at least one entry.`);
    return undefined;
  }
  if (!Array.isArray(value)) {
    issues.add('INVALID_TYPE', key, `"${key}" must be an array (found ${describeType(value)}).`);
    return undefined;
  }
  if (value.length === 0) {
    issues.add('EMPTY_COLLECTION', key, `"${key}" must contain at least one entry.`);
    return undefined;
  }
  return value;
}

/**
 * Validates entry shape, ID format, required string fields and ID uniqueness
 * within one collection. Returns the entries whose IDs are usable for
 * cross-reference checks.
 */
function validateIdentifiedCollection(
  items: unknown[],
  collection: string,
  requiredStringFields: readonly string[],
  issues: IssueCollector
): IdentifiedEntry[] {
  const firstIndexById = new Map<string, number>();
  const entries: IdentifiedEntry[] = [];

  for (let index = 0; index < items.length; index += 1) {
    const item = hasOwnIndex(items, index) ? items[index] : undefined;
    const path = `${collection}[${index}]`;
    if (!isRecord(item)) {
      issues.add('INVALID_TYPE', path, `Each entry in "${collection}" must be an object (found ${describeType(item)}).`);
      continue;
    }
    const id = readId(item, path, issues);
    for (const field of requiredStringFields) {
      readString(item, field, path, issues);
    }
    if (id === undefined) continue;

    const firstIndex = firstIndexById.get(id);
    if (firstIndex !== undefined) {
      issues.add(
        'DUPLICATE_ID',
        `${path}.id`,
        `Duplicate ID ${describeValue(id)} in "${collection}" (first defined at ${collection}[${firstIndex}]). IDs must be unique within a collection.`
      );
      continue;
    }
    firstIndexById.set(id, index);
    entries.push({ index, path, record: item, id });
  }

  return entries;
}

/**
 * Domain, construct and facet IDs share one target namespace because question
 * signals will reference them by ID. A collision would make a target ambiguous.
 */
function checkTargetIdCollisions(
  groups: Array<{ collection: string; entries: IdentifiedEntry[] | undefined }>,
  issues: IssueCollector
): void {
  const owner = new Map<string, string>();
  for (const { collection, entries } of groups) {
    for (const entry of entries ?? []) {
      const existing = owner.get(entry.id);
      if (existing !== undefined && existing !== collection) {
        issues.add(
          'ID_COLLISION',
          `${entry.path}.id`,
          `ID ${describeValue(entry.id)} is used in both "${existing}" and "${collection}". Domain, construct and facet IDs must be distinct because questions reference them by ID.`
        );
      } else {
        owner.set(entry.id, collection);
      }
    }
  }
}

/**
 * Validates evidence-type routing: each type routes to one known channel, and
 * every channel is routed by at least one evidence type. Returns the construct
 * IDs that are reported only (never career suitability weights).
 */
function validateEvidenceRouting(
  entries: IdentifiedEntry[],
  constructIds: Set<string> | undefined,
  issues: IssueCollector
): Set<string> {
  const reportedOnlyConstructIds = new Set<string>();
  const routesByChannel = new Map<ScoringChannel, string[]>();
  const channels: readonly string[] = SCORING_CHANNELS;

  for (const entry of entries) {
    const rawChannel = hasOwn(entry.record, 'channel') ? entry.record.channel : undefined;
    const channelPath = `${entry.path}.channel`;
    if (rawChannel === undefined) {
      issues.add('MISSING_FIELD', channelPath, `Missing required field "channel". Use one of ${quoteList(SCORING_CHANNELS)}.`);
      continue;
    }
    if (typeof rawChannel !== 'string' || !channels.includes(rawChannel)) {
      issues.add(
        'INVALID_CHANNEL',
        channelPath,
        `Evidence type ${describeValue(entry.id)} has invalid channel ${describeValue(rawChannel)}. Use one of ${quoteList(SCORING_CHANNELS)}.`
      );
      continue;
    }
    const channel = rawChannel as ScoringChannel;
    routesByChannel.set(channel, [...(routesByChannel.get(channel) ?? []), entry.id]);

    const reported = hasOwn(entry.record, 'reportedConstructId') ? entry.record.reportedConstructId : undefined;
    const reportedPath = `${entry.path}.reportedConstructId`;
    if (channel === 'learning') {
      if (reported === undefined) {
        issues.add(
          'MISSING_FIELD',
          reportedPath,
          `Evidence type ${describeValue(entry.id)} routes to the "learning" channel and must name the reported-only construct in "reportedConstructId".`
        );
      } else if (typeof reported !== 'string' || reported.trim() === '') {
        issues.add('INVALID_TYPE', reportedPath, `"reportedConstructId" must be a non-empty string (found ${describeType(reported)}).`);
      } else if (constructIds !== undefined && !constructIds.has(reported)) {
        issues.add(
          'UNKNOWN_REFERENCE',
          reportedPath,
          `"reportedConstructId" references unknown construct ${describeValue(reported)}. Add it to "constructs" or correct the ID.`
        );
      } else {
        reportedOnlyConstructIds.add(reported);
      }
    } else if (reported !== undefined) {
      issues.add(
        'UNEXPECTED_FIELD',
        reportedPath,
        `"reportedConstructId" is only allowed on the evidence type routed to the "learning" channel; ${describeValue(entry.id)} routes to "${channel}". Remove the field.`
      );
    }
  }

  for (const channel of SCORING_CHANNELS) {
    const routes = routesByChannel.get(channel) ?? [];
    if (routes.length === 0) {
      issues.add(
        'MISSING_CHANNEL_ROUTE',
        'evidenceTypes',
        `No evidence type routes to the "${channel}" channel. Add at least one evidence type with channel "${channel}".`
      );
    }
  }

  return reportedOnlyConstructIds;
}

function readMapping(
  record: UnknownRecord,
  key: string,
  path: string,
  issues: IssueCollector
): UnknownRecord | undefined {
  const value = hasOwn(record, key) ? record[key] : undefined;
  const fieldPath = `${path}.${key}`;
  if (value === undefined) {
    issues.add('MISSING_FIELD', fieldPath, `Missing required field "${key}". Add an object mapping IDs to levels.`);
    return undefined;
  }
  if (!isRecord(value)) {
    issues.add('INVALID_TYPE', fieldPath, `"${key}" must be an object mapping IDs to levels (found ${describeType(value)}).`);
    return undefined;
  }
  return value;
}

function validateTierMapping(
  career: IdentifiedEntry,
  key: 'domainTiers' | 'constructTiers',
  referenceCollection: string,
  knownIds: Set<string> | undefined,
  reportedOnlyIds: Set<string>,
  issues: IssueCollector
): void {
  const mapping = readMapping(career.record, key, career.path, issues);
  if (mapping === undefined) return;
  const basePath = `${career.path}.${key}`;
  const tierLevels: readonly string[] = TIER_LEVELS;
  let hasPrimary = false;

  for (const [targetId, tier] of Object.entries(mapping)) {
    const entryPath = joinPath(basePath, targetId);
    if (reportedOnlyIds.has(targetId)) {
      issues.add(
        'REPORTED_ONLY_CONSTRUCT_WEIGHTED',
        entryPath,
        `Career ${describeValue(career.id)} weights construct ${describeValue(targetId)}, which is reported only (learning channel) and must never be a career suitability weight. Remove it from "${key}".`
      );
      continue;
    }
    if (knownIds !== undefined && !knownIds.has(targetId)) {
      issues.add(
        'UNKNOWN_REFERENCE',
        entryPath,
        `Career ${describeValue(career.id)} references unknown ${referenceCollection.slice(0, -1)} ${describeValue(targetId)} in "${key}". Add it to "${referenceCollection}" or correct the ID.`
      );
    }
    if (typeof tier !== 'string' || !tierLevels.includes(tier)) {
      issues.add(
        'INVALID_TIER',
        entryPath,
        `Career ${describeValue(career.id)} has invalid tier ${describeValue(tier)} for ${describeValue(targetId)}. Use ${quoteList(TIER_LEVELS)}.`
      );
      continue;
    }
    if (tier === 'P') hasPrimary = true;
  }

  if (!hasPrimary) {
    issues.add(
      'NO_PRIMARY_TIER',
      basePath,
      `Career ${describeValue(career.id)} has no valid primary ("P") entry in "${key}". Mark at least one ${referenceCollection.slice(0, -1)} as "P".`
    );
  }
}

function validateFacetTargets(
  career: IdentifiedEntry,
  facetIds: string[] | undefined,
  issues: IssueCollector
): void {
  const mapping = readMapping(career.record, 'facetTargets', career.path, issues);
  if (mapping === undefined) return;
  const basePath = `${career.path}.facetTargets`;
  const facetLevels: readonly string[] = FACET_LEVELS;
  const knownFacets = facetIds === undefined ? undefined : new Set(facetIds);

  for (const [facetId, level] of Object.entries(mapping)) {
    const entryPath = joinPath(basePath, facetId);
    if (knownFacets !== undefined && !knownFacets.has(facetId)) {
      issues.add(
        'UNKNOWN_REFERENCE',
        entryPath,
        `Career ${describeValue(career.id)} references unknown facet ${describeValue(facetId)} in "facetTargets". Add it to "facets" or correct the ID.`
      );
    }
    if (typeof level !== 'string' || !facetLevels.includes(level)) {
      issues.add(
        'INVALID_FACET_TARGET',
        entryPath,
        `Career ${describeValue(career.id)} has invalid facet target ${describeValue(level)} for ${describeValue(facetId)}. Use ${quoteList(FACET_LEVELS)}.`
      );
    }
  }

  for (const facetId of facetIds ?? []) {
    if (!hasOwn(mapping, facetId)) {
      issues.add(
        'MISSING_FACET_TARGET',
        joinPath(basePath, facetId),
        `Career ${describeValue(career.id)} has no target for facet ${describeValue(facetId)}. Every career needs an "L", "M" or "H" target for every facet.`
      );
    }
  }
}

/**
 * Validates an unknown value as a DevTrack V2 configuration.
 *
 * The input is copied first (see copyData: own enumerable fields only, each
 * read once) and the copy is what gets validated. Only when no issues were
 * found is that copy returned, deeply frozen: it is never the caller's own
 * object, later changes to the input cannot change it, and writing to it throws
 * a TypeError in strict-mode code. Fields this validator does not check are
 * copied as they are, without validation. The input itself is not changed.
 */
export function validateV2Config(input: unknown): ValidationResult {
  const issues = new IssueCollector();

  if (!isRecord(input)) {
    issues.add('INVALID_TYPE', '$', `Configuration must be an object (found ${describeType(input)}).`);
    return { ok: false, issues: issues.issues };
  }

  const copy = copyData(input);
  const root = copy.value as UnknownRecord;

  readString(root, 'schemaVersion', '$', issues);

  const rawDomains = readCollection(root, 'domains', issues);
  const rawConstructs = readCollection(root, 'constructs', issues);
  const rawFacets = readCollection(root, 'facets', issues);
  const rawEvidence = readCollection(root, 'evidenceTypes', issues);
  const rawCareers = readCollection(root, 'careers', issues);

  const domains = rawDomains && validateIdentifiedCollection(rawDomains, 'domains', ['name', 'description'], issues);
  const constructs =
    rawConstructs && validateIdentifiedCollection(rawConstructs, 'constructs', ['name', 'definition'], issues);
  const facets =
    rawFacets && validateIdentifiedCollection(rawFacets, 'facets', ['name', 'lowPole', 'highPole'], issues);
  const evidence = rawEvidence && validateIdentifiedCollection(rawEvidence, 'evidenceTypes', ['name'], issues);
  const careers = rawCareers && validateIdentifiedCollection(rawCareers, 'careers', ['name'], issues);

  checkTargetIdCollisions(
    [
      { collection: 'domains', entries: domains },
      { collection: 'constructs', entries: constructs },
      { collection: 'facets', entries: facets },
    ],
    issues
  );

  const domainIds = domains && new Set(domains.map((e) => e.id));
  const constructIds = constructs && new Set(constructs.map((e) => e.id));
  const facetIds = facets?.map((e) => e.id);

  const reportedOnlyIds = evidence
    ? validateEvidenceRouting(evidence, constructIds, issues)
    : new Set<string>();

  for (const career of careers ?? []) {
    validateTierMapping(career, 'domainTiers', 'domains', domainIds, new Set(), issues);
    validateTierMapping(career, 'constructTiers', 'constructs', constructIds, reportedOnlyIds, issues);
    validateFacetTargets(career, facetIds, issues);
  }

  if (issues.issues.length > 0) {
    return { ok: false, issues: issues.issues };
  }
  // Every field consumed by V2Config has been checked above, on this very copy.
  copy.freeze();
  return { ok: true, config: root as unknown as V2Config };
}

/**
 * Asserts that an unknown configuration is valid Task 1 configuration data.
 * Returns the normalized, deeply frozen snapshot returned by validateV2Config.
 * Unexpected runtime errors, including getter exceptions, propagate unchanged.
 */
export function assertValidV2Config(input: unknown): V2Config {
  const result = validateV2Config(input);
  if (result.ok) return result.config;

  const details = result.issues
    .map((issue) => `[${issue.code}] ${issue.path}: ${issue.message}`)
    .join('\n');
  throw new TypeError(`assertValidV2Config: configuration failed Task 1 validation:\n${details}`);
}

/** Formats issues as one line each, suitable for terminal output. */
export function formatValidationIssues(issues: readonly ValidationIssue[]): string {
  return issues.map((issue) => `[${issue.code}] ${issue.path}: ${issue.message}`).join('\n');
}
