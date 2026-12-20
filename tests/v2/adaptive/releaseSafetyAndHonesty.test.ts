/**
 * Regression tests for the final technical sprint:
 * - review status cannot be raised by an unaudited override into student release,
 *   into the [DRAFT] label, or into the master-bank review counts;
 * - the fixed-form V2 terminal needs the explicit development flag;
 * - the rendered report never presents a single answer as strong evidence, and
 *   skips / missing answers never read as negative results.
 */
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { analyseMasterBank, renderMasterBankCoverage } from '../../../src/v2/adaptive/masterBank.ts';
import { devDraftPolicy, studentPolicy, type LifecycleStatus } from '../../../src/v2/adaptive/policy.ts';
import { renderAdaptiveReport, targetNames } from '../../../src/v2/adaptive/report.ts';
import { interestRespondent, randomRespondent, runSynthetic, type Respondent } from '../../../src/v2/adaptive/simulation.ts';
import { runAdaptiveAssessment } from '../../../src/v2/cli/adaptiveRunner.ts';
import type { TerminalIO } from '../../../src/v2/cli/terminalRunner.ts';
import { defaultModel, engineFor, sampleModel } from './helpers.ts';

const allExpert = (status: LifecycleStatus = 'expert_reviewed') => Object.fromEntries(defaultModel().items.map((i) => [i.id, status]));

function typist(): TerminalIO & { out: string } {
  const io = {
    out: '',
    write(text: string) {
      io.out += text;
    },
    readLine(prompt: string) {
      io.write(prompt);
      return Promise.resolve(prompt.startsWith('> ') ? '4' : '');
    },
  };
  return io;
}

/** Report text at a wide width, so phrases are never split across lines. */
function reportText(seed: string, respondent: Respondent): string {
  const engine = engineFor(seed);
  return renderAdaptiveReport(runSynthetic(engine, seed, respondent).report, { width: 2000, names: targetNames(engine) });
}
const line = (text: string, start: string): string => text.split('\n').map((l) => l.trim()).find((l) => l.startsWith(start)) ?? '';

describe('review status cannot be granted by an unaudited override', () => {
  it('records raised statuses, keeps the bank status, and ignores overrides that do not raise', () => {
    const model = sampleModel({ lifecycleOverrides: { int_ui_frontend_1: 'expert_reviewed', int_server_apis_1: 'retired', int_ml_modeling_1: 'draft' } });
    expect(model.unauditedPromotions).toEqual(['int_ui_frontend_1']);
    const item = model.byId.get('int_ui_frontend_1')!;
    expect(item.lifecycle).toBe('expert_reviewed');
    expect(item.bankLifecycle).toBe('draft');
    expect(item.lifecycleSource).toBe('unaudited-override');
    expect(model.byId.get('int_ml_modeling_1')!.lifecycleSource).toBe('bank');
    expect(defaultModel().unauditedPromotions).toEqual([]);
    expect(model.bankHash).not.toBe(defaultModel().bankHash);
  });

  it('a student release engine refuses a model with even one raised status', () => {
    for (const status of ['expert_reviewed', 'pilot_ready', 'operational'] as const) {
      const model = sampleModel({ lifecycleOverrides: { int_ui_frontend_1: status } });
      expect(() => engineFor('s', studentPolicy(), model), status).toThrow(/unaudited override/);
    }
    expect(() => engineFor('s', studentPolicy(), sampleModel({ lifecycleOverrides: allExpert() }))).toThrow(RangeError);
  });

  it('development mode may simulate reviews, but every question is still labelled and counted as DRAFT', async () => {
    const engine = engineFor('sim-review', devDraftPolicy(), sampleModel({ lifecycleOverrides: allExpert() }));
    const io = typist();
    const outcome = await runAdaptiveAssessment(io, { engine });
    const shown = outcome.snapshot!.presentedCount;
    expect(shown).toBeGreaterThan(20);
    expect(io.out.split('[DRAFT - not reviewed by experts]').length - 1).toBe(shown);
    expect(outcome.report!.draftQuestionsShown).toBe(shown);
  });

  it('the master-bank review counts ignore overrides and report them separately', () => {
    const coverage = analyseMasterBank(sampleModel({ lifecycleOverrides: allExpert() }));
    expect(coverage.tiers.expertReviewed).toBe(0);
    expect(coverage.tiers.contentReviewed).toBe(0);
    expect(coverage.tiers.unauditedOverrides).toBe(220);
    expect(renderMasterBankCoverage(coverage)).toContain('Status raised by unaudited override (NOT counted as reviewed): 220');
    const real = analyseMasterBank(defaultModel());
    expect(real.tiers.unauditedOverrides).toBe(0);
    expect(renderMasterBankCoverage(real)).not.toContain('unaudited override');
  });
});

describe('master-bank audit keeps every count separate and uninflated', () => {
  it('reports the verified baseline counts and says the bank is not complete', () => {
    const text = renderMasterBankCoverage(analyseMasterBank(defaultModel()));
    expect(text).toContain('Authored: 220 | structurally valid: 220 | matched to an R2.1 slot: 186 | authored but unplaced: 34');
    expect(text).toContain('Incomplete R2.1 records: 220 of 220 | expert-reviewed: 0 | career-comparison questions written: 0 of 16');
    expect(text).toContain('The 320-slot bank is NOT complete: 134 questions missing (157 if separate similarity groups are mandatory).');
  });
});

describe('work-style notes carry a caution about one-sided questions', () => {
  it('the rendered report says low ratings are read as a lean the questions were not written to measure', () => {
    const text = reportText('demo-1', interestRespondent({ ui_frontend: 5 }));
    expect(text).toContain('which those questions were not written to measure, so treat work-style notes with extra caution.');
  });
});

