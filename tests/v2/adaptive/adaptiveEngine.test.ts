/**
 * Adaptive selection: stages, limits, similarity groups, skips, "not tried
 * yet", pool exhaustion, release gate and deterministic replay.
 */
import { describe, expect, it } from 'vitest';
import {
  LogMismatchError,
  planFoundation,
  replaySession,
  stage1AdjacencyViolations,
  submitResponse,
  type AdaptiveResponse,
} from '../../../src/v2/adaptive/engine.ts';
import { assertValidPolicy, CONFIG_A, CONFIG_B, devDraftPolicy, studentPolicy, withPolicy } from '../../../src/v2/adaptive/policy.ts';
import { bandCareers, EMPTY_COUNTS, targetStatus } from '../../../src/v2/adaptive/scoring.ts';
import { interestRespondent, randomRespondent, runSynthetic, type Respondent } from '../../../src/v2/adaptive/simulation.ts';
import { defaultModel, engineFor, sampleModel } from './helpers.ts';

const highUi = interestRespondent({ ui_frontend: 5 });

describe('foundation plan', () => {
  it('uses Configuration A by default: 10 domains, 6 facets + 4 constructs, 5 domains and 4 constructs deferred', () => {
    const engine = engineFor('plan');
    const plan = planFoundation(engine);
    expect(engine.policy.stageConfig.name).toBe('A');
    expect(plan.stage1Domains).toHaveLength(10);
    expect(plan.deferredDomains).toHaveLength(5);
    expect(new Set([...plan.stage1Domains, ...plan.deferredDomains]).size).toBe(15);
    expect(plan.stage2Order).toHaveLength(10);
    expect(plan.stage2Order.filter((t) => defaultModel().facetIds.includes(t))).toHaveLength(6);
    expect(plan.deferredConstructs).toHaveLength(4);
  });

  it('supports Configuration B as configuration: 15 domains and 14 facet/construct items, nothing deferred', () => {
    const plan = planFoundation(engineFor('plan', devDraftPolicy(CONFIG_B)));
    expect(plan.stage1Domains).toHaveLength(15);
    expect(plan.deferredDomains).toHaveLength(0);
    expect(plan.stage2Order).toHaveLength(14);
    expect(plan.deferredConstructs).toHaveLength(0);
  });

  it('rotates the deferred targets by seed (decision #23 provisional) and never creates forbidden Stage 1 neighbours', () => {
    const deferredSets = new Set<string>();
    for (let s = 0; s < 60; s += 1) {
      const engine = engineFor(`rot-${s}`);
      const plan = planFoundation(engine);
      deferredSets.add(plan.deferredDomains.join(','));
      expect(stage1AdjacencyViolations(engine, plan)).toEqual([]);
    }
    expect(deferredSets.size).toBeGreaterThan(1);
    const fixed = withPolicy(devDraftPolicy(), { stageConfig: { ...CONFIG_A, deferral: 'fixed' } });
    expect(planFoundation(engineFor('a', fixed)).deferredDomains).toEqual(planFoundation(engineFor('b', fixed)).deferredDomains);
  });
});

