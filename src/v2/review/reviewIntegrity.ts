/**
 * DevTrack V2 — review integrity checks for the student release gate.
 *
 * A question may reach students only when its review history contains
 * verifiable expert-review evidence. This module decides, purely from data,
 * whether that evidence exists. It never creates, edits or approves a review.
 *
 * Two things must both be true before any question can qualify:
 *   1. Every record in the question's history is complete and consistent
 *      (recordProblems), its reviewer is in the reviewer registry with the
 *      role used, and the history reads as an append-only log.
 *   2. The records satisfy an APPROVED sufficiency rule (which roles, how many
 *      distinct approvers). No rule has been approved — owner decision #14 /
 *      RD-6, and the agreement rule in docs/V2_EXPERT_REVIEW_WORKFLOW.md — so
 *      APPROVED_EXPERT_REVIEW_RULE is null and NOTHING qualifies today.
 *
 * Hardening (2026-12-20, before any real review): approvals are bound to the
 * exact question content (contentHash); every record must be entered in the
 * review ledger, and a ledger record missing from the history blocks the
 * question (deleted objections); registry entries must be added by an
 * authorised registrar; reviewer IDs are compared normalised; the record's
 * expertise must match the registry; an unresolved change request on ANY
 * version blocks until that reviewer records a later decision; future-dated
 * records are rejected (asOf). Every governance input is fail-closed: when it
 * is not supplied, nothing qualifies.
 *
 * Limits (honest): these checks catch empty, incomplete, inconsistent,
 * self-authored, unregistered, stale and silently overwritten records. They
 * cannot prove that a well-formed record describes a review that really took
 * place; that rests on who may change the bank and the registry (human
 * governance). See docs/V2_REVIEW_INTEGRITY.md.
 */
import { createHash } from 'node:crypto';
import { REVIEW_ROLES, type Question, type QuestionReview, type ReviewRole } from '../contract/questionTypes.ts';
import { isValidCalendarDate } from '../config/validationPrimitives.ts';

export interface ReviewerRegistryEntry {
  readonly reviewerId: string;
  /** Roles this person may review in. */
  readonly roles: readonly ReviewRole[];
  /** Relevant expertise, in words. */
  readonly expertise: string;
  /** YYYY-MM-DD: reviews dated before this do not count. */
  readonly registeredOn: string;
  /** Who added the entry; never the reviewer themself. */
  readonly registeredBy: string;
}

/** How much agreement makes a question expert-reviewed. Owner decision; not set. */
export interface ExpertReviewRule {
  /** Each role needs an approval from a different reviewer. */
  readonly requiredRoles: readonly ReviewRole[];
  /** At least this many distinct approving reviewers. */
  readonly minDistinctApprovers: number;
}

