/**
 * End-to-end POSITIVE control for student release (audit gaps T-1 and T-3).
 *
 * The production owner decisions are null and the production reviewer registry
 * is empty, so nothing can be released today. To prove that a legitimately
 * approved question really reaches a student session, THIS FILE ONLY replaces
 * three modules with vi.mock:
 *   - src/v2/review/releaseDecisions.ts (a test-only rule, status mapping,
 *     registrar list and released-bank hash);
 *   - src/v2/review/reviewerRegistry.ts (test-only reviewers);
 *   - src/v2/review/reviewLedger.ts (a test-only ledger of the synthetic records).
 * The released-bank hash and the ledger are set per test by release(bank), from
 * the exact bank the test builds.
 * vi.mock affects only this test file's module graph. The production files are
 * not changed (tests/v2/reviewIntegrity.test.ts and the last test below check
 * that). Every reviewer, record and rule here is SYNTHETIC ("test-" ids).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

const TEST = vi.hoisted(() => ({
  rule: Object.freeze({ requiredRoles: Object.freeze(['content', 'language_fairness'] as const), minDistinctApprovers: 2 }),
  registry: Object.freeze([
    Object.freeze({ reviewerId: 'test-content-reviewer', roles: Object.freeze(['content'] as const), expertise: 'Synthetic: software practice', registeredOn: '2026-01-01', registeredBy: 'test-owner' }),
    Object.freeze({ reviewerId: 'test-language-reviewer', roles: Object.freeze(['language_fairness'] as const), expertise: 'Synthetic: reading level and fairness', registeredOn: '2026-01-01', registeredBy: 'test-owner' }),
  ]),
  /** Set by release(bank) in each test: the released-bank hash and the ledger of accepted records. */
  state: { bankHash: null as string | null, ledger: [] as { questionId: string; recordId: string; recordHash: string }[] },
}));

vi.mock('../../src/v2/review/releaseDecisions.ts', () => ({
  APPROVED_EXPERT_REVIEW_RULE: TEST.rule,
  // Test-only mapping: in THIS FILE the bank status "active" means expert reviewed.
  EXPERT_REVIEW_BANK_STATUS: 'active',
  REGISTRY_AUTHORISERS: Object.freeze(['test-owner']),
  get RELEASED_BANK_HASH() {
    return TEST.state.bankHash;
  },
}));
vi.mock('../../src/v2/review/reviewerRegistry.ts', () => ({ REVIEWER_REGISTRY: TEST.registry }));
vi.mock('../../src/v2/review/reviewLedger.ts', () => ({
  get REVIEW_LEDGER() {
    return TEST.state.ledger;
  },
}));

import { buildItemModel, releaseEvidence, type ItemModel } from '../../src/v2/adaptive/items.ts';
import { createAdaptiveEngine, replaySession } from '../../src/v2/adaptive/engine.ts';
import { studentPolicy } from '../../src/v2/adaptive/policy.ts';
import { buildAdaptiveReport } from '../../src/v2/adaptive/report.ts';
import { interestRespondent, runSynthetic } from '../../src/v2/adaptive/simulation.ts';
import { createAssessmentForm } from '../../src/v2/config/formValidator.ts';
import { createCareerConfig } from '../../src/v2/content/careerConfig.ts';
import { createSampleFormRequest } from '../../src/v2/content/sampleForms.ts';
import { createSampleQuestionBank } from '../../src/v2/content/sampleQuestionBank.ts';
import { completeSession, loadAdministration, recordResponse, startSession } from '../../src/v2/session/administration.ts';
import { answerFor } from './fixtures/sampleAdministration.ts';
import { validateQuestionBank } from '../../src/v2/config/questionBankValidator.ts';
import { bankIdentity } from '../../src/v2/review/releaseGate.ts';
import { questionContentHash, reviewRecordHash } from '../../src/v2/review/reviewIntegrity.ts';

type Mutable = Record<string, any>;
const RATIONALE = 'The statement names one concrete activity, matches the target area and reads clearly at the intended level.';

/** Two complete, registered, independent approvals of the question's CURRENT version (synthetic). */
function approvals(q: Mutable, version: number = q.metadata.version) {
  const base = { questionId: q.id, questionVersion: version, decision: 'approved', revisionStatus: 'none_required', rationale: RATIONALE };
  return [
    { ...base, recordId: `${q.id}-c`, reviewerId: 'test-content-reviewer', role: 'content', expertise: 'Synthetic: software practice', date: '2026-02-01', contentHash: questionContentHash(q as never) },
    { ...base, recordId: `${q.id}-l`, reviewerId: 'test-language-reviewer', role: 'language_fairness', expertise: 'Synthetic: reading level and fairness', date: '2026-02-02', contentHash: questionContentHash(q as never) },
  ];
}
/**
 * Test-only release of `bank`: its hash becomes the released-bank hash and every review record in it
 * is entered in the ledger. `skipLedger` leaves named records out; `extraLedger` adds entries.
 */
