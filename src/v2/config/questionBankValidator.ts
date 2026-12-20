import {
  ALLOWED_TYPES_BY_CHANNEL,
  EXPERIENCE_LEVELS,
  MEASUREMENT_POLES,
  QUESTION_POOLS,
  QUESTION_STATUSES,
  QUESTION_TYPES,
  REVIEW_DECISIONS,
  REVIEW_ROLES,
  REVISION_STATUSES,
  type QuestionBank,
  type QuestionBankIssue,
  type QuestionBankValidationCode,
  type QuestionBankValidationResult,
  type QuestionType,
} from '../contract/questionTypes.ts';
import type { ScoringChannel, V2Config } from '../contract/types.ts';
import { assertValidV2Config } from './validator.ts';
import { rationaleProblem } from '../review/reviewIntegrity.ts';
import {
  IssueCollector,
  copyData,
  isValidCalendarDate,
  describeType,
  describeValue,
  hasOwn,
  hasOwnIndex,
  isRecord,
  joinPath,
  quoteList,
  readEnum,
  readId,
  readRecord,
  readString,
  type UnknownRecord,
} from './validationPrimitives.ts';

/**
 * Validates a DevTrack V2 question bank against an already-validated V2Config
 * (run validateV2Config first).
 *
 * The validator checks structure, references and measurement mappings only.
 * It does not score, select or rank anything, and it imposes no bank size.
 *
 * The bank is input: it may contain anything, and every problem is reported as
 * an issue. Only own fields count; an inherited value is never present. Input
 * is expected to be JSON-compatible data; an exception thrown while reading it
 * (for example by a getter) propagates unchanged. The configuration is a
 * trusted dependency: a missing or malformed one is a programming error and
 * throws a TypeError.
 */

type TargetKind = 'domain' | 'construct' | 'facet';
type Issues = IssueCollector<QuestionBankValidationCode>;

/** Target kind each channel measures. Experience questions measure no target. */
const CHANNEL_TARGET_KIND: Readonly<Record<Exclude<ScoringChannel, 'experience'>, TargetKind>> = {
  domain: 'domain',
  construct: 'construct',
  facet: 'facet',
  learning: 'construct',
};

/** Numeric scoring data belongs to the scoring layer, never to questions. */
const SCORING_FIELDS = [
  'weight',
  'weights',
  'loading',
  'loadings',
  'score',
  'scores',
  'value',
  'signal',
  'signals',
  'coefficient',
  'coefficients',
  'dimensionSignals',
  'careerAffinityHints',
  'careerWeights',
] as const;

/** Opinion and experience questions have no right or wrong answers. */
const CORRECT_ANSWER_FIELDS = [
  'correctOptionId',
  'correctOptionIds',
  'correctAnswer',
  'isCorrect',
] as const;

/**
 * Unrecognised field names that look like scoring data are reported as scoring
 * fields (e.g. "scorePenalty", "suitabilityWeight") rather than as plain typos.
 */
const SCORE_LIKE_PATTERN = /score|weight|loading|coefficient|signal|penalty|bonus|affinity|points/i;
const CORRECT_LIKE_PATTERN = /correct/i;

/** Fields that belong to one question type only. */
const TYPE_SPECIFIC_FIELDS: Readonly<Record<string, readonly QuestionType[]>> = {
  measures: ['rating'],
  scale: ['rating'],
  options: ['single_select', 'multi_select', 'scenario', 'experience'],
  maxSelections: ['multi_select'],
  scenarioContext: ['scenario'],
  subjectDomainId: ['experience'],
};

/**
 * Strict allowlists: every object in a question bank may contain only these
 * fields. Anything else is reported; nothing is silently stripped.
 */
const ALLOWED_FIELDS = {
  bank: ['schemaVersion', 'questions'],
  questionCommon: ['id', 'type', 'evidenceTypeId', 'text', 'metadata', 'rubric'],
  metadata: ['version', 'status', 'pool', 'author', 'enemyGroup', 'reviews'],
  review: ['reviewerId', 'role', 'decision', 'date', 'recordId', 'questionId', 'questionVersion', 'expertise', 'rationale', 'revisionStatus', 'supersedes', 'contentHash'],
  rubric: ['purpose', 'keyingRationale'],
  measurement: ['targetId', 'pole'],
  scale: ['points', 'anchors'],
  choiceOption: ['id', 'label', 'rationale', 'measures', 'isNoneOption'],
  experienceOption: ['id', 'label', 'experienceLevel'],
} as const satisfies Record<string, readonly string[]>;

function typeSpecificFields(type: QuestionType | undefined): readonly string[] {
  return Object.entries(TYPE_SPECIFIC_FIELDS)
    .filter(([, types]) => type === undefined || types.includes(type))
    .map(([field]) => field);
}

interface BankContext {
  targetKinds: Map<string, TargetKind>;
  domainIds: Set<string>;
  evidence: Map<string, { channel: ScoringChannel; reportedConstructId?: string }>;
  reportedOnlyConstructIds: Set<string>;
}

interface QuestionContext {
  questionId: string;
  type: QuestionType | undefined;
  evidenceTypeId: string | undefined;
  channel: ScoringChannel | undefined;
  reportedConstructId: string | undefined;
}

