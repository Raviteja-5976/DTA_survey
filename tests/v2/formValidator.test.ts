import { describe, expect, it } from 'vitest';
import {
  createAssessmentForm,
  validateAssessmentFormRequest,
  verifyAssessmentForm,
} from '../../src/v2/config/formValidator.ts';
import { assertValidV2Config } from '../../src/v2/config/validator.ts';
import { validateQuestionBank } from '../../src/v2/config/questionBankValidator.ts';
import type { AssessmentForm } from '../../src/v2/contract/formTypes.ts';
import { createSyntheticConfig } from './fixtures/syntheticConfig.ts';
import { createSyntheticQuestionBank, Q } from './fixtures/syntheticQuestionBank.ts';

type Mutable = Record<string, any>;

function validConfig() {
  return assertValidV2Config(createSyntheticConfig());
}

function validBank() {
  const result = validateQuestionBank(createSyntheticQuestionBank(), validConfig());
  if (!result.ok) throw new Error('Synthetic question bank is invalid.');
  return result.bank;
}

function validRequest(changes: Mutable = {}) {
  return {
    formId: 'form_synthetic',
    formVersion: 1,
    questionIds: ['q_rating_domain', 'q_rating_construct_low', 'q_rating_facet'],
    bankReference: { schemaVersion: 'test-0' },
    configReference: { schemaVersion: 'test-0' },
    ...changes,
  };
}

function issueList(result: { ok: boolean; issues: readonly { code: string; path: string }[] }): string[] {
  return result.issues.map((issue) => `${issue.code} ${issue.path}`);
}

describe('V2 Task 5A — request validation', () => {
  it('accepts a valid request and returns a normalized deep-frozen request', () => {
    const caller = validRequest();
    const before = JSON.stringify(caller);
    const result = validateAssessmentFormRequest(caller);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request).not.toBe(caller);
    expect(result.request.questionIds).toEqual(caller.questionIds);
    expect(JSON.stringify(caller)).toBe(before);
    expect(() => { (result.request as Mutable).formId = 'changed'; }).toThrow(TypeError);
  });

  it('accepts a JSON clone', () => {
    const clone = JSON.parse(JSON.stringify(validRequest()));
    expect(validateAssessmentFormRequest(clone).ok).toBe(true);
  });

  it.each([
    ['empty list', (r: Mutable) => { r.questionIds = []; }, 'EMPTY_QUESTION_LIST request.questionIds'],
    ['duplicate IDs', (r: Mutable) => { r.questionIds = ['q_a', 'q_a']; }, 'DUPLICATE_QUESTION_ID request.questionIds[1]'],
    ['sparse list', (r: Mutable) => { r.questionIds = new Array(1); }, 'SPARSE_ARRAY request.questionIds[0]'],
    ['unknown field', (r: Mutable) => { r.extra = true; }, 'UNKNOWN_FIELD request.extra'],
    ['invalid form ID', (r: Mutable) => { r.formId = 'bad id'; }, 'INVALID_ID request.formId'],
    ['invalid form version', (r: Mutable) => { r.formVersion = 0; }, 'INVALID_FORM_VERSION request.formVersion'],
  ])('rejects %s', (_label, mutate, expected) => {
    const request = validRequest() as Mutable;
    mutate(request);
    const result = validateAssessmentFormRequest(request);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(issueList(result)).toContain(expected);
  });

  it('rejects inherited required fields', () => {
    const input = Object.create(validRequest());
    delete (input as Mutable).formId;
    expect(validateAssessmentFormRequest(input).ok).toBe(false);
  });

  it('rejects malformed and duplicate coverage arrays', () => {
    const request = validRequest({
      coverage: { domainIds: ['dom_alpha', 'dom_alpha'], constructIds: ['con_one'], facetIds: ['fac_x'] },
    });
    const result = validateAssessmentFormRequest(request);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(issueList(result)).toContain('DUPLICATE_COVERAGE_ID request.coverage.domainIds[1]');
  });
});

