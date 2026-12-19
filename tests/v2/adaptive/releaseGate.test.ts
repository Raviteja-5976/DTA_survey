/**
 * Release-gate separation: the development demonstration path (draft
 * questions, clearly labelled) can never activate or pass as student release
 * access, and student release mode stays the default.
 */
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { createAdaptiveEngine, replaySession } from '../../../src/v2/adaptive/engine.ts';
import {
  CONFIG_B,
  DEV_POLICY_ID,
  LIFECYCLE_ORDER,
  STUDENT_POLICY_ID,
  allowsDraftQuestions,
  assertValidPolicy,
  devDraftPolicy,
  isDraftLevel,
  meetsReleaseStatus,
  studentPolicy,
  withPolicy,
  type ReleaseStatus,
  type SelectionPolicy,
} from '../../../src/v2/adaptive/policy.ts';
import { buildAdaptiveReport, renderAdaptiveReport } from '../../../src/v2/adaptive/report.ts';
import { parseAdaptiveArguments } from '../../../src/v2/cli/adaptive.ts';
import { runAdaptiveAssessment } from '../../../src/v2/cli/adaptiveRunner.ts';
import { runDemo } from '../../../src/v2/cli/demoSession.ts';
import type { TerminalIO } from '../../../src/v2/cli/terminalRunner.ts';
import { defaultModel, engineFor } from './helpers.ts';

const DEV_BANNER = 'DEVELOPMENT DEMONSTRATION';
const DRAFT_LABEL = '[DRAFT - not reviewed by experts]';