function configError(problem: string): TypeError {
  return new TypeError(
    `validateQuestionBank: "config" must be a configuration returned by validateV2Config, but ${problem}. Validate the configuration first and pass its result.config.`
  );
}

/** The entries of one configuration collection, each checked to be an object with a string "id". */
function configEntries(config: UnknownRecord, key: string): UnknownRecord[] {
  const list = hasOwn(config, key) ? config[key] : undefined;
  if (!Array.isArray(list)) throw configError(`config.${key} is not an array (found ${describeType(list)})`);
  const entries: UnknownRecord[] = [];
  for (let i = 0; i < list.length; i += 1) {
    const entry: unknown = hasOwnIndex(list, i) ? list[i] : undefined;
    if (!isRecord(entry) || typeof entry.id !== 'string') {
      throw configError(`config.${key}[${i}] is not an object with a string "id"`);
    }
    entries.push(entry);
  }
  return entries;
}

/**
 * Reads what this validator needs from the configuration: the target, domain
 * and evidence-type IDs and each evidence type's channel. The configuration is
 * a trusted dependency, so it is not reported on: if it is missing or lacks
 * what is read here, a TypeError names the first problem, instead of a later
 * unrelated failure or misleading issues about the bank.
 *
 * The learning safeguards that validateV2Config guarantees are checked again
 * here, for every learning evidence type, whether or not the bank has learning
 * questions: each names an existing construct in "reportedConstructId", and no
 * career weights that construct in "constructTiers".
 */
function buildContext(config: V2Config): BankContext {
  const trusted = assertValidV2Config(config);
  const root: unknown = trusted;
  if (!isRecord(root)) throw configError(`it is not an object (found ${describeType(root)})`);
  const domains = configEntries(root, 'domains');
  const constructs = configEntries(root, 'constructs');
  const facets = configEntries(root, 'facets');
  const evidenceTypes = configEntries(root, 'evidenceTypes');
  const constructIds = new Set(constructs.map((c) => c.id as string));

  const targetKinds = new Map<string, TargetKind>();
  for (const d of domains) targetKinds.set(d.id as string, 'domain');
  for (const c of constructs) targetKinds.set(c.id as string, 'construct');
  for (const f of facets) targetKinds.set(f.id as string, 'facet');

  const evidence = new Map<string, { channel: ScoringChannel; reportedConstructId?: string }>();
  const reportedOnlyConstructIds = new Set<string>();
  evidenceTypes.forEach((e, i) => {
    const channel = hasOwn(e, 'channel') ? e.channel : undefined;
    if (typeof channel !== 'string' || !hasOwn(ALLOWED_TYPES_BY_CHANNEL, channel)) {
      throw configError(`config.evidenceTypes[${i}].channel is not one of the scoring channels`);
    }
    const reported = hasOwn(e, 'reportedConstructId') ? e.reportedConstructId : undefined;
    const reportedConstructId = typeof reported === 'string' ? reported : undefined;
    if (channel === 'learning' && reportedConstructId !== undefined) reportedOnlyConstructIds.add(reportedConstructId);
    evidence.set(e.id as string, {
      channel: channel as ScoringChannel,
      ...(reportedConstructId !== undefined ? { reportedConstructId: reportedConstructId } : {}),
    });
  });

  return {
    targetKinds,
    domainIds: new Set(domains.map((d) => d.id as string)),
    evidence,
    reportedOnlyConstructIds,
  };
}

/**
 * Reports every field of `record` that is not in `allowed`.
 * - Known or score-like scoring fields  → SCORING_FIELD_NOT_ALLOWED
 * - Correct-answer markers             → CORRECT_ANSWER_NOT_ALLOWED
 * - Known schema fields in the wrong place (via `misplaced`) → UNEXPECTED_FIELD
 * - Anything else                      → UNKNOWN_FIELD
 */
function checkAllowedFields(
  record: UnknownRecord,
  path: string,
  allowed: readonly string[],
  objectLabel: string,
  issues: Issues,
  misplaced?: (field: string) => string | undefined
): void {
  for (const field of Object.keys(record)) {
    if (allowed.includes(field)) continue;
    const fieldPath = joinPath(path, field);

    if ((SCORING_FIELDS as readonly string[]).includes(field) || SCORE_LIKE_PATTERN.test(field)) {
      issues.add(
        'SCORING_FIELD_NOT_ALLOWED',
        fieldPath,
        `Field ${describeValue(field)} looks like scoring data. Questions describe what is measured; scoring coefficients are configured and implemented separately. Remove the field.`
      );
      continue;
    }
    if ((CORRECT_ANSWER_FIELDS as readonly string[]).includes(field) || CORRECT_LIKE_PATTERN.test(field)) {
      issues.add(
        'CORRECT_ANSWER_NOT_ALLOWED',
        fieldPath,
        `Field ${describeValue(field)} marks a correct answer. DevTrack questions have no right or wrong answers. Remove the field.`
      );
      continue;
    }
    const misplacedMessage = misplaced?.(field);
    if (misplacedMessage !== undefined) {
      issues.add('UNEXPECTED_FIELD', fieldPath, misplacedMessage);
      continue;
    }
    issues.add(
      'UNKNOWN_FIELD',
      fieldPath,
      `Field ${describeValue(field)} is not part of the ${objectLabel} schema. Allowed fields: ${quoteList(allowed)}. Remove it or correct the spelling.`
    );
  }
}

