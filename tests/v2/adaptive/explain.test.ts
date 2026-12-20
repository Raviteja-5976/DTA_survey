/**
 * Calculation transparency: the technical explanation must show the engine's
 * actual values, formulas and decisions. Expected values are recomputed here
 * independently (own counting, own keying, own budget arithmetic) rather than
 * read back from the explanation.
 */
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { explainSession, replaySession, type AdaptiveEngine, type AdaptiveResponse } from '../../../src/v2/adaptive/engine.ts';
import { bandRuleStep, renderExplanation, reportGroup, statusRuleStep } from '../../../src/v2/adaptive/explain.ts';
import { buildAdaptiveReport } from '../../../src/v2/adaptive/report.ts';
import { careerBand, EMPTY_COUNTS, targetStatus, type TargetCounts, type TargetStatus } from '../../../src/v2/adaptive/scoring.ts';
import { interestRespondent, randomRespondent, runSynthetic } from '../../../src/v2/adaptive/simulation.ts';
import { devDraftPolicy } from '../../../src/v2/adaptive/policy.ts';
import { parseAdaptiveArguments } from '../../../src/v2/cli/adaptive.ts';
import { runScenario, scenarioEngine, scenarioSummary, SCENARIOS } from '../../../src/v2/cli/explainScenarios.ts';
import { engineFor, sampleModel } from './helpers.ts';

const grid = (max: number): number[] => Array.from({ length: max + 1 }, (_, i) => i);

/** Independent restatement of the D1 rule from the R2.1 text, used as the oracle. */
function oracleStatus(H: number, M: number, L: number, U: number, S: number, exhausted: boolean): TargetStatus {
  if (H + M + L === 0) return U > 0 ? 'unfamiliar' : S > 0 ? 'skipped' : exhausted ? 'unavailable' : 'none';
  if (H > 0 && L > 0) return 'mixed';
  if (H > M) return 'high';
  if (L > M) return 'low';
  if (H > 0 && H === M) return 'leaning_high';
  if (L > 0 && L === M) return 'leaning_low';
  return 'middle';
}

function sessionOf(engine: AdaptiveEngine, respondent: Parameters<typeof runSynthetic>[2]) {
  const run = runSynthetic(engine, 'x', respondent);
  return { run, ex: explainSession(engine, run.snapshot.log) };
}

