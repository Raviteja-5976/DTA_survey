/**
 * Task 5B — fixed-form administration and session workflow.
 */
import { describe, expect, it } from 'vitest';
import { createAssessmentForm } from '../../src/v2/config/formValidator.ts';
import { createCareerConfig } from '../../src/v2/content/careerConfig.ts';
import { createSampleQuestionBank } from '../../src/v2/content/sampleQuestionBank.ts';
import type { MultiSelectQuestion, Question } from '../../src/v2/contract/questionTypes.ts';
import type { AssessmentSession } from '../../src/v2/contract/sessionTypes.ts';
import {
  abandonSession,
  completeSession,
  getFormQuestion,
  getProgress,
  loadAdministration,
  recordResponse,
  restoreSession,
  skipQuestion,
  startSession,
} from '../../src/v2/session/administration.ts';
import { toggleMultiSelectOption } from '../../src/v2/session/multiSelect.ts';
import { createSyntheticConfig } from './fixtures/syntheticConfig.ts';
import { createSyntheticQuestionBank } from './fixtures/syntheticQuestionBank.ts';
import { answerFor, completedSession, sampleContext, sampleForm } from './fixtures/sampleAdministration.ts';

type Mutable = Record<string, any>;
const json = <T>(value: T): Mutable => JSON.parse(JSON.stringify(value)) as Mutable;

function ok<T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> {
  if (!result.ok) throw new Error(`Expected ok, got ${JSON.stringify(result)}`);
  return result as Extract<T, { ok: true }>;
}
function codes(result: { ok: boolean; issues?: ReadonlyArray<{ code: string }> }): string[] {
  return result.ok ? [] : (result.issues ?? []).map((issue) => issue.code);
}

const context = sampleContext('short');
const first = context.questions[0]!;
const second = context.questions[1]!;

describe('loadAdministration', () => {
  it('validates config, bank and form and resolves questions in form order', () => {
    const form = sampleForm('short');
    expect(context.questions.map((q) => q.id)).toEqual(form.questions.map((q) => q.questionId));
    expect(context.questions.length).toBe(34);
    expect(sampleContext('full').questions.length).toBe(72);
    expect(context.policy).toEqual({ allowSkip: true });
  });

  it('returns a deeply frozen context', () => {
    expect(Object.isFrozen(context)).toBe(true);
    expect(() => { (context.questions as Question[]).push(first); }).toThrow(TypeError);
    expect(() => { (context.config.careers[0] as Mutable).name = 'x'; }).toThrow(TypeError);
  });

  it('reports an invalid configuration, bank, form or policy without throwing', () => {
    const form = sampleForm('short');
    const badConfig = createCareerConfig();
    (badConfig.careers as Mutable[])[0]!.constructTiers = { learning_willingness: 'P' };
    expect(codes(loadAdministration(badConfig, createSampleQuestionBank(), form))).toContain('INVALID_CONFIG');

    const badBank = createSampleQuestionBank();
    (badBank.questions as Mutable[])[0]!.measures = { targetId: 'nowhere', pole: 'high' };
    expect(codes(loadAdministration(createCareerConfig(), badBank, form))).toContain('INVALID_BANK');

    const badForm = json(form);
    badForm.questions[0].questionVersion = 2;
    const formResult = loadAdministration(createCareerConfig(), createSampleQuestionBank(), badForm);
    expect(codes(formResult)).toEqual(['INVALID_FORM']);
    expect(formResult.ok ? '' : formResult.issues[0]!.message).toContain('QUESTION_VERSION_MISMATCH');

    const unknownQuestion = json(form);
    unknownQuestion.questions[0].questionId = 'not_in_bank';
    expect(codes(loadAdministration(createCareerConfig(), createSampleQuestionBank(), unknownQuestion))).toContain('INVALID_FORM');

    for (const policy of [{ allowSkip: 'yes' }, { allowSkip: true, extra: 1 }, null]) {
      expect(codes(loadAdministration(createCareerConfig(), createSampleQuestionBank(), form, policy as never))).toEqual(['INVALID_POLICY']);
    }
  });

  it('rejects a form that would administer two questions from one enemy group', () => {
    const bank = createSyntheticQuestionBank();
    const questions = bank.questions as Mutable[];
    questions[0]!.metadata.enemyGroup = 'same';
    questions[3]!.metadata.enemyGroup = 'same';
    const form = {
      formId: 'enemy', formVersion: 1,
      questions: [{ questionId: questions[0]!.id, questionVersion: 1 }, { questionId: questions[3]!.id, questionVersion: 1 }],
      bankReference: { schemaVersion: 'test-0' }, configReference: { schemaVersion: 'test-0' },
    };
    const result = loadAdministration(createSyntheticConfig(), bank, form);
    expect(codes(result)).toEqual(['INVALID_FORM']);
    expect(result.ok ? '' : result.issues[0]!.message).toContain('ENEMY_GROUP_CONFLICT');
  });
});