function release(bank: Mutable, opts: { skipLedger?: readonly string[]; extraLedger?: readonly { questionId: string; recordId: string; recordHash: string }[] } = {}): Mutable {
  const v = validateQuestionBank(bank, createCareerConfig() as never);
  if (!v.ok) throw new Error(JSON.stringify(v.issues.slice(0, 2)));
  TEST.state.bankHash = bankIdentity(v.bank);
  TEST.state.ledger = [
    ...v.bank.questions.flatMap((q) => (q.metadata.reviews ?? []).filter((r) => !(opts.skipLedger ?? []).includes(String(r.recordId))).map((r) => ({ questionId: q.id, recordId: String(r.recordId), recordHash: reviewRecordHash(r) }))),
    ...(opts.extraLedger ?? []),
  ];
  return bank;
}
function approve(q: Mutable): void {
  q.metadata.status = 'active';
  q.metadata.reviews = approvals(q);
}
const bankWith = (edit: (questions: Mutable[]) => void): Mutable => {
  const bank = createSampleQuestionBank() as Mutable;
  edit(bank.questions);
  return bank;
};
const model = (bank: Mutable, released: boolean = true): ItemModel => {
  if (released) release(bank);
  const r = buildItemModel(createCareerConfig(), bank);
  if (!r.ok) throw new Error(r.message);
  return r.model;
};
const byId = (questions: Mutable[], id: string): Mutable => questions.find((q) => q.id === id)!;

// Sample-bank IDs used below.
const UI = ['int_ui_frontend_1', 'int_ui_frontend_2', 'int_ui_frontend_3'];
const UNREVIEWED = 'int_ui_frontend_4';
const INVALID_REVIEW = 'int_ui_frontend_5';
const ONE_APPROVER = 'int_ui_frontend_6';
const MODIFIED = 'int_server_apis_1';

function scenarioBank(): Mutable {
  return bankWith((qs) => {
    for (const id of UI) approve(byId(qs, id));
    // Status says expert-reviewed, but one approval comes from a reviewer who is not in the registry.
    // (Hardening 2026-12-20: a token rationale such as "ok" is now rejected earlier, by the bank
    // validator; see "the bank validator now rejects ..." below.)
    const invalid = byId(qs, INVALID_REVIEW);
    approve(invalid);
    invalid.metadata.reviews[1].reviewerId = 'test-unregistered-reviewer';
    // Status says expert-reviewed, but only one of the two required roles approved.
    const single = byId(qs, ONE_APPROVER);
    single.metadata.status = 'active';
    single.metadata.reviews = approvals(single).slice(0, 1);
    // Approved at version 1, then changed (version 2); one reviewer re-approved, the other did not.
    // (A version-2 question whose ONLY approvals are of version 1 is now rejected by the validator.)
    const modified = byId(qs, MODIFIED);
    modified.metadata.status = 'active';
    const v1 = approvals(modified, 1);
    modified.metadata.version = 2;
    modified.metadata.reviews = [...v1, { ...approvals(modified, 2)[0], recordId: `${modified.id}-c2`, supersedes: `${modified.id}-c`, date: '2026-03-01' }];
  });
}