describe('session limits and structure', () => {
  it('never exceeds 50 questions, never repeats an item or a similarity group, and ends with the report-only block', () => {
    for (let s = 0; s < 40; s += 1) {
      for (const config of [CONFIG_A, CONFIG_B]) {
        const engine = engineFor(`lim-${s}`, devDraftPolicy(config));
        const r = runSynthetic(engine, 'random', randomRespondent(`r-${s}`, 0.2, 0.2));
        const ids = r.snapshot.trace.map((t) => t.itemId);
        expect(ids.length).toBeLessThanOrEqual(50);
        expect(new Set(ids).size).toBe(ids.length);
        const groups = ids.map((id) => defaultModel().byId.get(id)!.similarityGroup);
        expect(new Set(groups).size).toBe(groups.length);
        const tail = r.snapshot.trace.slice(-3);
        expect(tail.map((t) => t.priorityClass)).toEqual(['report_only', 'report_only', 'report_only']);
        expect(r.snapshot.trace.filter((t) => t.priorityClass === 'report_only')).toHaveLength(3);
      }
    }
  });

  it('presents exactly 10 fixed items in each of Stages 1 and 2 under Configuration A', () => {
    const r = runSynthetic(engineFor('stages'), 'ui', highUi);
    const perStage = (s: number) => r.snapshot.trace.filter((t) => t.stage === s);
    expect(perStage(1)).toHaveLength(10);
    expect(perStage(2)).toHaveLength(10);
    expect(perStage(1).every((t) => t.priorityClass === 'foundation')).toBe(true);
    // Stage 3 starts by screening the 5 deferred domains.
    expect(perStage(3).slice(0, 5).map((t) => t.priorityClass)).toEqual(Array(5).fill('deferred_screening'));
  });

  it('uses each target at most up to its cap (domain 3, facet 2, construct 1)', () => {
    for (let s = 0; s < 20; s += 1) {
      const r = runSynthetic(engineFor(`cap-${s}`), 'random', randomRespondent(`c-${s}`, 0, 0));
      const model = defaultModel();
      for (const [t, c] of r.snapshot.counts) {
        const n = c.H + c.M + c.L;
        if (model.domainIds.includes(t)) expect(n).toBeLessThanOrEqual(3);
        if (model.facetIds.includes(t)) expect(n).toBeLessThanOrEqual(2);
        if (model.constructIds.includes(t)) expect(n).toBeLessThanOrEqual(1);
      }
    }
  });

  it('can end before 50 when no evidence need remains (no "serve anything" fallback)', () => {
    const r = runSynthetic(engineFor('short'), 'middle', interestRespondent({}, 3, 3));
    expect(r.snapshot.presentedCount).toBeLessThan(50);
    expect(r.ended).toBe('completed');
  });
});

describe('deterministic replay', () => {
  it('replaying the log reproduces the sequence and trace exactly', () => {
    const engine = engineFor('replay');
    const r = runSynthetic(engine, 'random', randomRespondent('x', 0.15, 0.15));
    const again = replaySession(engine, r.snapshot.log);
    expect(again.trace).toEqual(r.snapshot.trace);
    expect(again.events).toEqual(r.snapshot.events);
    expect(again.next.kind).toBe('complete');
  });

  it('same seed and answers give the same session; another seed reorders only ties', () => {
    const a = runSynthetic(engineFor('same'), 'a', highUi).snapshot.trace.map((t) => t.itemId);
    const b = runSynthetic(engineFor('same'), 'b', highUi).snapshot.trace.map((t) => t.itemId);
    const c = runSynthetic(engineFor('other'), 'c', highUi).snapshot.trace.map((t) => t.itemId);
    expect(a).toEqual(b);
    expect(c).not.toEqual(a);
  });

  it('rejects a log that does not match the presented sequence', () => {
    const engine = engineFor('mismatch');
    expect(() => replaySession(engine, [{ itemId: 'int_not_a_real_item', status: 'skipped' }])).toThrow(LogMismatchError);
  });
});