describe('startSession', () => {
  it('starts an empty in-progress session tied to the form, bank and configuration', () => {
    const session = startSession(context, 'sess_one');
    expect(session).toEqual({
      sessionId: 'sess_one', formId: 'sample-short', formVersion: 1,
      bankReference: { schemaVersion: 'v2-sample-bank-0.1' }, configReference: { schemaVersion: 'v2-config-provisional-0.1' },
      state: 'in_progress', responses: [],
    });
    expect(Object.isFrozen(session.responses)).toBe(true);
  });

  it('generates a random session ID when none is given, and rejects an invalid one', () => {
    const a = startSession(context);
    const b = startSession(context);
    expect(a.sessionId).toMatch(/^sess_[0-9a-f-]{36}$/);
    expect(a.sessionId).not.toBe(b.sessionId);
    for (const bad of ['', ' x', 'a b', 'a/b', 7]) expect(() => startSession(context, bad as never)).toThrow(TypeError);
  });
});

describe('recordResponse', () => {
  const start = startSession(context, 'sess_rec');

  it('records a valid answer and returns a new frozen session, leaving the old one unchanged', () => {
    const result = ok(recordResponse(context, start, answerFor(first, 4)));
    expect(result.session.responses).toEqual([{ questionId: first.id, questionVersion: 1, type: 'rating', status: 'answered', scalePoint: 4 }]);
    expect(start.responses).toEqual([]);
    expect(Object.isFrozen(result.session.responses[0])).toBe(true);
  });

  it('replaces an earlier response to the same question (answer change and skip-then-answer)', () => {
    let s = ok(recordResponse(context, start, answerFor(first, 2))).session;
    s = ok(recordResponse(context, s, answerFor(first, 5))).session;
    expect(s.responses).toHaveLength(1);
    expect((s.responses[0] as Mutable).scalePoint).toBe(5);
    s = ok(skipQuestion(context, s, first.id)).session;
    expect(s.responses).toEqual([{ questionId: first.id, questionVersion: 1, type: 'rating', status: 'skipped' }]);
    s = ok(recordResponse(context, s, answerFor(first, 1))).session;
    expect(s.responses[0]!.status).toBe('answered');
  });

  it('keeps responses in form order whatever order they were recorded in', () => {
    let s = ok(recordResponse(context, start, answerFor(second))).session;
    s = ok(recordResponse(context, s, answerFor(first))).session;
    expect(s.responses.map((r) => r.questionId)).toEqual([first.id, second.id]);
  });

  it('rejects invalid answers using the Task 4 issues, and never records them', () => {
    const cases: Array<[Mutable, string]> = [
      [{ ...answerFor(first), scalePoint: 6 }, 'INVALID_SCALE_POINT'],
      [{ ...answerFor(first), scalePoint: 0 }, 'INVALID_SCALE_POINT'],
      [{ ...answerFor(first), scalePoint: 2.5 }, 'INVALID_TYPE'],
      [{ ...answerFor(first), questionVersion: 2 }, 'QUESTION_VERSION_MISMATCH'],
      [{ ...answerFor(first), type: 'single_select', optionId: 'x', scalePoint: undefined }, 'RESPONSE_TYPE_MISMATCH'],
      [{ ...answerFor(first), score: 3 }, 'SCORING_FIELD_NOT_ALLOWED'],
    ];
    for (const [input, code] of cases) {
      const result = recordResponse(context, start, input);
      expect(codes(result)).toEqual(['INVALID_RESPONSE']);
      expect(result.ok ? [] : result.issues[0]!.responseIssues!.map((i) => i.code)).toContain(code);
    }
  });

  it('rejects responses to questions outside the form, and malformed input', () => {
    // In the bank, but only in the full form.
    expect(codes(recordResponse(context, start, { ...answerFor(first), questionId: 'int_ui_frontend_2' }))).toEqual(['QUESTION_NOT_IN_FORM']);
    expect(codes(recordResponse(context, start, { ...answerFor(first), questionId: 'unknown' }))).toEqual(['QUESTION_NOT_IN_FORM']);
    for (const input of [null, 'x', [], {}, { questionId: 3 }]) {
      expect(codes(recordResponse(context, start, input))).toEqual(['INVALID_RESPONSE']);
    }
    expect(codes(skipQuestion(context, start, 'unknown'))).toEqual(['QUESTION_NOT_IN_FORM']);
  });

  it('accepts "not_tried_yet" as a normal experience answer', () => {
    const experience = context.questions.find((q) => q.type === 'experience')!;
    const s = ok(recordResponse(context, start, { ...answerFor(experience), optionId: 'not_tried_yet' })).session;
    expect((s.responses[0] as Mutable).optionId).toBe('not_tried_yet');
  });

  it('enforces "none of these" exclusivity for submitted multi-select answers', () => {
    const full = sampleContext('full');
    const multi = full.questions.find((q) => q.type === 'multi_select')!;
    const result = recordResponse(full, startSession(full, 'sess_m'), { ...answerFor(multi), optionIds: ['design_screens', 'none'] });
    expect(result.ok ? [] : result.issues[0]!.responseIssues!.map((i) => i.code)).toContain('NONE_OPTION_NOT_EXCLUSIVE');
  });

  it('does not change the caller\'s input object', () => {
    const input = answerFor(first, 3);
    const before = JSON.stringify(input);
    recordResponse(context, start, input);
    expect(JSON.stringify(input)).toBe(before);
  });

  it('refuses to change a completed or abandoned session', () => {
    const completed = completedSession(context);
    expect(codes(recordResponse(context, completed, answerFor(first)))).toEqual(['SESSION_NOT_IN_PROGRESS']);
    const abandoned = ok(abandonSession(context, start)).session;
    expect(codes(skipQuestion(context, abandoned, first.id))).toEqual(['SESSION_NOT_IN_PROGRESS']);
  });

  it('throws when the session belongs to a different form', () => {
    const fullSession = startSession(sampleContext('full'), 'sess_full');
    expect(() => recordResponse(context, fullSession, answerFor(first))).toThrow(TypeError);
    expect(() => getProgress(context, { ...start, formVersion: 2 })).toThrow(TypeError);
    expect(() => completeSession(context, null as unknown as AssessmentSession)).toThrow(TypeError);
  });
});

