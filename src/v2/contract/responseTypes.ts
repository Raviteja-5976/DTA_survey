/**
 * DevTrack V2 — response contract (Task 4).
 *
 * A response records one student's RAW answer to one question from a validated
 * question bank: which configured scale point or option was chosen, or that
 * the question was skipped. A response deliberately contains:
 * - no score, weight, ranking, confidence, career fit or other interpretation.
 *   No scoring layer exists; any future one would derive such values from
 *   responses plus the question bank, never store them in a response;
 * - no copy of question content (text, scenario context, option labels), so
 *   what the student chose stays separate from what was shown;
 * - no student identity (names, contact details, academic records,
 *   demographics or location). Sessions and storage are a later task.
 *
 * A valid response means only that the answer is structurally and
 * semantically acceptable for its question. It says nothing about suitability.
 */

import type { QuestionType } from './questionTypes.ts';

/**
 * "skipped" records that a question was shown and the student chose not to
 * answer it. Frozen, so code that imports it cannot add, remove or replace
 * statuses at run time. The validator does not depend on this list: it keeps
 * its own private allowlist, so the accepted statuses stay exactly "answered"
 * and "skipped".
 */
export const RESPONSE_STATUSES = Object.freeze(['answered', 'skipped'] as const);
export type ResponseStatus = (typeof RESPONSE_STATUSES)[number];

/** The single field that holds the answer for each question type. Frozen, like the lists. */
export const ANSWER_FIELD_BY_TYPE = Object.freeze({
  rating: 'scalePoint',
  single_select: 'optionId',
  scenario: 'optionId',
  experience: 'optionId',
  multi_select: 'optionIds',
} as const satisfies Record<QuestionType, string>);
export type AnswerField = (typeof ANSWER_FIELD_BY_TYPE)[QuestionType];

interface ResponseCommon {
  /** ID of the answered question in the validated question bank. */
  questionId: string;
  /**
   * The question's `metadata.version` when it was shown. Options and scales may
   * change between versions, so an answer is only checked against that version.
   * Like `metadata.version`, a positive integer no greater than
   * Number.MAX_SAFE_INTEGER.
   */
  questionVersion: number;
  /**
   * Optional UTC instant at which the response was recorded, written as
   * "YYYY-MM-DDTHH:MM:SSZ" or "YYYY-MM-DDTHH:MM:SS.sssZ" (the format of
   * Date.prototype.toISOString()). Optional because whether timing data is
   * collected is a pilot privacy decision, and an answer's validity never
   * depends on it. UTC only: one comparable format, and no local offset
   * (which hints at location) is stored. Never used for suitability.
   */
  recordedAt?: string;
}

export interface RatingResponse extends ResponseCommon {
  type: 'rating';
  status: 'answered';
  /**
   * Position of the chosen anchor on the question's configured scale: 1 is the
   * first (lowest) anchor and `scale.points` the last. An ordinal category
   * code, not a score: keying, reverse scoring and any numeric interpretation
   * belong to a future scoring layer.
   */
  scalePoint: number;
}

export interface SingleSelectResponse extends ResponseCommon {
  type: 'single_select';
  status: 'answered';
  /** ID of the one chosen option (may be the "none of these" option). */
  optionId: string;
}

export interface ScenarioResponse extends ResponseCommon {
  type: 'scenario';
  status: 'answered';
  /** ID of the one chosen option. The scenario context belongs to the question and is never copied here. */
  optionId: string;
}

export interface MultiSelectResponse extends ResponseCommon {
  type: 'multi_select';
  status: 'answered';
  /**
   * Distinct IDs of the chosen options, at least one; order carries no meaning
   * and is kept as submitted. If the question's "none of these" option
   * (`isNoneOption: true`) is chosen, it must be the only selection.
   */
  optionIds: string[];
}

export interface ExperienceResponse extends ResponseCommon {
  type: 'experience';
  status: 'answered';
  /**
   * ID of the chosen experience option. Its level (including "not_tried_yet")
   * is descriptive context only: it carries no value, score or penalty.
   */
  optionId: string;
}

