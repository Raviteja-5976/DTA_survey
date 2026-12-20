/**
 * DevTrack V2 — fixed-form administration (Task 5B).
 *
 * Pure functions over immutable sessions. Every response is checked by the
 * Task 4 validators (validateResponse for one answer, validateResponseSet for
 * the whole set); this module adds only session rules: form order, one
 * response per question with replacement, the skip policy and session states.
 * Questions come only from the verified fixed form, in its order. There is no
 * adaptive selection, scoring or interpretation here.
 */
import { createSessionId } from '../../session/sessionId.ts';
import { verifyAssessmentForm } from '../config/formValidator.ts';
import { validateQuestionBank } from '../config/questionBankValidator.ts';
import { validateResponse, validateResponseSet } from '../config/responseValidator.ts';
import {
  copyData,
  describeType,
  describeValue,
  hasOwn,
  hasOwnIndex,
  isRecord,
  type UnknownRecord,
} from '../config/validationPrimitives.ts';
import { validateV2Config } from '../config/validator.ts';
import { bankIdentity, studentReleaseProblems } from '../review/releaseGate.ts';
import type { Question } from '../contract/questionTypes.ts';
import type { QuestionResponse, ResponseIssue, SkippedResponse } from '../contract/responseTypes.ts';
import {
  SESSION_STATES,
  type AdministrationContext,
  type AdministrationLoadResult,
  type AdministrationPolicy,
  type AdministrationRelease,
  type AssessmentSession,
  type SessionIssue,
  type SessionProgress,
  type SessionRestoreResult,
  type SessionResult,
  type SessionState,
} from '../contract/sessionTypes.ts';

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const SESSION_FIELDS = ['sessionId', 'formId', 'formVersion', 'bankReference', 'configReference', 'state', 'responses'] as const;

/** Skipping is allowed unless the caller's policy says otherwise (an open pilot decision). */
export const DEFAULT_ADMINISTRATION_POLICY: AdministrationPolicy = Object.freeze({ allowSkip: true });

/**
 * Explicit development authorisation for loadAdministration. Without it (the
 * default) a context is at STUDENT release level and loads only questions that
 * pass the student release gate (src/v2/review/releaseGate.ts) — today none do.
 * Matched by identity: a string or a look-alike object is not authorisation.
 * Development contexts may contain DRAFT questions and are never for real students.
 */
export const DEVELOPMENT_RELEASE: Readonly<{ release: 'development'; notForStudents: true }> = Object.freeze({ release: 'development', notForStudents: true });

/** Contexts created by loadAdministration, with the release level they were loaded at. */
const SEALED_CONTEXTS = new WeakMap<AdministrationContext, AdministrationRelease>();

/**
 * Why the context may not run a session (undefined when it may). A development
 * context always may. A student context must be one loadAdministration built
 * (it already passed the release gate); a hand-built or copied context is refused.
 */
function releaseProblem(context: AdministrationContext): string | undefined {
  const sealed = SEALED_CONTEXTS.get(context);
  if (sealed === 'development' || (sealed === undefined && isRecord(context) && context.release === 'development')) return undefined;
  if (sealed === 'student') return undefined;
  return 'this administration context was not created by loadAdministration, so it is not cleared for student release. Load it with loadAdministration (or pass DEVELOPMENT_RELEASE for a development demonstration).';
}

function assertReleasable(context: AdministrationContext, caller: string): void {
  const problem = releaseProblem(context);
  if (problem !== undefined) throw new RangeError(`${caller}: ${problem}`);
}

function releaseIssue(context: AdministrationContext): SessionIssue[] | undefined {
  const problem = releaseProblem(context);
  return problem === undefined ? undefined : [{ code: 'RELEASE_BLOCKED', path: 'context', message: problem }];
}

function frozen<T>(value: T): T {
  const copy = copyData(value);
  copy.freeze();
  return copy.value as T;
}

function readPolicy(policy: unknown): AdministrationPolicy | undefined {
  if (policy === undefined) return DEFAULT_ADMINISTRATION_POLICY;
  if (!isRecord(policy) || Object.keys(policy).some((key) => key !== 'allowSkip')) return undefined;
  const allowSkip = hasOwn(policy, 'allowSkip') ? policy.allowSkip : undefined;
  if (typeof allowSkip !== 'boolean') return undefined;
  return Object.freeze({ allowSkip });
}

