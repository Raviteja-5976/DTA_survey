import {
  QUESTION_TYPES,
  type ExperienceQuestion,
  type MultiSelectQuestion,
  type Question,
  type QuestionBank,
  type QuestionType,
  type RatingQuestion,
  type ScenarioQuestion,
  type SingleSelectQuestion,
} from '../contract/questionTypes.ts';
import {
  ANSWER_FIELD_BY_TYPE,
  type AnswerField,
  type QuestionResponse,
  type ResponseIssue,
  type ResponseSetMode,
  type ResponseSetOptions,
  type ResponseSetValidationResult,
  type ResponseStatus,
  type ResponseValidationCode,
  type ResponseValidationResult,
} from '../contract/responseTypes.ts';
import {
  IssueCollector,
  describeType,
  describeValue,
  hasOwn,
  hasOwnIndex,
  isRecord,
  isValidUtcTimestamp,
  joinPath,
  quoteList,
  readEnum,
  readId,
  type UnknownRecord,
} from './validationPrimitives.ts';

/**
 * Validates student responses against an already-validated question bank
 * (run validateV2Config and validateQuestionBank first).
 *
 * "Valid" means only that a response is structurally and semantically
 * acceptable: it names the right question and version, and its answer exists
 * in that question's configuration. It says nothing about career suitability.
 *
 * The validator never scores, ranks, weights, selects or interprets answers,
 * never repairs an answer (for example by dropping a conflicting selection) and
 * never mutates its input. It does not read evidence channels, so
 * learning-willingness and experience answers are checked exactly like any
 * other answer and cannot acquire a value here.
 *
 * Inputs are expected to be JSON-compatible data. Work and output grow linearly
 * with input size; bounding the size of data read from outside (files, a
 * future CLI) belongs to the layer that reads it. An exception thrown while
 * reading input (for example by a getter) propagates unchanged.
 *
 * The question, the bank and the options are trusted dependencies, not input:
 * a missing or malformed one is a programming error and throws a TypeError
 * naming the first problem, instead of a later unrelated failure or misleading
 * issues. Only their own fields are read where a field may be absent.
 */

type Issues = IssueCollector<ResponseValidationCode>;

const COMMON_FIELDS = ['questionId', 'questionVersion', 'type', 'status', 'recordedAt'] as const;
const ANSWER_FIELDS: readonly AnswerField[] = ['scalePoint', 'optionId', 'optionIds'];

/** `true` only when A and B are exactly the same set of values; used for compile-time checks. */
type SameValues<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

/**
 * The validator's own allowlist of response statuses. It is private and
 * frozen, and deliberately independent of the exported RESPONSE_STATUSES:
 * nothing a consumer does to exported values can change which statuses are
 * accepted.
 */
const SUPPORTED_STATUSES = Object.freeze(['answered', 'skipped'] as const);

/** Fails to compile if SUPPORTED_STATUSES and the contract's ResponseStatus ever differ. */
// biome-ignore lint/correctness/noUnusedVariables: compile-time check only
const STATUSES_MATCH_CONTRACT: SameValues<(typeof SUPPORTED_STATUSES)[number], ResponseStatus> = true;

/** What an answer to each question type consists of, for messages. */
const ANSWER_DESCRIPTION: Readonly<Record<QuestionType, string>> = {
  rating: 'one scale point',
  single_select: 'exactly one option',
  scenario: 'exactly one option',
  experience: 'exactly one option',
  multi_select: 'one or more options',
};

/**
 * A response holds the raw answer only. Fields that would evaluate an answer
 * are reported as scoring fields (not as typos), by exact name or by pattern.
 */
const SCORING_FIELDS: readonly string[] = ['points', 'fit', 'careerFit'];
const SCORE_LIKE_PATTERN =
  /score|weight|loading|coefficient|signal|penalty|bonus|affinity|rank|confidence|suitab|probab|percent|recommend/i;
const CORRECT_LIKE_PATTERN = /correct/i;

type ChoiceLikeQuestion = SingleSelectQuestion | ScenarioQuestion | ExperienceQuestion;

