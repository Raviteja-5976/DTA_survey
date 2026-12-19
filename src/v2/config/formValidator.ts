import type {
  AssessmentForm,
  AssessmentFormCoverageRequest,
  AssessmentFormIssue,
  AssessmentFormIssueCode,
  AssessmentFormRequest,
  AssessmentFormRequestIssue,
  AssessmentFormRequestIssueCode,
  AssessmentFormRequestValidationResult,
  AssessmentFormResult,
  AssessmentFormVerificationIssue,
  AssessmentFormVerificationIssueCode,
  AssessmentFormVerificationResult,
  V2CompatibilityReference,
} from '../contract/formTypes.ts';
import type { Question, QuestionBank } from '../contract/questionTypes.ts';
import type { V2Config } from '../contract/types.ts';
import { assertValidV2Config } from './validator.ts';
import { validateQuestionBank } from './questionBankValidator.ts';
import {
  copyData,
  hasOwn,
  isRecord,
  type UnknownRecord,
} from './validationPrimitives.ts';

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

const REQUEST_FIELDS = [
  'formId',
  'formVersion',
  'questionIds',
  'bankReference',
  'configReference',
  'coverage',
] as const;

const COVERAGE_FIELDS = ['domainIds', 'constructIds', 'facetIds'] as const;
const REFERENCE_FIELDS = ['schemaVersion'] as const;
const FORM_FIELDS = [
  'formId',
  'formVersion',
  'questions',
  'bankReference',
  'configReference',
  'coverage',
] as const;
const FORM_QUESTION_FIELDS = ['questionId', 'questionVersion'] as const;

function hasOwnIndex(array: readonly unknown[], index: number): boolean {
  return Object.prototype.hasOwnProperty.call(array, index);
}

function describeType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function describeValue(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) return String(value);
  return `[${describeType(value)}]`;
}

function formatIssueList(
  prefix: string,
  issues: readonly { code: string; path: string; message: string }[]
): string {
  return issues.map((issue) => `[${issue.code}] ${issue.path}: ${issue.message}`).join('\n');
}

function frozenCopy<T>(value: T): T {
  const copy = copyData(value);
  copy.freeze();
  return copy.value as T;
}

function readStringId(
  record: UnknownRecord,
  key: string,
  path: string,
  issues: Array<AssessmentFormRequestIssue>,
  code: AssessmentFormRequestIssueCode = 'INVALID_ID'
): string | undefined {
  const fieldPath = `${path}.${key}`;
  if (!hasOwn(record, key) || record[key] === undefined) {
    issues.push({
      code: 'INVALID_TYPE',
      path: fieldPath,
      message: `Missing required field "${key}".`,
    });
    return undefined;
  }
  const value = record[key];
  if (typeof value !== 'string' || value.trim() === '' || !ID_PATTERN.test(value)) {
    issues.push({
      code,
      path: fieldPath,
      message: `Field "${key}" must be a valid ID string (found ${describeType(value)}).`,
    });
    return undefined;
  }
  return value;
}

function readReference(
  record: UnknownRecord,
  key: 'bankReference' | 'configReference',
  path: string,
  issues: Array<AssessmentFormRequestIssue>
): V2CompatibilityReference | undefined {
  const fieldPath = `${path}.${key}`;
  if (!hasOwn(record, key) || record[key] === undefined) {
    issues.push({ code: 'INVALID_TYPE', path: fieldPath, message: `Missing required field "${key}".` });
    return undefined;
  }
  const value = record[key];
  if (!isRecord(value)) {
    issues.push({
      code: 'INVALID_TYPE',
      path: fieldPath,
      message: `"${key}" must be an object (found ${describeType(value)}).`,
    });
    return undefined;
  }

  for (const field of Object.keys(value)) {
    if (!(REFERENCE_FIELDS as readonly string[]).includes(field)) {
      issues.push({
        code: 'UNKNOWN_FIELD',
        path: `${fieldPath}.${field}`,
        message: `Field "${field}" is not part of "${key}".`,
      });
    }
  }

  if (!hasOwn(value, 'schemaVersion') || typeof value.schemaVersion !== 'string' || value.schemaVersion.trim() === '') {
    issues.push({
      code: 'INVALID_TYPE',
      path: `${fieldPath}.schemaVersion`,
      message: `"${key}.schemaVersion" must be a non-empty string.`,
    });
    return undefined;
  }
  return { schemaVersion: value.schemaVersion };
}