/**
 * Validates the configuration (Task 1), the bank against it (Task 2) and the
 * stored form against both (Task 5A), and resolves the form's questions in
 * form order. Each failure is reported with the issues of the validator that
 * found it; nothing is repaired.
 */
export function loadAdministration(
  config: unknown,
  bank: unknown,
  form: unknown,
  policy?: AdministrationPolicy,
  authorisation?: unknown
): AdministrationLoadResult {
  const release: AdministrationRelease = authorisation === DEVELOPMENT_RELEASE ? 'development' : 'student';
  const checkedPolicy = readPolicy(policy);
  if (checkedPolicy === undefined) {
    return { ok: false, issues: [{ code: 'INVALID_POLICY', path: 'policy', message: 'Policy must be an object with a boolean "allowSkip" and no other fields.' }] };
  }
  const configResult = validateV2Config(config);
  if (!configResult.ok) {
    return { ok: false, issues: configResult.issues.map((issue) => ({ code: 'INVALID_CONFIG', path: `config.${issue.path}`, message: `[${issue.code}] ${issue.message}` })) };
  }
  const bankResult = validateQuestionBank(bank, configResult.config);
  if (!bankResult.ok) {
    return { ok: false, issues: bankResult.issues.map((issue) => ({ code: 'INVALID_BANK', path: `bank.${issue.path}`, message: `[${issue.code}] ${issue.message}` })) };
  }
  const formResult = verifyAssessmentForm(form, configResult.config, bankResult.bank);
  if (!formResult.ok) {
    return { ok: false, issues: formResult.issues.map((issue) => ({ code: 'INVALID_FORM', path: issue.path, message: `[${issue.code}] ${issue.message}` })) };
  }
  const byId = new Map(bankResult.bank.questions.map((question) => [question.id, question]));
  const questions = formResult.form.questions.map((ref) => {
    const question = byId.get(ref.questionId);
    // verifyAssessmentForm guarantees every form question is in this bank.
    if (question === undefined) throw new Error(`Internal error: verified form question ${ref.questionId} is missing from the bank.`);
    return question;
  });
  if (release === 'student') {
    // Student release: every form question must pass the same gate as the adaptive engine.
    const bankHash = bankIdentity(bankResult.bank);
    const blocked = questions.flatMap((question, index) => {
      const problems = studentReleaseProblems(question, bankHash);
      return problems.length === 0 ? [] : [{ code: 'RELEASE_BLOCKED' as const, path: `form.questions[${index}]`, message: `Question ${describeValue(question.id)} is not cleared for student release: ${problems[0]}.` }];
    });
    if (blocked.length > 0) return { ok: false, issues: blocked };
  }
  const context: AdministrationContext = Object.freeze({
    config: configResult.config,
    bank: bankResult.bank,
    form: formResult.form,
    questions: Object.freeze(questions),
    policy: checkedPolicy,
    release,
  });
  SEALED_CONTEXTS.set(context, release);
  return { ok: true, context };
}

function formQuestionIds(context: AdministrationContext): string[] {
  return context.questions.map((question) => question.id);
}

/** The form question with this ID, or undefined when it is not in the form. */
export function getFormQuestion(context: AdministrationContext, questionId: string): Question | undefined {
  return context.questions.find((question) => question.id === questionId);
}

/** Starts an in-progress session with no responses. */
export function startSession(context: AdministrationContext, sessionId: string = createSessionId()): AssessmentSession {
  assertReleasable(context, 'startSession');
  if (typeof sessionId !== 'string' || !ID_PATTERN.test(sessionId)) {
    throw new TypeError(`startSession: session ID must match ${String(ID_PATTERN)} (found ${describeValue(sessionId)}).`);
  }
  return frozen<AssessmentSession>({
    sessionId,
    formId: context.form.formId,
    formVersion: context.form.formVersion,
    bankReference: { schemaVersion: context.form.bankReference.schemaVersion },
    configReference: { schemaVersion: context.form.configReference.schemaVersion },
    state: 'in_progress',
    responses: [],
  });
}

/**
 * A session passed to the functions below must belong to this context. A
 * session for another form is a programming error, so it throws.
 */