function misplacedQuestionField(type: QuestionType) {
  return (field: string): string | undefined => {
    // Own keys only. A plain lookup would find Object.prototype members, so a
    // question field named "constructor" or "__proto__" crashed validation.
    const allowedTypes = hasOwn(TYPE_SPECIFIC_FIELDS, field) ? TYPE_SPECIFIC_FIELDS[field] : undefined;
    return allowedTypes === undefined
      ? undefined
      : `Field "${field}" is not used by "${type}" questions (only by ${quoteList(allowedTypes)}). Remove it or change the question type.`;
  };
}

function misplacedChoiceOptionField(field: string): string | undefined {
  return field === 'experienceLevel'
    ? '"experienceLevel" is only used by experience questions. Remove it.'
    : undefined;
}

function misplacedExperienceOptionField(field: string): string | undefined {
  return field === 'measures' || field === 'isNoneOption' || field === 'rationale'
    ? `Experience options record a familiarity level only and never measure a ranked target. Remove "${field}".`
    : undefined;
}

function validateMetadata(question: UnknownRecord, path: string, issues: Issues): void {
  const metadata = readRecord(question, 'metadata', path, issues);
  if (metadata === undefined) return;
  const metaPath = `${path}.metadata`;
  checkAllowedFields(metadata, metaPath, ALLOWED_FIELDS.metadata, 'question metadata', issues);

  if (!hasOwn(metadata, 'version')) {
    issues.add('MISSING_FIELD', `${metaPath}.version`, 'Missing required field "version". Use a positive integer.');
  } else {
    // Safe integers only: above Number.MAX_SAFE_INTEGER, numbers are not all
    // exact, so two different versions, or a version and its increment, could
    // be the same number.
    const version = metadata.version;
    if (!Number.isSafeInteger(version) || (version as number) < 1) {
      issues.add(
        'INVALID_VERSION',
        `${metaPath}.version`,
        `"version" must be a positive integer no greater than ${Number.MAX_SAFE_INTEGER} (found ${describeValue(version)}).`
      );
    }
  }
  const status = readEnum(metadata, 'status', metaPath, QUESTION_STATUSES, issues);
  readEnum(metadata, 'pool', metaPath, QUESTION_POOLS, issues);
  const author = readString(metadata, 'author', metaPath, issues);
  const currentVersion = Number.isSafeInteger(metadata.version) ? (metadata.version as number) : undefined;
  const questionId = typeof question.id === 'string' ? question.id : undefined;

  if (hasOwn(metadata, 'enemyGroup')) {
    readId(metadata, metaPath, issues, 'enemyGroup');
  }

  // A status that claims a review needs a review record behind it. (Neither
  // status reaches students: the student gate also needs expert-review evidence.)
  const claimsReview = status === 'reviewed' || status === 'active';
  const requireReviewRecord = (): void => {
    issues.add(
      'REVIEW_RECORD_REQUIRED',
      `${metaPath}.status`,
      `Status "${status}" says the question was reviewed, but no reviewer's latest record is an approval of the current version with written reasons, or a reviewer's latest record still asks for changes. Add the review to "reviews", or set the status to "draft".`
    );
  };

  if (!hasOwn(metadata, 'reviews')) {
    if (claimsReview) requireReviewRecord();
    return;
  }
  const reviews = metadata.reviews;
  if (!Array.isArray(reviews)) {
    issues.add('INVALID_TYPE', `${metaPath}.reviews`, `"reviews" must be an array (found ${describeType(reviews)}).`);
    return;
  }
  const inconsistent = (fieldPath: string, message: string): void => issues.add('REVIEW_RECORD_INCONSISTENT', fieldPath, message);
  const earlierRecords = new Map<string, string | undefined>();
  // Each reviewer's latest position (history is oldest first). A review claim needs a STANDING approval:
  // the reviewer's latest record approves the current version with a usable rationale (the same record
  // rules the student release gate uses), and no reviewer's latest record asks for changes.
  const latestByReviewer = new Map<string, { decision: string | undefined; version: number | undefined; rationaleOk: boolean; role: string | undefined; legacy: boolean }>();
  for (let i = 0; i < reviews.length; i += 1) {
    const review: unknown = hasOwnIndex(reviews, i) ? reviews[i] : undefined;
    const reviewPath = `${metaPath}.reviews[${i}]`;
    if (!isRecord(review)) {
      issues.add('INVALID_TYPE', reviewPath, `Each review must be an object (found ${describeType(review)}).`);
      continue;
    }
    checkAllowedFields(review, reviewPath, ALLOWED_FIELDS.review, 'review', issues);
    const reviewerId = readString(review, 'reviewerId', reviewPath, issues);
    const role = readEnum(review, 'role', reviewPath, REVIEW_ROLES, issues);
    const decision = readEnum(review, 'decision', reviewPath, REVIEW_DECISIONS, issues);
    if (reviewerId !== undefined) {
      const legacy = !hasOwn(review, 'questionVersion') && !hasOwn(review, 'rationale');
      latestByReviewer.set(normalisedId(reviewerId), { decision, version: Number.isSafeInteger(review.questionVersion) ? (review.questionVersion as number) : undefined, rationaleOk: legacy || rationaleProblem(review.rationale) === undefined, role, legacy });
    }

    // Optional audit fields: checked whenever present (never required here).
    if (hasOwn(review, 'recordId')) {
      const recordId = readId(review, reviewPath, issues, 'recordId');
      if (recordId !== undefined) {
        if (earlierRecords.has(recordId)) {
          issues.add('DUPLICATE_ID', `${reviewPath}.recordId`, `Review record ID ${describeValue(recordId)} is used twice in this question's history. Each record needs its own ID; add a new record instead of reusing one.`);
        } else {
          earlierRecords.set(recordId, reviewerId);
        }
      }
    }
    if (hasOwn(review, 'questionId')) {
      const reviewed = readString(review, 'questionId', reviewPath, issues);
      if (reviewed !== undefined && questionId !== undefined && reviewed !== questionId) {
        inconsistent(`${reviewPath}.questionId`, `This review is for question ${describeValue(reviewed)} but is stored on question ${describeValue(questionId)}.`);
      }
    }
    if (hasOwn(review, 'questionVersion')) {
      const reviewedVersion = review.questionVersion;
      if (!Number.isSafeInteger(reviewedVersion) || (reviewedVersion as number) < 1) {
        issues.add('INVALID_VERSION', `${reviewPath}.questionVersion`, `"questionVersion" must be a positive integer no greater than ${Number.MAX_SAFE_INTEGER} (found ${describeValue(reviewedVersion)}).`);
      } else if (currentVersion !== undefined && (reviewedVersion as number) > currentVersion) {
        inconsistent(`${reviewPath}.questionVersion`, `This review is for version ${String(reviewedVersion)}, but the question is only at version ${currentVersion}. A review cannot be of a version that does not exist yet.`);
      }
    }
    if (hasOwn(review, 'expertise')) readString(review, 'expertise', reviewPath, issues);
    if (hasOwn(review, 'rationale')) {
      const rationale = readString(review, 'rationale', reviewPath, issues);
      const problem = rationale === undefined ? undefined : rationaleProblem(rationale);
      if (problem !== undefined) inconsistent(`${reviewPath}.rationale`, `The rationale cannot serve as written reasons: ${problem}.`);
    }
    if (hasOwn(review, 'contentHash')) {
      const hash = readString(review, 'contentHash', reviewPath, issues);
      if (hash !== undefined && !/^[0-9a-f]{64}$/.test(hash)) inconsistent(`${reviewPath}.contentHash`, '"contentHash" must be 64 lowercase hexadecimal characters (a SHA-256 from questionContentHash).');
    }
    if (hasOwn(review, 'revisionStatus')) {
      const revision = readEnum(review, 'revisionStatus', reviewPath, REVISION_STATUSES, issues);
      if ((decision === 'approved' && revision === 'required') || (decision === 'changes_requested' && revision !== undefined && revision !== 'required')) {
        inconsistent(`${reviewPath}.revisionStatus`, `Decision "${decision}" cannot have revision status "${revision}". Approved records use "none_required" or "completed"; "changes_requested" records use "required".`);
      }
    }
    if (hasOwn(review, 'supersedes')) {
      const earlier = readId(review, reviewPath, issues, 'supersedes');
      const recordId = typeof review.recordId === 'string' ? review.recordId : undefined;
      if (earlier !== undefined) {
        // Only records listed BEFORE this one count, so history can only grow forwards.
        const priorReviewer = earlier === recordId ? undefined : earlierRecords.get(earlier);
        if (!earlierRecords.has(earlier) || earlier === recordId) {
          inconsistent(`${reviewPath}.supersedes`, `"supersedes" names ${describeValue(earlier)}, which is not an earlier record in this question's history.`);
        } else if (priorReviewer !== reviewerId) {
          inconsistent(`${reviewPath}.supersedes`, `A reviewer can only follow up their own earlier record; ${describeValue(earlier)} belongs to another reviewer.`);
        }
      }
    }
    const date = readString(review, 'date', reviewPath, issues);
    if (date !== undefined && !isValidCalendarDate(date)) {
      issues.add(
        'INVALID_DATE',
        `${reviewPath}.date`,
        `Review date ${describeValue(date)} is not a real calendar date. Use YYYY-MM-DD with a valid month (01–12) and day for that month, e.g. "2028-02-29" exists but "2027-02-29" does not.`
      );
    }
    if (reviewerId !== undefined && author !== undefined && normalisedId(reviewerId) === normalisedId(author)) {
      issues.add(
        'REVIEWER_IS_AUTHOR',
        `${reviewPath}.reviewerId`,
        `Reviewer ${describeValue(reviewerId)} is also the question author. Reviews must come from someone other than the author.`
      );
    }
  }
  if (claimsReview) {
    const positions = [...latestByReviewer.values()];
    // A legacy record with no questionVersion and no rationale (written before the audit fields existed)
    // still supports this content-review status, which never reaches students; the student release
    // gate (reviewIntegrity.ts) rejects such records. A record that states a version must approve the
    // CURRENT version, and a record that has a rationale must pass the same rationale rule as the gate.
    const standing = positions.some((p) => p.decision === 'approved' && p.role !== undefined && (p.version === undefined ? p.legacy : p.version === currentVersion) && p.rationaleOk);
    const objection = positions.some((p) => p.decision === 'changes_requested');
    if (!standing || objection) requireReviewRecord();
  }
}