/** Describes an offending input for a message: numbers and strings show their (bounded) value. */
function describeInput(value: unknown): string {
  if (typeof value === 'number' || typeof value === 'string') return `${describeType(value)} ${describeValue(value)}`;
  return describeType(value);
}

/**
 * Reports every field of `record` that is not in `allowed`.
 * - Evaluation-like fields            → SCORING_FIELD_NOT_ALLOWED
 * - Correct-answer markers            → CORRECT_ANSWER_NOT_ALLOWED
 * - Answer fields in the wrong place  → UNEXPECTED_FIELD (via `misplaced`)
 * - Anything else                     → UNKNOWN_FIELD
 * Field values are never traversed, so nested or circular values are safe.
 */
function checkFields(
  record: UnknownRecord,
  path: string,
  allowed: readonly string[],
  misplaced: (field: string) => string | undefined,
  issues: Issues
): void {
  for (const field of Object.keys(record)) {
    if (allowed.includes(field)) continue;
    const fieldPath = joinPath(path, field);
    const name = describeValue(field);

    if (SCORING_FIELDS.includes(field) || SCORE_LIKE_PATTERN.test(field)) {
      issues.add(
        'SCORING_FIELD_NOT_ALLOWED',
        fieldPath,
        `Field ${name} would evaluate the answer. A response records only the raw answer; DevTrack does not score, rank or judge suitability from responses. Remove the field.`
      );
      continue;
    }
    if (CORRECT_LIKE_PATTERN.test(field)) {
      issues.add(
        'CORRECT_ANSWER_NOT_ALLOWED',
        fieldPath,
        `Field ${name} marks an answer as right or wrong. DevTrack questions have no correct answers. Remove the field.`
      );
      continue;
    }
    const misplacedMessage = misplaced(field);
    if (misplacedMessage !== undefined) {
      issues.add('UNEXPECTED_FIELD', fieldPath, misplacedMessage);
      continue;
    }
    issues.add(
      'UNKNOWN_FIELD',
      fieldPath,
      `Field ${name} is not part of the response schema. Allowed fields here: ${quoteList(allowed)}. Remove it or correct the spelling.`
    );
  }
}

/** With an unknown type or status, every answer field is allowed so the real error is not buried. */
function allowedFields(type: QuestionType | undefined, status: ResponseStatus | undefined): readonly string[] {
  if (status === 'skipped') return COMMON_FIELDS;
  if (type === undefined) return [...COMMON_FIELDS, ...ANSWER_FIELDS];
  return [...COMMON_FIELDS, ANSWER_FIELD_BY_TYPE[type]];
}

function misplacedAnswerField(type: QuestionType | undefined, status: ResponseStatus | undefined) {
  return (field: string): string | undefined => {
    if (!(ANSWER_FIELDS as readonly string[]).includes(field)) return undefined;
    if (status === 'skipped') {
      return `A skipped response has no answer. Remove "${field}", or set "status" to "answered".`;
    }
    if (type === undefined) return undefined;
    return `"${field}" is not used by "${type}" responses, which record ${ANSWER_DESCRIPTION[type]} in "${ANSWER_FIELD_BY_TYPE[type]}". Remove it.`;
  };
}

function readQuestionVersion(record: UnknownRecord, path: string, issues: Issues): number | undefined {
  const fieldPath = `${path}.questionVersion`;
  if (!hasOwn(record, 'questionVersion') || record.questionVersion === undefined) {
    issues.add(
      'MISSING_FIELD',
      fieldPath,
      'Missing required field "questionVersion". Record the "metadata.version" of the question that was shown.'
    );
    return undefined;
  }
  const value = record.questionVersion;
  // Safe integers only, as for the question's metadata.version.
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    issues.add(
      'INVALID_VERSION',
      fieldPath,
      `"questionVersion" must be a positive integer no greater than ${Number.MAX_SAFE_INTEGER} (found ${describeInput(value)}).`
    );
    return undefined;
  }
  return value;
}

