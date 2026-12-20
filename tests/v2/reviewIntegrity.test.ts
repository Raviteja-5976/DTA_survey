/**
 * Review integrity and the student release gate — regression tests.
 *
 * Every reviewer, registry entry and rule in this file is SYNTHETIC and exists
 * only inside these tests (ids start "test-"). None is added to the
 * repository registry, the bank, or the approved rule.
 */
import { describe, expect, it } from 'vitest';
import { validateQuestionBank } from '../../src/v2/config/questionBankValidator.ts';
import { validateV2Config } from '../../src/v2/config/validator.ts';
import type { Question, QuestionBankValidationResult, QuestionReview } from '../../src/v2/contract/questionTypes.ts';
import type { V2Config } from '../../src/v2/contract/types.ts';
import {
  APPROVED_EXPERT_REVIEW_RULE,
  evaluateExpertReview,
  questionContentHash,
  rationaleProblem,
  registryProblems,
  reviewRecordHash,
  type ReviewLedgerEntry,
  reviewHistoryViolations,
  type ExpertReviewRule,
  type ReviewerRegistryEntry,
} from '../../src/v2/review/reviewIntegrity.ts';
import { REVIEWER_REGISTRY } from '../../src/v2/review/reviewerRegistry.ts';
import { admissibleUnder, isSealedItemModel, releaseEvidence, type AdaptiveItem, type ItemModel } from '../../src/v2/adaptive/items.ts';
import { createAdaptiveEngine, explainSession, replaySession, type AdaptiveEngine } from '../../src/v2/adaptive/engine.ts';
import { devDraftPolicy, studentPolicy, withPolicy } from '../../src/v2/adaptive/policy.ts';
import { analyseMasterBank } from '../../src/v2/adaptive/masterBank.ts';
import { createSyntheticConfig } from './fixtures/syntheticConfig.ts';
import { Q, createSyntheticQuestionBank } from './fixtures/syntheticQuestionBank.ts';
import { defaultModel, sampleModel } from './adaptive/helpers.ts';

type Mutable = Record<string, any>;

// ---------------------------------------------------------------------------
// Synthetic, test-only reviewers and rule
// ---------------------------------------------------------------------------
const TEST_REGISTRY: readonly ReviewerRegistryEntry[] = [
  { reviewerId: 'test-content-reviewer', roles: ['content'], expertise: 'Synthetic: software engineering practice', registeredOn: '2027-01-01', registeredBy: 'test-owner' },
  { reviewerId: 'test-language-reviewer', roles: ['language_fairness'], expertise: 'Synthetic: reading level and fairness', registeredOn: '2027-01-01', registeredBy: 'test-owner' },
  { reviewerId: 'test-dual-reviewer', roles: ['content', 'language_fairness'], expertise: 'Synthetic: both', registeredOn: '2027-01-01', registeredBy: 'test-owner' },
];
const TEST_RULE: ExpertReviewRule = { requiredRoles: ['content', 'language_fairness'], minDistinctApprovers: 2 };
const RATIONALE = 'The statement names one concrete activity, matches the target area and reads clearly at the intended level.';

function record(overrides: Partial<QuestionReview> & Record<string, unknown> = {}): QuestionReview {
  return {
    recordId: 'r1',
    questionId: 'q_test',
    questionVersion: 1,
    reviewerId: 'test-content-reviewer',
    role: 'content',
    decision: 'approved',
    revisionStatus: 'none_required',
    rationale: RATIONALE,
    date: '2027-02-01',
    contentHash: CONTENT_HASH,
    ...overrides,
    // Hardening 2026-12-20: a record's expertise must match the registry entry, so the default copies it.
    expertise: overrides.expertise ?? TEST_REGISTRY.find((e) => e.reviewerId === (overrides.reviewerId ?? 'test-content-reviewer'))?.expertise ?? 'Synthetic: unregistered',
  } as QuestionReview;
}
const languageApproval = (o: Partial<QuestionReview> = {}) => record({ recordId: 'r2', reviewerId: 'test-language-reviewer', role: 'language_fairness', date: '2027-02-02', ...o });