/** Reviewer and author IDs are compared trimmed and case-insensitively, so "syn-a " and "SYN-A" are the same person. */
function normalisedId(id: string): string {
  return id.trim().toLowerCase();
}

/**
 * Validates one measurement and its fit with the question's channel.
 * Returns a key identifying the measured target and pole, or undefined.
 */
function validateMeasurement(
  value: unknown,
  path: string,
  q: QuestionContext,
  ctx: BankContext,
  issues: Issues
): string | undefined {
  if (!isRecord(value)) {
    issues.add('INVALID_TYPE', path, `"measures" must be an object with "targetId" and "pole" (found ${describeType(value)}).`);
    return undefined;
  }
  checkAllowedFields(value, path, ALLOWED_FIELDS.measurement, 'measurement', issues);
  const targetId = readString(value, 'targetId', path, issues);
  const pole = readEnum(value, 'pole', path, MEASUREMENT_POLES, issues);
  if (targetId === undefined) return undefined;

  const kind = ctx.targetKinds.get(targetId);
  const targetPath = `${path}.targetId`;
  if (kind === undefined) {
    issues.add(
      'UNKNOWN_REFERENCE',
      targetPath,
      `Question ${describeValue(q.questionId)} measures unknown target ${describeValue(targetId)}. Use a domain, construct or facet ID from the configuration.`
    );
    return undefined;
  }

  if (q.channel !== undefined && q.channel !== 'experience') {
    if (ctx.reportedOnlyConstructIds.has(targetId) && q.channel !== 'learning') {
      issues.add(
        'REPORTED_ONLY_TARGET_MISUSED',
        targetPath,
        `Question ${describeValue(q.questionId)} measures ${describeValue(targetId)} through evidence type ${describeValue(q.evidenceTypeId)} (channel "${q.channel}"). ${describeValue(targetId)} is reported only and must never become a career-suitability measure; use a learning-channel evidence type.`
      );
      return undefined;
    }
    if (q.channel === 'learning') {
      if (targetId !== q.reportedConstructId) {
        issues.add(
          'TARGET_CHANNEL_MISMATCH',
          targetPath,
          `Question ${describeValue(q.questionId)} uses learning evidence type ${describeValue(q.evidenceTypeId)}, which may only measure its reported construct ${describeValue(q.reportedConstructId)} (found ${describeValue(targetId)}).`
        );
        return undefined;
      }
    } else {
      const expected = CHANNEL_TARGET_KIND[q.channel];
      if (kind !== expected) {
        issues.add(
          'TARGET_CHANNEL_MISMATCH',
          targetPath,
          `Question ${describeValue(q.questionId)} uses evidence type ${describeValue(q.evidenceTypeId)} (channel "${q.channel}"), which measures ${expected}s, but ${describeValue(targetId)} is a ${kind}. Change the target or the evidence type.`
        );
        return undefined;
      }
    }
  }

  return pole === undefined ? undefined : `${targetId}|${pole}`;
}