function readCoverageIdArray(
  record: UnknownRecord,
  key: 'domainIds' | 'constructIds' | 'facetIds',
  path: string,
  issues: Array<AssessmentFormRequestIssue>
): readonly string[] | undefined {
  const fieldPath = `${path}.${key}`;
  if (!hasOwn(record, key)) return undefined;
  const value = record[key];
  if (!Array.isArray(value)) {
    issues.push({
      code: 'INVALID_TYPE',
      path: fieldPath,
      message: `"${key}" must be an array of IDs (found ${describeType(value)}).`,
    });
    return undefined;
  }
  const result: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < value.length; i += 1) {
    if (!hasOwnIndex(value, i)) {
      issues.push({ code: 'SPARSE_ARRAY', path: `${fieldPath}[${i}]`, message: 'Coverage arrays cannot contain empty slots.' });
      continue;
    }
    const id = value[i];
    if (typeof id !== 'string' || id.trim() === '' || !ID_PATTERN.test(id)) {
      issues.push({
        code: 'INVALID_ID',
        path: `${fieldPath}[${i}]`,
        message: `Coverage ID must be a valid ID string (found ${describeType(id)}).`,
      });
      continue;
    }
    if (seen.has(id)) {
      issues.push({
        code: 'DUPLICATE_COVERAGE_ID',
        path: `${fieldPath}[${i}]`,
        message: `Coverage ID ${describeValue(id)} appears more than once.`,
      });
      continue;
    }
    seen.add(id);
    result.push(id);
  }
  return result;
}

export function validateAssessmentFormRequest(input: unknown): AssessmentFormRequestValidationResult {
  const copy = copyData(input);
  const issues: AssessmentFormRequestIssue[] = [];
  const root = copy.value;

  if (!isRecord(root)) {
    return {
      ok: false,
      issues: [{ code: 'INVALID_REQUEST', path: 'request', message: `Form request must be an object (found ${describeType(root)}).` }],
    };
  }

  for (const field of Object.keys(root)) {
    if (!(REQUEST_FIELDS as readonly string[]).includes(field)) {
      issues.push({
        code: 'UNKNOWN_FIELD',
        path: `request.${field}`,
        message: `Field "${field}" is not part of the assessment form request.`,
      });
    }
  }

  const formId = readStringId(root, 'formId', 'request', issues);

  let formVersion: number | undefined;
  if (!hasOwn(root, 'formVersion') || root.formVersion === undefined) {
    issues.push({ code: 'INVALID_TYPE', path: 'request.formVersion', message: 'Missing required field "formVersion".' });
  } else if (!Number.isSafeInteger(root.formVersion) || (root.formVersion as number) < 1) {
    issues.push({
      code: 'INVALID_FORM_VERSION',
      path: 'request.formVersion',
      message: 'Form version must be a positive safe integer.',
    });
  } else {
    formVersion = root.formVersion as number;
  }

  let questionIds: string[] | undefined;
  if (!hasOwn(root, 'questionIds') || root.questionIds === undefined) {
    issues.push({ code: 'INVALID_TYPE', path: 'request.questionIds', message: 'Missing required field "questionIds".' });
  } else if (!Array.isArray(root.questionIds)) {
    issues.push({
      code: 'INVALID_TYPE',
      path: 'request.questionIds',
      message: `Question IDs must be an array (found ${describeType(root.questionIds)}).`,
    });
  } else if (root.questionIds.length === 0) {
    issues.push({ code: 'EMPTY_QUESTION_LIST', path: 'request.questionIds', message: 'A form must contain at least one question.' });
  } else {
    questionIds = [];
    const seen = new Set<string>();
    for (let i = 0; i < root.questionIds.length; i += 1) {
      const path = `request.questionIds[${i}]`;
      if (!hasOwnIndex(root.questionIds, i)) {
        issues.push({ code: 'SPARSE_ARRAY', path, message: 'Question ID arrays cannot contain empty slots.' });
        continue;
      }
      const id = root.questionIds[i];
      if (typeof id !== 'string' || id.trim() === '' || !ID_PATTERN.test(id)) {
        issues.push({ code: 'INVALID_ID', path, message: `Question ID must be a valid ID string (found ${describeType(id)}).` });
        continue;
      }
      if (seen.has(id)) {
        issues.push({ code: 'DUPLICATE_QUESTION_ID', path, message: `Question ID ${describeValue(id)} appears more than once.` });
        continue;
      }
      seen.add(id);
      questionIds.push(id);
    }
  }

  const bankReference = readReference(root, 'bankReference', 'request', issues);
  const configReference = readReference(root, 'configReference', 'request', issues);

  let coverage: AssessmentFormCoverageRequest | undefined;
  if (hasOwn(root, 'coverage') && root.coverage !== undefined) {
    if (!isRecord(root.coverage)) {
      issues.push({ code: 'INVALID_TYPE', path: 'request.coverage', message: 'Coverage must be an object.' });
    } else {
      for (const field of Object.keys(root.coverage)) {
        if (!(COVERAGE_FIELDS as readonly string[]).includes(field)) {
          issues.push({
            code: 'UNKNOWN_FIELD',
            path: `request.coverage.${field}`,
            message: `Field "${field}" is not part of the coverage request.`,
          });
        }
      }
      const domainIds = readCoverageIdArray(root.coverage, 'domainIds', 'request.coverage', issues);
      const constructIds = readCoverageIdArray(root.coverage, 'constructIds', 'request.coverage', issues);
      const facetIds = readCoverageIdArray(root.coverage, 'facetIds', 'request.coverage', issues);
      coverage = {
        ...(domainIds !== undefined ? { domainIds } : {}),
        ...(constructIds !== undefined ? { constructIds } : {}),
        ...(facetIds !== undefined ? { facetIds } : {}),
      };
    }
  }

  if (issues.length > 0) return { ok: false, issues };
  if (formId === undefined || formVersion === undefined || questionIds === undefined ||
      bankReference === undefined || configReference === undefined) {
    return { ok: false, issues: [{ code: 'INVALID_REQUEST', path: 'request', message: 'The form request is incomplete.' }] };
  }

  const normalized: AssessmentFormRequest = {
    formId,
    formVersion,
    questionIds,
    bankReference,
    configReference,
    ...(coverage !== undefined ? { coverage } : {}),
  };
  const result = frozenCopy(normalized);
  return { ok: true, request: result };
}