function question(reviews: readonly QuestionReview[] | undefined, version = 1): Question {
  return {
    id: 'q_test',
    type: 'rating',
    evidenceTypeId: 'ev_interest',
    text: 'Synthetic statement.',
    measures: { targetId: 'dom_alpha', pole: 'high' },
    scale: { points: 5, anchors: ['1', '2', '3', '4', '5'] },
    metadata: { version, status: 'reviewed', pool: 'core', author: 'test-author', ...(reviews === undefined ? {} : { reviews: [...reviews] }) },
    rubric: { purpose: 'Test-only purpose.' },
  } as unknown as Question;
}
/** Hash of the synthetic question's content (version and reviews are metadata, so excluded). */
const CONTENT_HASH = questionContentHash(question(undefined));
/** Test-only registrar and ledger (hardening 2026-12-20: both are required; production ones are empty). */
const TEST_AUTHORISERS = ['test-owner'];
const ledgerFor = (reviews: readonly QuestionReview[] | undefined): ReviewLedgerEntry[] =>
  (reviews ?? []).map((r) => ({ questionId: 'q_test', recordId: String(r.recordId), recordHash: reviewRecordHash(r) }));
const evaluate = (
  reviews: readonly QuestionReview[] | undefined,
  opts: { version?: number; registry?: readonly ReviewerRegistryEntry[]; rule?: ExpertReviewRule | null; asOf?: string; ledger?: readonly ReviewLedgerEntry[]; authorisers?: readonly string[] } = {}
) =>
  evaluateExpertReview(question(reviews, opts.version ?? 1), opts.registry ?? TEST_REGISTRY, opts.rule === undefined ? TEST_RULE : opts.rule, {
    ...(opts.asOf === undefined ? {} : { asOf: opts.asOf }),
    authorisers: opts.authorisers ?? TEST_AUTHORISERS,
    ledger: opts.ledger ?? ledgerFor(reviews),
  });

// ---------------------------------------------------------------------------
describe('review integrity — the repository state (nothing invented)', () => {
  it('has no registered reviewer and no approved sufficiency rule', () => {
    expect(REVIEWER_REGISTRY).toEqual([]);
    expect(Object.isFrozen(REVIEWER_REGISTRY)).toBe(true);
    expect(APPROVED_EXPERT_REVIEW_RULE).toBeNull();
  });

  it('no bank question has review evidence, and every item is sealed but not admissible', () => {
    const model = defaultModel();
    expect(model.items).toHaveLength(220);
    for (const item of model.items) {
      const e = releaseEvidence(item);
      expect(e.sealed).toBe(true);
      expect(e.admissible).toBe(false);
      expect(e.reasons.join(' ')).toMatch(/BLOCKED: no expert-review sufficiency rule/);
    }
    expect(analyseMasterBank(model).tiers.expertReviewed).toBe(0);
  });

  it('student release presents no question; the development demo is unchanged', () => {
    const student = replaySession(createAdaptiveEngine(defaultModel(), studentPolicy(), 's'), []);
    expect(student.next.kind).toBe('complete');
    expect(student.presentedCount).toBe(0);
    const dev = replaySession(createAdaptiveEngine(defaultModel(), devDraftPolicy(), 's'), []);
    expect(dev.next.kind).toBe('present');
  });
});

// ---------------------------------------------------------------------------
describe('review integrity — positive control (proves the negative tests can fail)', () => {
  it('two complete, registered, independent approvals for the current version qualify under a test rule', () => {
    const r = evaluate([record(), languageApproval()]);
    expect(r.blockers).toEqual([]);
    expect(r.qualifies).toBe(true);
    expect(r.approvers).toEqual(['test-content-reviewer', 'test-language-reviewer']);
  });
});