/**
 * A rating is reverse-keyed when agreeing indicates LESS of a domain or
 * construct, i.e. it measures that target's "low" pole. Such statements need a
 * documented keying rationale.
 *
 * A facet rating at the "low" pole is NOT reverse-keyed: it states a preference
 * for the facet's configured lowPole, which is as substantive as its highPole.
 * The rationale stays optional there (e.g. to document negated wording).
 * Unknown targets are already reported, so no rationale is demanded for them.
 */
function checkReverseKeyingRationale(question: UnknownRecord, path: string, q: QuestionContext, ctx: BankContext, issues: Issues): void {
  const measures = hasOwn(question, 'measures') ? question.measures : undefined;
  if (!isRecord(measures)) return;
  const pole = hasOwn(measures, 'pole') ? measures.pole : undefined;
  const targetId = hasOwn(measures, 'targetId') ? measures.targetId : undefined;
  if (pole !== 'low' || typeof targetId !== 'string') return;
  const kind = ctx.targetKinds.get(targetId);
  if (kind !== 'domain' && kind !== 'construct') return;

  const rubric = hasOwn(question, 'rubric') ? question.rubric : undefined;
  const rationale = isRecord(rubric) && hasOwn(rubric, 'keyingRationale') ? rubric.keyingRationale : undefined;
  if (typeof rationale !== 'string' || rationale.trim() === '') {
    issues.add(
      'MISSING_FIELD',
      `${path}.rubric.keyingRationale`,
      `Rating question ${describeValue(q.questionId)} measures the "low" pole of ${kind} ${describeValue(targetId)}, so agreeing indicates less of it (a reverse-keyed statement). Explain the keying in "rubric.keyingRationale".`
    );
  }
}