describe('skip policy', () => {
  const strict = sampleContext('short', { allowSkip: false });

  it('refuses skips when the policy does not allow them', () => {
    const s = startSession(strict, 'sess_strict');
    expect(codes(skipQuestion(strict, s, first.id))).toEqual(['SKIP_NOT_ALLOWED']);
    expect(codes(recordResponse(strict, s, { questionId: first.id, questionVersion: 1, type: 'rating', status: 'skipped' }))).toEqual(['SKIP_NOT_ALLOWED']);
  });

  it('records a skip as a response, never as an answer', () => {
    const s = ok(skipQuestion(context, startSession(context, 'sess_s'), first.id)).session;
    expect(s.responses[0]).toEqual({ questionId: first.id, questionVersion: 1, type: 'rating', status: 'skipped' });
    expect(s.responses[0]).not.toHaveProperty('scalePoint');
  });
});

describe('getProgress', () => {
  it('distinguishes answered, skipped and unanswered and names the next question in form order', () => {
    let s = startSession(context, 'sess_p');
    expect(getProgress(context, s)).toMatchObject({ total: 34, answered: 0, skipped: 0, unanswered: 34, nextQuestionId: first.id });
    s = ok(skipQuestion(context, s, first.id)).session;
    s = ok(recordResponse(context, s, answerFor(context.questions[2]!))).session;
    const progress = getProgress(context, s);
    expect(progress).toMatchObject({ answered: 1, skipped: 1, unanswered: 32, nextQuestionId: second.id });
    expect(progress.unansweredQuestionIds).not.toContain(first.id);
    expect(getProgress(context, completedSession(context)).nextQuestionId).toBeUndefined();
  });
});