function bankIssues(
  issues: readonly { code: string; path: string; message: string }[],
  push: (issue: AssessmentFormIssue) => void
): void {
  for (const issue of issues) {
    push({
      code: 'BANK_VALIDATION_FAILED',
      path: `bank.${issue.path}`,
      message: `[${issue.code}] ${issue.path}: ${issue.message}`,
    });
  }
}

function mapCoverage(
  coverage: AssessmentFormCoverageRequest | undefined,
  config: V2Config,
  bank: QuestionBank,
  push: (issue: AssessmentFormIssue) => void,
  formQuestions: readonly Question[]
): void {
  if (coverage === undefined) return;

  const domainIds = new Set(config.domains.map((item) => item.id));
  const constructIds = new Set(config.constructs.map((item) => item.id));
  const facetIds = new Set(config.facets.map((item) => item.id));
  const evidenceChannels = new Map(
    config.evidenceTypes.map((item) => [item.id, item.channel])
  );

  const check = (
    ids: readonly string[] | undefined,
    known: ReadonlySet<string>,
    kind: 'domain' | 'construct' | 'facet',
    unknownCode: 'UNKNOWN_DOMAIN' | 'UNKNOWN_CONSTRUCT' | 'UNKNOWN_FACET',
    missingCode: 'DOMAIN_NOT_COVERED' | 'CONSTRUCT_NOT_COVERED' | 'FACET_NOT_COVERED',
    basePath: string
  ): void => {
    if (ids === undefined) return;
    ids.forEach((targetId, index) => {
      const path = `${basePath}[${index}]`;
      if (!known.has(targetId)) {
        push({
          code: unknownCode,
          path,
          message: `Coverage references unknown ${kind} ${describeValue(targetId)}.`,
        });
        return;
      }

      const hasRatingEvidence = formQuestions.some((question) => {
        if (question.type !== 'rating') return false;
        const channel = evidenceChannels.get(question.evidenceTypeId);
        if (channel !== kind) return false;
        return question.measures.targetId === targetId;
      });

      if (!hasRatingEvidence) {
        push({
          code: missingCode,
          path,
          message: `Requested ${kind} ${describeValue(targetId)} has no eligible rating question with valid ${kind} channel measurement metadata.`,
        });
      }
    });
  };

  check(coverage.domainIds, domainIds, 'domain', 'UNKNOWN_DOMAIN', 'DOMAIN_NOT_COVERED', 'coverage.domainIds');
  check(coverage.constructIds, constructIds, 'construct', 'UNKNOWN_CONSTRUCT', 'CONSTRUCT_NOT_COVERED', 'coverage.constructIds');
  check(coverage.facetIds, facetIds, 'facet', 'UNKNOWN_FACET', 'FACET_NOT_COVERED', 'coverage.facetIds');
}

