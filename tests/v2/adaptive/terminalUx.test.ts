/**
 * Terminal UX redesign: presentation checks. The redesign changes rendering only; these tests prove that
 * the new wording states the real rules, that counts reconcile with an independent recount, that weak
 * single-answer results are always qualified, that students never see internal identifiers, that the
 * developer explanation keeps every selection detail, and that width and colour handling are safe.
 * Synthetic respondents; software checks only (no claim about real students).
 */
import { describe, expect, it } from 'vitest';
import { explainSession, type AdaptiveEngine } from '../../../src/v2/adaptive/engine.ts';
import { renderExplanation } from '../../../src/v2/adaptive/explain.ts';
import { BAND_MEANING, buildAdaptiveReport, questionMix, renderAdaptiveReport, targetNames, type AdaptiveReport } from '../../../src/v2/adaptive/report.ts';
import { interestRespondent, randomRespondent, runSynthetic, type Respondent } from '../../../src/v2/adaptive/simulation.ts';
import { syntheticTypist } from '../../../src/v2/cli/demoSession.ts';
import { runAdaptiveAssessment } from '../../../src/v2/cli/adaptiveRunner.ts';
import { detectLayout, diagnosticWidth, readingWidth } from '../../../src/v2/cli/terminalLayout.ts';
import { engineFor } from './helpers.ts';

const ESC = '\u001b';
const ITEM_ID = /\b(int|thk|wrk|lrn|exp|cmp|pick|scn)_[a-z0-9_]+/;
const PRIORITY_CLASS = /\b(foundation|deferred_screening|coverage_retry|discovery_priority|discovery_overflow|tie_break|contrast_domain|contrast_facet|facet_second|core_depth|deferred_construct|construct_facet_retry|remaining_discovery|report_only)\b/;

function sessions(count: number): { engine: AdaptiveEngine; report: AdaptiveReport; log: ReturnType<typeof runSynthetic>['snapshot']['log']; trace: ReturnType<typeof runSynthetic>['snapshot']['trace'] }[] {
  const out = [];
  const respondents: Respondent[] = [interestRespondent({}, 1, 1), interestRespondent({}, 5, 5), interestRespondent({ ui_frontend: 5, server_apis: 5 })];
  for (let i = 0; i < count; i += 1) respondents.push(randomRespondent(`ux-${i}`, (i % 5) / 8, (i % 4) / 5));
  for (const [i, r] of respondents.entries()) {
    const engine = engineFor(`ux-seed-${i % 6}`);
    const run = runSynthetic(engine, `ux-${i}`, r);
    out.push({ engine, report: run.report, log: run.snapshot.log, trace: run.snapshot.trace });
  }
  return out;
}

const SAMPLE = sessions(60);

describe('plain-English group meanings state the implemented rule (scoring.careerBand)', () => {
  it('every career in 63 sessions satisfies the sentence shown for its group', () => {
    let checked = 0;
    for (const { report } of SAMPLE) {
      for (const c of report.careers) {
        const core = c.coreEvidence;
        const status = core.map((e) => e.status);
        const neg = (s: string) => s === 'low' || s === 'leaning_low';
        const missing = (s: string) => s === 'none' || s === 'skipped' || s === 'unavailable';
        switch (c.band) {
          case 'stronger': // every core area higher-interest, at least 2 in each, no lower ones
            expect(status.every((s) => s === 'high')).toBe(true);
            expect(core.every((e) => e.answered >= 2)).toBe(true);
            break;
          case 'promising': // interest in every core area; a single higher answer or a tie with middle
            expect(status.every((s) => s === 'high' || s === 'leaning_high')).toBe(true);
            expect(status.includes('leaning_high') || core.some((e) => e.status === 'high' && e.answered === 1)).toBe(true);
            break;
          case 'possible_alternative': // some core pointed both ways; none lower overall
            expect(status.includes('mixed')).toBe(true);
            expect(status.every((s) => s === 'high' || s === 'leaning_high' || s === 'mixed')).toBe(true);
            break;
          case 'worth_exploring': // middle or not tried in some core; none lower; none missing
            expect(status.some((s) => s === 'middle' || s === 'unfamiliar')).toBe(true);
            expect(status.some(neg) || status.some(missing)).toBe(false);
            break;
          case 'less_reflected': // some core got lower answers and no higher ones
            expect(status.some(neg)).toBe(true);
            break;
          case 'insufficient_evidence': // a core has no answers; none lower
            expect(status.some(missing)).toBe(true);
            expect(status.some(neg)).toBe(false);
            break;
        }
        checked += 1;
      }
    }
    expect(checked).toBe(63 * 16);
    expect(Object.keys(BAND_MEANING)).toHaveLength(6);
  });
});