describe('completeSession', () => {
  it('refuses to complete while any form question has no response, listing each missing one', () => {
    const s = ok(recordResponse(context, startSession(context, 'sess_c'), answerFor(first))).session;
    const result = completeSession(context, s);
    expect(codes(result)).toEqual(['INCOMPLETE_SESSION']);
    expect(result.ok ? 0 : result.issues[0]!.responseIssues!.filter((i) => i.code === 'MISSING_RESPONSE').length).toBe(33);
  });

  it('completes when every question is answered or skipped, and keeps the responses as recorded', () => {
    const s = completedSession(context, (q) => (q.type === 'experience' ? 'skip' : 'top'));
    expect(s.state).toBe('completed');
    expect(s.responses).toHaveLength(34);
    expect(s.responses.filter((r) => r.status === 'skipped')).toHaveLength(2);
    expect(codes(completeSession(context, s))).toEqual(['SESSION_NOT_IN_PROGRESS']);
  });

  it('refuses a completed set with skips under a no-skip policy', () => {
    const strict = sampleContext('short', { allowSkip: false });
    const lenient = completedSession(context, (q) => (q.id === first.id ? 'skip' : 'top'));
    const asDraft = { ...lenient, state: 'in_progress' as const };
    expect(codes(completeSession(strict, asDraft))).toEqual(['SKIP_NOT_ALLOWED']);
  });

  it('is deterministic: the same answers give an identical session', () => {
    expect(completedSession(context)).toEqual(completedSession(context));
  });
});

describe('abandonSession', () => {
  it('keeps partial responses exactly and does not fill in missing ones', () => {
    const s = ok(recordResponse(context, startSession(context, 'sess_a'), answerFor(first, 2))).session;
    const abandoned = ok(abandonSession(context, s)).session;
    expect(abandoned.state).toBe('abandoned');
    expect(abandoned.responses).toEqual(s.responses);
    expect(getProgress(context, abandoned).unanswered).toBe(33);
    expect(codes(abandonSession(context, abandoned))).toEqual(['SESSION_NOT_IN_PROGRESS']);
  });
});

