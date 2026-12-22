/**
 * DevTrack V2 — the owner decisions the student release gate depends on.
 *
 * BOTH ARE BLOCKED — HUMAN INPUT REQUIRED. While either is null, no question
 * can be expert-reviewed and student release presents nothing.
 *
 * They live in this one module so that (a) the decisions are in one place and
 * (b) tests can replace this module with vi.mock to exercise the approved path
 * end to end WITHOUT changing these production values. Never edit them to make
 * a test or a demo pass; set them only when Anna records the decision.
 */
import type { QuestionStatus } from '../contract/questionTypes.ts';
import type { ExpertReviewRule } from './reviewIntegrity.ts';

/**
 * Decision #14 / RD-6 and the agreement rule in docs/v2/V2_EXPERT_REVIEW_WORKFLOW.md:
 * which roles must approve, and how many distinct approvers are needed.
 */
export const APPROVED_EXPERT_REVIEW_RULE: ExpertReviewRule | null = null;

/** Decision RD-6: which bank status, if any, means "expert reviewed". The status list has none today. */
export const EXPERT_REVIEW_BANK_STATUS: QuestionStatus | null = null;

/**
 * Decision RD-14 (new, 2026-12-20): who may add reviewers to src/v2/review/reviewerRegistry.ts.
 * A registry entry counts only when its `registeredBy` is one of these people (and not the reviewer).
 * Empty: nobody may register reviewers, so the registry admits nobody.
 */
export const REGISTRY_AUTHORISERS: readonly string[] = Object.freeze([]);

/**
 * Decision RD-15 (new, 2026-12-20): the SHA-256 (questionBankHash) of the exact question bank released
 * to students. Student administration refuses any other bank, so a caller cannot supply a substitute
 * bank with its own review records. Null: no bank has been released.
 */
export const RELEASED_BANK_HASH: string | null = null;