describe('student release — approved path, end to end (test-only rule and reviewers)', () => {
  it('the mocks are in effect for this file only', () => {
    const m = model(scenarioBank());
    expect(releaseEvidence(m.byId.get(UI[0]!)!).admissible).toBe(true);
    expect(m.byId.get(UI[0]!)!.lifecycle).toBe('expert_reviewed');
  });

  it('an approved question reaches a complete student session; nothing else does', () => {
    const m = model(scenarioBank());
    const engine = createAdaptiveEngine(m, studentPolicy(), 'e2e');
    const result = runSynthetic(engine, 'ui', interestRespondent({ ui_frontend: 5 }));
    const presented = result.snapshot.trace.map((t) => t.itemId);
    expect(presented.length).toBeGreaterThan(0);
    expect(result.snapshot.next.kind).toBe('complete');
    // Only the three fully approved questions can appear.
    expect(new Set(presented).size).toBe(presented.length);
    for (const id of presented) expect(UI).toContain(id);
    for (const id of [UNREVIEWED, INVALID_REVIEW, ONE_APPROVER, MODIFIED]) expect(presented).not.toContain(id);
    const report = buildAdaptiveReport(engine, result.snapshot, 'completed');
    expect(report.draftQuestionsShown).toBe(0);
    expect(report.questionsPresented).toBe(presented.length);
  });

  it.each([
    ['an unreviewed (draft) question', UNREVIEWED, /bank status "draft"|below the policy minimum/],
    ['a question whose review record is invalid', INVALID_REVIEW, /not in the reviewer registry/],
    ['a question missing a required approval', ONE_APPROVER, /no approval for the current version from role\(s\): language_fairness/],
    ['a modified question (new version) reusing old approvals', MODIFIED, /no approval for the current version/],
  ])('%s stays blocked', (_label, id) => {
    const item = model(scenarioBank()).byId.get(id)!;
    const evidence = releaseEvidence(item);
    expect(evidence.admissible).toBe(false);
    if (id !== UNREVIEWED) expect(item.lifecycle).toBe('expert_reviewed'); // the status alone would have let it through
  });

  it('blocks each case for the stated reason', () => {
    const m = model(scenarioBank());
    expect(releaseEvidence(m.byId.get(INVALID_REVIEW)!).reasons.join(' ')).toMatch(/not in the reviewer registry/);
    expect(releaseEvidence(m.byId.get(ONE_APPROVER)!).reasons.join(' ')).toMatch(/language_fairness/);
    expect(releaseEvidence(m.byId.get(MODIFIED)!).reasons.join(' ')).toMatch(/no approval for the current version/);
  });

  it('the bank validator now rejects a token rationale and a status backed only by old-version approvals (M-2)', () => {
    const token = bankWith((qs) => { approve(byId(qs, UI[0]!)); byId(qs, UI[0]!).metadata.reviews[1].rationale = 'ok'; });
    const v1 = validateQuestionBank(token, createCareerConfig() as never);
    expect(v1.ok).toBe(false);
    if (!v1.ok) expect(v1.issues.map((i) => i.code)).toContain('REVIEW_RECORD_INCONSISTENT');
    const stale = bankWith((qs) => { const q = byId(qs, UI[0]!); q.metadata.status = 'active'; q.metadata.reviews = approvals(q, 1); q.metadata.version = 2; });
    const v2 = validateQuestionBank(stale, createCareerConfig() as never);
    expect(v2.ok).toBe(false);
    if (!v2.ok) expect(v2.issues.map((i) => i.code)).toContain('REVIEW_RECORD_REQUIRED');
  });

  it('with no approved question at all, the student session presents nothing', () => {
    const snapshot = replaySession(createAdaptiveEngine(model(createSampleQuestionBank() as Mutable), studentPolicy(), 'e2e'), []);
    expect(snapshot.next.kind).toBe('complete');
    expect(snapshot.presentedCount).toBe(0);
  });

  // Hardening 2026-12-20 (audit H-3 / H-4 / M-1): each of these was CONFIRMED (dormant) before.
  it('a wording change WITHOUT a version bump loses its approval (content binding)', () => {
    const bank = bankWith((qs) => {
      approve(byId(qs, UI[0]!));
      byId(qs, UI[0]!).text = 'How much would you enjoy something slightly different?';
    });
    const ev = releaseEvidence(model(bank).byId.get(UI[0]!)!);
    expect(ev.admissible).toBe(false);
    expect(ev.reasons.join(' ')).toMatch(/contentHash does not match the current question content/);
  });

  it('lowering the version back to reuse old approvals does not help when the content changed', () => {
    const bank = bankWith((qs) => {
      const q = byId(qs, UI[0]!);
      approve(q);
      q.text = 'How much would you enjoy a reworded activity?';
      q.metadata.version = 1; // same version as the approvals
    });
    expect(releaseEvidence(model(bank).byId.get(UI[0]!)!).admissible).toBe(false);
  });

  it('deleting a dissenting review record from the history blocks the question (ledger)', () => {
    const bank = bankWith((qs) => approve(byId(qs, UI[0]!)));
    const q = byId(bank.questions, UI[0]!);
    const dissent = { ...approvals(q)[0], recordId: 'dissent-1', reviewerId: 'test-language-reviewer', role: 'language_fairness', expertise: 'Synthetic: reading level and fairness', decision: 'changes_requested', revisionStatus: 'required', date: '2026-02-03', supersedes: `${q.id}-l` };
    // The dissent was accepted into the ledger ...
    const extra = [{ questionId: q.id, recordId: 'dissent-1', recordHash: reviewRecordHash(dissent as never) }];
    // ... and then removed from the bank's history.
    release(bank, { extraLedger: extra });
    const r = buildItemModel(createCareerConfig(), bank);
    if (!r.ok) throw new Error(r.message);
    const ev = releaseEvidence(r.model.byId.get(UI[0]!)!);
    expect(ev.admissible).toBe(false);
    expect(ev.reasons.join(' ')).toMatch(/ledger record "dissent-1" is missing from the question's history/);
  });

  it('a record that is not in the ledger does not count', () => {
    const bank = bankWith((qs) => approve(byId(qs, UI[0]!)));
    release(bank, { skipLedger: [`${UI[0]}-l`] });
    const r = buildItemModel(createCareerConfig(), bank);
    if (!r.ok) throw new Error(r.message);
    expect(releaseEvidence(r.model.byId.get(UI[0]!)!).reasons.join(' ')).toMatch(/is not in the review ledger/);
  });

  it('an objection on an earlier version is carried forward past a version bump', () => {
    const bank = bankWith((qs) => {
      const q = byId(qs, UI[0]!);
      approve(q);
      // Version 1: the language reviewer asked for changes. Version 2: only the content reviewer approved.
      const v1 = approvals(q, 1);
      const objection = { ...v1[1], decision: 'changes_requested', revisionStatus: 'required' };
      q.metadata.version = 2;
      const v2 = approvals(q, 2).slice(0, 1).map((r) => ({ ...r, recordId: `${q.id}-c2`, supersedes: `${q.id}-c`, date: '2026-03-01' }));
      q.metadata.reviews = [v1[0], objection, ...v2];
    });
    // Caught at the bank validator (the objector's latest record still asks for changes); the release
    // evaluator blocks it independently (tests/v2/reviewIntegrity.test.ts, "objection ... carried forward").
    const v = validateQuestionBank(bank, createCareerConfig() as never);
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.issues.map((i) => i.code)).toContain('REVIEW_RECORD_REQUIRED');
  });

  it('a review dated in the future never counts in the production path', () => {
    const bank = bankWith((qs) => {
      const q = byId(qs, UI[0]!);
      approve(q);
      for (const r of q.metadata.reviews) r.date = '2999-01-01';
    });
    expect(releaseEvidence(model(bank).byId.get(UI[0]!)!).reasons.join(' ')).toMatch(/is in the future/);
  });

  it('records copied from another question do not count (content and question bound)', () => {
    const bank = bankWith((qs) => {
      approve(byId(qs, UI[0]!));
      const target = byId(qs, UI[1]!);
      target.metadata.status = 'active';
      target.metadata.reviews = byId(qs, UI[0]!).metadata.reviews.map((r: Mutable) => ({ ...r, questionId: target.id, recordId: `${r.recordId}-copy` }));
    });
    const ev = releaseEvidence(model(bank).byId.get(UI[1]!)!);
    expect(ev.admissible).toBe(false);
    expect(ev.reasons.join(' ')).toMatch(/contentHash does not match/);
  });

  it('a caller-supplied bank that is not the released bank is refused, even with valid records', () => {
    const bank = scenarioBank();
    release(bank);
    const substitute = bankWith((qs) => {
      for (const id of UI) approve(byId(qs, id));
      approve(byId(qs, UNREVIEWED)); // one extra "approved" question
    });
    const r = buildItemModel(createCareerConfig(), substitute);
    if (!r.ok) throw new Error(r.message);
    const ev = releaseEvidence(r.model.byId.get(UI[0]!)!);
    expect(ev.admissible).toBe(false);
    expect(ev.reasons.join(' ')).toMatch(/not the released bank/);
  });
});