describe('question accounting reconciles with an independent recount', () => {
  it('interest + thinking/work-style + information-only = questions shown, in every session', () => {
    for (const { engine, report, trace } of SAMPLE) {
      const items = trace.map((t) => ({ stage: t.stage, item: engine.model.byId.get(t.itemId)! }));
      const mix = questionMix(report);
      expect(mix.interest).toBe(items.filter((x) => x.stage !== 'report_only' && x.item.channel === 'domain').length);
      expect(mix.style).toBe(items.filter((x) => x.stage !== 'report_only' && (x.item.channel === 'construct' || x.item.channel === 'facet')).length);
      expect(mix.infoOnly).toBe(items.filter((x) => x.stage === 'report_only').length);
      expect(mix.interest + mix.style + mix.infoOnly).toBe(report.questionsPresented);
      expect(mix.interestAnswered + mix.interestSkipped + mix.interestNotTried).toBe(mix.interest);
    }
  });
});

describe('single-answer lower results are always qualified', () => {
  it('every "less reflected" career whose lower areas rest on one answer each is called a weak signal - including Full Stack', () => {
    let fullStackSeen = 0;
    for (const { engine, report } of SAMPLE) {
      const text = renderAdaptiveReport(report, { width: 4000, names: targetNames(engine) });
      const glance = text.split('\n').find((l) => l.trim().startsWith('(of these, based on only one answer - a weak signal:')) ?? '';
      for (const c of report.careers) {
        const lower = c.coreEvidence.filter((e) => e.status === 'low' || e.status === 'leaning_low');
        const weak = c.band === 'less_reflected' && lower.length > 0 && lower.every((e) => e.answered <= 1);
        const block = text.slice(text.indexOf(`\n  ${c.name}\n`), text.indexOf('\n\n', text.indexOf(`\n  ${c.name}\n`) + 1));
        expect(glance.includes(c.name), `${c.name} glance`).toBe(weak);
        expect(/weak signal/.test(block), `${c.name} entry`).toBe(weak);
        if (weak && c.coreEvidence.length > 1 && c.coreEvidence.reduce((n, e) => n + e.answered, 0) > 1) fullStackSeen += 1;
      }
    }
    expect(fullStackSeen).toBeGreaterThan(0); // the conjunctive case that the previous wording missed
  });
});