/** Optional; when present it must be a real UTC instant. */
function readRecordedAt(record: UnknownRecord, path: string, issues: Issues): string | undefined {
  if (!hasOwn(record, 'recordedAt') || record.recordedAt === undefined) return undefined;
  const fieldPath = `${path}.recordedAt`;
  const value = record.recordedAt;
  if (typeof value !== 'string') {
    issues.add(
      'INVALID_TYPE',
      fieldPath,
      `"recordedAt" must be a UTC timestamp string such as "2026-01-20T10:15:30.000Z" (found ${describeInput(value)}).`
    );
    return undefined;
  }
  if (!isValidUtcTimestamp(value)) {
    issues.add(
      'INVALID_TIMESTAMP',
      fieldPath,
      `"recordedAt" ${describeValue(value)} is not a valid UTC timestamp. Use "YYYY-MM-DDTHH:MM:SSZ" or "YYYY-MM-DDTHH:MM:SS.sssZ" (as produced by Date.prototype.toISOString()) with a real calendar date and time. Local times and offsets such as "+05:30" are not accepted.`
    );
    return undefined;
  }
  return value;
}

function readScalePoint(record: UnknownRecord, path: string, question: RatingQuestion | undefined, issues: Issues): number | undefined {
  const fieldPath = `${path}.scalePoint`;
  if (!hasOwn(record, 'scalePoint') || record.scalePoint === undefined) {
    issues.add(
      'MISSING_FIELD',
      fieldPath,
      'An answered "rating" response needs "scalePoint": the position of the chosen anchor, where 1 is the first anchor.'
    );
    return undefined;
  }
  const value = record.scalePoint;
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    issues.add(
      'INVALID_TYPE',
      fieldPath,
      `"scalePoint" must be a whole number giving the position of the chosen anchor (found ${describeInput(value)}).`
    );
    return undefined;
  }
  if (question !== undefined && (value < 1 || value > question.scale.points)) {
    const points = question.scale.points;
    issues.add(
      'INVALID_SCALE_POINT',
      fieldPath,
      `Scale point ${value} is not on the scale of question ${describeValue(question.id)}, which has ${points} points. Use 1 (first anchor) to ${points} (last anchor).`
    );
    return undefined;
  }
  return value;
}

function readOptionId(
  record: UnknownRecord,
  path: string,
  type: ChoiceLikeQuestion['type'],
  question: ChoiceLikeQuestion | undefined,
  issues: Issues
): string | undefined {
  const fieldPath = `${path}.optionId`;
  if (!hasOwn(record, 'optionId') || record.optionId === undefined) {
    issues.add('MISSING_FIELD', fieldPath, `An answered "${type}" response needs "optionId": the ID of the one chosen option.`);
    return undefined;
  }
  const value = record.optionId;
  if (Array.isArray(value)) {
    issues.add(
      'INVALID_TYPE',
      fieldPath,
      `"optionId" must be a single option ID: "${type}" questions accept exactly one option (found an array with ${value.length} entries).`
    );
    return undefined;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    issues.add('INVALID_TYPE', fieldPath, `"optionId" must be a non-empty option ID string (found ${describeInput(value)}).`);
    return undefined;
  }
  if (question !== undefined) {
    const optionIds: string[] = question.options.map((option) => option.id);
    if (!optionIds.includes(value)) {
      issues.add(
        'UNKNOWN_OPTION',
        fieldPath,
        `Option ${describeValue(value)} is not an option of question ${describeValue(question.id)}. Use one of ${quoteList(optionIds)} (option IDs, not labels).`
      );
      return undefined;
    }
  }
  return value;
}