describe('V2 Task 5A — fixed form construction', () => {
  it('creates a valid single-question form', () => {
    const request = validRequest({ questionIds: ['q_rating_domain'] });
    const result = createAssessmentForm(request, validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.form.questions).toEqual([{ questionId: 'q_rating_domain', questionVersion: 1 }]);
  });

  it('preserves caller order and records actual versions', () => {
    const request = validRequest({ questionIds: ['q_rating_facet', 'q_rating_domain'] });
    const result = createAssessmentForm(request, validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.form.questions.map((q) => q.questionId)).toEqual(['q_rating_facet', 'q_rating_domain']);
    expect(result.form.questions.map((q) => q.questionVersion)).toEqual([1, 1]);
  });

  it('does not mutate caller inputs and deep-freezes the form', () => {
    const request = validRequest() as Mutable;
    const config = createSyntheticConfig() as Mutable;
    const bank = createSyntheticQuestionBank() as Mutable;
    const before = JSON.stringify([request, config, bank]);
    const result = createAssessmentForm(request, config, bank);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(JSON.stringify([request, config, bank])).toBe(before);
    expect(() => { (result.form as Mutable).formId = 'changed'; }).toThrow(TypeError);
    expect(() => { (result.form.questions as unknown as Mutable[])[0]!.questionId = 'changed'; }).toThrow(TypeError);
  });

  it('rejects unknown, duplicate and enemy-group-conflicting questions', () => {
    const unknown = createAssessmentForm(validRequest({ questionIds: ['q_missing'] }), validConfig(), createSyntheticQuestionBank());
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(issueList(unknown)).toContain('UNKNOWN_QUESTION_ID request.questionIds[0]');

    const duplicate = validateAssessmentFormRequest(validRequest({ questionIds: ['q_rating_domain', 'q_rating_domain'] }));
    expect(duplicate.ok).toBe(false);
  });

  it('rejects enemy-group conflicts', () => {
    const bank = createSyntheticQuestionBank() as Mutable;
    bank.questions[Q.ratingDomain].metadata.enemyGroup = 'grp_test';
    bank.questions[Q.ratingFacet].metadata.enemyGroup = 'grp_test';
    const request = validRequest({ questionIds: ['q_rating_domain', 'q_rating_facet'] });
    const result = createAssessmentForm(request, validConfig(), bank);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(issueList(result).some((item) => item.startsWith('ENEMY_GROUP_CONFLICT'))).toBe(true);
  });

  it('validates bank compatibility and rejects mismatches', () => {
    const request = validRequest({ bankReference: { schemaVersion: 'wrong-bank' } });
    const result = createAssessmentForm(request, validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(false);
    if (!result.ok) expect(issueList(result)).toContain('INVALID_BANK_REFERENCE request.bankReference.schemaVersion');
  });

  it('validates configuration compatibility and rejects mismatches', () => {
    const request = validRequest({ configReference: { schemaVersion: 'wrong-config' } });
    const result = createAssessmentForm(request, validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(false);
    if (!result.ok) expect(issueList(result)).toContain('INVALID_CONFIG_REFERENCE request.configReference.schemaVersion');
  });

  it('maps Task 2 bank failures without silently accepting malformed banks', () => {
    const result = createAssessmentForm(validRequest(), validConfig(), { schemaVersion: 'test-0', questions: [] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(issueList(result).some((item) => item.startsWith('BANK_VALIDATION_FAILED'))).toBe(true);
  });

  it('throws TypeError for invalid trusted configuration', () => {
    expect(() => createAssessmentForm(validRequest(), { domains: [] }, createSyntheticQuestionBank())).toThrow(TypeError);
  });
});

describe('V2 Task 5A — career-fit rating coverage', () => {
  it('accepts valid domain, construct and facet rating coverage', () => {
    const request = validRequest({
      coverage: {
        domainIds: ['dom_alpha'],
        constructIds: ['con_one'],
        facetIds: ['fac_x'],
      },
    });
    expect(createAssessmentForm(request, validConfig(), createSyntheticQuestionBank()).ok).toBe(true);
  });

  it('rejects unknown and missing domain rating coverage', () => {
    const unknown = createAssessmentForm(validRequest({
      questionIds: ['q_rating_domain'],
      coverage: { domainIds: ['dom_missing'] },
    }), validConfig(), createSyntheticQuestionBank());
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(issueList(unknown)).toContain('UNKNOWN_DOMAIN coverage.domainIds[0]');

    const missing = createAssessmentForm(validRequest({
      questionIds: ['q_single_domain'],
      coverage: { domainIds: ['dom_alpha'] },
    }), validConfig(), createSyntheticQuestionBank());
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(issueList(missing)).toContain('DOMAIN_NOT_COVERED coverage.domainIds[0]');
  });

  it('does not count scenario, single-select or multi-select targets as rating coverage', () => {
    for (const questionId of ['q_scenario_construct', 'q_single_domain', 'q_multi_domain']) {
      const result = createAssessmentForm(validRequest({
        questionIds: [questionId],
        coverage: questionId === 'q_scenario_construct'
          ? { constructIds: ['con_one'] }
          : { domainIds: ['dom_alpha'] },
      }), validConfig(), createSyntheticQuestionBank());
      expect(result.ok).toBe(false);
    }
  });

  it('does not count learning or experience as career-fit coverage', () => {
    const learning = createAssessmentForm(validRequest({
      questionIds: ['q_learning_rating'],
      coverage: { constructIds: ['con_learning'] },
    }), validConfig(), createSyntheticQuestionBank());
    expect(learning.ok).toBe(false);
    if (!learning.ok) expect(issueList(learning).some((item) => item.startsWith('CONSTRUCT_NOT_COVERED'))).toBe(true);

    const experience = createAssessmentForm(validRequest({
      questionIds: ['q_experience'],
      coverage: { domainIds: ['dom_alpha'] },
    }), validConfig(), createSyntheticQuestionBank());
    expect(experience.ok).toBe(false);
    if (!experience.ok) expect(issueList(experience)).toContain('DOMAIN_NOT_COVERED coverage.domainIds[0]');
  });

  it('does not invent status or approval eligibility', () => {
    const bank = createSyntheticQuestionBank() as Mutable;
    bank.questions[0].metadata.status = 'draft';
    bank.questions[0].metadata.reviews = [];
    const result = createAssessmentForm(validRequest({
      questionIds: ['q_rating_domain'],
      coverage: { domainIds: ['dom_alpha'] },
    }), validConfig(), bank);
    expect(result.ok).toBe(true);
  });

  it('does not alter not-tried-yet experience semantics', () => {
    const result = createAssessmentForm(validRequest({ questionIds: ['q_experience'] }), validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(true);
  });
});

describe('V2 Task 5A — existing form verification', () => {
  it('verifies a created form against a valid current bank and config', () => {
    const created = createAssessmentForm(validRequest(), validConfig(), createSyntheticQuestionBank());
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const result = verifyAssessmentForm(created.form, validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(true);
  });

  it('rejects malformed form structure, duplicate IDs and unknown fields', () => {
    const created = createAssessmentForm(validRequest(), validConfig(), createSyntheticQuestionBank());
    if (!created.ok) throw new Error('Fixture form is invalid.');
    const malformed = { ...created.form, extra: true } as unknown as Mutable;
    malformed.questions = [malformed.questions[0], malformed.questions[0]];
    const result = verifyAssessmentForm(malformed, validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(issueList(result)).toContain('UNKNOWN_FIELD form.extra');
      expect(issueList(result)).toContain('DUPLICATE_QUESTION_ID form.questions[1].questionId');
    }
  });

  it('rejects sparse and malformed coverage arrays', () => {
    const created = createAssessmentForm(validRequest({
      coverage: { domainIds: ['dom_alpha'] },
    }), validConfig(), createSyntheticQuestionBank());
    if (!created.ok) throw new Error('Fixture form is invalid.');
    const malformed = JSON.parse(JSON.stringify(created.form)) as Mutable;
    malformed.coverage.domainIds = new Array(1);
    const result = verifyAssessmentForm(malformed, validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(false);
  });

  it('reports unknown and missing coverage during verification', () => {
    const created = createAssessmentForm(validRequest(), validConfig(), createSyntheticQuestionBank());
    if (!created.ok) throw new Error('Fixture form is invalid.');
    const malformed = JSON.parse(JSON.stringify(created.form)) as Mutable;
    malformed.coverage = { domainIds: ['dom_missing'] };
    const unknown = verifyAssessmentForm(malformed, validConfig(), createSyntheticQuestionBank());
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(issueList(unknown)).toContain('UNKNOWN_DOMAIN form.coverage.domainIds[0]');

    malformed.coverage = { domainIds: ['dom_beta'] };
    const missing = verifyAssessmentForm(malformed, validConfig(), createSyntheticQuestionBank());
    expect(missing.ok).toBe(false);
  });

  it('rejects recorded question-version mismatch without mutating or replacing questions', () => {
    const created = createAssessmentForm(validRequest(), validConfig(), createSyntheticQuestionBank());
    if (!created.ok) throw new Error('Fixture form is invalid.');
    const before = JSON.stringify(created.form);
    const changed = JSON.parse(JSON.stringify(created.form)) as Mutable;
    changed.questions[0].questionVersion = 999;
    const result = verifyAssessmentForm(changed, validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(false);
    if (!result.ok) expect(issueList(result).some((item) => item.startsWith('QUESTION_VERSION_MISMATCH'))).toBe(true);
    expect(JSON.stringify(changed)).not.toBe(before);
  });

  it('rejects unknown question IDs and reference mismatch', () => {
    const created = createAssessmentForm(validRequest(), validConfig(), createSyntheticQuestionBank());
    if (!created.ok) throw new Error('Fixture form is invalid.');
    const changed = JSON.parse(JSON.stringify(created.form)) as Mutable;
    changed.questions[0].questionId = 'q_missing';
    changed.bankReference.schemaVersion = 'wrong';
    const result = verifyAssessmentForm(changed, validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(issueList(result)).toContain('UNKNOWN_QUESTION_ID form.questions[0].questionId');
      expect(issueList(result)).toContain('INVALID_BANK_REFERENCE form.bankReference.schemaVersion');
    }
  });

  it('does not mutate or replace a verified form', () => {
    const created = createAssessmentForm(validRequest(), validConfig(), createSyntheticQuestionBank());
    if (!created.ok) throw new Error('Fixture form is invalid.');
    const before = JSON.stringify(created.form);
    const result = verifyAssessmentForm(created.form, validConfig(), createSyntheticQuestionBank());
    expect(result.ok).toBe(true);
    expect(JSON.stringify(created.form)).toBe(before);
  });
});