export function createAssessmentForm(
  request: unknown,
  config: unknown,
  bank: unknown
): AssessmentFormResult {
  const trustedConfig = assertValidV2Config(config);
  const requestResult = validateAssessmentFormRequest(request);
  if (!requestResult.ok) {
    return {
      ok: false,
      issues: requestResult.issues.map((issue) => ({
        code: 'INVALID_REQUEST',
        path: issue.path,
        message: `[${issue.code}] ${issue.path}: ${issue.message}`,
      })),
    };
  }

  const bankResult = validateQuestionBank(bank, trustedConfig);
  if (!bankResult.ok) {
    const issues: AssessmentFormIssue[] = bankResult.issues.map((issue) => ({
      code: 'BANK_VALIDATION_FAILED',
      path: `bank.${issue.path}`,
      message: `[${issue.code}] ${issue.path}: ${issue.message}`,
    }));
    return { ok: false, issues };
  }
  const validatedBank = bankResult.bank;

  const resultIssues: AssessmentFormIssue[] = [];
  if (requestResult.request.bankReference.schemaVersion !== validatedBank.schemaVersion) {
    resultIssues.push({
      code: 'INVALID_BANK_REFERENCE',
      path: 'request.bankReference.schemaVersion',
      message: `Bank compatibility schemaVersion ${describeValue(requestResult.request.bankReference.schemaVersion)} does not match the validated bank ${describeValue(validatedBank.schemaVersion)}. schemaVersion is compatibility metadata, not an immutable content-release identity.`,
    });
  }
  if (requestResult.request.configReference.schemaVersion !== trustedConfig.schemaVersion) {
    resultIssues.push({
      code: 'INVALID_CONFIG_REFERENCE',
      path: 'request.configReference.schemaVersion',
      message: `Configuration compatibility schemaVersion ${describeValue(requestResult.request.configReference.schemaVersion)} does not match the validated configuration ${describeValue(trustedConfig.schemaVersion)}.`,
    });
  }

  const questionsById = new Map(validatedBank.questions.map((question) => [question.id, question]));
  const formQuestions: Question[] = [];
  const firstEnemyGroup = new Map<string, number>();

  requestResult.request.questionIds.forEach((questionId, index) => {
    const question = questionsById.get(questionId);
    if (question === undefined) {
      resultIssues.push({
        code: 'UNKNOWN_QUESTION_ID',
        path: `request.questionIds[${index}]`,
        message: `Question ID ${describeValue(questionId)} is not in the validated bank.`,
      });
      return;
    }
    formQuestions.push(question);

    const enemyGroup = question.metadata.enemyGroup;
    if (enemyGroup !== undefined) {
      const first = firstEnemyGroup.get(enemyGroup);
      if (first !== undefined) {
        resultIssues.push({
          code: 'ENEMY_GROUP_CONFLICT',
          path: `request.questionIds[${index}]`,
          message: `Questions ${describeValue(requestResult.request.questionIds[first])} and ${describeValue(questionId)} share enemy group ${describeValue(enemyGroup)}.`,
        });
      } else {
        firstEnemyGroup.set(enemyGroup, index);
      }
    }
  });

  mapCoverage(
    requestResult.request.coverage,
    trustedConfig,
    validatedBank,
    (issue) => resultIssues.push(issue),
    formQuestions
  );

  if (resultIssues.length > 0) return { ok: false, issues: resultIssues };

  const form: AssessmentForm = {
    formId: requestResult.request.formId,
    formVersion: requestResult.request.formVersion,
    questions: requestResult.request.questionIds.map((questionId) => ({
      questionId,
      questionVersion: questionsById.get(questionId)!.metadata.version,
    })),
    bankReference: { schemaVersion: validatedBank.schemaVersion },
    configReference: { schemaVersion: trustedConfig.schemaVersion },
    ...(requestResult.request.coverage !== undefined
      ? { coverage: frozenCopy(requestResult.request.coverage) }
      : {}),
  };

  return { ok: true, form: frozenCopy(form) };
}