describe('rule explainers agree with the scoring functions', () => {
  it('statusRuleStep = targetStatus = the R2.1 D1 oracle, exhaustively over small counts', () => {
    for (const H of grid(3)) for (const M of grid(3)) for (const L of grid(3)) for (const U of grid(2)) for (const S of grid(2)) for (const exhausted of [false, true]) {
      const c = { H, M, L, U, S, exhausted };
      const expected = oracleStatus(H, M, L, U, S, exhausted);
      expect(targetStatus(c)).toBe(expected);
      expect(statusRuleStep(c).status).toBe(expected);
    }
    expect(statusRuleStep({ H: 2, M: 0, L: 0, U: 0, S: 0, exhausted: false }).step).toBe('H = 2 > M = 0');
    expect(statusRuleStep({ H: 1, M: 0, L: 1, U: 0, S: 0, exhausted: false }).step).toBe('H = 1 >= 1 and L = 1 >= 1');
  });

  it('bandRuleStep = careerBand for every combination of one or two core statuses', () => {
    const samples: TargetCounts[] = [];
    for (const H of grid(2)) for (const M of grid(2)) for (const L of grid(2)) for (const U of grid(1)) for (const S of grid(1)) samples.push({ ...EMPTY_COUNTS, H, M, L, U, S });
    for (const a of samples) {
      const one = (d: string) => (d === 'a' ? a : EMPTY_COUNTS);
      expect(bandRuleStep(['a'], one, 2).band).toBe(careerBand(['a'], one, 2));
      for (const b of samples) {
        const two = (d: string) => (d === 'a' ? a : b);
        expect(bandRuleStep(['a', 'b'], two, 2).band).toBe(careerBand(['a', 'b'], two, 2));
      }
    }
  });

  it('hand-worked band examples (independent of both functions)', () => {
    const c = (H: number, M: number, L: number, S = 0): TargetCounts => ({ ...EMPTY_COUNTS, H, M, L, S });
    const cases: [TargetCounts, TargetCounts, string][] = [
      [c(2, 0, 0), c(2, 0, 0), 'stronger'],
      [c(2, 0, 0), c(1, 0, 0), 'promising'], // high but H = 1 < 2 in one core
      [c(2, 0, 0), c(1, 1, 0), 'promising'], // leaning_high
      [c(2, 0, 0), c(1, 0, 1), 'possible_alternative'], // mixed
      [c(2, 0, 0), c(0, 2, 0), 'worth_exploring'],
      [c(2, 0, 0), c(0, 0, 2), 'less_reflected'],
      [c(2, 0, 0), c(0, 0, 0, 1), 'insufficient_evidence'], // missing core, other core not negative
      [c(0, 0, 2), c(0, 0, 0, 1), 'less_reflected'], // missing core next to a negative one
    ];
    for (const [a, b, band] of cases) expect(bandRuleStep(['a', 'b'], (d) => (d === 'a' ? a : b), 2).band).toBe(band);
  });

  it('report groups follow the documented presentation rule', () => {
    expect(reportGroup('stronger', false)).toBe('Leading directions');
    expect(reportGroup('promising', true)).toBe('Early signs (single answer in a core area)');
    expect(reportGroup('possible_alternative', false)).toBe('Alternative directions');
    expect(reportGroup('insufficient_evidence', false)).toBe('Not enough answers to say');
  });
});

