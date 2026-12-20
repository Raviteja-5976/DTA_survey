/**
 * Review-integrity hardening, sprint 2 — regression tests for audit findings
 * V-1 (fixed-form path had no release gate) and V-2 (the engine kept a mutable
 * caller-owned policy). These run against the REAL production decisions (null
 * rule, empty registry, no expert-review status), so nothing can be released.
 */
import { describe, expect, it } from 'vitest';
import { createAdaptiveEngine, replaySession, sessionRecord, type AdaptiveEngine } from '../../src/v2/adaptive/engine.ts';
import { assertValidPolicy, devDraftPolicy, policyHash, studentPolicy, withPolicy, type SelectionPolicy } from '../../src/v2/adaptive/policy.ts';
import { createAssessmentForm } from '../../src/v2/config/formValidator.ts';
import { createCareerConfig } from '../../src/v2/content/careerConfig.ts';
import { createSampleFormRequest } from '../../src/v2/content/sampleForms.ts';
import { createSampleQuestionBank } from '../../src/v2/content/sampleQuestionBank.ts';
import type { AdministrationContext, AssessmentSession } from '../../src/v2/contract/sessionTypes.ts';
import {
  completeSession,
  DEVELOPMENT_RELEASE,
  loadAdministration,
  recordResponse,
  restoreSession,
  skipQuestion,
  startSession,
} from '../../src/v2/session/administration.ts';
import { answerFor } from './fixtures/sampleAdministration.ts';
import { defaultModel } from './adaptive/helpers.ts';

type Mutable = Record<string, any>;

function shortForm(bank: unknown = createSampleQuestionBank()) {
  const form = createAssessmentForm(createSampleFormRequest('short'), createCareerConfig(), bank);
  if (!form.ok) throw new Error(JSON.stringify(form.issues));
  return form.form;
}
function devContext(): AdministrationContext {
  const loaded = loadAdministration(createCareerConfig(), createSampleQuestionBank(), shortForm(), undefined, DEVELOPMENT_RELEASE);
  if (!loaded.ok) throw new Error(JSON.stringify(loaded.issues));
  return loaded.context;
}

// ---------------------------------------------------------------------------
describe('V-1: the fixed-form path applies the student release gate', () => {
  it('loads at STUDENT level by default and refuses a form of draft questions, naming every one', () => {
    const form = shortForm();
    const loaded = loadAdministration(createCareerConfig(), createSampleQuestionBank(), form);
    expect(loaded.ok).toBe(false);
    if (loaded.ok) return;
    expect(new Set(loaded.issues.map((i) => i.code))).toEqual(new Set(['RELEASE_BLOCKED']));
    expect(loaded.issues).toHaveLength(form.questions.length);
    expect(loaded.issues[0]!.message).toMatch(/not cleared for student release: its bank status "draft"/);
  });

  it.each([
    ['a look-alike object', { release: 'development', notForStudents: true }],
    ['the string "development"', 'development'],
    ['true', true],
    ['a policy field', { allowSkip: true, release: 'development' }],
  ])('only the exported DEVELOPMENT_RELEASE token authorises development, not %s', (_label, attempt) => {
    expect(loadAdministration(createCareerConfig(), createSampleQuestionBank(), shortForm(), undefined, attempt).ok).toBe(false);
  });

  it('a policy object cannot smuggle in a release level', () => {
    const r = loadAdministration(createCareerConfig(), createSampleQuestionBank(), shortForm(), { allowSkip: true, release: 'development' } as never);
    expect(r.ok ? 'ok' : r.issues.map((i) => i.code)).toEqual(['INVALID_POLICY']);
  });

  it('content-reviewed questions ("reviewed"/"active" with approved records) are still not student-releasable', () => {
    const bank = createSampleQuestionBank() as Mutable;
    const form = shortForm(bank);
    for (const q of bank.questions as Mutable[]) {
      if (!form.questions.some((f) => f.questionId === q.id)) continue;
      q.metadata.status = 'active';
      q.metadata.reviews = [
        { reviewerId: 'test-reviewer-1', role: 'content', decision: 'approved', date: '2027-02-01' },
        { reviewerId: 'test-reviewer-2', role: 'language_fairness', decision: 'approved', date: '2027-02-02' },
      ];
    }
    const loaded = loadAdministration(createCareerConfig(), bank, form);
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) expect(loaded.issues[0]!.message).toMatch(/content_reviewed|BLOCKED: no expert-review sufficiency rule/);
  });

  it('development contexts still work, are labelled, and change no question status', () => {
    const bank = createSampleQuestionBank() as Mutable;
    const before = JSON.stringify((bank.questions as Mutable[]).map((q) => q.metadata));
    const loaded = loadAdministration(createCareerConfig(), bank, shortForm(), undefined, DEVELOPMENT_RELEASE);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.context.release).toBe('development');
    expect(loaded.context.questions.every((q) => q.metadata.status === 'draft')).toBe(true);
    expect(startSession(loaded.context, 'dev_session').state).toBe('in_progress');
    expect(JSON.stringify((bank.questions as Mutable[]).map((q) => q.metadata))).toBe(before);
  });

  describe('a context not built by loadAdministration cannot run a student session', () => {
    const forged = (): AdministrationContext => ({ ...devContext(), release: 'student' });
    const session = (): AssessmentSession => startSession(devContext(), 'dev_session');

    it('startSession throws', () => {
      expect(() => startSession(forged(), 'forged')).toThrow(/not created by loadAdministration/);
    });
    it('recordResponse, skipQuestion and completeSession refuse', () => {
      const ctx = forged();
      const s = session();
      for (const r of [recordResponse(ctx, s, answerFor(ctx.questions[0]!)), skipQuestion(ctx, s, ctx.questions[0]!.id), completeSession(ctx, s)]) {
        expect(r.ok ? 'ok' : r.issues.map((i) => i.code)).toEqual(['RELEASE_BLOCKED']);
      }
    });
    it('restoreSession refuses', () => {
      const r = restoreSession(forged(), session());
      expect(r.ok ? 'ok' : r.issues.map((i) => i.code)).toEqual(['RELEASE_BLOCKED']);
    });
    it('a copied context with the release field removed is refused too', () => {
      const { release: _drop, ...rest } = devContext();
      expect(() => startSession(rest as unknown as AdministrationContext, 'forged')).toThrow(/not created by loadAdministration/);
    });
  });
});