function readVerificationReference(
  record: UnknownRecord,
  key: 'bankReference' | 'configReference',
  path: string,
  issues: AssessmentFormVerificationIssue[]
): V2CompatibilityReference | undefined {
  const fieldPath = `${path}.${key}`;
  if (!hasOwn(record, key) || !isRecord(record[key])) {
    issues.push({
      code: 'INVALID_TYPE',
      path: fieldPath,
      message: `"${key}" must be an object.`,
    });
    return undefined;
  }
  const value = record[key];
  for (const field of Object.keys(value)) {
    if (field !== 'schemaVersion') {
      issues.push({
        code: 'UNKNOWN_FIELD',
        path: `${fieldPath}.${field}`,
        message: `Field "${field}" is not part of "${key}".`,
      });
    }
  }
  if (!hasOwn(value, 'schemaVersion') || typeof value.schemaVersion !== 'string' || value.schemaVersion.trim() === '') {
    issues.push({
      code: 'INVALID_TYPE',
      path: `${fieldPath}.schemaVersion`,
      message: `"${key}.schemaVersion" must be a non-empty string.`,
    });
    return undefined;
  }
  return { schemaVersion: value.schemaVersion };
}

function readVerificationCoverage(
  record: UnknownRecord,
  issues: AssessmentFormVerificationIssue[]
): AssessmentFormCoverageRequest | undefined {
  if (!hasOwn(record, 'coverage') || record.coverage === undefined) return undefined;
  if (!isRecord(record.coverage)) {
    issues.push({ code: 'INVALID_TYPE', path: 'form.coverage', message: 'Coverage must be an object.' });
    return undefined;
  }
  const coverage = record.coverage;
  for (const field of Object.keys(coverage)) {
    if (!(COVERAGE_FIELDS as readonly string[]).includes(field)) {
      issues.push({
        code: 'UNKNOWN_FIELD',
        path: `form.coverage.${field}`,
        message: `Field "${field}" is not part of the coverage request.`,
      });
    }
  }

  const readIds = (
    key: 'domainIds' | 'constructIds' | 'facetIds'
  ): readonly string[] | undefined => {
    if (!hasOwn(coverage, key)) return undefined;
    const value = coverage[key];
    const fieldPath = `form.coverage.${key}`;
    if (!Array.isArray(value)) {
      issues.push({ code: 'INVALID_TYPE', path: fieldPath, message: `"${key}" must be an array.` });
      return undefined;
    }
    const ids: string[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < value.length; i += 1) {
      if (!hasOwnIndex(value, i)) {
        issues.push({ code: 'SPARSE_ARRAY', path: `${fieldPath}[${i}]`, message: 'Coverage arrays cannot contain empty slots.' });
        continue;
      }
      const id = value[i];
      if (typeof id !== 'string' || id.trim() === '' || !ID_PATTERN.test(id)) {
        issues.push({ code: 'INVALID_TYPE', path: `${fieldPath}[${i}]`, message: 'Coverage ID must be a valid ID string.' });
        continue;
      }
      if (seen.has(id)) {
        issues.push({ code: 'DUPLICATE_COVERAGE_ID', path: `${fieldPath}[${i}]`, message: `Coverage ID ${describeValue(id)} appears more than once.` });
        continue;
      }
      seen.add(id);
      ids.push(id);
    }
    return ids;
  };

  const domainIds = readIds('domainIds');
  const constructIds = readIds('constructIds');
  const facetIds = readIds('facetIds');
  return {
    ...(domainIds !== undefined ? { domainIds } : {}),
    ...(constructIds !== undefined ? { constructIds } : {}),
    ...(facetIds !== undefined ? { facetIds } : {}),
  };
}