describe('restoreSession', () => {
  const partial = ok(recordResponse(context, ok(skipQuestion(context, startSession(context, 'sess_r'), second.id)).session, answerFor(first, 3))).session;

  it('restores in-progress, completed and abandoned sessions from JSON unchanged', () => {
    const completed = completedSession(context);
    const abandoned = ok(abandonSession(context, partial)).session;
    for (const session of [partial, completed, abandoned]) {
      const restored = ok(restoreSession(context, json(session)));
      expect(restored.session).toEqual(session);
      expect(restored.staleQuestionIds).toEqual([]);
      expect(Object.isFrozen(restored.session.responses)).toBe(true);
    }
  });

  it('removes and lists responses recorded for another question version, so they can be asked again', () => {
    const saved = json(partial);
    saved.responses[0].questionVersion = 7;
    const restored = ok(restoreSession(context, saved));
    expect(restored.staleQuestionIds).toEqual([first.id]);
    expect(restored.session.responses.map((r) => r.questionId)).toEqual([second.id]);
    expect(getProgress(context, restored.session).nextQuestionId).toBe(first.id);
  });

  it('never re-checks a completed session against a different question version', () => {
    const saved = json(completedSession(context));
    saved.responses[0].questionVersion = 7;
    expect(codes(restoreSession(context, saved))).toEqual(['INVALID_RESPONSE']);
  });

  it('rejects malformed, foreign or inconsistent sessions', () => {
    const base = json(partial);
    const variants: Array<[string, (s: Mutable) => unknown, string]> = [
      ['not an object', () => 'session', 'INVALID_SESSION'],
      ['an unknown field', (s) => ({ ...s, studentName: 'x' }), 'INVALID_SESSION'],
      ['a bad session ID', (s) => ({ ...s, sessionId: 'has space' }), 'INVALID_SESSION'],
      ['another form', (s) => ({ ...s, formId: 'sample-full' }), 'SESSION_FORM_MISMATCH'],
      ['another bank', (s) => ({ ...s, bankReference: { schemaVersion: 'other' } }), 'SESSION_FORM_MISMATCH'],
      ['an unknown state', (s) => ({ ...s, state: 'submitted' }), 'INVALID_SESSION'],
      ['responses not an array', (s) => ({ ...s, responses: {} }), 'INVALID_SESSION'],
      ['a response outside the form', (s) => ({ ...s, responses: [{ ...answerFor(first), questionId: 'int_ui_frontend_2' }] }), 'QUESTION_NOT_IN_FORM'],
      ['a sparse response list', (s) => ({ ...s, responses: [, answerFor(first)] }), 'QUESTION_NOT_IN_FORM'],
      ['an invalid answer', (s) => ({ ...s, responses: [{ ...answerFor(first), scalePoint: 9 }] }), 'INVALID_RESPONSE'],
      ['two responses to one question', (s) => ({ ...s, responses: [answerFor(first, 1), answerFor(first, 2)] }), 'INVALID_RESPONSE_SET'],
      ['a "completed" session with missing responses', (s) => ({ ...s, state: 'completed' }), 'INVALID_RESPONSE_SET'],
    ];
    for (const [label, change, code] of variants) {
      expect(codes(restoreSession(context, change(json(base)))), label).toContain(code);
    }
  });
});

describe('toggleMultiSelectOption ("none of these" interface rules 2 and 3)', () => {
  const multi = sampleContext('full').questions.find((q): q is MultiSelectQuestion => q.type === 'multi_select')!;

  it('adds and removes options in choice order', () => {
    let r = toggleMultiSelectOption(multi, [], 'tidy_data');
    expect(r).toEqual({ selected: ['tidy_data'], outcome: 'added' });
    r = toggleMultiSelectOption(multi, r.selected, 'find_bugs');
    expect(r.selected).toEqual(['tidy_data', 'find_bugs']);
    expect(toggleMultiSelectOption(multi, r.selected, 'tidy_data')).toEqual({ selected: ['find_bugs'], outcome: 'removed' });
  });

  it('choosing "none of these" clears every other selection (rule 3)', () => {
    expect(toggleMultiSelectOption(multi, ['tidy_data', 'find_bugs'], 'none')).toEqual({ selected: ['none'], outcome: 'none_cleared_others' });
  });

  it('choosing another option clears "none of these" (rule 2)', () => {
    expect(toggleMultiSelectOption(multi, ['none'], 'find_bugs')).toEqual({ selected: ['find_bugs'], outcome: 'others_cleared_none' });
  });

  it('refuses options beyond maxSelections and unknown options, without changing the selection', () => {
    const full = ['tidy_data', 'find_bugs', 'build_gadget'];
    expect(toggleMultiSelectOption(multi, full, 'choose_features')).toEqual({ selected: full, outcome: 'limit_reached' });
    expect(toggleMultiSelectOption(multi, full, 'nope')).toEqual({ selected: full, outcome: 'unknown_option' });
  });

  it('every selection it produces is accepted by the Task 4 validator', () => {
    const full = sampleContext('full');
    let selected: readonly string[] = [];
    for (const id of ['tidy_data', 'none', 'find_bugs', 'build_gadget', 'choose_features', 'protect_accounts']) {
      selected = toggleMultiSelectOption(multi, selected, id).selected;
      const result = recordResponse(full, startSession(full, 'sess_t'), { ...answerFor(multi), optionIds: [...selected] });
      expect(result.ok, `${id} -> ${selected.join(',')}`).toBe(true);
    }
  });
});

describe('getFormQuestion', () => {
  it('finds only questions of the form', () => {
    expect(getFormQuestion(context, first.id)).toBe(first);
    expect(getFormQuestion(context, 'int_ui_frontend_2')).toBeUndefined();
  });
});