function assertBelongs(context: AdministrationContext, session: AssessmentSession, caller: string): void {
  if (!isRecord(session) || session.formId !== context.form.formId || session.formVersion !== context.form.formVersion ||
      !Array.isArray(session.responses) || !(SESSION_STATES as readonly unknown[]).includes(session.state)) {
    throw new TypeError(`${caller}: the session does not belong to form ${describeValue(context.form.formId)} version ${context.form.formVersion}. Start or restore it with this administration context.`);
  }
}

function setIssues(issues: readonly ResponseIssue[], message: string): SessionIssue[] {
  return [{ code: 'INVALID_RESPONSE_SET', path: 'session.responses', message, responseIssues: issues }];
}

/** Puts responses in form order. Each question appears at most once. */
function inFormOrder(context: AdministrationContext, responses: readonly QuestionResponse[]): QuestionResponse[] {
  const position = new Map(context.questions.map((question, index) => [question.id, index]));
  return [...responses].sort((a, b) => (position.get(a.questionId) ?? 0) - (position.get(b.questionId) ?? 0));
}

function withState(session: AssessmentSession, state: SessionState, responses: readonly QuestionResponse[]): AssessmentSession {
  return frozen<AssessmentSession>({ ...session, state, responses: [...responses] });
}

/**
 * Records one response (answered or skipped), replacing any earlier response
 * to the same question. The response is validated against its question with
 * Task 4, and the resulting set is validated in "draft" mode against the form.
 */
export function recordResponse(context: AdministrationContext, session: AssessmentSession, input: unknown): SessionResult {
  assertBelongs(context, session, 'recordResponse');
  const blockedRecord = releaseIssue(context);
  if (blockedRecord !== undefined) return { ok: false, issues: blockedRecord };
  if (session.state !== 'in_progress') {
    return { ok: false, issues: [{ code: 'SESSION_NOT_IN_PROGRESS', path: 'session.state', message: `This session is ${session.state}; responses can only be recorded while it is in progress.` }] };
  }
  const questionId = isRecord(input) && hasOwn(input, 'questionId') ? input.questionId : undefined;
  if (typeof questionId !== 'string') {
    return { ok: false, issues: [{ code: 'INVALID_RESPONSE', path: 'response.questionId', message: `A response must name its question in "questionId" (found ${describeType(questionId)}).` }] };
  }
  const question = getFormQuestion(context, questionId);
  if (question === undefined) {
    return { ok: false, issues: [{ code: 'QUESTION_NOT_IN_FORM', path: 'response.questionId', message: `Question ${describeValue(questionId)} is not part of form ${describeValue(context.form.formId)}.` }] };
  }
  const single = validateResponse(input, question);
  if (!single.ok) {
    return { ok: false, issues: [{ code: 'INVALID_RESPONSE', path: 'response', message: `The response to question ${describeValue(questionId)} is not valid.`, responseIssues: single.issues }] };
  }
  if (single.response.status === 'skipped' && !context.policy.allowSkip) {
    return { ok: false, issues: [{ code: 'SKIP_NOT_ALLOWED', path: 'response.status', message: 'Skipping is not allowed by this administration policy.' }] };
  }
  const responses = inFormOrder(context, [...session.responses.filter((r) => r.questionId !== questionId), single.response]);
  const set = validateResponseSet(responses, context.bank, { mode: 'draft', formQuestionIds: formQuestionIds(context) });
  if (!set.ok) return { ok: false, issues: setIssues(set.issues, 'The session would no longer be a valid set of responses.') };
  return { ok: true, session: withState(session, 'in_progress', set.responses) };
}

/** Records that the student chose not to answer this question. */
export function skipQuestion(context: AdministrationContext, session: AssessmentSession, questionId: string): SessionResult {
  const question = getFormQuestion(context, questionId);
  if (question === undefined) {
    assertBelongs(context, session, 'skipQuestion');
    return { ok: false, issues: [{ code: 'QUESTION_NOT_IN_FORM', path: 'questionId', message: `Question ${describeValue(questionId)} is not part of form ${describeValue(context.form.formId)}.` }] };
  }
  const skipped: SkippedResponse = { questionId, questionVersion: question.metadata.version, type: question.type, status: 'skipped' };
  return recordResponse(context, session, skipped);
}