function readOptionIds(record: UnknownRecord, path: string, question: MultiSelectQuestion | undefined, issues: Issues): string[] | undefined {
  const fieldPath = `${path}.optionIds`;
  if (!hasOwn(record, 'optionIds') || record.optionIds === undefined) {
    issues.add('MISSING_FIELD', fieldPath, 'An answered "multi_select" response needs "optionIds": the IDs of the chosen options.');
    return undefined;
  }
  const value = record.optionIds;
  if (!Array.isArray(value)) {
    issues.add(
      'INVALID_TYPE',
      fieldPath,
      `"optionIds" must be an array of option IDs, e.g. ["a"] for a single selection (found ${describeInput(value)}).`
    );
    return undefined;
  }
  if (value.length === 0) {
    issues.add(
      'EMPTY_SELECTION',
      fieldPath,
      'No option is selected. Select at least one option. To say that none apply, select the question\'s "none of these" option if it has one, or record the question as skipped.'
    );
    return undefined;
  }

  const before = issues.issues.length;
  const knownIds = question === undefined ? undefined : question.options.map((option) => option.id);
  const firstIndexById = new Map<string, number>();
  const selected: string[] = [];

  for (let i = 0; i < value.length; i += 1) {
    const entryPath = `${fieldPath}[${i}]`;
    if (!hasOwnIndex(value, i)) {
      issues.add('INVALID_TYPE', entryPath, 'Empty array slot: each entry must be an option ID string. Remove the gap.');
      continue;
    }
    const id: unknown = value[i];
    if (typeof id !== 'string' || id.trim() === '') {
      issues.add('INVALID_TYPE', entryPath, `Each selected option must be a non-empty option ID string (found ${describeInput(id)}).`);
      continue;
    }
    const first = firstIndexById.get(id);
    if (first !== undefined) {
      issues.add(
        'DUPLICATE_SELECTION',
        entryPath,
        `Option ${describeValue(id)} is selected more than once (first at optionIds[${first}]). Each option can be selected once.`
      );
      continue;
    }
    firstIndexById.set(id, i);
    if (knownIds !== undefined && question !== undefined && !knownIds.includes(id)) {
      issues.add(
        'UNKNOWN_OPTION',
        entryPath,
        `Option ${describeValue(id)} is not an option of question ${describeValue(question.id)}. Use IDs from ${quoteList(knownIds)} (option IDs, not labels).`
      );
      continue;
    }
    selected.push(id);
  }

  if (question !== undefined) {
    // "None of these" is identified by its semantic marker, never by ID or label.
    const noneOption = question.options.find((option) => hasOwn(option as unknown as UnknownRecord, 'isNoneOption') && option.isNoneOption === true);
    const others = selected.filter((id) => id !== noneOption?.id);
    if (noneOption !== undefined && selected.includes(noneOption.id) && others.length > 0) {
      issues.add(
        'NONE_OPTION_NOT_EXCLUSIVE',
        fieldPath,
        `"None of these" (option ${describeValue(noneOption.id)}) cannot be submitted together with other options (${quoteList(others)}). Submit either "none of these" alone or only the other options; answers are never repaired automatically.`
      );
    }
    if (others.length > question.maxSelections) {
      issues.add(
        'SELECTION_LIMIT_EXCEEDED',
        fieldPath,
        `Question ${describeValue(question.id)} allows at most ${question.maxSelections} selected option(s); ${others.length} were selected.`
      );
    }
  }

  return issues.issues.length === before ? [...selected] : undefined;
}

interface ResponseOutcome {
  /** Well-formed question ID, if one was given. */
  questionId: string | undefined;
  /** The question the ID resolved to, if any. */
  question: Question | undefined;
  /** A fresh, validated copy; undefined when any issue was found. */
  response: QuestionResponse | undefined;
}

/**
 * Validates one response. `resolve` finds the question a well-formed ID refers
 * to; `reportUnresolved` records why it could not be found.
 */
