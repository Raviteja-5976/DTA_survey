/**
 * Adaptive terminal journey driven with scripted input, plus CLI parsing and
 * the synthetic-profile simulation checks.
 */
import { describe, expect, it } from 'vitest';
import { parseAdaptiveArguments } from '../../../src/v2/cli/adaptive.ts';
import { runAdaptiveAssessment } from '../../../src/v2/cli/adaptiveRunner.ts';
import type { TerminalIO } from '../../../src/v2/cli/terminalRunner.ts';
import { runSimulationReport } from '../../../src/v2/cli/simulate.ts';
import { studentPolicy } from '../../../src/v2/adaptive/policy.ts';
import { runSynthetic, syntheticProfiles } from '../../../src/v2/adaptive/simulation.ts';
import { engineFor } from './helpers.ts';

/** Fake terminal: `reply` sees the output written since the last read and returns the next line (null = end of input). */
class ScriptedIO implements TerminalIO {
  out = '';
  private since = '';
  reads = 0;
  readonly reply: (screen: string, n: number) => string | null;
  constructor(reply: (screen: string, n: number) => string | null) {
    this.reply = reply;
  }
  write(text: string): void {
    this.out += text;
    this.since += text;
  }
  readLine(prompt: string): Promise<string | null> {
    this.write(prompt);
    const screen = this.since;
    this.since = '';
    this.reads += 1;
    if (this.reads > 2000) return Promise.resolve(null);
    return Promise.resolve(this.reply(screen, this.reads));
  }
}

describe('adaptive terminal runner', () => {
  it('runs a complete session from typed answers and prints a report', async () => {
    const io = new ScriptedIO((screen) => (screen.includes('Press Enter to begin') ? '' : '4'));
    const outcome = await runAdaptiveAssessment(io, { engine: engineFor('term') });
    expect(outcome.end).toBe('completed');
    expect(outcome.snapshot!.presentedCount).toBeGreaterThan(20);
    expect(outcome.snapshot!.presentedCount).toBeLessThanOrEqual(50);
    expect(io.out).toContain('--- Stage 1 of 5 ---');
    expect(io.out).toContain('--- Stage 5 of 5 ---');
    expect(io.out).toContain('Last few questions (for your report only)');
    expect(io.out).toContain('DevTrack - your career exploration report');
    expect(outcome.record!.log).toHaveLength(outcome.snapshot!.presentedCount);
    expect(outcome.record!.seed).toBe('term');
  });

  it('offers "not tried yet" on interest questions, refuses it elsewhere, and explains "why this question"', async () => {
    let refusedShown = false;
    const io = new ScriptedIO((screen) => {
      if (screen.includes('Press Enter to begin')) return '';
      if (screen.includes('is offered only for questions about activities')) refusedShown = true;
      if (screen.includes('n. Not tried yet')) return 'n';
      if (screen.includes('Question 11 ') && !screen.includes('Everyone is asked')) return '?';
      if (screen.includes('Question 12 ') && !refusedShown) return 'n';
      return screen.includes('Everyone is asked') || screen.includes('only for questions about activities') ? '3' : '3';
    });
    const outcome = await runAdaptiveAssessment(io, { engine: engineFor('keys') });
    expect(io.out).toContain('n. Not tried yet');
    expect(io.out).toContain('Everyone is asked about');
    expect(refusedShown).toBe(true);
    expect(outcome.report!.notTriedYet).toBeGreaterThan(0);
  });

  it('stops early after q + y and reports honestly', async () => {
    const io = new ScriptedIO((screen, n) => {
      if (screen.includes('Press Enter to begin')) return '';
      if (screen.includes('Type y to stop')) return 'y';
      return n > 6 ? 'q' : '5';
    });
    const outcome = await runAdaptiveAssessment(io, { engine: engineFor('quit') });
    expect(outcome.end).toBe('stopped_early');
    expect(io.out).toContain('You stopped early');
  });

  it('treats end of input as a stop and re-prompts on invalid input', async () => {
    const io = new ScriptedIO((screen, n) => {
      if (screen.includes('Press Enter to begin')) return '';
      if (n === 2) return '9';
      if (n === 3) return 'hello';
      return n > 5 ? null : '2';
    });
    const outcome = await runAdaptiveAssessment(io, { engine: engineFor('eof') });
    expect(io.out).toContain('Please type a number from 1 to 5');
    expect(outcome.end).toBe('stopped_early');
  });

  it('offers to finish after repeated skips when configured', async () => {
    const io = new ScriptedIO((screen) => {
      if (screen.includes('Press Enter to begin')) return '';
      if (screen.includes('Would you like to finish now')) return 'y';
      return 's';
    });
    const outcome = await runAdaptiveAssessment(io, { engine: engineFor('offer'), offerFinishAfter: 4 });
    expect(outcome.end).toBe('stopped_early');
    expect(outcome.snapshot!.presentedCount).toBe(4);
  });

  it('explains when no question qualifies under the student release policy', async () => {
    const io = new ScriptedIO(() => '');
    const outcome = await runAdaptiveAssessment(io, { engine: engineFor('student', studentPolicy()) });
    expect(io.out).toContain('No questions are available under the current release policy');
    expect(outcome.snapshot!.presentedCount).toBe(0);
    expect(outcome.report!.careers.every((c) => c.band === 'insufficient_evidence')).toBe(true);
    // Nothing released is not the same as running out of questions.
    expect(outcome.snapshot!.events).toEqual([]);
    expect(outcome.report!.domains.every((d) => d.status === 'none')).toBe(true);
    expect(io.out).not.toContain('ran out of suitable questions');
    expect(io.out).toContain('No questions were asked');
  });

  it('can leave before starting', async () => {
    const outcome = await runAdaptiveAssessment(new ScriptedIO(() => 'q'), { engine: engineFor('leave') });
    expect(outcome.end).toBe('stopped_before_start');
  });
});