/** Counts answered, skipped and unanswered form questions and names the next one in form order. */
export function getProgress(context: AdministrationContext, session: AssessmentSession): SessionProgress {
  assertBelongs(context, session, 'getProgress');
  const byQuestion = new Map(session.responses.map((response) => [response.questionId, response]));
  const unansweredQuestionIds = formQuestionIds(context).filter((id) => !byQuestion.has(id));
  const skipped = session.responses.filter((response) => response.status === 'skipped').length;
  return Object.freeze({
    total: context.questions.length,
    answered: session.responses.length - skipped,
    skipped,
    unanswered: unansweredQuestionIds.length,
    nextQuestionId: unansweredQuestionIds[0],
    unansweredQuestionIds: Object.freeze(unansweredQuestionIds),
  });
}

/**
 * Completes the session only when every form question has exactly one
 * response and the set passes Task 4 in "complete" mode.
 */
export function completeSession(context: AdministrationContext, session: AssessmentSession): SessionResult {
  assertBelongs(context, session, 'completeSession');
  const blockedComplete = releaseIssue(context);
  if (blockedComplete !== undefined) return { ok: false, issues: blockedComplete };
  if (session.state !== 'in_progress') {
    return { ok: false, issues: [{ code: 'SESSION_NOT_IN_PROGRESS', path: 'session.state', message: `This session is ${session.state}; only an in-progress session can be completed.` }] };
  }
  if (!context.policy.allowSkip && session.responses.some((response) => response.status === 'skipped')) {
    return { ok: false, issues: [{ code: 'SKIP_NOT_ALLOWED', path: 'session.responses', message: 'The session contains skipped questions, which this administration policy does not allow.' }] };
  }
  const set = validateResponseSet(session.responses, context.bank, { mode: 'complete', formQuestionIds: formQuestionIds(context) });
  if (!set.ok) {
    const missing = set.issues.filter((issue) => issue.code === 'MISSING_RESPONSE');
    if (missing.length === set.issues.length) {
      return { ok: false, issues: [{ code: 'INCOMPLETE_SESSION', path: 'session.responses', message: `${missing.length} form question(s) have no response yet. Answer or skip each one before completing.`, responseIssues: set.issues }] };
    }
    return { ok: false, issues: setIssues(set.issues, 'The responses do not form a valid complete submission.') };
  }
  return { ok: true, session: withState(session, 'completed', set.responses) };
}

/** Marks an in-progress session as abandoned. Its responses are kept exactly as they were. */
export function abandonSession(context: AdministrationContext, session: AssessmentSession): SessionResult {
  assertBelongs(context, session, 'abandonSession');
  if (session.state !== 'in_progress') {
    return { ok: false, issues: [{ code: 'SESSION_NOT_IN_PROGRESS', path: 'session.state', message: `This session is ${session.state}; only an in-progress session can be abandoned.` }] };
  }
  return { ok: true, session: withState(session, 'abandoned', session.responses) };
}

function readReference(root: UnknownRecord, key: string, expected: string, issues: SessionIssue[]): void {
  const value = hasOwn(root, key) ? root[key] : undefined;
  const schemaVersion = isRecord(value) && hasOwn(value, 'schemaVersion') ? value.schemaVersion : undefined;
  if (!isRecord(value) || Object.keys(value).some((field) => field !== 'schemaVersion') || typeof schemaVersion !== 'string') {
    issues.push({ code: 'INVALID_SESSION', path: `session.${key}`, message: `"${key}" must be an object with only a string "schemaVersion".` });
  } else if (schemaVersion !== expected) {
    issues.push({ code: 'SESSION_FORM_MISMATCH', path: `session.${key}.schemaVersion`, message: `The session was recorded with ${describeValue(schemaVersion)}, but this administration uses ${describeValue(expected)}.` });
  }
}

/**
 * Restores a saved session (for example parsed from JSON) for this context.
 * The input is copied first and checked strictly: unknown fields, a different
 * form or bank, invalid responses and duplicates are reported. A response
 * recorded for an older question version is removed and listed in
 * staleQuestionIds so the runner can ask it again, unless the session is
 * completed: a completed session is never re-checked against a newer bank, so
 * any mismatch makes the restore fail.
 */