describe('fixed-form V2 terminal (cli/main.ts) needs the development flag', () => {
  const run = (args: string[]) => spawnSync(process.execPath, ['src/v2/cli/main.ts', ...args], { input: 'q\ny\n', encoding: 'utf8', timeout: 60_000 });

  it('refuses to show draft questions without --dev-demo', () => {
    for (const args of [[], ['full'], ['extended', '--experimental-scores']]) {
      const result = run(args);
      expect(result.status, args.join(' ')).toBe(3);
      expect(result.stderr).toContain('has no student release mode');
      expect(result.stdout).toBe('');
    }
  });

  it('runs as a labelled development demonstration with --dev-demo', () => {
    const result = run(['--dev-demo']);
    expect(result.status).toBe(0);
    expect(result.stdout.startsWith('Mode: DEVELOPMENT DEMONSTRATION (fixed-form sample; all questions are DRAFT')).toBe(true);
  });
});

describe('rendered report: low evidence is never presented as strong evidence', () => {
  it('a career supported by one answer is an "early sign" in the rendered report, never a leading direction', () => {
    // Positive early-sign path (restored 2026-12-20, verification finding F-5): consistent answers, but
    // Mobile apps gets one answer ("Very much") and every later Mobile apps question is skipped.
    const base = interestRespondent({ mobile_apps: 5, server_apis: 5 });
    let mobileSeen = 0;
    const oneMobileAnswer: Respondent = (item, position, allow) => {
      if (item.channel === 'domain' && item.targetId === 'mobile_apps' && (mobileSeen += 1) > 1) return { itemId: item.id, status: 'skipped' };
      return base(item, position, allow);
    };
    const engine = engineFor('demo-1');
    const result = runSynthetic(engine, 'demo-1', oneMobileAnswer);
    expect(['adequate', 'limited']).toContain(result.report.quality.verdict);
    const mobile = result.report.careers.find((c) => c.careerId === 'mobile-engineering')!;
    expect(mobile.fewAnswers).toBe(true);
    expect(mobile.coreEvidence.map((e) => e.answered)).toEqual([1]);
    const text = renderAdaptiveReport(result.report, { width: 2000, names: targetNames(engine) });
    expect(line(text, 'Leading directions:')).toBe('Leading directions: Backend Engineer');
    expect(line(text, 'Early signs, based on a single answer in a core area (not strong evidence):')).toBe('Early signs, based on a single answer in a core area (not strong evidence): Mobile Engineering');
    expect(text).toContain('EARLY SIGNS - based on a single answer in a core area (not strong evidence)');
    expect(text).toContain('A core area of this career has only one answer, so this is an early sign, not strong evidence.');
    // The early-sign group comes after "OTHER CAREER DIRECTIONS", never under "YOUR LEADING DIRECTIONS".
    const leadingSection = text.slice(text.indexOf('YOUR LEADING DIRECTIONS'), text.indexOf('OTHER CAREER DIRECTIONS'));
    expect(leadingSection).not.toContain('Mobile Engineering');
    expect(text.indexOf('EARLY SIGNS -')).toBeGreaterThan(text.indexOf('OTHER CAREER DIRECTIONS'));
  });

  it('with too few answers, a single-answer career is withheld ("not suggested"), not shown as an early sign or a leading direction', () => {
    const text = reportText('demo-1', randomRespondent('g', 0.85, 0.05));
    // Changed 2026-12-20 (response-quality check): with most questions skipped, the evidence is
    // insufficient, so even the single-answer "early sign" is withheld and listed as not suggested.
    // Retitled 2026-12-20 (verification F-5): the old title described the positive path tested above.
    expect(line(text, 'Leading directions:')).toBe('Leading directions: none suggested (see the overall summary for why)');
    expect(text).not.toContain('Early signs, based on a single answer');
    expect(line(text, 'Not suggested, because the answers cannot support a suggestion (shown for completeness):')).toContain('Mobile Engineering');
    expect(text).toContain('OVERALL: NOT ENOUGH ANSWERS TO SUGGEST A DIRECTION.');
    expect(text).toContain('A core area of this career has only one answer, so this is an early sign, not strong evidence.');
  });

  it('a well-supported profile has leading directions and no early-sign line', () => {
    const text = reportText('demo-1', interestRespondent({ ui_frontend: 5, server_apis: 5 }));
    expect(line(text, 'Leading directions:')).toBe('Leading directions: Backend Engineer, Frontend Engineer, Full Stack Engineer');
    expect(text).not.toContain('Early signs');
    expect(text).not.toContain('so this is an early sign');
  });

  it('a "less reflected" result from one answer is called a weak signal', () => {
    const r = interestRespondent({ ui_frontend: 5 });
    const text = reportText('demo-1', (item, position, allow) => (position >= 6 ? 'quit' : r(item, position, allow)));
    expect(text).toContain('This is based on only one answer, so it is a weak signal. It does not mean this career is wrong for you.');
    expect(line(text, 'Leading directions:')).toBe('Leading directions: none');
  });

  it('skips and missing answers never read as negative results', () => {
    const text = reportText('demo-1', (item) => ({ itemId: item.id, status: 'skipped' }));
    expect(line(text, 'Leading directions:')).toBe('Leading directions: none');
    expect(line(text, 'Less reflected in your current answers:')).toBe('Less reflected in your current answers: none');
    expect(line(text, 'Not enough answers to say (not a negative result):').split(':')[1]!.split(',').length).toBe(16);
    expect(text).toContain('Skipped or unanswered questions are not counted against you');
    expect(text).not.toMatch(/weak signal|early sign/);
  });
});