describe('student release — fixed-form path, end to end (test-only rule and reviewers)', () => {
  function formFor(bank: Mutable) {
    const form = createAssessmentForm(createSampleFormRequest('short'), createCareerConfig(), bank);
    if (!form.ok) throw new Error(JSON.stringify(form.issues));
    return form.form;
  }
  const shortFormIds = (): string[] => formFor(createSampleQuestionBank() as Mutable).questions.map((q) => q.questionId);

  it('a form whose every question is approved loads at student level and completes', () => {
    const ids = shortFormIds();
    const bank = bankWith((qs) => { for (const id of ids) approve(byId(qs, id)); });
    const loaded = loadAdministration(createCareerConfig(), release(bank), formFor(bank));
    expect(loaded.ok, loaded.ok ? '' : JSON.stringify(loaded.issues.slice(0, 2))).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.context.release).toBe('student');
    let session = startSession(loaded.context, 'e2e_session');
    for (const question of loaded.context.questions) {
      const r = recordResponse(loaded.context, session, answerFor(question, 'top'));
      if (!r.ok) throw new Error(JSON.stringify(r.issues));
      session = r.session;
    }
    const done = completeSession(loaded.context, session);
    expect(done.ok).toBe(true);
    if (done.ok) expect(done.session.responses).toHaveLength(ids.length);
  });

  it.each([
    ['one form question left unreviewed', (q: Mutable) => { q.metadata.status = 'draft'; q.metadata.reviews = []; }],
    ['one form question with an invalid review record', (q: Mutable) => { q.metadata.reviews[0].reviewerId = 'test-unregistered-reviewer'; }],
    ['one form question modified after approval (version 2, one version-2 approval)', (q: Mutable) => { const v1 = approvals(q, 1); q.metadata.version = 2; q.metadata.reviews = [...v1, { ...approvals(q, 2)[0], recordId: `${q.id}-c2`, supersedes: `${q.id}-c`, date: '2026-03-01' }]; }],
  ])('%s blocks the whole student form', (_label, spoil) => {
    const ids = shortFormIds();
    const bank = bankWith((qs) => {
      for (const id of ids) approve(byId(qs, id));
      spoil(byId(qs, ids[0]!));
    });
    const loaded = loadAdministration(createCareerConfig(), release(bank), formFor(bank));
    expect(loaded.ok).toBe(false);
    if (loaded.ok) return;
    expect(loaded.issues.map((i) => i.code)).toEqual(['RELEASE_BLOCKED']);
    expect(loaded.issues[0]!.message).toContain(ids[0]!);
  });

  it('a copy of an approved student context cannot start a session', () => {
    const ids = shortFormIds();
    const bank = bankWith((qs) => { for (const id of ids) approve(byId(qs, id)); });
    const loaded = loadAdministration(createCareerConfig(), release(bank), formFor(bank));
    if (!loaded.ok) throw new Error('expected the approved form to load');
    expect(() => startSession({ ...loaded.context }, 'e2e_copy')).toThrow(/not created by loadAdministration/);
  });

  it('a fully approved form from a bank that is not the released bank is refused', () => {
    const ids = shortFormIds();
    const bank = bankWith((qs) => { for (const id of ids) approve(byId(qs, id)); });
    release(bank);
    const substitute = bankWith((qs) => { for (const id of ids) approve(byId(qs, id)); byId(qs, ids[0]!).text = 'A substituted statement.'; for (const r of byId(qs, ids[0]!).metadata.reviews) r.contentHash = questionContentHash(byId(qs, ids[0]!) as never); });
    const loaded = loadAdministration(createCareerConfig(), substitute, formFor(substitute));
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) expect(loaded.issues[0]!.message).toMatch(/not the released bank|not in the review ledger|differs from the copy/);
  });
});