function answerEverything(): TerminalIO & { out: string } {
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

describe('student policy is the release gate', () => {
  it('requires expert_reviewed and does not admit draft questions', () => {
    for (const config of [undefined, CONFIG_B]) {
      const policy = studentPolicy(config);
      expect(policy.policyId).toBe(STUDENT_POLICY_ID);
      expect(policy.minReleaseStatus).toBe('expert_reviewed');
      expect(allowsDraftQuestions(policy)).toBe(false);
      expect(() => assertValidPolicy(policy)).not.toThrow();
    }
  });

  it('the development policy is separately named and is the only kind that admits drafts', () => {
    const dev = devDraftPolicy();
    expect(dev.policyId).toBe(DEV_POLICY_ID);
    expect(dev.policyId).not.toBe(STUDENT_POLICY_ID);
    expect(allowsDraftQuestions(dev)).toBe(true);
    expect(() => assertValidPolicy(dev)).not.toThrow();
  });

  it('rejects a student policy lowered to admit drafts (engine refuses to start)', () => {
    for (const status of ['draft', 'content_reviewed'] as const) {
      const lowered = withPolicy(studentPolicy(), { minReleaseStatus: status });
      expect(() => assertValidPolicy(lowered)).toThrow(/student policy "student-r21" must require "expert_reviewed"/);
      expect(() => createAdaptiveEngine(defaultModel(), lowered, 'gate')).toThrow(RangeError);
    }
  });

  it('rejects a development policy relabelled as the student policy', () => {
    const disguised = withPolicy(devDraftPolicy(), { policyId: STUDENT_POLICY_ID });
    expect(() => createAdaptiveEngine(defaultModel(), disguised, 'gate')).toThrow(/cannot admit draft questions/);
  });

  it('rejects any draft-admitting policy whose ID does not mark it as development', () => {
    for (const policyId of ['student', 'release', 'r21', 'pilot', '']) {
      const unmarked = withPolicy(devDraftPolicy(), { policyId });
      expect(() => createAdaptiveEngine(defaultModel(), unmarked, 'gate'), policyId).toThrow(/must be a development policy/);
    }
  });

  it('rejects a minimum release status that is not a lifecycle status', () => {
    for (const bad of ['retired', 'revision_needed', 'approved', '']) {
      const policy = withPolicy(studentPolicy(), { minReleaseStatus: bad as ReleaseStatus });
      expect(() => assertValidPolicy(policy), bad).toThrow(/not a release status/);
    }
  });

  it('a stricter student policy (above expert_reviewed) is still accepted', () => {
    expect(() => assertValidPolicy(withPolicy(studentPolicy(), { minReleaseStatus: 'pilot_ready' }))).not.toThrow();
  });

  it('only expert_reviewed or later counts as non-draft', () => {
    for (const status of LIFECYCLE_ORDER) {
      expect(isDraftLevel(status), status).toBe(!meetsReleaseStatus(status, 'expert_reviewed'));
    }
    expect(isDraftLevel('draft')).toBe(true);
    expect(isDraftLevel('content_reviewed')).toBe(true);
    expect(isDraftLevel('expert_reviewed')).toBe(false);
  });

  it('no question in the current bank reaches expert_reviewed (so student mode presents none)', () => {
    const model = defaultModel();
    expect(model.items.length).toBeGreaterThan(0);
    expect(model.items.every((i) => isDraftLevel(i.lifecycle))).toBe(true);
  });
});

describe('student release session', () => {
  it('presents no questions, shows no development banner and reports zero draft questions', async () => {
    const io = answerEverything();
    const outcome = await runAdaptiveAssessment(io, { engine: engineFor('gate-student', studentPolicy()) });
    expect(outcome.snapshot!.presentedCount).toBe(0);
    expect(outcome.report!.draftQuestionsAllowed).toBe(false);
    expect(outcome.report!.draftQuestionsShown).toBe(0);
    expect(io.out).not.toContain(DEV_BANNER);
    expect(io.out).not.toContain('[DRAFT');
    expect(outcome.record!.policyId).toBe(STUDENT_POLICY_ID);
  });
});

describe('development demonstration session', () => {
  it('labels every question as draft and counts them in the report', async () => {
    const io = answerEverything();
    const outcome = await runAdaptiveAssessment(io, { engine: engineFor('gate-dev') });
    const presented = outcome.snapshot!.presentedCount;
    expect(presented).toBeGreaterThan(20);
    expect(io.out.split(DRAFT_LABEL).length - 1).toBe(presented);
    expect(outcome.report!.draftQuestionsAllowed).toBe(true);
    expect(outcome.report!.draftQuestionsShown).toBe(presented);
    expect(io.out).toContain('DEVELOPMENT DEMONSTRATION ONLY - not for use with real students.');
    expect(io.out).toContain(`DEVELOPMENT DEMONSTRATION: ${presented} of the ${presented} questions shown are DRAFT questions`);
    expect(outcome.record!.policyId).toBe(DEV_POLICY_ID);
  });

  it('never describes draft questions as expert-approved', async () => {
    const io = answerEverything();
    await runAdaptiveAssessment(io, { engine: engineFor('gate-words') });
    expect(io.out).not.toMatch(/expert[- ](approved|validated|reviewed)|approved by experts/i);
    // Every mention of review or validation is a negation ("not reviewed by experts", "has not been validated").
    const flat = io.out.replace(/\s+/g, ' ');
    const mentions = [...flat.matchAll(/reviewed by experts|validated/gi)].map((m) => flat.slice(Math.max(0, m.index - 20), m.index));
    expect(mentions.length).toBeGreaterThan(0);
    for (const before of mentions) expect(before, before).toMatch(/not (been )?$/);
  });

  it('the report flags draft questions even if a policy object were mislabelled', () => {
    // Counting is by item lifecycle, not by policy name: a session that showed drafts says so.
    const engine = engineFor('gate-count');
    const report = buildAdaptiveReport(engine, replaySession(engine, []), 'stopped_early');
    expect(report.draftQuestionsShown).toBe(0);
    const text = renderAdaptiveReport({ ...report, draftQuestionsAllowed: false, draftQuestionsShown: 3, questionsPresented: 3 });
    expect(text).toContain(DEV_BANNER);
  });

  it('the scripted demo runs about 50 questions under the development policy with banners', async () => {
    let out = '';
    const outcome = await runDemo('likes-full-stack', 'demo-1', false, (t) => {
      out += t;
    });
    expect(outcome.end).toBe('completed');
    expect(outcome.snapshot!.presentedCount).toBeGreaterThanOrEqual(45);
    expect(outcome.snapshot!.presentedCount).toBeLessThanOrEqual(50);
    expect(outcome.record!.policyId).toBe(DEV_POLICY_ID);
    expect(out.startsWith(`${DEV_BANNER} (policy ${DEV_POLICY_ID}`)).toBe(true);
    expect(out.split(DRAFT_LABEL).length - 1).toBe(outcome.snapshot!.presentedCount);
    expect(out).toContain('DevTrack - your career exploration report');
  });
});

describe('command line', () => {
  it('defaults to student release mode; drafts need the explicit --dev-demo flag', () => {
    const asPolicy = (argv: string[]): boolean => {
      const parsed = parseAdaptiveArguments(argv);
      if (typeof parsed === 'string') throw new Error(parsed);
      return parsed.studentPolicy;
    };
    expect(asPolicy([])).toBe(true);
    expect(asPolicy(['--seed', 'x', '--trace', '--config', 'B'])).toBe(true);
    expect(asPolicy(['--student-policy'])).toBe(true);
    expect(asPolicy(['--dev-demo'])).toBe(false);
    // Lookalike or partial flags do not switch modes; they are rejected.
    for (const flag of ['--dev', '--demo', '--dev-demo=1', '--DEV-DEMO', 'dev-demo']) {
      expect(typeof parseAdaptiveArguments([flag]), flag).toBe('string');
    }
    expect(typeof parseAdaptiveArguments(['--student-policy', '--dev-demo'])).toBe('string');
    // A seed value that names the flag is just a seed.
    expect(asPolicy(['--seed', 'dev-demo'])).toBe(true);
  });

  const runCli = (args: string[]) =>
    spawnSync(process.execPath, ['src/v2/cli/adaptive.ts', ...args], { input: 'q\n', encoding: 'utf8', timeout: 60_000 });

  it('the real CLI starts in student release mode without flags', () => {
    const result = runCli(['--seed', 'gate-cli']);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`Mode: STUDENT RELEASE (policy ${STUDENT_POLICY_ID}`);
    expect(result.stdout).not.toContain(DEV_BANNER);
    expect(result.stdout).not.toContain('[DRAFT');
  });

  it('the real CLI enters the development demonstration only with --dev-demo', () => {
    const result = runCli(['--dev-demo', '--seed', 'gate-cli']);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`Mode: DEVELOPMENT DEMONSTRATION (policy ${DEV_POLICY_ID}`);
    expect(result.stdout).toContain('Not for use with real students.');
  });

  it('the real CLI refuses conflicting mode flags', () => {
    const result = runCli(['--dev-demo', '--student-policy']);
    expect(result.status).toBe(2);
    expect(result.stdout).not.toContain('Mode:');
  });
});

// Type-level guard: the policy type keeps the release threshold explicit.
const _typecheck: SelectionPolicy['minReleaseStatus'] = 'expert_reviewed';
void _typecheck;
