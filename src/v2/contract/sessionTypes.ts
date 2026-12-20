/**
 * DevTrack V2 — fixed-form administration and session contract (Task 5B).
 *
 * A session records one administration of a verified fixed form: which form
 * and bank it used, its state, and the student's raw responses (Task 4
 * format). It contains no student identity (only a random session ID), no
 * timestamps unless a response carries the optional recordedAt, and no score,
 * ranking or other interpretation. Questions are always administered in the
 * form's fixed order; nothing here selects questions adaptively.
 */
import type { AssessmentForm, V2CompatibilityReference } from './formTypes.ts';
import type { Question, QuestionBank } from './questionTypes.ts';
import type { QuestionResponse, ResponseIssue } from './responseTypes.ts';
import type { V2Config } from './types.ts';

/**
 * - in_progress: the student may still answer, change or skip questions.
 * - completed: every form question has exactly one response (answered or
 *   skipped) and the set passed Task 4 validation in "complete" mode.
 * - abandoned: the student stopped before completing. Its responses are kept
 *   as they were; missing ones stay missing (never converted to answers).
 */
export const SESSION_STATES = Object.freeze(['in_progress', 'completed', 'abandoned'] as const);
export type SessionState = (typeof SESSION_STATES)[number];

/**
 * Administration policy. Whether students may skip questions is an open pilot
 * decision (research doc §20.2, prerequisite 3), so it is explicit here
 * rather than assumed.
 */
export interface AdministrationPolicy {
  readonly allowSkip: boolean;
}

/** Everything needed to administer one form, all validated and frozen. */
export interface AdministrationContext {
  readonly config: V2Config;
  readonly bank: QuestionBank;
  readonly form: AssessmentForm;
  /** The form's questions, resolved from the validated bank, in form order. */
  readonly questions: readonly Question[];
  readonly policy: AdministrationPolicy;
  /**
   * "student" unless the caller passed DEVELOPMENT_RELEASE to loadAdministration.
   * A student context contains only questions that passed the student release gate.
   */
  readonly release: AdministrationRelease;
}

/** Release level of an administration context. Development contexts may contain DRAFT questions and are never for real students. */
export type AdministrationRelease = 'student' | 'development';

export type AdministrationLoadIssueCode = 'INVALID_CONFIG' | 'INVALID_BANK' | 'INVALID_FORM' | 'INVALID_POLICY' | 'RELEASE_BLOCKED';

export interface AdministrationLoadIssue {
  readonly code: AdministrationLoadIssueCode;
  readonly path: string;
  readonly message: string;
}

export type AdministrationLoadResult =
  | { readonly ok: true; readonly context: AdministrationContext }
  | { readonly ok: false; readonly issues: readonly AdministrationLoadIssue[] };

export interface AssessmentSession {
  /** Random ID only; never derived from the student. */
  readonly sessionId: string;
  readonly formId: string;
  readonly formVersion: number;
  readonly bankReference: V2CompatibilityReference;
  readonly configReference: V2CompatibilityReference;
  readonly state: SessionState;
  /** At most one response per form question, kept in form order. */
  readonly responses: readonly QuestionResponse[];
}

export type SessionIssueCode =
  | 'SESSION_NOT_IN_PROGRESS'
  | 'QUESTION_NOT_IN_FORM'
  | 'SKIP_NOT_ALLOWED'
  | 'INVALID_RESPONSE'
  | 'INVALID_RESPONSE_SET'
  | 'INCOMPLETE_SESSION'
  | 'INVALID_SESSION'
  | 'SESSION_FORM_MISMATCH'
  /** The context is not cleared for student release (see loadAdministration). */
  | 'RELEASE_BLOCKED';

export interface SessionIssue {
  readonly code: SessionIssueCode;
  readonly path: string;
  readonly message: string;
  /** The Task 4 issues behind this issue, when there are any. */
  readonly responseIssues?: readonly ResponseIssue[];
}

export type SessionResult =
  | { readonly ok: true; readonly session: AssessmentSession }
  | { readonly ok: false; readonly issues: readonly SessionIssue[] };

/**
 * Result of restoring a saved session. Responses recorded for an older
 * question version are removed and listed in staleQuestionIds, so the runner
 * can tell the student and ask those questions again (research doc §20.2
 * item 6). They are never kept silently and never dropped silently.
 */
export type SessionRestoreResult =
  | { readonly ok: true; readonly session: AssessmentSession; readonly staleQuestionIds: readonly string[] }
  | { readonly ok: false; readonly issues: readonly SessionIssue[] };

/** Where a session stands. "Unanswered" means no response at all (not skipped). */
export interface SessionProgress {
  readonly total: number;
  readonly answered: number;
  readonly skipped: number;
  readonly unanswered: number;
  /** First form question without a response, in form order; undefined when none remain. */
  readonly nextQuestionId: string | undefined;
  readonly unansweredQuestionIds: readonly string[];
}