function mapVerificationCoverage(
  coverage: AssessmentFormCoverageRequest | undefined,
  config: V2Config,
  questions: readonly Question[],
  issues: AssessmentFormVerificationIssue[]
): void {
  if (coverage === undefined) return;
  const domainIds = new Set(config.domains.map((item) => item.id));
  const constructIds = new Set(config.constructs.map((item) => item.id));
  const facetIds = new Set(config.facets.map((item) => item.id));
  const channels = new Map(config.evidenceTypes.map((item) => [item.id, item.channel]));

  const check = (
    ids: readonly string[] | undefined,
    known: ReadonlySet<string>,
    kind: 'domain' | 'construct' | 'facet',
    unknownCode: 'UNKNOWN_DOMAIN' | 'UNKNOWN_CONSTRUCT' | 'UNKNOWN_FACET',
    missingCode: 'DOMAIN_NOT_COVERED' | 'CONSTRUCT_NOT_COVERED' | 'FACET_NOT_COVERED',
    basePath: string
  ): void => {
    if (ids === undefined) return;
    ids.forEach((targetId, index) => {
      const path = `${basePath}[${index}]`;
      if (!known.has(targetId)) {
        issues.push({ code: unknownCode, path, message: `Coverage references unknown ${kind} ${describeValue(targetId)}.` });
        return;
      }
      const hasRating = questions.some((question) => {
        if (question.type !== 'rating') return false;
        if (channels.get(question.evidenceTypeId) !== kind) return false;
        return question.measures.targetId === targetId;
      });
      if (!hasRating) {
        issues.push({
          code: missingCode,
          path,
          message: `Requested ${kind} ${describeValue(targetId)} has no eligible rating question with valid ${kind} channel measurement metadata.`,
        });
      }
    });
  };

  check(coverage.domainIds, domainIds, 'domain', 'UNKNOWN_DOMAIN', 'DOMAIN_NOT_COVERED', 'form.coverage.domainIds');
  check(coverage.constructIds, constructIds, 'construct', 'UNKNOWN_CONSTRUCT', 'CONSTRUCT_NOT_COVERED', 'form.coverage.constructIds');
  check(coverage.facetIds, facetIds, 'facet', 'UNKNOWN_FACET', 'FACET_NOT_COVERED', 'form.coverage.facetIds');
}