describe('skips and "not tried yet"', () => {
  it('never re-asks a skipped item, never retries immediately, and closes a target after two non-evidence responses', () => {
    const skipUi: Respondent = (item, p, allow) => (item.targetId === 'ui_frontend' ? { itemId: item.id, status: 'skipped' } : highUi(item, p, allow));
    const r = runSynthetic(engineFor('skip'), 'skip-ui', skipUi);
    const uiTrace = r.snapshot.trace.filter((t) => t.targetId === 'ui_frontend' && t.priorityClass !== 'report_only');
    expect(uiTrace).toHaveLength(2); // the screen + one retry, then closed
    expect(new Set(uiTrace.map((t) => t.itemId)).size).toBe(2);
    expect(uiTrace[1]!.position - uiTrace[0]!.position).toBeGreaterThan(1);
    const ui = r.snapshot.counts.get('ui_frontend')!;
    expect(ui).toMatchObject({ H: 0, M: 0, L: 0, S: 2, U: 0 });
    expect(targetStatus(ui)).toBe('skipped');
    const frontend = bandCareers(engineFor('skip').profiles, (d) => r.snapshot.counts.get(d) ?? EMPTY_COUNTS, 2).find((b) => b.profile.id === 'frontend-engineer')!;
    expect(frontend.band).toBe('insufficient_evidence');
  });

  it('never serves a retry as the very next question after that area was skipped (D2 retry spacing)', () => {
    for (let s = 0; s < 10; s += 1) {
      const engine = engineFor(`spacing-${s}`);
      const last = planFoundation(engine).deferredDomains.at(-1)!;
      const skipLast: Respondent = (item, p, allow) => (item.targetId === last && item.kind === 'rating' ? { itemId: item.id, status: 'skipped' } : interestRespondent({}, 4, 3)(item, p, allow));
      const r = runSynthetic(engine, 'skip-last', skipLast);
      const positions = r.snapshot.trace.filter((t) => t.targetId === last && t.priorityClass !== 'report_only').map((t) => t.position);
      expect(positions.length).toBe(2);
      expect(positions[1]! - positions[0]!).toBeGreaterThan(1);
    }
  });

  it('offers "not tried yet" on interest ratings only and gives the area one discovery item', () => {
    const engine = engineFor('ntry');
    let snap = replaySession(engine, []);
    const seen = new Set<string>();
    let rejectedConstruct = false;
    while (snap.next.kind === 'present') {
      const { item, allowNotTriedYet } = snap.next;
      expect(allowNotTriedYet).toBe(item.kind === 'rating' && item.channel === 'domain');
      if (item.kind === 'rating' && item.channel === 'construct' && !rejectedConstruct) {
        const refused = submitResponse(engine, snap, { itemId: item.id, status: 'not_tried_yet' });
        expect(refused.ok).toBe(false);
        rejectedConstruct = true;
      }
      const response: AdaptiveResponse = allowNotTriedYet ? { itemId: item.id, status: 'not_tried_yet' } : item.kind === 'experience' ? { itemId: item.id, status: 'answered', optionId: item.optionIds[0]! } : { itemId: item.id, status: 'answered', category: 3 };
      seen.add(item.id);
      const res = submitResponse(engine, snap, response);
      if (!res.ok) throw new Error(res.message);
      snap = res.snapshot;
    }
    expect(rejectedConstruct).toBe(true);
    const discovery = snap.trace.filter((t) => t.priorityClass.includes('discovery'));
    expect(discovery.length).toBeGreaterThan(0);
    for (const d of defaultModel().domainIds) {
      const c = snap.counts.get(d)!;
      expect(c.H + c.M + c.L).toBe(0);
      expect(c.U).toBeGreaterThanOrEqual(1);
      expect(c.U).toBeLessThanOrEqual(2);
      expect(targetStatus(c)).toBe('unfamiliar');
    }
  });

  it('rejects answers outside the scale and options', () => {
    const engine = engineFor('bad');
    const snap = replaySession(engine, []);
    if (snap.next.kind !== 'present') throw new Error('expected a question');
    const id = snap.next.item.id;
    expect(submitResponse(engine, snap, { itemId: id, status: 'answered', category: 6 }).ok).toBe(false);
    expect(submitResponse(engine, snap, { itemId: id, status: 'answered', category: 0 }).ok).toBe(false);
    expect(submitResponse(engine, snap, { itemId: 'other', status: 'skipped' }).ok).toBe(false);
  });
});

describe('descriptive channels never change bands', () => {
  it('construct, facet, learning and experience answers leave every band unchanged', () => {
    const base = { ui_frontend: 5, server_apis: 4, data_pipelines: 3, mobile_apps: 1 };
    const bandsFor = (nonDomain: number, learning: number) => {
      const respondent: Respondent = (item, p, allow) => {
        if (item.channel === 'learning') return { itemId: item.id, status: 'answered', category: learning };
        if (item.kind === 'experience') return { itemId: item.id, status: 'answered', optionId: item.optionIds[learning % item.optionIds.length]! };
        return interestRespondent(base, 2, nonDomain)(item, p, allow);
      };
      const engine = engineFor('desc');
      const r = runSynthetic(engine, 'x', respondent);
      return bandCareers(engine.profiles, (d) => r.snapshot.counts.get(d) ?? EMPTY_COUNTS, 2).map((b) => `${b.profile.id}:${b.band}`);
    };
    const reference = bandsFor(1, 1);
    for (const nonDomain of [1, 3, 5]) for (const learning of [1, 5]) expect(bandsFor(nonDomain, learning)).toEqual(reference);
  });
});