describe('selection diagnostics come from the real selection loop', () => {
  it('explainSession reproduces replaySession exactly and records one diagnostic per question', () => {
    for (let i = 0; i < 60; i += 1) {
      const engine = engineFor(`ex${i}`);
      const { run, ex } = sessionOf(engine, randomRespondent(`rx${i}`, 0.25, 0.15));
      const plain = replaySession(engine, run.snapshot.log);
      expect(ex.snapshot.trace).toEqual(plain.trace);
      expect([...ex.snapshot.counts]).toEqual([...plain.counts]);
      expect(ex.snapshot.events).toEqual(plain.events);
      expect(ex.selections.map((s) => s.itemId)).toEqual(plain.trace.map((t) => t.itemId));
      expect(ex.selections.map((s) => s.priorityClass)).toEqual(plain.trace.map((t) => t.priorityClass));
    }
    // 60 full sessions, each replayed twice: ~0.8 s alone and 2.5-3.0 s inside the parallel full suite (measured
    // 2026-12-20). The 5 s default failed only during machine-wide stalls (TestTimeoutError, with unrelated tests
    // timing out too). 10 s keeps a margin while still failing a >3x slowdown; see V2_REVIEW_INTEGRITY_HARDENING_SPRINT_2.md.
  }, 10_000);

  it('explainSession also reproduces sessions with exhaustion (fixture banks) and reports the exhaustion code per need', () => {
    const uiAll = [1, 2, 3, 4, 5, 6].map((n) => `int_ui_frontend_${n}`);
    const later = Object.fromEntries([2, 3, 4, 5, 6].map((n) => [`int_ui_frontend_${n}`, [5] as const]));
    const models = {
      SIMILARITY_BLOCKED: sampleModel({ similarityClusters: [uiAll] }),
      STAGE_INELIGIBLE: sampleModel({ stageOverrides: later }),
      POOL_EXHAUSTED: sampleModel({}, (bank) => {
        bank.questions = bank.questions.filter((q) => !String(q.id).startsWith('int_ui_frontend_'));
      }),
    };
    for (const [code, model] of Object.entries(models)) {
      for (const seed of ['f1', 'f2']) {
        const engine = engineFor(seed, devDraftPolicy(), model);
        const { run, ex } = sessionOf(engine, interestRespondent({ ui_frontend: 5 }));
        const plain = replaySession(engine, run.snapshot.log);
        expect(plain.events.some((e) => e.code === code), `${code}/${seed}`).toBe(true);
        expect(ex.snapshot.trace).toEqual(plain.trace);
        expect(ex.snapshot.events).toEqual(plain.events);
        expect([...ex.snapshot.counts]).toEqual([...plain.counts]);
        const needs = [...ex.selections.flatMap((s) => s.classesTried), ...ex.stages.flatMap((s) => s.finalCheck)].flatMap((c) => c.needs);
        // An exhausted pool is reported either as the failed need itself or, afterwards, as a need closed for that reason.
        const reported = needs.some((n) => (n.outcome === 'no_candidate' && n.detail === code) || (code === 'POOL_EXHAUSTED' && n.outcome === 'closed' && n.detail === 'pool exhausted'));
        // A fixed-stage exhaustion never becomes an adaptive need; it must then appear in the rendered stage section.
        const text = renderExplanation(engine, ex, run.report, { includeStudentReport: false });
        for (const e of plain.events) expect(text, `${code}/${seed}`).toContain(`Exhaustion at question ${e.position + 1}: ${engine.model.config.domains.find((d) => d.id === e.targetId)?.name ?? e.targetId} [${e.targetId}] ${e.code}`);
        if (code !== 'POOL_EXHAUSTED') expect(reported, `${code}/${seed}`).toBe(true);
      }
    }
  });

  it('each candidate list is true: the selected item has the smallest key, and every exclusion reason holds', () => {
    for (const scenario of SCENARIOS) {
      const engine = scenarioEngine('demo-1');
      const { ex } = sessionOf(engine, scenario.respondent());
      ex.selections.forEach((s, i) => {
        const earlier = ex.snapshot.trace.slice(0, i).map((t) => t.itemId);
        const earlierGroups = new Set(earlier.map((id) => engine.model.byId.get(id)!.similarityGroup));
        const open = s.candidates.filter((c) => c.status !== 'excluded');
        if (s.candidates.length > 0) {
          expect(s.candidates.find((c) => c.status === 'selected')?.itemId, `${scenario.id} Q${i + 1}`).toBe(s.itemId);
          const keyStr = (k: readonly (string | number)[] | undefined) => JSON.stringify(k);
          const sorted = [...open].sort((a, b) => {
            const ka = a.sortKey ?? [];
            const kb = b.sortKey ?? [];
            for (let j = 0; j < Math.max(ka.length, kb.length); j += 1) {
              if (ka[j] === kb[j]) continue;
              return typeof ka[j] === 'number' && typeof kb[j] === 'number' ? (ka[j] as number) - (kb[j] as number) : String(ka[j]) < String(kb[j]) ? -1 : 1;
            }
            return 0;
          });
          if (s.stage !== 1 && s.stage !== 2) expect(keyStr(sorted[0]?.sortKey)).toBe(keyStr(open.find((c) => c.status === 'selected')?.sortKey));
        }
        for (const c of s.candidates.filter((x) => x.status === 'excluded')) {
          const item = engine.model.byId.get(c.itemId)!;
          if (c.reason === 'already asked in this session') expect(earlier).toContain(c.itemId);
          else if (c.reason!.startsWith('similarity group')) {
            expect(earlierGroups.has(item.similarityGroup)).toBe(true);
            expect(earlier).not.toContain(c.itemId);
          } else expect(c.reason).toMatch(/^not eligible in stage|^review status/);
        }
        for (const c of open) {
          expect(earlier).not.toContain(c.itemId);
          expect(earlierGroups.has(engine.model.byId.get(c.itemId)!.similarityGroup)).toBe(false);
        }
      });
    }
  });

  it('stage budgets reconcile: budget = size + carry - reserved, carry flows on, used = questions in the stage', () => {
    for (const scenario of SCENARIOS) {
      const engine = scenarioEngine('demo-1');
      const { run, ex } = sessionOf(engine, scenario.respondent());
      let carry = 0;
      for (const d of ex.stages) {
        const size = engine.policy.stageConfig.sizes[d.stage - 1]!;
        const reserved = d.stage === 5 ? 3 : 0;
        expect(d.size).toBe(size);
        expect(d.carryIn).toBe(carry);
        expect(d.budget).toBe(size + carry - reserved);
        expect(d.used).toBe(run.snapshot.trace.filter((t) => t.stage === d.stage).length);
        if (d.used === 0) expect(d.endReason).toBe('no_remaining_needs');
        if (d.endReason === 'no_remaining_needs') expect(d.finalCheck.length).toBeGreaterThan(0);
        carry = d.budget - d.used;
      }
      expect(run.snapshot.presentedCount).toBeLessThanOrEqual(50);
    }
  });
});