export function restoreSession(context: AdministrationContext, input: unknown): SessionRestoreResult {
  const blockedRestore = releaseIssue(context);
  if (blockedRestore !== undefined) return { ok: false, issues: blockedRestore };
  const root = copyData(input).value;
  if (!isRecord(root)) {
    return { ok: false, issues: [{ code: 'INVALID_SESSION', path: 'session', message: `A session must be an object (found ${describeType(root)}).` }] };
  }
  const issues: SessionIssue[] = [];
  for (const field of Object.keys(root)) {
    if (!(SESSION_FIELDS as readonly string[]).includes(field)) {
      issues.push({ code: 'INVALID_SESSION', path: `session.${field}`, message: `Field ${describeValue(field)} is not part of a session.` });
    }
  }
  const sessionId = hasOwn(root, 'sessionId') ? root.sessionId : undefined;
  if (typeof sessionId !== 'string' || !ID_PATTERN.test(sessionId)) {
    issues.push({ code: 'INVALID_SESSION', path: 'session.sessionId', message: 'The session ID must be a valid ID string.' });
  }
  if (!hasOwn(root, 'formId') || root.formId !== context.form.formId || !hasOwn(root, 'formVersion') || root.formVersion !== context.form.formVersion) {
    issues.push({ code: 'SESSION_FORM_MISMATCH', path: 'session.formId', message: `The session does not belong to form ${describeValue(context.form.formId)} version ${context.form.formVersion}.` });
  }
  readReference(root, 'bankReference', context.form.bankReference.schemaVersion, issues);
  readReference(root, 'configReference', context.form.configReference.schemaVersion, issues);
  const state = hasOwn(root, 'state') ? root.state : undefined;
  if (typeof state !== 'string' || !(SESSION_STATES as readonly string[]).includes(state)) {
    issues.push({ code: 'INVALID_SESSION', path: 'session.state', message: `"state" must be one of ${SESSION_STATES.map((s) => `"${s}"`).join(', ')}.` });
  }
  const raw = hasOwn(root, 'responses') ? root.responses : undefined;
  if (!Array.isArray(raw)) {
    issues.push({ code: 'INVALID_SESSION', path: 'session.responses', message: `"responses" must be an array (found ${describeType(raw)}).` });
  }
  if (issues.length > 0 || !Array.isArray(raw)) return { ok: false, issues };

  const kept: QuestionResponse[] = [];
  const stale: string[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const path = `session.responses[${i}]`;
    const entry: unknown = hasOwnIndex(raw, i) ? raw[i] : undefined;
    const questionId = isRecord(entry) && hasOwn(entry, 'questionId') ? entry.questionId : undefined;
    const question = typeof questionId === 'string' ? getFormQuestion(context, questionId) : undefined;
    if (question === undefined) {
      issues.push({ code: 'QUESTION_NOT_IN_FORM', path: `${path}.questionId`, message: `Response ${i} does not answer a question of this form (found ${describeValue(questionId)}).` });
      continue;
    }
    const result = validateResponse(entry, question);
    if (result.ok) {
      kept.push(result.response);
    } else if (state !== 'completed' && result.issues.every((issue) => issue.code === 'QUESTION_VERSION_MISMATCH')) {
      stale.push(question.id);
    } else {
      issues.push({ code: 'INVALID_RESPONSE', path, message: `Response ${i} is not valid for question ${describeValue(question.id)}.`, responseIssues: result.issues });
    }
  }
  if (issues.length > 0) return { ok: false, issues };

  const ordered = inFormOrder(context, kept);
  const mode = state === 'completed' ? 'complete' : 'draft';
  const set = validateResponseSet(ordered, context.bank, { mode, formQuestionIds: formQuestionIds(context) });
  if (!set.ok) return { ok: false, issues: setIssues(set.issues, `The saved responses are not a valid ${mode} set for this form.`) };
  if (state === 'completed' && !context.policy.allowSkip && set.responses.some((response) => response.status === 'skipped')) {
    return { ok: false, issues: [{ code: 'SKIP_NOT_ALLOWED', path: 'session.responses', message: 'The completed session contains skipped questions, which this administration policy does not allow.' }] };
  }
  // A stale response leaves its question unanswered, so the session must be
  // answerable again: an abandoned session with stale responses stays abandoned
  // (it is only read), an in-progress one stays in progress.
  const session = frozen<AssessmentSession>({
    sessionId: sessionId as string,
    formId: context.form.formId,
    formVersion: context.form.formVersion,
    bankReference: { schemaVersion: context.form.bankReference.schemaVersion },
    configReference: { schemaVersion: context.form.configReference.schemaVersion },
    state: state as SessionState,
    responses: set.responses,
  });
  return { ok: true, session, staleQuestionIds: Object.freeze(stale) };
}
