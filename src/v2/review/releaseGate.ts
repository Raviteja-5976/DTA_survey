/**
 * DevTrack V2 — the single student-release rule for one question.
 *
 * Both administration paths use this module: the adaptive engine
 * (src/v2/adaptive/items.ts, engine.ts) and the older fixed-form path
 * (src/v2/session/administration.ts). A question may reach a student only when:
 *   1. its bank status means "expert reviewed", and
 *   2. its review history is verifiable expert-review evidence under the
 *      APPROVED rule and the repository reviewer registry (reviewIntegrity.ts).
 *
 * Neither condition can hold today:
 * - EXPERT_REVIEW_BANK_STATUS (releaseDecisions.ts) is null — BLOCKED, RD-6 (which
 *   bank status, if any, means "expert reviewed"; the status list has none).
 * - APPROVED_EXPERT_REVIEW_RULE (releaseDecisions.ts) is null; REVIEWER_REGISTRY is empty.
 *
 * Every value here is a module constant, never a parameter, so no caller can
 * pass a weaker rule, registry, registrar list, ledger, released bank or status mapping.
 * The bank is identified by hash (RELEASED_BANK_HASH, RD-15); review dates are
 * checked against today's date, so a future-dated approval never counts.
 */
import type { Question } from '../contract/questionTypes.ts';
import { meetsReleaseStatus, STUDENT_MIN_RELEASE_STATUS, type LifecycleStatus } from '../contract/releaseStatus.ts';
import { evaluateExpertReview, questionBankHash, type ExpertReviewEvaluation } from './reviewIntegrity.ts';
import { APPROVED_EXPERT_REVIEW_RULE, EXPERT_REVIEW_BANK_STATUS, REGISTRY_AUTHORISERS, RELEASED_BANK_HASH } from './releaseDecisions.ts';
import { REVIEWER_REGISTRY } from './reviewerRegistry.ts';
import { REVIEW_LEDGER } from './reviewLedger.ts';

/** BLOCKED — HUMAN INPUT REQUIRED (RD-6). Defined in releaseDecisions.ts; null today. */
export { EXPERT_REVIEW_BANK_STATUS } from './releaseDecisions.ts';

/**
 * Lifecycle level of a bank status. 'reviewed' and 'active' are content review
 * only (expert review cannot be inferred from them); unknown → draft.
 */
export function bankStatusLifecycle(status: string): LifecycleStatus {
  if (EXPERT_REVIEW_BANK_STATUS !== null && status === EXPERT_REVIEW_BANK_STATUS) return 'expert_reviewed';
  switch (status) {
    case 'draft':
      return 'draft';
    case 'reviewed':
    case 'active':
      return 'content_reviewed';
    case 'retired':
      return 'retired';
    default:
      return 'draft';
  }
}

/** Today's date (UTC, YYYY-MM-DD): no review dated after it counts. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Why a bank, identified by its hash, is not the released bank (undefined when it is). */
export function releasedBankProblem(bankHash: string | undefined): string | undefined {
  if (RELEASED_BANK_HASH === null) return 'BLOCKED: no question bank has been released to students (owner decision RD-15)';
  if (bankHash === undefined) return 'the question bank was not identified, so it cannot be checked against the released bank';
  if (bankHash !== RELEASED_BANK_HASH) return 'the question bank is not the released bank (its hash differs from RELEASED_BANK_HASH)';
  return undefined;
}

/** The hash used to identify a validated bank (see releasedBankProblem). */
export function bankIdentity(bank: unknown): string {
  return questionBankHash(bank);
}

/**
 * Expert-review evaluation of a question's own record, with the repository registry, registrars,
 * ledger and approved rule, plus the released-bank check for the bank the question came from.
 */
export function expertReviewOf(question: Question, bankHash: string | undefined): ExpertReviewEvaluation {
  const review = evaluateExpertReview(question, REVIEWER_REGISTRY, APPROVED_EXPERT_REVIEW_RULE, { asOf: today(), authorisers: REGISTRY_AUTHORISERS, ledger: REVIEW_LEDGER });
  const bankProblem = releasedBankProblem(bankHash);
  if (bankProblem === undefined) return review;
  return Object.freeze({ qualifies: false, blockers: Object.freeze([...review.blockers, bankProblem]), approvers: review.approvers });
}

/** Every reason a validated bank question may not be shown to a student (empty when it may). */
export function studentReleaseProblems(question: Question, bankHash: string | undefined): string[] {
  const problems: string[] = [];
  const level = bankStatusLifecycle(question.metadata.status);
  if (!meetsReleaseStatus(level, STUDENT_MIN_RELEASE_STATUS)) {
    problems.push(`its bank status "${question.metadata.status}" (${level}) is below "${STUDENT_MIN_RELEASE_STATUS}"`);
  }
  const review = expertReviewOf(question, bankHash);
  if (!review.qualifies) problems.push(...review.blockers);
  return problems;
}