describe('rendered explanation shows the actual engine values', () => {
  const keyedClass = (category: number, highPole: boolean): string => {
    const k = highPole ? category : 6 - category;
    return k >= 4 ? 'H' : k === 3 ? 'M' : 'L';
  };

  for (const id of ['frontend', 'mixed', 'many-skips', 'many-not-tried', 'early-stop', 'all-low']) {
    it(`${id}: domain rows, career bands and groups match an independent recount of the log`, () => {
      const { engine, report, text } = runScenario(id);
      const run = runSynthetic(engine, id, SCENARIOS.find((s) => s.id === id)!.respondent());
      const tally = new Map<string, { H: number; M: number; L: number; S: number; U: number }>();
      for (const r of run.snapshot.log as readonly AdaptiveResponse[]) {
        const item = engine.model.byId.get(r.itemId)!;
        if (item.channel !== 'domain' || item.targetId === null) continue;
        const t = tally.get(item.targetId) ?? { H: 0, M: 0, L: 0, S: 0, U: 0 };
        if (r.status === 'skipped') t.S += 1;
        else if (r.status === 'not_tried_yet') t.U += 1;
        else if ('category' in r) t[keyedClass(r.category, item.keyedHigh) as 'H' | 'M' | 'L'] += 1;
        tally.set(item.targetId, t);
      }
      for (const d of engine.model.domainIds) {
        const t = tally.get(d) ?? { H: 0, M: 0, L: 0, S: 0, U: 0 };
        const status = oracleStatus(t.H, t.M, t.L, t.U, t.S, false);
        const row = text.split('\n').find((l) => l.startsWith(`  ${d} `));
        expect(row, `${id} ${d}`).toBeDefined();
        expect(row).toContain(`H=${t.H} M=${t.M} L=${t.L} S=${t.S} U=${t.U}`);
        expect(row).toMatch(new RegExp(`\\| ${status} +\\|`));
        // Missing evidence is never shown as a low status.
        if (t.H + t.M + t.L === 0) expect(['none', 'skipped', 'unfamiliar']).toContain(status);
      }
      for (const c of report.careers) {
        const block = text.slice(text.indexOf(`\n${c.name} [${c.careerId}]`));
        expect(block, `${id} ${c.careerId}`).toContain(`band = ${c.band}; report group = ${reportGroup(c.band, c.fewAnswers)}`);
      }
    });
  }

  it('shared evidence is named, and Full Stack is shown as conjunctive', () => {
    const { text } = runScenario('frontend');
    expect(text).toContain('SHARED EVIDENCE: core area(s) ui_frontend also decide Full Stack Engineer; these careers are not measured independently.');
    expect(text).toContain('Full Stack Engineer [full-stack-engineer]  (CONJUNCTIVE: every core area must support it)');
  });

  it('a zero-question stage is shown with the checks that found nothing to ask', () => {
    const { text } = runScenario('all-low');
    expect(text).toContain('--- Stage 4: 0 questions ---');
    expect(text).toContain('Budget: size 10 + carried in 0 = 10; used 0; carried forward 10. Ended: no remaining needs.');
    expect(text).toContain('Why the stage ended with ZERO questions');
  });

  it('learning and experience answers do not change any career band or the career calculations', () => {
    const engine = scenarioEngine('demo-1');
    const base = runSynthetic(engine, 'x', SCENARIOS.find((s) => s.id === 'frontend')!.respondent()).snapshot.log;
    const altered = base.map((r): AdaptiveResponse => {
      const item = engine.model.byId.get(r.itemId)!;
      if (item.kind === 'experience' && r.status === 'answered') return { itemId: r.itemId, status: 'answered', optionId: item.optionIds[item.optionIds.length - 1]! };
      if (item.channel === 'learning') return { itemId: r.itemId, status: 'answered', category: 1 };
      return r;
    });
    expect(altered).not.toEqual(base);
    const career = (log: readonly AdaptiveResponse[]) => {
      const snap = replaySession(engine, log);
      const text = renderExplanation(engine, explainSession(engine, log), buildAdaptiveReport(engine, snap, 'completed'), { includeStudentReport: false });
      return { bands: buildAdaptiveReport(engine, snap, 'completed').careers.map((c) => c.band), section: text.slice(text.indexOf('8. CAREER-BY-CAREER'), text.indexOf('9. CAREER GROUPING')) };
    };
    expect(career(altered)).toEqual(career(base));
  });

  it('all 10 scenarios run deterministically, stay within 50 questions, never repeat an item or similarity group, and are labelled synthetic', () => {
    for (const s of SCENARIOS) {
      const a = runScenario(s.id);
      expect(runScenario(s.id).text).toBe(a.text);
      expect(a.text).toContain('(SYNTHETIC)');
      expect(a.text).toContain('Synthetic or demonstration responses; not real student evidence.');
      const run = runSynthetic(a.engine, s.id, s.respondent());
      const ids = run.snapshot.trace.map((t) => t.itemId);
      expect(ids.length).toBeLessThanOrEqual(50);
      expect(new Set(ids).size).toBe(ids.length);
      const groups = ids.map((id) => a.engine.model.byId.get(id)!.similarityGroup);
      expect(new Set(groups).size).toBe(groups.length);
    }
    expect(scenarioSummary()).toContain('SYNTHETIC CALCULATION SCENARIOS');
  });
});