export function verifyAssessmentForm(
  form: unknown,
  config: unknown,
  bank: unknown
): AssessmentFormVerificationResult {
  const trustedConfig = assertValidV2Config(config);
  const bankResult = validateQuestionBank(bank, trustedConfig);
  if (!bankResult.ok) {
    return {
      ok: false,
      issues: bankResult.issues.map((issue) => ({
        code: 'BANK_VALIDATION_FAILED',
        path: `bank.${issue.path}`,
        message: `[${issue.code}] ${issue.path}: ${issue.message}`,
      })),
    };
  }
  const validatedBank = bankResult.bank;
  const copy = copyData(form);
  const root = copy.value;
  const issues: AssessmentFormVerificationIssue[] = [];

  if (!isRecord(root)) {
    return { ok: false, issues: [{ code: 'INVALID_FORM', path: 'form', message: 'Form must be an object.' }] };
  }

  for (const field of Object.keys(root)) {
    if (!(FORM_FIELDS as readonly string[]).includes(field)) {
      issues.push({ code: 'UNKNOWN_FIELD', path: `form.${field}`, message: `Field "${field}" is not part of the assessment form.` });
    }
  }

  let formId: string | undefined;
  if (!hasOwn(root, 'formId') || typeof root.formId !== 'string' || root.formId.trim() === '' || !ID_PATTERN.test(root.formId)) {
    issues.push({ code: 'INVALID_ID', path: 'form.formId', message: 'Form ID must be a valid ID string.' });
  } else {
    formId = root.formId;
  }

  let formVersion: number | undefined;
  if (!hasOwn(root, 'formVersion') || !Number.isSafeInteger(root.formVersion) || (root.formVersion as number) < 1) {
    issues.push({ code: 'INVALID_FORM_VERSION', path: 'form.formVersion', message: 'Form version must be a positive safe integer.' });
  } else {
    formVersion = root.formVersion as number;
  }

  const bankReference = readVerificationReference(root, 'bankReference', 'form', issues);
  const configReference = readVerificationReference(root, 'configReference', 'form', issues);

  if (bankReference !== undefined && bankReference.schemaVersion !== validatedBank.schemaVersion) {
    issues.push({
      code: 'INVALID_BANK_REFERENCE',
      path: 'form.bankReference.schemaVersion',
      message: `Bank compatibility schemaVersion does not match the validated bank. schemaVersion is not an immutable content-release identity.`,
    });
  }
  if (configReference !== undefined && configReference.schemaVersion !== trustedConfig.schemaVersion) {
    issues.push({
      code: 'INVALID_CONFIG_REFERENCE',
      path: 'form.configReference.schemaVersion',
      message: 'Configuration compatibility schemaVersion does not match the validated configuration.',
    });
  }

  let questionRefs:
    | readonly { questionId: string; questionVersion: number }[]
    | undefined;
  let verificationCoverage = readVerificationCoverage(root, issues);
  const formQuestions: Question[] = [];
  if (!hasOwn(root, 'questions') || !Array.isArray(root.questions)) {
    issues.push({ code: 'INVALID_TYPE', path: 'form.questions', message: 'Questions must be an array.' });
  } else if (root.questions.length === 0) {
    issues.push({ code: 'EMPTY_QUESTION_LIST', path: 'form.questions', message: 'A form must contain at least one question.' });
  } else {
    const refs: { questionId: string; questionVersion: number }[] = [];
    const seen = new Set<string>();
    const firstEnemyGroup = new Map<string, string>();
    const questionsById = new Map(validatedBank.questions.map((question) => [question.id, question]));

    for (let i = 0; i < root.questions.length; i += 1) {
      const path = `form.questions[${i}]`;
      if (!hasOwnIndex(root.questions, i)) {
        issues.push({ code: 'SPARSE_ARRAY', path, message: 'Questions array cannot contain empty slots.' });
        continue;
      }
      const ref = root.questions[i];
      if (!isRecord(ref)) {
        issues.push({ code: 'INVALID_TYPE', path, message: 'Question reference must be an object.' });
        continue;
      }
      for (const field of Object.keys(ref)) {
        if (!(FORM_QUESTION_FIELDS as readonly string[]).includes(field)) {
          issues.push({ code: 'UNKNOWN_FIELD', path: `${path}.${field}`, message: `Field "${field}" is not part of a form question reference.` });
        }
      }
      if (!hasOwn(ref, 'questionId') || typeof ref.questionId !== 'string' ||
          ref.questionId.trim() === '' || !ID_PATTERN.test(ref.questionId)) {
        issues.push({ code: 'INVALID_ID', path: `${path}.questionId`, message: 'Question ID must be a valid ID string.' });
        continue;
      }
      const questionId = ref.questionId;
      if (!hasOwn(ref, 'questionVersion') || !Number.isSafeInteger(ref.questionVersion) ||
          (ref.questionVersion as number) < 1) {
        issues.push({ code: 'INVALID_TYPE', path: `${path}.questionVersion`, message: 'Question version must be a positive safe integer.' });
      }
      if (seen.has(questionId)) {
        issues.push({ code: 'DUPLICATE_QUESTION_ID', path: `${path}.questionId`, message: `Question ID ${describeValue(questionId)} appears more than once.` });
        continue;
      }
      seen.add(questionId);
      const question = questionsById.get(questionId);
      if (question === undefined) {
        issues.push({ code: 'UNKNOWN_QUESTION_ID', path: `${path}.questionId`, message: `Question ID ${describeValue(questionId)} is not in the validated bank.` });
        continue;
      }
      formQuestions.push(question);
      if (typeof ref.questionVersion === 'number' &&
          ref.questionVersion !== question.metadata.version) {
        issues.push({
          code: 'QUESTION_VERSION_MISMATCH',
          path: `${path}.questionVersion`,
          message: `Recorded question version ${ref.questionVersion} does not match validated bank version ${question.metadata.version}.`,
        });
      }
      refs.push({ questionId, questionVersion: question.metadata.version });

      const enemyGroup = question.metadata.enemyGroup;
      if (enemyGroup !== undefined) {
        const first = firstEnemyGroup.get(enemyGroup);
        if (first !== undefined) {
          issues.push({
            code: 'ENEMY_GROUP_CONFLICT',
            path,
            message: `Questions ${describeValue(first)} and ${describeValue(questionId)} share enemy group ${describeValue(enemyGroup)}.`,
          });
        } else {
          firstEnemyGroup.set(enemyGroup, questionId);
        }
      }
    }
    questionRefs = refs;
  }
  mapVerificationCoverage(verificationCoverage, trustedConfig, formQuestions, issues);

  if (issues.length > 0) return { ok: false, issues };
  if (formId === undefined || formVersion === undefined || questionRefs === undefined ||
      bankReference === undefined || configReference === undefined) {
    return { ok: false, issues: [{ code: 'INVALID_FORM', path: 'form', message: 'Form is incomplete.' }] };
  }

  const normalized: AssessmentForm = {
    formId,
    formVersion,
    questions: questionRefs,
    bankReference,
    configReference,
    ...(verificationCoverage !== undefined ? { coverage: verificationCoverage } : {}),
  };
  return { ok: true, form: frozenCopy(normalized) };
}