function validateResponseAt(
  input: unknown,
  path: string,
  issues: Issues,
  resolve: (questionId: string) => Question | undefined,
  reportUnresolved: (questionId: string, fieldPath: string) => void
): ResponseOutcome {
  const before = issues.issues.length;
  if (!isRecord(input)) {
    issues.add('INVALID_TYPE', path, `A response must be an object (found ${describeType(input)}).`);
    return { questionId: undefined, question: undefined, response: undefined };
  }

  const questionId = readId(input, path, issues, 'questionId');
  const question = questionId === undefined ? undefined : resolve(questionId);
  if (questionId !== undefined && question === undefined) reportUnresolved(questionId, `${path}.questionId`);

  const questionVersion = readQuestionVersion(input, path, issues);
  if (question !== undefined && questionVersion !== undefined && questionVersion !== question.metadata.version) {
    issues.add(
      'QUESTION_VERSION_MISMATCH',
      `${path}.questionVersion`,
      `This response was recorded for version ${questionVersion} of question ${describeValue(question.id)}, but the bank holds version ${question.metadata.version}. An answer can only be checked against the version that was shown; validate it with the matching bank version.`
    );
  }

  const type = readEnum(input, 'type', path, QUESTION_TYPES, issues);
  if (question !== undefined && type !== undefined && type !== question.type) {
    issues.add(
      'RESPONSE_TYPE_MISMATCH',
      `${path}.type`,
      `Response type "${type}" does not match question ${describeValue(question.id)}, which is a "${question.type}" question. Record ${ANSWER_DESCRIPTION[question.type]} in "${ANSWER_FIELD_BY_TYPE[question.type]}" with type "${question.type}".`
    );
  }

  const status = readEnum(input, 'status', path, SUPPORTED_STATUSES, issues);
  const recordedAt = readRecordedAt(input, path, issues);
  checkFields(input, path, allowedFields(type, status), misplacedAnswerField(type, status), issues);

  // Answer values are compared with the question only when the response is
  // confirmed to belong to this exact question, version and type; otherwise
  // the comparison would only produce misleading follow-on errors.
  const confirmed =
    question !== undefined && questionVersion === question.metadata.version && type === question.type ? question : undefined;

  if (questionId === undefined || questionVersion === undefined || type === undefined || status === undefined) {
    return { questionId, question, response: undefined };
  }

  const common = { questionId, questionVersion, ...(recordedAt !== undefined ? { recordedAt } : {}) };
  let response: QuestionResponse | undefined;
  if (status === 'skipped') {
    response = { ...common, type, status };
  } else {
    switch (type) {
      case 'rating': {
        const rating = confirmed !== undefined && confirmed.type === 'rating' ? confirmed : undefined;
        const scalePoint = readScalePoint(input, path, rating, issues);
        if (scalePoint !== undefined) response = { ...common, type, status, scalePoint };
        break;
      }
      case 'multi_select': {
        const multi = confirmed !== undefined && confirmed.type === 'multi_select' ? confirmed : undefined;
        const optionIds = readOptionIds(input, path, multi, issues);
        if (optionIds !== undefined) response = { ...common, type, status, optionIds };
        break;
      }
      case 'single_select':
      case 'scenario':
      case 'experience': {
        const choice = confirmed !== undefined && confirmed.type !== 'rating' && confirmed.type !== 'multi_select' ? confirmed : undefined;
        const optionId = readOptionId(input, path, type, choice, issues);
        if (optionId !== undefined) response = { ...common, type, status, optionId };
        break;
      }
    }
  }

  return { questionId, question, response: issues.issues.length === before ? response : undefined };
}

/**
 * The first problem that would stop this validator from reading `question`
 * correctly, or undefined. It checks exactly what is read here (ID, type,
 * version, enemy group, scale points, options and the selection limit) against
 * what validateQuestionBank guarantees, so every question of a bank that
 * validateQuestionBank returned passes.
 */