describe('diagnostics never reach student release mode', () => {
  it('--explain is refused without --dev-demo, and is only added when requested', () => {
    expect(typeof parseAdaptiveArguments(['--explain'])).toBe('string');
    expect(typeof parseAdaptiveArguments(['--student-policy', '--explain'])).toBe('string');
    expect(parseAdaptiveArguments(['--dev-demo', '--explain'])).toMatchObject({ studentPolicy: false, explain: true });
    expect(parseAdaptiveArguments(['--dev-demo'])).not.toHaveProperty('explain');
  });

  const cli = (args: string[], input: string) => spawnSync(process.execPath, ['src/v2/cli/adaptive.ts', ...args], { input, encoding: 'utf8', timeout: 120_000 });

  it('the real CLI rejects --explain in student mode and prints the explanation in development mode', () => {
    const student = cli(['--explain'], '\n');
    expect(student.status).toBe(2);
    expect(student.stdout).not.toContain('TECHNICAL EXPLANATION');
    const plainStudent = cli([], '\n');
    expect(plainStudent.stdout).not.toContain('TECHNICAL EXPLANATION');
    const dev = cli(['--dev-demo', '--seed', 'demo-1', '--explain'], `\n${'4\n'.repeat(80)}`);
    expect(dev.status).toBe(0);
    expect(dev.stdout).toContain('TECHNICAL EXPLANATION - DEVELOPMENT DEMONSTRATION ONLY - your session');
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11]) expect(dev.stdout).toMatch(new RegExp(`\\n${n}\\. [A-Z]`));
    expect(dev.stdout).not.toContain('10. FINAL STUDENT-FACING REPORT'); // the report was already shown once
  });
});