function validateRating(question: UnknownRecord, path: string, q: QuestionContext, ctx: BankContext, issues: Issues): void {
  if (!hasOwn(question, 'measures')) {
    issues.add('MISSING_FIELD', `${path}.measures`, 'Rating questions require "measures" with "targetId" and "pole".');
  } else {
    validateMeasurement(question.measures, `${path}.measures`, q, ctx, issues);
    checkReverseKeyingRationale(question, path, q, ctx, issues);
  }

  const scale = readRecord(question, 'scale', path, issues);
  if (scale === undefined) return;
  const scalePath = `${path}.scale`;
  checkAllowedFields(scale, scalePath, ALLOWED_FIELDS.scale, 'rating scale', issues);
  const points = hasOwn(scale, 'points') ? scale.points : undefined;
  if (!Number.isInteger(points) || (points as number) < 2) {
    issues.add('INVALID_SCALE', `${scalePath}.points`, `"points" must be an integer of at least 2 (found ${describeValue(points)}).`);
    return;
  }
  const anchors = hasOwn(scale, 'anchors') ? scale.anchors : undefined;
  if (!Array.isArray(anchors)) {
    issues.add('INVALID_SCALE', `${scalePath}.anchors`, `"anchors" must be an array with one label per scale point (found ${describeType(anchors)}).`);
    return;
  }
  if (anchors.length !== points) {
    issues.add(
      'INVALID_SCALE',
      `${scalePath}.anchors`,
      `The scale has ${points as number} points but ${anchors.length} anchors. Provide exactly one label per point.`
    );
  }
  for (let i = 0; i < anchors.length; i += 1) {
    const anchor: unknown = hasOwnIndex(anchors, i) ? anchors[i] : undefined;
    if (typeof anchor !== 'string' || anchor.trim() === '') {
      issues.add('INVALID_SCALE', `${scalePath}.anchors[${i}]`, `Each anchor must be a non-empty string (found ${describeType(anchor)}).`);
    }
  }
}

function readOptionsArray(question: UnknownRecord, path: string, q: QuestionContext, issues: Issues): unknown[] | undefined {
  const optionsPath = `${path}.options`;
  if (!hasOwn(question, 'options')) {
    issues.add('MISSING_FIELD', optionsPath, `"${q.type ?? 'choice'}" questions require an "options" array.`);
    return undefined;
  }
  const options = question.options;
  if (!Array.isArray(options)) {
    issues.add('INVALID_OPTIONS', optionsPath, `"options" must be an array (found ${describeType(options)}).`);
    return undefined;
  }
  if (options.length < 2) {
    issues.add('INVALID_OPTIONS', optionsPath, `Question ${describeValue(q.questionId)} needs at least 2 options (found ${options.length}).`);
    return undefined;
  }
  return options;
}

/** Validates options for single-select, scenario and multi-select questions. */
function validateChoiceOptions(
  question: UnknownRecord,
  path: string,
  q: QuestionContext,
  ctx: BankContext,
  issues: Issues
): { measuringCount: number } | undefined {
  const options = readOptionsArray(question, path, q, issues);
  if (options === undefined) return undefined;

  const seenOptionIds = new Map<string, number>();
  const measurementKeys = new Set<string>();
  let measuringCount = 0;
  let validMeasurementCount = 0;
  let noneCount = 0;
  let incomplete = false;

  for (let i = 0; i < options.length; i += 1) {
    const option: unknown = hasOwnIndex(options, i) ? options[i] : undefined;
    const optionPath = `${path}.options[${i}]`;
    if (!isRecord(option)) {
      issues.add('INVALID_TYPE', optionPath, `Each option must be an object (found ${describeType(option)}).`);
      incomplete = true;
      continue;
    }
    const optionId = readId(option, optionPath, issues);
    if (optionId !== undefined) {
      const first = seenOptionIds.get(optionId);
      if (first !== undefined) {
        issues.add(
          'DUPLICATE_OPTION_ID',
          `${optionPath}.id`,
          `Option ID ${describeValue(optionId)} is repeated in question ${describeValue(q.questionId)} (first at options[${first}]). Option IDs must be unique within a question.`
        );
      } else {
        seenOptionIds.set(optionId, i);
      }
    }
    readString(option, 'label', optionPath, issues);
    readString(option, 'rationale', optionPath, issues);
    checkAllowedFields(option, optionPath, ALLOWED_FIELDS.choiceOption, 'choice option', issues, misplacedChoiceOptionField);

    const isNone = hasOwn(option, 'isNoneOption') ? option.isNoneOption : undefined;
    if (isNone !== undefined && typeof isNone !== 'boolean') {
      issues.add('INVALID_TYPE', `${optionPath}.isNoneOption`, `"isNoneOption" must be true or false (found ${describeType(isNone)}).`);
      incomplete = true;
      continue;
    }
    if (isNone === true) {
      noneCount += 1;
      if (hasOwn(option, 'measures')) {
        issues.add('UNEXPECTED_FIELD', `${optionPath}.measures`, 'The "none of these" option must not measure anything. Remove "measures".');
      }
      continue;
    }
    if (!hasOwn(option, 'measures')) {
      issues.add(
        'MISSING_FIELD',
        `${optionPath}.measures`,
        'Each option must declare what it measures in "measures" (or be marked "isNoneOption": true).'
      );
      incomplete = true;
      continue;
    }
    measuringCount += 1;
    const key = validateMeasurement(option.measures, `${optionPath}.measures`, q, ctx, issues);
    if (key !== undefined) {
      measurementKeys.add(key);
      validMeasurementCount += 1;
    }
  }

  if (noneCount > 1) {
    issues.add('INVALID_OPTIONS', `${path}.options`, `Question ${describeValue(q.questionId)} has ${noneCount} "none of these" options; at most one is allowed.`);
  }
  // Only judged when every measuring option was valid, to avoid misleading errors.
  if (!incomplete && measuringCount > 0 && validMeasurementCount === measuringCount && measurementKeys.size === 1) {
    issues.add(
      'NO_ALTERNATIVE_TARGETS',
      `${path}.options`,
      `Every option in question ${describeValue(q.questionId)} measures the same target and pole, which would make one answer "right". Options must indicate at least two different targets or poles.`
    );
  }
  return { measuringCount };
}