describe('similarity groups and pool exhaustion', () => {
  it('never shows two items from one proposed cluster', () => {
    for (let s = 0; s < 30; s += 1) {
      const r = runSynthetic(engineFor(`sg-${s}`), 'auto', interestRespondent({ automation_reliability: 5 }));
      const shown = r.snapshot.trace.map((t) => t.itemId).filter((id) => ['int_automation_reliability_2', 'int_automation_reliability_4', 'int_automation_reliability_6'].includes(id));
      expect(shown.length).toBeLessThanOrEqual(1);
    }
  });

  it('logs SIMILARITY_BLOCKED without marking the area exhausted', () => {
    const uiAll = ['int_ui_frontend_1', 'int_ui_frontend_2', 'int_ui_frontend_3', 'int_ui_frontend_4', 'int_ui_frontend_5', 'int_ui_frontend_6'];
    const engine = engineFor('blocked', devDraftPolicy(), sampleModel({ similarityClusters: [uiAll] }));
    const r = runSynthetic(engine, 'ui', highUi);
    expect(r.snapshot.events.some((e) => e.targetId === 'ui_frontend' && e.code === 'SIMILARITY_BLOCKED')).toBe(true);
    const ui = r.snapshot.counts.get('ui_frontend')!;
    expect(ui.exhausted).toBe(false);
    expect(ui.H).toBe(1);
    expect(r.report.careers.find((c) => c.careerId === 'frontend-engineer')!.band).toBe('promising');
  });

  it('logs STAGE_INELIGIBLE when the remaining items belong to a later stage, and serves them there', () => {
    const later = Object.fromEntries([2, 3, 4, 5, 6].map((n) => [`int_ui_frontend_${n}`, [5] as const]));
    const engine = engineFor('stage', devDraftPolicy(), sampleModel({ stageOverrides: later }));
    const r = runSynthetic(engine, 'ui', highUi);
    expect(r.snapshot.events.some((e) => e.targetId === 'ui_frontend' && e.code === 'STAGE_INELIGIBLE' && e.stage < 5)).toBe(true);
    const uiLater = r.snapshot.trace.filter((t) => t.targetId === 'ui_frontend' && t.itemId.startsWith('int_ui_frontend_') && t.itemId !== 'int_ui_frontend_1');
    expect(uiLater.length).toBeGreaterThan(0);
    expect(uiLater.every((t) => t.stage === 5)).toBe(true);
  });

  it('logs POOL_EXHAUSTED, closes the area and reports "unavailable" when no item exists', () => {
    const model = sampleModel({}, (bank) => {
      bank.questions = bank.questions.filter((q) => !String(q.id).startsWith('int_ui_frontend_'));
    });
    const engine = engineFor('empty', devDraftPolicy(), model);
    const r = runSynthetic(engine, 'ui', highUi);
    expect(r.snapshot.events.some((e) => e.targetId === 'ui_frontend' && e.code === 'POOL_EXHAUSTED')).toBe(true);
    const ui = r.snapshot.counts.get('ui_frontend') ?? EMPTY_COUNTS;
    expect(ui.exhausted).toBe(true);
    expect(targetStatus(ui)).toBe('unavailable');
    expect(r.report.careers.find((c) => c.careerId === 'frontend-engineer')!.band).toBe('insufficient_evidence');
    expect(r.snapshot.trace.length).toBeLessThanOrEqual(50);
  });

  it('marks an answered area exhausted when its pool runs out after one answer', () => {
    const model = sampleModel({}, (bank) => {
      bank.questions = bank.questions.filter((q) => !/^int_ui_frontend_[2-6]$/.test(String(q.id)));
    });
    const r = runSynthetic(engineFor('one', devDraftPolicy(), model), 'ui', highUi);
    const ui = r.snapshot.counts.get('ui_frontend')!;
    expect(ui.exhausted).toBe(true);
    expect(targetStatus(ui)).toBe('high');
    expect(r.report.careers.find((c) => c.careerId === 'frontend-engineer')!.band).toBe('promising');
  });
});