function questionProblem(question: unknown, label: string): string | undefined {
  if (!isRecord(question)) return `${label} is not a question object (found ${describeType(question)})`;
  if (typeof question.id !== 'string') return `${label}.id is not a string`;
  const type = question.type;
  if (typeof type !== 'string' || !(QUESTION_TYPES as readonly string[]).includes(type)) return `${label}.type is not a question type`;
  const metadata = question.metadata;
  if (!isRecord(metadata) || !Number.isSafeInteger(metadata.version) || (metadata.version as number) < 1) {
    return `${label}.metadata.version is not a positive integer no greater than ${Number.MAX_SAFE_INTEGER}`;
  }
  const group = hasOwn(metadata, 'enemyGroup') ? metadata.enemyGroup : undefined;
  if (group !== undefined && typeof group !== 'string') return `${label}.metadata.enemyGroup is not a string`;
  if (type === 'rating') {
    const scale = question.scale;
    if (!isRecord(scale) || !Number.isInteger(scale.points) || (scale.points as number) < 2) {
      return `${label}.scale.points is not an integer of at least 2`;
    }
    return undefined;
  }
  const options = question.options;
  if (!Array.isArray(options)) return `${label}.options is not an array`;
  for (let i = 0; i < options.length; i += 1) {
    const option: unknown = hasOwnIndex(options, i) ? options[i] : undefined;
    if (!isRecord(option) || typeof option.id !== 'string') return `${label}.options[${i}] is not an option with a string "id"`;
    const none = hasOwn(option, 'isNoneOption') ? option.isNoneOption : undefined;
    if (none !== undefined && typeof none !== 'boolean') return `${label}.options[${i}].isNoneOption is not true or false`;
  }
  if (type === 'multi_select' && (!Number.isInteger(question.maxSelections) || (question.maxSelections as number) < 1)) {
    return `${label}.maxSelections is not a positive integer`;
  }
  return undefined;
}

/**
 * The questions of `bank`, after checking everything validateResponseSet reads
 * from it. Throws a TypeError naming the first problem.
 */
function readBankQuestions(bank: unknown): readonly Question[] {
  const fail = (problem: string): TypeError =>
    new TypeError(
      `validateResponseSet: "bank" must be a question bank returned by validateQuestionBank, but ${problem}. Validate the bank first and pass its result.bank.`
    );
  if (!isRecord(bank)) throw fail(`it is not an object (found ${describeType(bank)})`);
  const questions = hasOwn(bank, 'questions') ? bank.questions : undefined;
  if (!Array.isArray(questions)) throw fail(`bank.questions is not an array (found ${describeType(questions)})`);
  // validateQuestionBank rejects an empty bank (EMPTY_COLLECTION), so no
  // validated bank is empty; accepting one would validate a session against
  // nothing.
  if (questions.length === 0) throw fail('bank.questions is empty (a validated bank has at least one question)');
  const ids = new Set<string>();
  for (let i = 0; i < questions.length; i += 1) {
    const question: unknown = hasOwnIndex(questions, i) ? questions[i] : undefined;
    const problem = questionProblem(question, `bank.questions[${i}]`);
    if (problem !== undefined) throw fail(problem);
    const id = (question as Question).id;
    if (ids.has(id)) throw fail(`bank.questions[${i}].id repeats the question ID ${describeValue(id)}`);
    ids.add(id);
  }
  return questions as Question[];
}

/**
 * Validates one response against the question it answers, which must come from
 * a bank returned by validateQuestionBank (a missing or malformed question
 * throws a TypeError).
 * Returns a fresh copy of the response only when no issues were found.
 */
export function validateResponse(input: unknown, question: Question): ResponseValidationResult {
  const problem = questionProblem(question, 'question');
  if (problem !== undefined) {
    throw new TypeError(
      `validateResponse: "question" must be a question from a bank returned by validateQuestionBank, but ${problem}. Validate the bank first and pass one of its questions.`
    );
  }
  const issues: Issues = new IssueCollector<ResponseValidationCode>();
  const { response } = validateResponseAt(
    input,
    'response',
    issues,
    (questionId) => (questionId === question.id ? question : undefined),
    (questionId, fieldPath) =>
      issues.add(
        'QUESTION_ID_MISMATCH',
        fieldPath,
        `This response answers question ${describeValue(questionId)}, but it is being validated against question ${describeValue(question.id)}. Validate each response against the question it answers.`
      )
  );
  if (response === undefined) return { ok: false, issues: issues.issues };
  return { ok: true, response };
}

interface Form {
  complete: boolean;
  /** A checked copy of the caller's list; the caller's array is not read again. */
  ids: readonly string[];
  idSet: ReadonlySet<string>;
}

/**
 * The validator's own allowlist of response-set modes. It is private and
 * frozen, and deliberately independent of the exported RESPONSE_SET_MODES:
 * nothing a consumer does to exported values can change which modes are
 * accepted. `satisfies` makes the compiler check that it lists exactly the
 * modes of the contract.
 */