describe('the production decisions are untouched by this file', () => {
  it('the source files still hold null decisions and an empty registry', () => {
    const decisions = readFileSync(new URL('../../src/v2/review/releaseDecisions.ts', import.meta.url), 'utf8');
    expect(decisions).toMatch(/export const APPROVED_EXPERT_REVIEW_RULE: ExpertReviewRule \| null = null;/);
    expect(decisions).toMatch(/export const EXPERT_REVIEW_BANK_STATUS: QuestionStatus \| null = null;/);
    expect(decisions).toMatch(/export const REGISTRY_AUTHORISERS: readonly string\[\] = Object\.freeze\(\[\]\);/);
    expect(decisions).toMatch(/export const RELEASED_BANK_HASH: string \| null = null;/);
    const ledger = readFileSync(new URL('../../src/v2/review/reviewLedger.ts', import.meta.url), 'utf8');
    expect(ledger).toMatch(/export const REVIEW_LEDGER: readonly ReviewLedgerEntry\[\] = Object\.freeze\(\[\]\);/);
    const registry = readFileSync(new URL('../../src/v2/review/reviewerRegistry.ts', import.meta.url), 'utf8');
    expect(registry).toMatch(/export const REVIEWER_REGISTRY: readonly ReviewerRegistryEntry\[\] = Object\.freeze\(\[\]\);/);
  });
});