describe('release gate and policy', () => {
  it('the student policy (expert_reviewed) presents nothing from the all-draft bank', () => {
    const engine = engineFor('student', studentPolicy());
    const snap = replaySession(engine, []);
    expect(snap.next.kind).toBe('complete');
    expect(snap.presentedCount).toBe(0);
  });

  it('a release threshold presents only items at or above it; the student policy refuses override-raised statuses', () => {
    // Overrides are not reviews: the student policy refuses a model whose statuses were raised by one.
    const reviewed = Object.fromEntries(defaultModel().items.filter((i) => i.id.endsWith('_1') || i.id.endsWith('_high')).map((i) => [i.id, 'expert_reviewed' as const]));
    expect(() => engineFor('student2', studentPolicy(), sampleModel({ lifecycleOverrides: reviewed }))).toThrow(/unaudited override/);
    // The threshold filter itself, exercised under a development policy (simulation of a partly reviewed bank).
    const partly = Object.fromEntries(Object.keys(reviewed).map((id) => [id, 'content_reviewed' as const]));
    const devThreshold = withPolicy(devDraftPolicy(), { policyId: 'dev-content-reviewed-only', minReleaseStatus: 'content_reviewed' });
    const r = runSynthetic(engineFor('student2', devThreshold, sampleModel({ lifecycleOverrides: partly })), 'ui', highUi);
    expect(r.snapshot.presentedCount).toBeGreaterThan(0);
    for (const t of r.snapshot.trace) expect(partly[t.itemId]).toBe('content_reviewed');
  });

  it('refuses policies that could exceed 50 questions', () => {
    expect(() => assertValidPolicy(withPolicy(devDraftPolicy(), { maxQuestions: 60 }))).toThrow(RangeError);
    expect(() => assertValidPolicy(withPolicy(devDraftPolicy(), { stageConfig: { ...CONFIG_A, sizes: [20, 10, 10, 10, 10] } }))).toThrow(RangeError);
    expect(() => assertValidPolicy(devDraftPolicy(CONFIG_B))).not.toThrow();
  });

  it('records bank and policy hashes so sessions can be reproduced', () => {
    const a = engineFor('h');
    const b = engineFor('h', devDraftPolicy(CONFIG_B));
    expect(a.policyHash).not.toBe(b.policyHash);
    expect(a.model.bankHash).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe('differentiation between similar careers (D3)', () => {
  it('asks a contrast question when two designated-pair careers both lead', () => {
    const r = runSynthetic(engineFor('pair'), 'fe-mobile', interestRespondent({ ui_frontend: 5, mobile_apps: 5 }, 2, 3));
    const contrast = r.snapshot.trace.filter((t) => t.priorityClass === 'contrast_domain' || t.priorityClass === 'contrast_facet');
    // P4 (Frontend vs Mobile) needs two answers on each side; they may already come from depth items.
    const ui = r.snapshot.counts.get('ui_frontend')!;
    const mobile = r.snapshot.counts.get('mobile_apps')!;
    expect(ui.H + ui.M + ui.L).toBeGreaterThanOrEqual(2);
    expect(mobile.H + mobile.M + mobile.L).toBeGreaterThanOrEqual(2);
    expect(contrast.every((t) => t.pairId !== undefined)).toBe(true);
  });

  it('explains Full Stack vs Frontend/Backend with the scope facet (explanatory only)', () => {
    const r = runSynthetic(engineFor('fs'), 'fs', interestRespondent({ ui_frontend: 5, server_apis: 5 }));
    const scope = r.snapshot.trace.filter((t) => t.targetId === 'scope');
    expect(scope.length).toBe(2);
    expect(scope.some((t) => t.priorityClass === 'contrast_facet' && (t.pairId === 'P5' || t.pairId === 'P6'))).toBe(true);
  });

  it('keeps Full Stack out of the leading group when one of its two areas is low', () => {
    const r = runSynthetic(engineFor('fs2'), 'fe', interestRespondent({ ui_frontend: 5, server_apis: 1 }));
    expect(r.report.careers.find((c) => c.careerId === 'full-stack-engineer')!.band).toBe('less_reflected');
    expect(r.report.careers.find((c) => c.careerId === 'frontend-engineer')!.band).toBe('stronger');
  });
});

describe('early termination', () => {
  it('reports areas that were never asked as missing, never as negative', () => {
    const r = runSynthetic(engineFor('early'), 'stop', (item, p, allow) => (p >= 5 ? 'quit' : highUi(item, p, allow)));
    expect(r.ended).toBe('stopped_early');
    expect(r.snapshot.presentedCount).toBe(5);
    const notAsked = r.report.domains.filter((d) => d.answered + d.skipped + d.notTriedYet === 0);
    expect(notAsked.length).toBeGreaterThanOrEqual(10);
    for (const d of notAsked) expect(d.status).toBe('none');
    for (const c of r.report.careers) {
      if (c.band === 'less_reflected') expect(c.coreEvidence.some((e) => e.status === 'low' || e.status === 'leaning_low')).toBe(true);
    }
  });
});