function validateMultiSelectLimit(question: UnknownRecord, path: string, q: QuestionContext, measuringCount: number, issues: Issues): void {
  const limitPath = `${path}.maxSelections`;
  if (!hasOwn(question, 'maxSelections')) {
    issues.add('MISSING_FIELD', limitPath, 'Multi-select questions require "maxSelections".');
    return;
  }
  const max = question.maxSelections;
  if (!Number.isInteger(max) || (max as number) < 1 || (max as number) >= measuringCount) {
    issues.add(
      'INVALID_SELECTION_LIMIT',
      limitPath,
      `"maxSelections" must be an integer from 1 to ${Math.max(1, measuringCount - 1)} for question ${describeValue(q.questionId)} (it has ${measuringCount} measuring options; found ${describeValue(max)}).`
    );
  }
}

function validateExperience(question: UnknownRecord, path: string, q: QuestionContext, ctx: BankContext, issues: Issues): void {
  const subject = readString(question, 'subjectDomainId', path, issues);
  if (subject !== undefined && !ctx.domainIds.has(subject)) {
    issues.add(
      'UNKNOWN_REFERENCE',
      `${path}.subjectDomainId`,
      `Experience question ${describeValue(q.questionId)} refers to ${describeValue(subject)}, which is not a configured domain.`
    );
  }

  const options = readOptionsArray(question, path, q, issues);
  if (options === undefined) return;
  const seenOptionIds = new Map<string, number>();
  const seenLevels = new Map<string, number>();

  for (let i = 0; i < options.length; i += 1) {
    const option: unknown = hasOwnIndex(options, i) ? options[i] : undefined;
    const optionPath = `${path}.options[${i}]`;
    if (!isRecord(option)) {
      issues.add('INVALID_TYPE', optionPath, `Each option must be an object (found ${describeType(option)}).`);
      continue;
    }
    const optionId = readId(option, optionPath, issues);
    if (optionId !== undefined) {
      const first = seenOptionIds.get(optionId);
      if (first !== undefined) {
        issues.add('DUPLICATE_OPTION_ID', `${optionPath}.id`, `Option ID ${describeValue(optionId)} is repeated in question ${describeValue(q.questionId)} (first at options[${first}]).`);
      } else {
        seenOptionIds.set(optionId, i);
      }
    }
    readString(option, 'label', optionPath, issues);
    checkAllowedFields(
      option,
      optionPath,
      ALLOWED_FIELDS.experienceOption,
      'experience option',
      issues,
      misplacedExperienceOptionField
    );
    const level = readEnum(option, 'experienceLevel', optionPath, EXPERIENCE_LEVELS, issues);
    if (level !== undefined) {
      const first = seenLevels.get(level);
      if (first !== undefined) {
        issues.add(
          'DUPLICATE_EXPERIENCE_LEVEL',
          `${optionPath}.experienceLevel`,
          `Experience level "${level}" appears twice in question ${describeValue(q.questionId)} (first at options[${first}]).`
        );
      } else {
        seenLevels.set(level, i);
      }
    }
  }

  if (!seenLevels.has('not_tried_yet')) {
    issues.add(
      'MISSING_NOT_TRIED_YET',
      `${path}.options`,
      `Experience question ${describeValue(q.questionId)} must offer a "not_tried_yet" option so beginners can answer honestly.`
    );
  }
}