describe('review integrity — empty, incomplete or fabricated records never qualify', () => {
  it('without an approved rule nothing qualifies, however complete the records are', () => {
    const r = evaluate([record(), languageApproval()], { rule: null });
    expect(r.qualifies).toBe(false);
    expect(r.blockers[0]).toMatch(/BLOCKED/);
  });

  it.each([
    ['no reviews field', undefined],
    ['empty history', []],
  ])('%s', (_label, reviews) => {
    expect(evaluate(reviews as QuestionReview[] | undefined).qualifies).toBe(false);
  });

  it.each(['recordId', 'questionId', 'questionVersion', 'expertise', 'rationale', 'revisionStatus', 'reviewerId', 'role', 'decision', 'date'])(
    'a record missing "%s" blocks qualification',
    (field) => {
      const incomplete = { ...record() } as Record<string, unknown>;
      delete incomplete[field];
      expect(evaluate([incomplete as unknown as QuestionReview, languageApproval()]).qualifies).toBe(false);
    }
  );

  it.each([
    ['blank expertise', { expertise: '   ' }],
    ['wrong question', { questionId: 'q_other' }],
    ['version not yet written', { questionVersion: 2 }],
    ['version zero', { questionVersion: 0 }],
    ['unknown decision', { decision: 'rubber-stamped' }],
    ['impossible date', { date: '2027-02-30' }],
    ['approval with outstanding revisions', { revisionStatus: 'required' }],
    ['invalid record id', { recordId: '' }],
  ])('%s blocks qualification', (_label, change) => {
    expect(evaluate([record(change as Partial<QuestionReview>), languageApproval()]).qualifies).toBe(false);
  });

  it.each(['', '   ', 'ok', 'Approved.', 'LGTM', 'TODO: write the reasons later for this item please', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do', 'fine fine fine fine fine fine fine fine fine fine fine', 'TBD'])(
    'placeholder or token rationale %j blocks qualification',
    (text) => {
      expect(rationaleProblem(text)).toBeDefined();
      expect(evaluate([record({ rationale: text }), languageApproval()]).qualifies).toBe(false);
    }
  );

  it('accepts a real written rationale', () => {
    expect(rationaleProblem(RATIONALE)).toBeUndefined();
  });

  it('a reviewer who is not in the registry (a fabricated reviewer) blocks qualification', () => {
    const r = evaluate([record({ reviewerId: 'test-invented-person' }), languageApproval()]);
    expect(r.qualifies).toBe(false);
    expect(r.blockers.join(' ')).toMatch(/not in the reviewer registry/);
  });

  it('with the repository registry (empty), even complete records cannot qualify under a test rule', () => {
    expect(evaluate([record(), languageApproval()], { registry: REVIEWER_REGISTRY }).qualifies).toBe(false);
  });

  it('a reviewer acting outside their registered role blocks qualification', () => {
    const r = evaluate([record(), languageApproval({ reviewerId: 'test-content-reviewer', role: 'language_fairness', supersedes: 'r1' })]);
    expect(r.qualifies).toBe(false);
    expect(r.blockers.join(' ')).toMatch(/not registered for role/);
  });

  it('a review dated before the reviewer was registered blocks qualification', () => {
    expect(evaluate([record({ date: '2026-12-31' }), languageApproval()]).qualifies).toBe(false);
  });

  it('the question author cannot review their own question', () => {
    const registry = [...TEST_REGISTRY, { reviewerId: 'test-author', roles: ['content'], expertise: 'x', registeredOn: '2027-01-01', registeredBy: 'test-owner' } as ReviewerRegistryEntry];
    expect(evaluate([record({ reviewerId: 'test-author' }), languageApproval()], { registry }).qualifies).toBe(false);
  });

  it.each([
    ['self-registered reviewer', [{ ...TEST_REGISTRY[0]!, registeredBy: 'test-content-reviewer' }, TEST_REGISTRY[1]!]],
    ['duplicate registry entry', [TEST_REGISTRY[0]!, TEST_REGISTRY[0]!, TEST_REGISTRY[1]!]],
    ['registry entry without roles', [{ ...TEST_REGISTRY[0]!, roles: [] }, TEST_REGISTRY[1]!]],
    ['registry entry with an invented role', [{ ...TEST_REGISTRY[0]!, roles: ['superuser'] }, TEST_REGISTRY[1]!]],
    ['registry entry with a blank expertise', [{ ...TEST_REGISTRY[0]!, expertise: ' ' }, TEST_REGISTRY[1]!]],
  ])('an invalid registry (%s) admits nobody', (_label, registry) => {
    expect(registryProblems(registry as ReviewerRegistryEntry[]).length).toBeGreaterThan(0);
    expect(evaluate([record(), languageApproval()], { registry: registry as ReviewerRegistryEntry[] }).qualifies).toBe(false);
  });

  it('one reviewer cannot satisfy two required roles', () => {
    const dual = (o: Partial<QuestionReview>) => record({ reviewerId: 'test-dual-reviewer', ...o });
    const r = evaluate([dual({}), dual({ recordId: 'r2', role: 'language_fairness', date: '2027-02-02', supersedes: 'r1' })]);
    expect(r.qualifies).toBe(false);
  });

  it('a single approval does not meet a two-approver rule', () => {
    expect(evaluate([record()]).qualifies).toBe(false);
  });

  it('a review dated in the future is rejected when a reference date is given', () => {
    expect(evaluate([record(), languageApproval()], { asOf: '2027-02-01' }).qualifies).toBe(false);
    expect(evaluate([record(), languageApproval()], { asOf: '2027-03-01' }).qualifies).toBe(true);
  });
});

describe('review integrity — versions and history', () => {
  // Hardening 2026-12-20 (audit H-3, A4): an objection cannot be left behind by raising the version.
  it('an objection on an earlier version is carried forward past a version bump (evaluator layer)', () => {
    const objection = languageApproval({ decision: 'changes_requested', revisionStatus: 'required' });
    const contentV2 = record({ recordId: 'r3', questionVersion: 2, supersedes: 'r1', date: '2027-02-05' });
    const r = evaluate([record(), objection, contentV2], { version: 2, rule: { requiredRoles: ['content'], minDistinctApprovers: 1 } });
    expect(r.qualifies).toBe(false);
    expect(r.blockers.join(' ')).toMatch(/requested changes on version 1 and has not reviewed since/);
    // Positive control: once the objector approves version 2, it qualifies under the same rule.
    const resolved = languageApproval({ recordId: 'r4', questionVersion: 2, supersedes: 'r2', date: '2027-02-06' });
    expect(evaluate([record(), objection, contentV2, resolved], { version: 2, rule: { requiredRoles: ['content'], minDistinctApprovers: 1 } }).qualifies).toBe(true);
  });

  it('a wording change without a version bump voids every approval (content hash)', () => {
    const q = question([record(), languageApproval()]);
    (q as unknown as Mutable).text = 'Synthetic statement, reworded.';
    const r = evaluateExpertReview(q, TEST_REGISTRY, TEST_RULE, { authorisers: TEST_AUTHORISERS, ledger: ledgerFor([record(), languageApproval()]) });
    expect(r.qualifies).toBe(false);
    expect(r.blockers.join(' ')).toMatch(/contentHash does not match the current question content/);
  });

  it('a deleted record that is still in the ledger blocks the question; a record missing from the ledger does not count', () => {
    const dissent = languageApproval({ recordId: 'r3', decision: 'changes_requested', revisionStatus: 'required', supersedes: 'r2', date: '2027-02-03' });
    const full = [record(), languageApproval(), dissent];
    const deleted = evaluate([record(), languageApproval()], { ledger: ledgerFor(full) });
    expect(deleted.qualifies).toBe(false);
    expect(deleted.blockers.join(' ')).toMatch(/ledger record "r3" is missing/);
    const unledgered = evaluate([record(), languageApproval()], { ledger: ledgerFor([record()]) });
    expect(unledgered.blockers.join(' ')).toMatch(/"r2" is not in the review ledger/);
    const noLedger = evaluateExpertReview(question([record(), languageApproval()]), TEST_REGISTRY, TEST_RULE, { authorisers: TEST_AUTHORISERS });
    expect(noLedger.blockers.join(' ')).toMatch(/no review ledger was supplied/);
  });

  it('registry entries need an authorised registrar; IDs are compared ignoring case and spaces; expertise must match', () => {
    expect(evaluate([record(), languageApproval()], { authorisers: [] }).blockers.join(' ')).toMatch(/not an authorised registrar/);
    const mutual = TEST_REGISTRY.map((e, i) => ({ ...e, registeredBy: i === 0 ? 'test-language-reviewer' : 'test-content-reviewer' }));
    expect(evaluate([record(), languageApproval()], { registry: mutual }).blockers.join(' ')).toMatch(/not an authorised registrar/);
    const q = question([record({ reviewerId: 'test-content-reviewer' }), languageApproval()]);
    (q as unknown as Mutable).metadata.author = ' TEST-Content-Reviewer ';
    expect(evaluateExpertReview(q, TEST_REGISTRY, TEST_RULE, { authorisers: TEST_AUTHORISERS, ledger: ledgerFor(q.metadata.reviews) }).blockers.join(' ')).toMatch(/the reviewer is the question author/);
    expect(evaluate([record({ expertise: 'Anything at all' }), languageApproval()]).blockers.join(' ')).toMatch(/expertise does not match the registry/);
  });

  it('approvals of an older version do not carry over to a changed question', () => {
    const r = evaluate([record(), languageApproval()], { version: 2 });
    expect(r.qualifies).toBe(false);
    expect(r.blockers.join(' ')).toMatch(/no approval for the current version/);
  });

  it('an unresolved change request blocks, and a later superseding approval resolves it (history kept)', () => {
    const request = record({ decision: 'changes_requested', revisionStatus: 'required' });
    expect(evaluate([request, languageApproval()]).qualifies).toBe(false);
    const followUp = record({ recordId: 'r3', revisionStatus: 'completed', date: '2027-02-03', supersedes: 'r1' });
    const r = evaluate([request, languageApproval(), followUp]);
    expect(r.blockers).toEqual([]);
    expect(r.qualifies).toBe(true);
  });

  it('a second record by the same reviewer that does not supersede the first (a silent overwrite) blocks', () => {
    const second = record({ recordId: 'r3', date: '2027-02-03' });
    expect(evaluate([record({ decision: 'changes_requested', revisionStatus: 'required' }), languageApproval(), second]).qualifies).toBe(false);
  });

  it('a reused record ID blocks', () => {
    expect(evaluate([record(), languageApproval({ recordId: 'r1' })]).qualifies).toBe(false);
  });

  it('history must read oldest first', () => {
    expect(evaluate([record({ date: '2027-02-05' }), languageApproval({ date: '2027-02-02' })]).qualifies).toBe(false);
  });

  it('detects deleted, edited, reordered and removed history between two bank versions, and accepts appends', () => {
    const before = { questions: [question([record(), languageApproval()])] };
    expect(reviewHistoryViolations(before, { questions: [question([record(), languageApproval(), record({ recordId: 'r3', date: '2027-03-01', supersedes: 'r1' })])] })).toEqual([]);
    expect(reviewHistoryViolations(before, { questions: [question([record()])] }).join(' ')).toMatch(/deleted/);
    expect(reviewHistoryViolations(before, { questions: [question([record({ decision: 'changes_requested' }), languageApproval()])] }).join(' ')).toMatch(/changed or reordered/);
    expect(reviewHistoryViolations(before, { questions: [question([languageApproval(), record()])] }).join(' ')).toMatch(/changed or reordered/);
    expect(reviewHistoryViolations(before, { questions: [] }).join(' ')).toMatch(/was removed/);
  });
});

// ---------------------------------------------------------------------------
describe('question-bank validator — review status needs a review record (regression)', () => {
  const config = (): V2Config => {
    const r = validateV2Config(createSyntheticConfig());
    if (!r.ok) throw new Error('synthetic config invalid');
    return r.config;
  };
  const validate = (edit: (b: Mutable) => void): QuestionBankValidationResult => {
    const b = createSyntheticQuestionBank() as Mutable;
    edit(b);
    return validateQuestionBank(b, config());
  };
  const codes = (r: QuestionBankValidationResult) => (r.ok ? [] : r.issues.map((i) => `${i.code} ${i.path}`));
  const meta = (b: Mutable, i: number = Q.ratingDomain) => b.questions[i].metadata;
  const statusPath = (i: number = Q.ratingDomain) => `questions[${i}].metadata.status`;

  it.each([
    ['"reviewed" with no reviews field', (b: Mutable) => { delete meta(b).reviews; }, statusPath()],
    ['"reviewed" with an empty history', (b: Mutable) => { meta(b).reviews = []; }, statusPath()],
    ['"reviewed" with only change requests', (b: Mutable) => { for (const r of meta(b).reviews) r.decision = 'changes_requested'; }, statusPath()],
    ['"active" with no reviews', (b: Mutable) => { meta(b, Q.ratingFacet).status = 'active'; }, statusPath(Q.ratingFacet)],
  ])('rejects status %s', (_label, edit, path) => {
    expect(codes(validate(edit))).toContain(`REVIEW_RECORD_REQUIRED ${path}`);
  });

  it('still accepts a reviewed question with an approved record, and draft questions without reviews', () => {
    expect(validate(() => {}).ok).toBe(true);
  });

  const base = `questions[${Q.ratingDomain}].metadata.reviews`;
  it.each([
    ['questionId of another question', (b: Mutable) => { meta(b).reviews[0].questionId = 'q_other'; }, `REVIEW_RECORD_INCONSISTENT ${base}[0].questionId`],
    ['questionVersion ahead of the question', (b: Mutable) => { meta(b).reviews[0].questionVersion = 2; }, `REVIEW_RECORD_INCONSISTENT ${base}[0].questionVersion`],
    ['questionVersion zero', (b: Mutable) => { meta(b).reviews[0].questionVersion = 0; }, `INVALID_VERSION ${base}[0].questionVersion`],
    ['blank rationale', (b: Mutable) => { meta(b).reviews[0].rationale = '  '; }, `INVALID_TYPE ${base}[0].rationale`],
    ['blank expertise', (b: Mutable) => { meta(b).reviews[0].expertise = ''; }, `INVALID_TYPE ${base}[0].expertise`],
    ['unknown revision status', (b: Mutable) => { meta(b).reviews[0].revisionStatus = 'waived'; }, `INVALID_ENUM_VALUE ${base}[0].revisionStatus`],
    ['approval with revisions required', (b: Mutable) => { meta(b).reviews[0].revisionStatus = 'required'; }, `REVIEW_RECORD_INCONSISTENT ${base}[0].revisionStatus`],
    ['change request marked complete', (b: Mutable) => { Object.assign(meta(b).reviews[0], { decision: 'changes_requested', revisionStatus: 'completed' }); }, `REVIEW_RECORD_INCONSISTENT ${base}[0].revisionStatus`],
    ['duplicate record ID', (b: Mutable) => { meta(b).reviews[0].recordId = 'rec-1'; meta(b).reviews[1].recordId = 'rec-1'; }, `DUPLICATE_ID ${base}[1].recordId`],
    ['supersedes an unknown record', (b: Mutable) => { meta(b).reviews[1].supersedes = 'rec-x'; }, `REVIEW_RECORD_INCONSISTENT ${base}[1].supersedes`],
    ['supersedes a later record', (b: Mutable) => { meta(b).reviews[0].supersedes = 'rec-2'; meta(b).reviews[1].recordId = 'rec-2'; }, `REVIEW_RECORD_INCONSISTENT ${base}[0].supersedes`],
    ['supersedes another reviewer\'s record', (b: Mutable) => { meta(b).reviews[0].recordId = 'rec-1'; meta(b).reviews[1].supersedes = 'rec-1'; }, `REVIEW_RECORD_INCONSISTENT ${base}[1].supersedes`],
    ['an unknown review field', (b: Mutable) => { meta(b).reviews[0].approvedBySystem = true; }, `UNKNOWN_FIELD ${base}[0].approvedBySystem`],
  ])('rejects %s', (_label, edit, expected) => {
    expect(codes(validate(edit))).toContain(expected);
  });

  it('accepts a complete audit record (the new fields are optional and additive)', () => {
    const r = validate((b) => {
      Object.assign(meta(b).reviews[0], { recordId: 'rec-1', questionId: 'q_rating_domain', questionVersion: 1, expertise: 'Synthetic', rationale: RATIONALE, revisionStatus: 'none_required' });
    });
    expect(codes(r)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
describe('student release gate — bypass attempts (regression)', () => {
  const allExpert = () => Object.fromEntries(defaultModel().items.map((i) => [i.id, 'expert_reviewed' as const]));

  function handBuilt(source: ItemModel): ItemModel {
    const items = source.items.map((i) => ({ ...i, lifecycle: 'expert_reviewed' as const, bankLifecycle: 'expert_reviewed' as const }));
    const ratingsByTarget = new Map<string, AdaptiveItem[]>();
    for (const i of items) if (i.kind === 'rating' && i.targetId !== null) ratingsByTarget.set(i.targetId, [...(ratingsByTarget.get(i.targetId) ?? []), i]);
    return { ...source, items, byId: new Map(items.map((i) => [i.id, i])), ratingsByTarget, learningItems: items.filter((i) => i.kind === 'rating' && i.channel === 'learning'), experienceItems: items.filter((i) => i.kind === 'experience'), unauditedPromotions: [] };
  }

  it('B1: lifecycle overrides are still refused for student release', () => {
    expect(() => createAdaptiveEngine(sampleModel({ lifecycleOverrides: allExpert() }), studentPolicy(), 's')).toThrow(/unaudited override/);
  });

  it('B2: a hand-built or copied model with "expert_reviewed" items is refused', () => {
    const fake = handBuilt(defaultModel());
    expect(isSealedItemModel(fake)).toBe(false);
    expect(() => createAdaptiveEngine(fake, studentPolicy(), 's')).toThrow(/not produced by buildItemModel/);
    expect(() => createAdaptiveEngine({ ...defaultModel() }, studentPolicy(), 's')).toThrow(/not produced by buildItemModel/);
  });

  it('B2 (development): hand-built models still work for development policies, labelled as drafts', () => {
    expect(() => createAdaptiveEngine(handBuilt(defaultModel()), devDraftPolicy(), 's')).not.toThrow();
  });

  it('B3: an engine object rebuilt by hand with a fake model is refused when a session runs', () => {
    const real = createAdaptiveEngine(defaultModel(), studentPolicy(), 's');
    const forged: AdaptiveEngine = { ...real, model: handBuilt(defaultModel()) };
    expect(() => replaySession(forged, [])).toThrow(/not produced by buildItemModel/);
    expect(() => explainSession(forged, [])).toThrow(/not produced by buildItemModel/);
  });

  it('B4: an engine object with the student policy ID but a draft release level is refused when a session runs', () => {
    const real = createAdaptiveEngine(defaultModel(), studentPolicy(), 's');
    const forged: AdaptiveEngine = { ...real, policy: withPolicy(studentPolicy(), { minReleaseStatus: 'draft' }) };
    expect(() => replaySession(forged, [])).toThrow(/cannot admit draft questions/);
  });

  it('B5: the lookups inside a built model cannot be changed through their own methods', () => {
    const model = sampleModel();
    const item = model.items[0]!;
    expect(() => (model.byId as Map<string, AdaptiveItem>).set(item.id, { ...item, lifecycle: 'expert_reviewed' })).toThrow(TypeError);
    expect(() => (model.byId as Map<string, AdaptiveItem>).delete(item.id)).toThrow(TypeError);
    expect(() => (model.ratingsByTarget as Map<string, readonly AdaptiveItem[]>).clear()).toThrow(TypeError);
    for (const list of model.ratingsByTarget.values()) expect(Object.isFrozen(list)).toBe(true);
    expect(model.byId.get(item.id)).toBe(item);
  });

  it('B6: substituted items smuggled in past the lookup guard are never presented to students', () => {
    const model = sampleModel();
    // Deliberate low-level tampering: bypass the read-only lookup and the frozen lists.
    for (const [target, list] of model.ratingsByTarget) {
      Map.prototype.set.call(model.ratingsByTarget, target, list.map((i) => ({ ...i, lifecycle: 'expert_reviewed' as const, bankLifecycle: 'expert_reviewed' as const })));
    }
    const fakeItem = model.ratingsByTarget.values().next().value![0]!;
    expect(releaseEvidence(fakeItem).sealed).toBe(false);
    expect(releaseEvidence(fakeItem).admissible).toBe(false);
    const snapshot = replaySession(createAdaptiveEngine(model, studentPolicy(), 's'), []);
    expect(snapshot.next.kind).toBe('complete');
    expect(snapshot.presentedCount).toBe(0);
  });

  it('B7: a bank question carrying well-formed (synthetic) review records is still not admissible: no registry entry, no approved rule', () => {
    const model = sampleModel({}, (bank) => {
      const q = bank.questions[0] as Mutable;
      q.metadata.status = 'reviewed';
      q.metadata.reviews = [
        { ...record({ questionId: q.id }), reviewerId: 'test-content-reviewer' },
        { ...languageApproval({ questionId: q.id }) },
      ];
    });
    const item = model.byId.get('int_ui_frontend_1')!;
    expect(item.lifecycle).toBe('content_reviewed');
    const e = releaseEvidence(item);
    expect(e.admissible).toBe(false);
    expect(e.reasons.join(' ')).toMatch(/BLOCKED/);
    expect(e.reasons.join(' ')).toMatch(/not in the reviewer registry/);
    expect(replaySession(createAdaptiveEngine(model, studentPolicy(), 's'), []).presentedCount).toBe(0);
  });

  it('B8: a development policy that requires expert review gets the same item-level gate as the student policy', () => {
    const strictDev = withPolicy(devDraftPolicy(), { policyId: 'dev-strict', minReleaseStatus: 'expert_reviewed' });
    const model = sampleModel();
    for (const [target, list] of model.ratingsByTarget) {
      Map.prototype.set.call(model.ratingsByTarget, target, list.map((i) => ({ ...i, lifecycle: 'expert_reviewed' as const, bankLifecycle: 'expert_reviewed' as const })));
    }
    expect(replaySession(createAdaptiveEngine(model, strictDev, 's'), []).presentedCount).toBe(0);
  });

  // B6 and B8 also stop at the engine's "no eligible scored item" check, which reads the frozen
  // model.items. The item-level rule below is the layer that matters once a bank status can map to
  // expert_reviewed (RD-6), so it is tested directly.
  it('item-level gate: an expert-level status without admissible review evidence is refused at student level', () => {
    const promoted = sampleModel({ lifecycleOverrides: { int_ui_frontend_1: 'expert_reviewed' } }).byId.get('int_ui_frontend_1')!;
    const fake = { ...defaultModel().byId.get('int_ui_frontend_1')!, lifecycle: 'expert_reviewed' as const, bankLifecycle: 'expert_reviewed' as const };
    const strictDev = withPolicy(devDraftPolicy(), { policyId: 'dev-strict', minReleaseStatus: 'expert_reviewed' });
    for (const item of [promoted, fake]) {
      expect(admissibleUnder(item, studentPolicy())).toBe(false);
      expect(admissibleUnder(item, strictDev)).toBe(false);
      expect(admissibleUnder(item, devDraftPolicy())).toBe(true); // development demo: status only, shown as DRAFT
    }
    expect(releaseEvidence(promoted).reasons.join(' ')).toMatch(/does not come from the question bank/);
    expect(releaseEvidence(fake).reasons.join(' ')).toMatch(/not created by buildItemModel/);
    for (const item of defaultModel().items) expect(admissibleUnder(item, studentPolicy())).toBe(false);
  });
});

// ---------------------------------------------------------------------------
describe('old-style review records: validator and release gate differ on purpose (verification F-8)', () => {
  // An old-style record has no questionVersion, rationale or contentHash (written before those fields existed).
  const oldStyle = (reviewerId: string, role: 'content' | 'language_fairness', date: string) => ({ reviewerId, role, decision: 'approved', date }) as unknown as QuestionReview;

  it('the validator still accepts old-style records for the content-review status "reviewed" (synthetic fixture)', () => {
    const cfg = validateV2Config(createSyntheticConfig());
    if (!cfg.ok) throw new Error('synthetic config invalid');
    const result = validateQuestionBank(createSyntheticQuestionBank(), cfg.config);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const q = result.bank.questions[Q.ratingDomain]!;
    expect(q.id).toBe('q_rating_domain');
    expect(q.metadata.status).toBe('reviewed');
    expect(q.metadata.reviews!.every((r) => !('questionVersion' in r) && !('rationale' in r))).toBe(true);
  });

  it('"reviewed" maps to content_reviewed, which is below the student release level, so such a question never reaches a student', async () => {
    const { bankStatusLifecycle } = await import('../../src/v2/review/releaseGate.ts');
    const { meetsReleaseStatus, STUDENT_MIN_RELEASE_STATUS } = await import('../../src/v2/adaptive/policy.ts');
    expect(bankStatusLifecycle('reviewed')).toBe('content_reviewed');
    expect(STUDENT_MIN_RELEASE_STATUS).toBe('expert_reviewed');
    expect(meetsReleaseStatus('content_reviewed', STUDENT_MIN_RELEASE_STATUS)).toBe(false);
  });

  it('even with registered test reviewers, an approved rule and a matching ledger, old-style records never qualify as expert review', () => {
    const reviews = [oldStyle('test-content-reviewer', 'content', '2027-02-01'), oldStyle('test-language-reviewer', 'language_fairness', '2027-02-02')];
    const r = evaluateExpertReview(question(reviews), TEST_REGISTRY, TEST_RULE, { authorisers: TEST_AUTHORISERS, ledger: [] });
    expect(r.qualifies).toBe(false);
    expect(r.approvers).toEqual([]);
    expect(r.blockers.join('\n')).toContain('questionVersion is missing or invalid');
  });
});
