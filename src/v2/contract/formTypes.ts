/**
 * DevTrack V2 — fixed assessment form contract (Task 5A).
 *
 * Forms contain only caller-supplied question IDs and resolved question
 * versions. They do not contain scores, ranking, selection weights or results.
 */

export interface V2CompatibilityReference {
  readonly schemaVersion: string;
}

export interface AssessmentFormCoverageRequest {
  readonly domainIds?: readonly string[];
  readonly constructIds?: readonly string[];
  readonly facetIds?: readonly string[];
}

export interface AssessmentFormRequest {
  readonly formId: string;
  readonly formVersion: number;
  readonly questionIds: readonly string[];
  readonly bankReference: V2CompatibilityReference;
  readonly configReference: V2CompatibilityReference;
  readonly coverage?: AssessmentFormCoverageRequest;
}

export interface AssessmentFormQuestionRef {
  readonly questionId: string;
  readonly questionVersion: number;
}

export interface AssessmentForm {
  readonly formId: string;
  readonly formVersion: number;
  readonly questions: readonly AssessmentFormQuestionRef[];
  readonly bankReference: V2CompatibilityReference;
  readonly configReference: V2CompatibilityReference;
  readonly coverage?: AssessmentFormCoverageRequest;
}

export type AssessmentFormRequestIssueCode =
  | 'INVALID_REQUEST'
  | 'UNKNOWN_FIELD'
  | 'INVALID_TYPE'
  | 'INVALID_ID'
  | 'INVALID_FORM_VERSION'
  | 'EMPTY_QUESTION_LIST'
  | 'SPARSE_ARRAY'
  | 'DUPLICATE_QUESTION_ID'
  | 'DUPLICATE_COVERAGE_ID';

export interface AssessmentFormRequestIssue {
  readonly code: AssessmentFormRequestIssueCode;
  readonly path: string;
  readonly message: string;
}

export type AssessmentFormRequestValidationResult =
  | { readonly ok: true; readonly request: AssessmentFormRequest }
  | { readonly ok: false; readonly issues: readonly AssessmentFormRequestIssue[] };

export type AssessmentFormIssueCode =
  | 'INVALID_REQUEST'
  | 'UNKNOWN_QUESTION_ID'
  | 'ENEMY_GROUP_CONFLICT'
  | 'INVALID_BANK_REFERENCE'
  | 'INVALID_CONFIG_REFERENCE'
  | 'BANK_VALIDATION_FAILED'
  | 'UNKNOWN_DOMAIN'
  | 'UNKNOWN_CONSTRUCT'
  | 'UNKNOWN_FACET'
  | 'DOMAIN_NOT_COVERED'
  | 'CONSTRUCT_NOT_COVERED'
  | 'FACET_NOT_COVERED';

export interface AssessmentFormIssue {
  readonly code: AssessmentFormIssueCode;
  readonly path: string;
  readonly message: string;
}

export type AssessmentFormResult =
  | { readonly ok: true; readonly form: AssessmentForm }
  | { readonly ok: false; readonly issues: readonly AssessmentFormIssue[] };

export type AssessmentFormVerificationIssueCode =
  | 'INVALID_FORM'
  | 'UNKNOWN_FIELD'
  | 'INVALID_TYPE'
  | 'INVALID_ID'
  | 'INVALID_FORM_VERSION'
  | 'EMPTY_QUESTION_LIST'
  | 'SPARSE_ARRAY'
  | 'DUPLICATE_QUESTION_ID'
  | 'DUPLICATE_COVERAGE_ID'
  | 'BANK_VALIDATION_FAILED'
  | 'INVALID_BANK_REFERENCE'
  | 'INVALID_CONFIG_REFERENCE'
  | 'UNKNOWN_QUESTION_ID'
  | 'QUESTION_VERSION_MISMATCH'
  | 'ENEMY_GROUP_CONFLICT'
  | 'UNKNOWN_DOMAIN'
  | 'UNKNOWN_CONSTRUCT'
  | 'UNKNOWN_FACET'
  | 'DOMAIN_NOT_COVERED'
  | 'CONSTRUCT_NOT_COVERED'
  | 'FACET_NOT_COVERED';

export interface AssessmentFormVerificationIssue {
  readonly code: AssessmentFormVerificationIssueCode;
  readonly path: string;
  readonly message: string;
}

export type AssessmentFormVerificationResult =
  | { readonly ok: true; readonly form: AssessmentForm }
  | { readonly ok: false; readonly issues: readonly AssessmentFormVerificationIssue[] };