export interface SkippedResponse extends ResponseCommon {
  type: QuestionType;
  status: 'skipped';
}

export type AnsweredResponse =
  | RatingResponse
  | SingleSelectResponse
  | ScenarioResponse
  | MultiSelectResponse
  | ExperienceResponse;

export type QuestionResponse = AnsweredResponse | SkippedResponse;

/**
 * The supported ways of judging a set of responses; see ResponseSetOptions.
 * Frozen, so code that imports it cannot add, remove or replace modes at run
 * time. The validator does not depend on this list: it keeps its own private
 * allowlist, so the accepted modes stay exactly "draft" and "complete".
 */
export const RESPONSE_SET_MODES = Object.freeze(['draft', 'complete'] as const);
export type ResponseSetMode = (typeof RESPONSE_SET_MODES)[number];

/**
 * How a set of responses from one session is judged.
 * - draft (default): an unfinished session. Unanswered questions are fine.
 * - complete: a finished submission. Every question in `formQuestionIds` needs
 *   exactly one response (answered or skipped).
 * Omitting `mode` (or leaving it undefined) selects draft. Because options can
 * arrive untyped (JavaScript, JSON, a command line), they are also checked at
 * run time: any other mode (misspelled, differently cased, empty or not a
 * string) and options that are not an object throw a TypeError instead of
 * silently falling back to draft.
 * `formQuestionIds` lists the questions administered in the session (e.g. a
 * fixed form). When given, responses to other questions are rejected. It is
 * trusted input from the caller (validated by the form's own task), not
 * student input, but it is still checked at run time: it must be an actual
 * array of question-ID strings from the bank, without repeats. A string is
 * never split into IDs. An empty array is accepted here; requiring at least
 * one question is the form validator's rule.
 */
export type ResponseSetOptions =
  | { mode?: 'draft'; formQuestionIds?: readonly string[] }
  | { mode: 'complete'; formQuestionIds: readonly string[] };

export type ResponseValidationCode =
  | 'INVALID_TYPE'
  | 'MISSING_FIELD'
  | 'INVALID_ID'
  | 'INVALID_ENUM_VALUE'
  | 'INVALID_VERSION'
  | 'INVALID_TIMESTAMP'
  /** A field that is not part of the response schema at all. */
  | 'UNKNOWN_FIELD'
  /** A known answer field used where it does not belong (e.g. "optionIds" on a rating). */
  | 'UNEXPECTED_FIELD'
  /** A field that would turn a raw answer into an evaluation (score, rank, fit…). */
  | 'SCORING_FIELD_NOT_ALLOWED'
  | 'CORRECT_ANSWER_NOT_ALLOWED'
  | 'QUESTION_ID_MISMATCH'
  | 'QUESTION_VERSION_MISMATCH'
  | 'RESPONSE_TYPE_MISMATCH'
  | 'INVALID_SCALE_POINT'
  | 'UNKNOWN_OPTION'
  | 'EMPTY_SELECTION'
  | 'DUPLICATE_SELECTION'
  | 'SELECTION_LIMIT_EXCEEDED'
  | 'NONE_OPTION_NOT_EXCLUSIVE'
  /** Response-set rules. */
  | 'UNKNOWN_QUESTION'
  | 'DUPLICATE_RESPONSE'
  | 'QUESTION_NOT_IN_FORM'
  | 'ENEMY_GROUP_CONFLICT'
  | 'MISSING_RESPONSE';

export interface ResponseIssue {
  code: ResponseValidationCode;
  /** Location, e.g. "response.optionIds[1]" or "responses[3].questionId". */
  path: string;
  /** Human-readable explanation including how to fix the problem. */
  message: string;
}

export type ResponseValidationResult =
  | { ok: true; response: QuestionResponse }
  | { ok: false; issues: ResponseIssue[] };

export type ResponseSetValidationResult =
  | { ok: true; responses: QuestionResponse[] }
  | { ok: false; issues: ResponseIssue[] };