describe('adaptive CLI arguments', () => {
  it('parses the supported options and rejects others', () => {
    // Student release mode is the default; draft questions need the explicit --dev-demo flag.
    expect(parseAdaptiveArguments([])).toEqual({ config: 'A', seed: undefined, trace: false, studentPolicy: true, offerFinishAfter: undefined });
    expect(parseAdaptiveArguments(['--student-policy'])).toEqual({ config: 'A', seed: undefined, trace: false, studentPolicy: true, offerFinishAfter: undefined });
    expect(parseAdaptiveArguments(['--dev-demo', '--seed', 'x', '--config', 'B', '--trace', '--offer-finish-after', '5'])).toEqual({ config: 'B', seed: 'x', trace: true, studentPolicy: false, offerFinishAfter: 5 });
    expect(typeof parseAdaptiveArguments(['--dev-demo', '--student-policy'])).toBe('string');
    expect(typeof parseAdaptiveArguments(['--config', 'C'])).toBe('string');
    expect(typeof parseAdaptiveArguments(['--offer-finish-after', '0'])).toBe('string');
    expect(typeof parseAdaptiveArguments(['--bogus'])).toBe('string');
    // A flag after --seed is not taken as the seed value.
    expect(typeof parseAdaptiveArguments(['--seed', '--trace'])).toBe('string');
  });
});

describe('synthetic profiles (software checks only)', () => {
  const engine = engineFor('sim');
  const results = new Map(syntheticProfiles().map((p) => [p.id, { p, r: runSynthetic(engine, p.id, p.respondent) }] as const));

  it('puts each targeted career among the leading directions for its synthetic profile (all 16 directions)', () => {
    const covered = new Set<string>();
    for (const { p, r } of results.values()) {
      if (p.expectedLeading === undefined) continue;
      const leading = r.report.careers.filter((c) => c.band === 'stronger' || c.band === 'promising').map((c) => c.careerId);
      for (const id of p.expectedLeading) {
        expect(leading, p.id).toContain(id);
        covered.add(id);
      }
    }
    expect(covered.size).toBe(16);
  });

  it('separates single-interest profiles: only the targeted career leads', () => {
    for (const { p, r } of results.values()) {
      if (!p.id.startsWith('likes-') || p.id === 'likes-full-stack') continue;
      const leading = r.report.careers.filter((c) => c.band === 'stronger' || c.band === 'promising').map((c) => c.careerId);
      expect(leading, p.id).toEqual(p.expectedLeading);
    }
  });

  it('gives no leading direction to all-skip, all-not-tried and all-middle respondents', () => {
    const lead = (id: string) => results.get(id)!.r.report.careers.filter((c) => c.band === 'stronger' || c.band === 'promising');
    expect(lead('all-skip')).toHaveLength(0);
    expect(lead('all-not-tried')).toHaveLength(0);
    expect(lead('all-middle')).toHaveLength(0);
    expect(results.get('all-skip')!.r.report.careers.every((c) => c.band === 'insufficient_evidence')).toBe(true);
    expect(results.get('all-not-tried')!.r.report.careers.every((c) => c.band === 'worth_exploring')).toBe(true);
  });

  it('the simulation report finds no defects in a short sweep', () => {
    const { text, defects } = runSimulationReport('A', 15);
    expect(defects).toEqual([]);
    expect(text).toContain('SYNTHETIC DATA ONLY');
  });
});