const SUPPORTED_MODES = Object.freeze({ draft: true, complete: true } satisfies Record<ResponseSetMode, true>);

function isSupportedMode(value: unknown): value is ResponseSetMode {
  return typeof value === 'string' && hasOwn(SUPPORTED_MODES, value);
}

/**
 * Options are trusted caller input; programming errors throw instead of becoming
 * response issues. They can still arrive untyped (JavaScript, JSON, a command
 * line), so the mode is checked at run time: an unsupported value must never
 * silently fall back to "draft". An omitted or undefined mode means "draft", as
 * ResponseSetOptions allows.
 */
function readMode(options: unknown): ResponseSetMode {
  if (!isRecord(options)) {
    throw new TypeError(
      `validateResponseSet: options must be an object such as { mode: "complete", formQuestionIds: [...] } (found ${describeInput(options)}).`
    );
  }
  // Own fields only: an inherited or Object.prototype value never selects a mode.
  const mode = hasOwn(options, 'mode') ? options.mode : undefined;
  if (mode === undefined) return 'draft';
  if (isSupportedMode(mode)) return mode;
  throw new TypeError(
    `validateResponseSet: unsupported mode (found ${describeInput(mode)}). Use ${quoteList(Object.keys(SUPPORTED_MODES))}, or omit "mode" for "draft". Other values are rejected, never treated as "draft".`
  );
}

/**
 * Reads the session's form. It must be an actual array of question-ID strings:
 * the structure of every entry is checked before any ID is looked up, a string
 * is never split into IDs, and only the checked copy is used afterwards. An
 * empty array is accepted here; requiring at least one question is the form
 * validator's rule.
 */
function readForm(options: ResponseSetOptions, questionsById: ReadonlyMap<string, Question>): Form | undefined {
  const complete = readMode(options) === 'complete';
  // readMode has confirmed that options is an object. Own fields only, as for the mode.
  const record = options as unknown as UnknownRecord;
  const rawIds: unknown = hasOwn(record, 'formQuestionIds') ? record.formQuestionIds : undefined;
  if (rawIds === undefined) {
    if (complete) {
      throw new TypeError('validateResponseSet: mode "complete" requires "formQuestionIds" listing the questions administered in the session.');
    }
    return undefined;
  }
  if (!Array.isArray(rawIds)) {
    throw new TypeError(
      `validateResponseSet: "formQuestionIds" must be an array of question IDs, e.g. ["q1", "q2"] (found ${describeInput(rawIds)}). A string is never split into IDs.`
    );
  }

  const ids: string[] = [];
  for (let i = 0; i < rawIds.length; i += 1) {
    if (!hasOwnIndex(rawIds, i)) {
      throw new TypeError(`validateResponseSet: formQuestionIds[${i}] is an empty array slot. List each question ID once, without gaps.`);
    }
    const id: unknown = rawIds[i];
    if (typeof id !== 'string') {
      throw new TypeError(`validateResponseSet: formQuestionIds[${i}] must be a question ID string (found ${describeInput(id)}).`);
    }
    ids.push(id);
  }

  const idSet = new Set<string>();
  for (const [i, id] of ids.entries()) {
    if (!questionsById.has(id)) {
      throw new TypeError(
        `validateResponseSet: form question ${describeValue(id)} (formQuestionIds[${i}]) is not in the question bank. Validate the form before validating responses.`
      );
    }
    if (idSet.has(id)) {
      throw new TypeError(`validateResponseSet: form question ${describeValue(id)} (formQuestionIds[${i}]) is listed more than once.`);
    }
    idSet.add(id);
  }
  return { complete, ids, idSet };
}