describe('student mode hides internal details', () => {
  it('questions, stage messages and the report (with the trace) show no item ids, class codes, hashes or sort keys', async () => {
    for (const [seed, r] of [['hide-1', randomRespondent('hide', 0.2, 0.2)], ['hide-2', interestRespondent({}, 1, 1)]] as const) {
      const engine = engineFor(seed);
      let out = '';
      await runAdaptiveAssessment(syntheticTypist(engine, r, (t) => (out += t)), { engine, includeTrace: true });
      const student = out.slice(out.indexOf('DevTrack - explore'), out.indexOf('Session reference (no personal data)'));
      expect(student).not.toMatch(ITEM_ID);
      expect(student).not.toMatch(PRIORITY_CLASS);
      expect(student).not.toMatch(/key\[|tieHash|sortKey|\bP\d\b/);
    }
  });

  it('every stage with questions is introduced in plain words, and an empty stage says why', async () => {
    const engine = engineFor('demo-1');
    let out = '';
    await runAdaptiveAssessment(syntheticTypist(engine, interestRespondent({}, 1, 1), (t) => (out += t)), { engine });
    expect(out).toContain('--- Stage 1 of 5 ---\nYour interests: one question about each of 10 areas of technology work.');
    expect(out).toContain('--- Stage 2 of 5 ---\nHow you like to think and work.');
    expect(out).toContain('--- Stage 4 of 5: no questions needed ---');
    expect(out).toContain('This is normal: questions are only asked when your answers need them.');
    expect(out).toMatch(/Question 1 of up to 50 \(Stage 1 of 5\) \[DRAFT - not reviewed by experts\]/);
    expect(out).toMatch(/Question \d+ of up to 50 \(last few questions\)/);
  });
});

describe('student report layout', () => {
  it('sections appear in the required order', () => {
    const { engine, report } = SAMPLE[2]!;
    const text = renderAdaptiveReport(report, { names: targetNames(engine) });
    const order = ['DevTrack - your career exploration report', 'PROVISIONAL PROTOTYPE', 'OVERALL SUMMARY', 'YOUR RESULTS AT A GLANCE', 'YOUR LEADING DIRECTIONS', 'Why it is here:', 'OTHER CAREER DIRECTIONS', 'YOUR ANSWERS BY INTEREST AREA', 'THINKING STYLE', 'WORK STYLE', 'LEARNING', 'WHAT YOU HAVE TRIED', 'LIMITATIONS AND NEXT STEPS'];
    const at = order.map((h) => text.indexOf(h));
    expect(at.every((i) => i >= 0), String(at)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('wraps to the requested width (50, 78, 100) and every career is still listed', () => {
    for (const width of [50, 78, 100]) {
      for (const { engine, report } of SAMPLE.slice(0, 8)) {
        const text = renderAdaptiveReport(report, { width, names: targetNames(engine) });
        const tooLong = text.split('\n').filter((l) => l.length > width && / /.test(l.trim()) && !l.startsWith('Session reference'));
        expect(tooLong, `width ${width}`).toEqual([]);
        for (const c of report.careers) expect(text).toContain(c.name);
      }
    }
  });

  it('uses colour only when asked, and only for headings', () => {
    const { engine, report } = SAMPLE[3]!;
    const plain = renderAdaptiveReport(report, { names: targetNames(engine) });
    const coloured = renderAdaptiveReport(report, { names: targetNames(engine), color: true });
    expect(plain).not.toContain(ESC);
    expect(coloured).toContain(`${ESC}[1m`);
    // Removing the colour codes gives back exactly the plain text.
    expect(coloured.replace(/\u001b\[[01]m/g, '')).toBe(plain);
  });
});

describe('developer explanation keeps every diagnostic detail', () => {
  it('executive summary and stage summary come first; every selection, candidate, key and exclusion is in the detailed trace', () => {
    for (const { engine, report, log } of SAMPLE.slice(0, 12)) {
      const ex = explainSession(engine, log);
      const text = renderExplanation(engine, ex, report, { includeStudentReport: false });
      const iSummary = text.indexOf('EXECUTIVE DIAGNOSTIC SUMMARY');
      const iConfig = text.indexOf('1. ASSESSMENT CONFIGURATION');
      const iStage = text.indexOf('3.1 STAGE SUMMARY');
      const iTrace = text.indexOf('3.2 DETAILED SELECTION TRACE');
      const iAudit = text.indexOf('4. STUDENT RESPONSE SUMMARY');
      expect(iSummary).toBeGreaterThan(0);
      expect(iSummary < iConfig && iConfig < iStage && iStage < iTrace && iTrace < iAudit).toBe(true);
      const mix = questionMix(report);
      expect(text.replace(/\s+/g, ' ')).toContain(`Questions: ${mix.total} shown = ${mix.interest} interest-area (career evidence) + ${mix.style} thinking/work-style (descriptive notes) + ${mix.infoOnly} report-only (information).`);
      const trace = text.slice(iTrace, iAudit).replace(/\s+/g, ' ');
      for (const s of ex.selections) {
        expect(trace).toContain(`Q${s.position + 1} ${s.itemId} ->`);
        expect(trace).toContain(`Order rule: ${s.rule}`);
        for (const c of s.candidates) {
          expect(trace).toContain(c.status === 'excluded' ? `${c.itemId} excluded (${c.reason})` : `${c.itemId}${c.status === 'selected' ? ' SELECTED' : ''} key[${(c.sortKey ?? []).join(',')}]`);
        }
        for (const cls of s.classesTried) for (const n of cls.needs) expect(trace).toContain(`${n.targetId}${n.pairId !== undefined ? `/${n.pairId}` : ''} r${n.rank} ${n.outcome.replace(/_/g, ' ')}`);
      }
      for (const d of ex.stages) expect(text.slice(iStage, iTrace)).toContain(`Stage ${d.stage}: ${ex.selections.filter((s) => s.stage === d.stage).length} question`);
      for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) expect(text).toMatch(new RegExp(`\\n${n}\\. [A-Z]`));
    }
  });

  it('narrow terminals get wrapped prose and record-style tables instead of broken tables', () => {
    const { engine, report, log } = SAMPLE[5]!;
    const text = renderExplanation(engine, explainSession(engine, log), report, { width: 70, tableWidth: 70 });
    const domainSection = text.slice(text.indexOf('6. DOMAIN AGGREGATION'), text.indexOf('7. THINKING'));
    expect(domainSection).not.toMatch(/-\+-/); // no table rule: rows are records
    for (const d of report.domains) expect(domainSection).toContain(`${d.targetId} | answers:`);
    const proseTooLong = text.split('\n').filter((l) => l.length > 70 && !/^(\s*(Q\d+ |Exhaustion|inputs|rule \d|band =|SHARED|#\s?\d|Budget:|Stage \d|Report-only|--- )|Authored|Complete|Draft questions|\S.*\[[a-z-]+\])/.test(l) && / /.test(l.trim()));
    expect(proseTooLong).toEqual([]);
  });
});

describe('terminal layout detection', () => {
  it('only an interactive terminal gets colour or a measured width; NO_COLOR and TERM=dumb disable colour', () => {
    expect(detectLayout({ isTTY: false, columns: 120 }, {})).toEqual({ columns: undefined, color: false });
    expect(detectLayout({}, {})).toEqual({ columns: undefined, color: false });
    expect(detectLayout({ isTTY: true, columns: 120 }, {})).toEqual({ columns: 120, color: true });
    expect(detectLayout({ isTTY: true, columns: 120 }, { NO_COLOR: '1' }).color).toBe(false);
    expect(detectLayout({ isTTY: true, columns: 120 }, { TERM: 'dumb' }).color).toBe(false);
    expect(readingWidth({ columns: undefined, color: false }, 78)).toBe(78);
    expect(readingWidth({ columns: 40, color: true }, 78)).toBe(50);
    expect(readingWidth({ columns: 200, color: true }, 78)).toBe(100);
    expect(diagnosticWidth({ columns: 132, color: true })).toBe(131);
    expect(diagnosticWidth({ columns: undefined, color: false })).toBeUndefined();
  });

  it('piped CLI output contains no colour codes', async () => {
    const { spawnSync } = await import('node:child_process');
    const run = spawnSync(process.execPath, ['src/v2/cli/adaptive.ts', '--dev-demo', '--seed', 'demo-1', '--explain'], { input: `\n${'4\n'.repeat(80)}`, encoding: 'utf8', timeout: 120_000 });
    expect(run.status).toBe(0);
    expect(run.stdout).not.toContain(ESC);
    expect(run.stdout).toContain('EXECUTIVE DIAGNOSTIC SUMMARY');
  });
});

describe('presentation does not change any result', () => {
  it('the report data is identical whatever the width or colour', () => {
    for (const { engine, report, log } of SAMPLE.slice(0, 5)) {
      const again = buildAdaptiveReport(engine, explainSession(engine, log).snapshot, report.ended);
      expect(JSON.stringify(again)).toBe(JSON.stringify(report));
    }
  });
});