function validateQuestion(question: UnknownRecord, path: string, questionId: string, ctx: BankContext, issues: Issues): void {
  readString(question, 'text', path, issues);
  validateMetadata(question, path, issues);
  const rubric = readRecord(question, 'rubric', path, issues);
  if (rubric !== undefined) {
    checkAllowedFields(rubric, `${path}.rubric`, ALLOWED_FIELDS.rubric, 'rubric', issues);
    readString(rubric, 'purpose', `${path}.rubric`, issues);
  }

  // Question type
  let type: QuestionType | undefined;
  if (!hasOwn(question, 'type')) {
    issues.add('MISSING_FIELD', `${path}.type`, `Missing required field "type". Use one of ${quoteList(QUESTION_TYPES)}.`);
  } else if (typeof question.type !== 'string' || !(QUESTION_TYPES as readonly string[]).includes(question.type)) {
    issues.add(
      'UNSUPPORTED_QUESTION_TYPE',
      `${path}.type`,
      `Question type ${describeValue(question.type)} is not supported. Use one of ${quoteList(QUESTION_TYPES)}.`
    );
  } else {
    type = question.type as QuestionType;
  }

  // Evidence type and channel
  const evidenceTypeId = readString(question, 'evidenceTypeId', path, issues);
  const evidence = evidenceTypeId === undefined ? undefined : ctx.evidence.get(evidenceTypeId);
  if (evidenceTypeId !== undefined && evidence === undefined) {
    issues.add(
      'UNKNOWN_REFERENCE',
      `${path}.evidenceTypeId`,
      `Question ${describeValue(questionId)} references unknown evidence type ${describeValue(evidenceTypeId)}. Use an evidence type ID from the configuration.`
    );
  }
  const channel = evidence?.channel;

  if (type !== undefined && channel !== undefined && !ALLOWED_TYPES_BY_CHANNEL[channel].includes(type)) {
    issues.add(
      'TYPE_CHANNEL_MISMATCH',
      `${path}.type`,
      `"${type}" questions cannot use evidence type ${describeValue(evidenceTypeId)} (channel "${channel}"). Allowed types for this channel: ${quoteList(ALLOWED_TYPES_BY_CHANNEL[channel])}.`
    );
  }

  // With an unsupported type, allow every type-specific field so the type error
  // is not buried under follow-on field errors.
  checkAllowedFields(
    question,
    path,
    [...ALLOWED_FIELDS.questionCommon, ...typeSpecificFields(type)],
    type === undefined ? 'question' : `"${type}" question`,
    issues,
    type === undefined ? undefined : misplacedQuestionField(type)
  );

  if (type === undefined) return;

  const q: QuestionContext = {
    questionId,
    type,
    evidenceTypeId,
    channel,
    reportedConstructId: evidence?.reportedConstructId,
  };

  switch (type) {
    case 'rating':
      validateRating(question, path, q, ctx, issues);
      break;
    case 'single_select':
      validateChoiceOptions(question, path, q, ctx, issues);
      break;
    case 'scenario':
      readString(question, 'scenarioContext', path, issues);
      validateChoiceOptions(question, path, q, ctx, issues);
      break;
    case 'multi_select': {
      const result = validateChoiceOptions(question, path, q, ctx, issues);
      if (result !== undefined) validateMultiSelectLimit(question, path, q, result.measuringCount, issues);
      break;
    }
    case 'experience':
      validateExperience(question, path, q, ctx, issues);
      break;
  }
}

/**
 * Validates an unknown value as a question bank for the given configuration,
 * which must be the result.config of a successful validateV2Config call (a
 * missing or malformed configuration throws a TypeError).
 *
 * The input is copied first (see copyData: own enumerable fields only, each
 * read once) and the copy is what gets validated. Only when no issues were
 * found is that copy returned, deeply frozen: it is never the caller's own
 * object, later changes to the input cannot change it, and writing to it throws
 * a TypeError in strict-mode code. The input itself is not changed.
 */
export function validateQuestionBank(input: unknown, config: V2Config): QuestionBankValidationResult {
  const ctx = buildContext(config);
  const issues: Issues = new IssueCollector<QuestionBankValidationCode>();

  if (!isRecord(input)) {
    issues.add('INVALID_TYPE', '$', `Question bank must be an object (found ${describeType(input)}).`);
    return { ok: false, issues: issues.issues };
  }

  const copy = copyData(input);
  const bank = copy.value as UnknownRecord;

  checkAllowedFields(bank, '$', ALLOWED_FIELDS.bank, 'question bank', issues);
  readString(bank, 'schemaVersion', '$', issues);

  if (!hasOwn(bank, 'questions') || bank.questions === undefined) {
    issues.add('MISSING_FIELD', 'questions', 'Missing required collection "questions". Add an array with at least one question.');
    return { ok: false, issues: issues.issues };
  }
  const questions = bank.questions;
  if (!Array.isArray(questions)) {
    issues.add('INVALID_TYPE', 'questions', `"questions" must be an array (found ${describeType(questions)}).`);
    return { ok: false, issues: issues.issues };
  }
  if (questions.length === 0) {
    issues.add('EMPTY_COLLECTION', 'questions', '"questions" must contain at least one question.');
    return { ok: false, issues: issues.issues };
  }

  const firstIndexById = new Map<string, number>();

  for (let index = 0; index < questions.length; index += 1) {
    const question: unknown = hasOwnIndex(questions, index) ? questions[index] : undefined;
    const path = `questions[${index}]`;
    if (!isRecord(question)) {
      issues.add('INVALID_TYPE', path, `Each question must be an object (found ${describeType(question)}).`);
      continue;
    }
    const id = readId(question, path, issues);
    if (id !== undefined) {
      const first = firstIndexById.get(id);
      if (first !== undefined) {
        issues.add(
          'DUPLICATE_ID',
          `${path}.id`,
          `Duplicate question ID ${describeValue(id)} (first defined at questions[${first}]). Question IDs must be unique across the bank.`
        );
      } else {
        firstIndexById.set(id, index);
      }
    }
    validateQuestion(question, path, id ?? `questions[${index}]`, ctx, issues);
  }

  if (issues.issues.length > 0) {
    return { ok: false, issues: issues.issues };
  }
  // Every field consumed by QuestionBank has been checked above, on this very copy.
  copy.freeze();
  return { ok: true, bank: bank as unknown as QuestionBank };
}

/** Formats issues as one line each, suitable for terminal output. */
export function formatQuestionBankIssues(issues: readonly QuestionBankIssue[]): string {
  return issues.map((issue) => `[${issue.code}] ${issue.path}: ${issue.message}`).join('\n');
}