/**
 * Validates the responses of one session against a validated question bank.
 *
 * Checks every response individually, plus rules that need the whole set: one
 * response per question, responses only to known (and, with a form, form)
 * questions, and no two questions from the same enemy group. In "complete"
 * mode every form question must have a response (answered or skipped); in
 * "draft" mode (default) missing responses are expected.
 *
 * Returns fresh copies of the responses, in submission order, only when no
 * issues were found.
 *
 * Invalid options are programming errors and throw a TypeError: options that
 * are not an object, a mode other than "draft" or "complete", or a form that is
 * missing in "complete" mode or lists unknown or repeated questions. Only the
 * options' own "mode" and "formQuestionIds" are read; inherited values and
 * other fields have no effect. A missing or malformed bank throws a TypeError
 * too.
 */
export function validateResponseSet(
  input: unknown,
  bank: QuestionBank,
  options: ResponseSetOptions = {}
): ResponseSetValidationResult {
  const questionsById = new Map<string, Question>(readBankQuestions(bank).map((question) => [question.id, question]));
  const form = readForm(options, questionsById);
  const issues: Issues = new IssueCollector<ResponseValidationCode>();

  if (!Array.isArray(input)) {
    issues.add(
      'INVALID_TYPE',
      'responses',
      `Responses must be an array (found ${describeType(input)}). A session with no answers yet is an empty array.`
    );
    return { ok: false, issues: issues.issues };
  }

  const firstIndexByQuestion = new Map<string, number>();
  const enemyGroupHolder = new Map<string, { questionId: string; index: number }>();
  const responses: QuestionResponse[] = [];

  for (let index = 0; index < input.length; index += 1) {
    const path = `responses[${index}]`;
    if (!hasOwnIndex(input, index)) {
      issues.add('INVALID_TYPE', path, 'Empty array slot: each entry must be a response object. Remove the gap.');
      continue;
    }
    const { questionId, question, response } = validateResponseAt(
      input[index],
      path,
      issues,
      (id) => questionsById.get(id),
      (id, fieldPath) =>
        issues.add(
          'UNKNOWN_QUESTION',
          fieldPath,
          `Question ${describeValue(id)} is not in the question bank. Responses can only answer questions from the bank they are validated against.`
        )
    );
    if (response !== undefined) responses.push(response);
    if (questionId === undefined || question === undefined) continue;

    const first = firstIndexByQuestion.get(questionId);
    if (first !== undefined) {
      issues.add(
        'DUPLICATE_RESPONSE',
        `${path}.questionId`,
        `Question ${describeValue(questionId)} already has a response at responses[${first}]. A submission holds one response per question; replace the earlier response instead of adding another.`
      );
      continue;
    }
    firstIndexByQuestion.set(questionId, index);

    if (form !== undefined && !form.idSet.has(questionId)) {
      issues.add(
        'QUESTION_NOT_IN_FORM',
        `${path}.questionId`,
        `Question ${describeValue(questionId)} is not part of this session's form, so it cannot have a response here.`
      );
    }

    const metadata = question.metadata;
    const group = hasOwn(metadata as unknown as UnknownRecord, 'enemyGroup') ? metadata.enemyGroup : undefined;
    if (group !== undefined) {
      const holder = enemyGroupHolder.get(group);
      if (holder !== undefined) {
        issues.add(
          'ENEMY_GROUP_CONFLICT',
          `${path}.questionId`,
          `Questions ${describeValue(holder.questionId)} (responses[${holder.index}]) and ${describeValue(questionId)} share enemy group ${describeValue(group)} and must not be administered in the same session.`
        );
      } else {
        enemyGroupHolder.set(group, { questionId, index });
      }
    }
  }

  if (form !== undefined && form.complete) {
    form.ids.forEach((id, i) => {
      if (!firstIndexByQuestion.has(id)) {
        issues.add(
          'MISSING_RESPONSE',
          `formQuestionIds[${i}]`,
          `Question ${describeValue(id)} is part of this session's form but has no response. A complete submission needs one response per form question (answered or skipped).`
        );
      }
    });
  }

  if (issues.issues.length > 0) return { ok: false, issues: issues.issues };
  return { ok: true, responses };
}

/** Formats issues as one line each, suitable for terminal output. */
export function formatResponseIssues(issues: readonly ResponseIssue[]): string {
  return issues.map((issue) => `[${issue.code}] ${issue.path}: ${issue.message}`).join('\n');
}