/** One entry of the review ledger (src/v2/review/reviewLedger.ts): a record that has been accepted into the history. */
export interface ReviewLedgerEntry {
  readonly questionId: string;
  readonly recordId: string;
  /** reviewRecordHash of the record exactly as accepted. */
  readonly recordHash: string;
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (typeof value === 'object' && value !== null) {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

/**
 * SHA-256 of everything a student sees or that decides scoring: every field of the question except
 * `metadata` (status, version, author and the review history itself). Any wording, option, scale or
 * measurement change produces a different hash.
 */
export function questionContentHash(question: Question): string {
  const { metadata: _metadata, ...content } = question as unknown as Record<string, unknown>;
  return sha256(canonicalJson(content));
}

/** SHA-256 of one review record exactly as written (for the review ledger). */
export function reviewRecordHash(record: QuestionReview): string {
  return sha256(canonicalJson(record));
}

/** SHA-256 of a whole question bank (for pinning the released bank, RD-15). */
export function questionBankHash(bank: unknown): string {
  return sha256(canonicalJson(bank));
}

/** Reviewer and author IDs are compared trimmed and case-insensitively. */
export function normalisedId(id: string): string {
  return id.trim().toLowerCase();
}

/**
 * BLOCKED — HUMAN INPUT REQUIRED (decision #14 / RD-6 / workflow agreement rule).
 * Defined in releaseDecisions.ts (null: no question can be expert-reviewed) and
 * re-exported here. It is deliberately not a parameter of the item model or the
 * administration path, so no caller can supply a weaker rule.
 */
export { APPROVED_EXPERT_REVIEW_RULE } from './releaseDecisions.ts';

/** [PROPOSED] Minimum rationale length in characters (after trimming). */
export const MIN_RATIONALE_CHARS = 40;
/** [PROPOSED] Minimum distinct words in a rationale. */
export const MIN_RATIONALE_WORDS = 6;

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const PLACEHOLDER_TEXT = /\b(lorem ipsum|todo|tbd|tbc|placeholder|fill in|xxx+|to be (written|added|completed))\b/i;

/** Why a rationale cannot serve as written reasons, or undefined when it can. */
export function rationaleProblem(text: unknown): string | undefined {
  if (typeof text !== 'string') return 'the rationale is missing';
  const trimmed = text.trim();
  if (trimmed === '') return 'the rationale is empty';
  if (PLACEHOLDER_TEXT.test(trimmed)) return 'the rationale contains placeholder text';
  if (trimmed.length < MIN_RATIONALE_CHARS) return `the rationale is shorter than ${MIN_RATIONALE_CHARS} characters`;
  const words = new Set(trimmed.toLowerCase().split(/[^\p{L}\p{N}']+/u).filter((w) => w.length > 0));
  if (words.size < MIN_RATIONALE_WORDS) return `the rationale has fewer than ${MIN_RATIONALE_WORDS} different words`;
  return undefined;
}

const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/**
 * Problems with the registry itself. A registry with any problem admits nobody.
 * `authorisers`: the people allowed to add reviewers (releaseDecisions.ts REGISTRY_AUTHORISERS).
 * Fail-closed: undefined is treated as "nobody may register reviewers".
 */
export function registryProblems(registry: readonly ReviewerRegistryEntry[], authorisers?: readonly string[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const allowed = new Set((authorisers ?? []).map(normalisedId));
  registry.forEach((e, i) => {
    const at = `registry[${i}]`;
    if (typeof e !== 'object' || e === null) { problems.push(`${at} is not an entry`); return; }
    if (!nonEmpty(e.reviewerId) || !ID_PATTERN.test(e.reviewerId)) problems.push(`${at}.reviewerId is missing or invalid`);
    else if (seen.has(normalisedId(e.reviewerId))) problems.push(`${at}.reviewerId "${e.reviewerId}" is listed twice (IDs are compared ignoring case)`);
    else seen.add(normalisedId(e.reviewerId));
    if (!Array.isArray(e.roles) || e.roles.length === 0 || e.roles.some((r) => !(REVIEW_ROLES as readonly string[]).includes(r))) problems.push(`${at}.roles must list one or more of ${REVIEW_ROLES.join(', ')}`);
    if (!nonEmpty(e.expertise)) problems.push(`${at}.expertise is empty`);
    if (!nonEmpty(e.registeredOn) || !isValidCalendarDate(e.registeredOn)) problems.push(`${at}.registeredOn is not a real YYYY-MM-DD date`);
    if (!nonEmpty(e.registeredBy)) problems.push(`${at}.registeredBy is empty`);
    else if (normalisedId(e.registeredBy) === normalisedId(e.reviewerId)) problems.push(`${at} was registered by the reviewer themself`);
    else if (!allowed.has(normalisedId(e.registeredBy))) problems.push(`${at} was registered by "${e.registeredBy}", who is not an authorised registrar`);
  });
  return problems;
}

export interface EvaluationOptions {
  /** YYYY-MM-DD. When given, records dated after it are rejected as not yet possible. */
  readonly asOf?: string;
  /** People allowed to add reviewers to the registry. Fail-closed: missing means nobody. */
  readonly authorisers?: readonly string[];
  /** Accepted review records. Fail-closed: missing means no record is accepted. */
  readonly ledger?: readonly ReviewLedgerEntry[];
}

/**
 * Every reason one record cannot serve as expert-review evidence (empty when it can).
 * `earlier` is the question's history before this record, oldest first.
 */
export function recordProblems(
  record: QuestionReview,
  question: Question,
  earlier: readonly QuestionReview[],
  registry: ReadonlyMap<string, ReviewerRegistryEntry>,
  options: EvaluationOptions = {}
): string[] {
  const p: string[] = [];
  const r = record as Partial<QuestionReview> & Record<string, unknown>;
  if (typeof r !== 'object' || r === null) return ['the record is not an object'];
  if (!nonEmpty(r.recordId) || !ID_PATTERN.test(r.recordId)) p.push('recordId is missing or invalid');
  else if (earlier.some((e) => e.recordId === r.recordId)) p.push(`recordId "${r.recordId}" is reused`);
  if (r.questionId !== question.id) p.push(`questionId ${JSON.stringify(r.questionId)} does not match question "${question.id}"`);
  if (!Number.isSafeInteger(r.questionVersion) || (r.questionVersion as number) < 1) p.push('questionVersion is missing or invalid');
  else if ((r.questionVersion as number) > question.metadata.version) p.push(`questionVersion ${String(r.questionVersion)} is newer than the question (version ${question.metadata.version})`);
  if (!nonEmpty(r.reviewerId)) p.push('reviewerId is empty');
  else if (!ID_PATTERN.test(r.reviewerId)) p.push(`reviewerId ${JSON.stringify(r.reviewerId)} is not a plain ID (no spaces or punctuation)`);
  if (!(REVIEW_ROLES as readonly string[]).includes(r.role as string)) p.push('role is missing or invalid');
  if (r.decision !== 'approved' && r.decision !== 'changes_requested') p.push('decision is missing or invalid');
  if (!nonEmpty(r.date) || !isValidCalendarDate(r.date)) p.push('date is not a real YYYY-MM-DD date');
  if (!nonEmpty(r.expertise)) p.push('expertise is empty');
  const why = rationaleProblem(r.rationale);
  if (why !== undefined) p.push(why);
  if (r.revisionStatus === undefined) p.push('revisionStatus is missing');
  else if (r.decision === 'approved' && r.revisionStatus !== 'none_required' && r.revisionStatus !== 'completed') p.push(`an approval cannot have revision status "${String(r.revisionStatus)}"`);
  else if (r.decision === 'changes_requested' && r.revisionStatus !== 'required') p.push(`a change request must have revision status "required"`);
  if (nonEmpty(r.reviewerId) && typeof question.metadata.author === 'string' && normalisedId(r.reviewerId) === normalisedId(question.metadata.author)) p.push('the reviewer is the question author');
  if (!nonEmpty(r.contentHash) || !/^[0-9a-f]{64}$/.test(r.contentHash)) p.push('contentHash is missing or invalid (the record must name the exact content reviewed)');
  else if (r.questionVersion === question.metadata.version && r.contentHash !== questionContentHash(question)) p.push('contentHash does not match the current question content: the wording, options or measurement changed after this review');

  const entry = nonEmpty(r.reviewerId) ? registry.get(r.reviewerId) : undefined;
  if (entry === undefined) p.push(`reviewer ${JSON.stringify(r.reviewerId)} is not in the reviewer registry`);
  else {
    if (!entry.roles.includes(r.role as ReviewRole)) p.push(`reviewer "${entry.reviewerId}" is not registered for role "${String(r.role)}"`);
    if (nonEmpty(r.date) && r.date < entry.registeredOn) p.push(`the review (${r.date}) predates the reviewer's registration (${entry.registeredOn})`);
    if (nonEmpty(r.expertise) && normalisedId(r.expertise) !== normalisedId(entry.expertise)) p.push(`the record's expertise does not match the registry entry for "${entry.reviewerId}"`);
  }
  if (options.asOf !== undefined && nonEmpty(r.date) && r.date > options.asOf) p.push(`the review date ${r.date} is in the future`);

  // Append-only history: oldest first, and a reviewer's later record must name the one it follows.
  const previous = earlier[earlier.length - 1];
  if (previous !== undefined && nonEmpty(previous.date) && nonEmpty(r.date) && r.date < previous.date) p.push('the record is dated before the record above it (history must be oldest first)');
  const ownEarlier = earlier.filter((e) => e.reviewerId === r.reviewerId);
  const ownLatest = ownEarlier[ownEarlier.length - 1];
  if (ownLatest === undefined) {
    if (r.supersedes !== undefined) p.push(`supersedes "${String(r.supersedes)}" but the reviewer has no earlier record`);
  } else if (r.supersedes !== ownLatest.recordId) {
    p.push(`the reviewer already has record "${String(ownLatest.recordId)}"; a later record must supersede it (history is appended, never overwritten)`);
  } else if (Number.isSafeInteger(r.questionVersion) && Number.isSafeInteger(ownLatest.questionVersion) && (r.questionVersion as number) < ownLatest.questionVersion!) {
    p.push(`the reviewer's later record is for an older version (${String(r.questionVersion)}) than their earlier one (${String(ownLatest.questionVersion)})`);
  }
  return p;
}

export interface ExpertReviewEvaluation {
  readonly qualifies: boolean;
  /** Every reason the question does not qualify. Empty only when it qualifies. */
  readonly blockers: readonly string[];
  /** Reviewers whose latest record for the current version is a valid approval. */
  readonly approvers: readonly string[];
}

/**
 * Whether a question's review history is verifiable expert-review evidence
 * under `rule`. Fails closed: any invalid record anywhere in the history,
 * an invalid registry, or a missing rule blocks qualification.
 */
export function evaluateExpertReview(
  question: Question,
  registry: readonly ReviewerRegistryEntry[],
  rule: ExpertReviewRule | null,
  options: EvaluationOptions = {}
): ExpertReviewEvaluation {
  const blockers: string[] = [];
  if (rule === null) blockers.push('BLOCKED: no expert-review sufficiency rule has been approved (owner decision #14 / RD-6)');
  else if (!Number.isInteger(rule.minDistinctApprovers) || rule.minDistinctApprovers < 1 || rule.requiredRoles.length === 0) blockers.push('the expert-review rule is not usable');
  const regProblems = registryProblems(registry, options.authorisers);
  if (regProblems.length > 0) blockers.push(`the reviewer registry is invalid: ${regProblems.join('; ')}`);
  const byId = new Map(regProblems.length > 0 ? [] : registry.map((e) => [e.reviewerId, e] as const));
  if (options.ledger === undefined) blockers.push('no review ledger was supplied, so no record can be accepted');
  const ledger = (options.ledger ?? []).filter((e) => e.questionId === question.id);

  const history: readonly QuestionReview[] = Array.isArray(question.metadata.reviews) ? question.metadata.reviews : [];
  if (history.length === 0) blockers.push('the question has no review record');
  history.forEach((record, i) => {
    for (const problem of recordProblems(record, question, history.slice(0, i), byId, options)) blockers.push(`reviews[${i}]: ${problem}`);
    const entry = ledger.find((e) => e.recordId === record.recordId);
    if (entry === undefined) blockers.push(`reviews[${i}]: record ${JSON.stringify(record.recordId)} is not in the review ledger`);
    else if (entry.recordHash !== reviewRecordHash(record)) blockers.push(`reviews[${i}]: record ${JSON.stringify(record.recordId)} differs from the copy in the review ledger (edited after it was accepted)`);
  });
  // A ledger record that is no longer in the history was deleted (for example a dissenting review).
  for (const entry of ledger) {
    if (!history.some((r) => r.recordId === entry.recordId)) blockers.push(`ledger record "${entry.recordId}" is missing from the question's history (review records must never be deleted)`);
  }

  // The latest record per reviewer for the CURRENT version decides their position.
  const latest = new Map<string, QuestionReview>();
  const latestOverall = new Map<string, QuestionReview>();
  for (const record of history) {
    latestOverall.set(record.reviewerId, record);
    if (record.questionVersion === question.metadata.version) latest.set(record.reviewerId, record);
  }
  // An objection is carried forward: a change request on an EARLIER version blocks until the same
  // reviewer records a later decision (raising the version number cannot leave it behind).
  for (const [reviewerId, record] of latestOverall) {
    if (record.questionVersion !== question.metadata.version && (record.decision === 'changes_requested' || record.revisionStatus === 'required')) {
      blockers.push(`reviewer "${reviewerId}" requested changes on version ${String(record.questionVersion)} and has not reviewed since`);
    }
  }
  const approvers: string[] = [];
  const rolesCovered = new Map<ReviewRole, string>();
  for (const [reviewerId, record] of latest) {
    if (record.decision === 'changes_requested' || record.revisionStatus === 'required') blockers.push(`reviewer "${reviewerId}" has requested changes that are not resolved`);
    else {
      approvers.push(reviewerId);
      if (!rolesCovered.has(record.role)) rolesCovered.set(record.role, reviewerId);
    }
  }
  if (rule !== null) {
    const missing = rule.requiredRoles.filter((role) => !rolesCovered.has(role));
    if (missing.length > 0) blockers.push(`no approval for the current version from role(s): ${missing.join(', ')}`);
    const distinctForRoles = new Set(rule.requiredRoles.map((role) => rolesCovered.get(role)).filter((x) => x !== undefined));
    if (missing.length === 0 && distinctForRoles.size < rule.requiredRoles.length) blockers.push('one reviewer cannot cover two required roles');
    if (approvers.length < rule.minDistinctApprovers) blockers.push(`${approvers.length} distinct approver(s) for the current version; the rule needs ${rule.minDistinctApprovers}`);
  }
  return Object.freeze({ qualifies: blockers.length === 0, blockers: Object.freeze(blockers), approvers: Object.freeze(approvers) });
}

/**
 * History preservation check between two versions of a bank: every review
 * record present before must still be present, unchanged and in the same
 * place, afterwards; a question with review history must not disappear.
 * Returns one message per violation (empty when the history only grew).
 */
export function reviewHistoryViolations(
  before: { readonly questions: readonly Question[] },
  after: { readonly questions: readonly Question[] }
): string[] {
  const out: string[] = [];
  const afterById = new Map(after.questions.map((q) => [q.id, q] as const));
  for (const q of before.questions) {
    const old = q.metadata.reviews ?? [];
    if (old.length === 0) continue;
    const now = afterById.get(q.id);
    if (now === undefined) { out.push(`question "${q.id}" with ${old.length} review record(s) was removed; retire it instead`); continue; }
    const current = now.metadata.reviews ?? [];
    if (current.length < old.length) out.push(`question "${q.id}": ${old.length - current.length} review record(s) were deleted`);
    old.forEach((record, i) => {
      const kept = current[i];
      if (kept !== undefined && canonical(kept) !== canonical(record)) out.push(`question "${q.id}": review record ${i} (${String(record.recordId ?? record.reviewerId)}) was changed or reordered`);
    });
  }
  return out;
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (typeof value === 'object' && value !== null) {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical((value as Record<string, unknown>)[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}