// ---------------------------------------------------------------------------
describe('V-2: the adaptive engine keeps an immutable policy snapshot', () => {
  const mutableStudent = (): Mutable => JSON.parse(JSON.stringify(studentPolicy()));

  it('the engine does not keep the caller object, and its snapshot is deeply frozen', () => {
    const original = mutableStudent();
    const engine = createAdaptiveEngine(defaultModel(), original as SelectionPolicy, 's');
    expect(engine.policy).not.toBe(original);
    expect(Object.isFrozen(engine.policy)).toBe(true);
    expect(Object.isFrozen(engine.policy.stageConfig)).toBe(true);
    expect(Object.isFrozen(engine.policy.stageConfig.sizes)).toBe(true);
    expect(Object.isFrozen(engine.policy.cap)).toBe(true);
    expect(Object.isFrozen(engine.policy.notTriedYetChannels)).toBe(true);
    expect(engine.policyHash).toBe(policyHash(studentPolicy()));
  });

  it('mutating the original policy to a draft development policy after construction changes nothing (the audit D6 attack)', () => {
    const original = mutableStudent();
    const engine = createAdaptiveEngine(defaultModel(), original as SelectionPolicy, 's');
    original.policyId = 'dev-sneaky';
    original.minReleaseStatus = 'draft';
    const snapshot = replaySession(engine, []);
    expect(snapshot.next.kind).toBe('complete');
    expect(snapshot.presentedCount).toBe(0);
    const record = sessionRecord(engine, snapshot);
    expect(record.policyId).toBe('student-r21');
    expect(record.policyHash).toBe(policyHash(engine.policy));
  });

  it('mutating nested parts of the original (stage sizes, caps, channels) does not reach the engine', () => {
    const original = mutableStudent();
    const engine = createAdaptiveEngine(defaultModel(), original as SelectionPolicy, 's');
    const before = JSON.stringify(engine.policy);
    original.stageConfig.sizes[0] = 50;
    original.cap.domain = 99;
    original.notTriedYetChannels.push('construct');
    original.reportOnlyBlock.learningRatings = 0;
    expect(JSON.stringify(engine.policy)).toBe(before);
  });

  it('a development engine is unaffected by later mutation too (selection identical to a fresh engine)', () => {
    const original: Mutable = JSON.parse(JSON.stringify(devDraftPolicy()));
    const engine = createAdaptiveEngine(defaultModel(), original as SelectionPolicy, 'same-seed');
    const reference = replaySession(createAdaptiveEngine(defaultModel(), devDraftPolicy(), 'same-seed'), []);
    original.stageConfig.sizes = [1, 1, 1, 1, 46];
    original.maxQuestions = 1;
    const after = replaySession(engine, []);
    expect(after.next.kind === 'present' && reference.next.kind === 'present' && after.next.item.id === reference.next.item.id).toBe(true);
    expect(after.plan).toEqual(reference.plan);
  });

  it('an engine object rebuilt with a different policy is refused when a session runs', () => {
    const real = createAdaptiveEngine(defaultModel(), studentPolicy(), 's');
    const swapped: AdaptiveEngine = { ...real, policy: devDraftPolicy() };
    expect(() => replaySession(swapped, [])).toThrow(/not the policy it was created with/);
  });

  it('a rebuilt engine whose policy object is changed between runs is refused', () => {
    const real = createAdaptiveEngine(defaultModel(), devDraftPolicy(), 's');
    const loose = mutableStudent();
    Object.assign(loose, JSON.parse(JSON.stringify(devDraftPolicy())));
    const rebuilt: AdaptiveEngine = { ...real, policy: loose as SelectionPolicy };
    expect(() => replaySession(rebuilt, [])).not.toThrow(); // identical content: consistent
    loose.lowSingleAnswerRecheck = false; // still a structurally valid policy, but not the one hashed
    expect(() => replaySession(rebuilt, [])).toThrow(/not the policy it was created with/);
  });

  it('the snapshot still passes the structural policy rules, and invalid policies are still refused', () => {
    const engine = createAdaptiveEngine(defaultModel(), studentPolicy(), 's');
    expect(() => assertValidPolicy(engine.policy)).not.toThrow();
    expect(() => createAdaptiveEngine(defaultModel(), withPolicy(studentPolicy(), { minReleaseStatus: 'draft' }), 's')).toThrow(/cannot admit draft questions/);
  });
});
