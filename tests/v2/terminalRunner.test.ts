/**
 * Terminal journey — driven with scripted input instead of a keyboard.
 */
import { describe, expect, it } from 'vitest';
import { parseCliArguments } from '../../src/v2/cli/main.ts';
import { runTerminalAssessment, type TerminalIO } from '../../src/v2/cli/terminalRunner.ts';
import { CAREER_GUIDE, COMPARISON_PAIRS, RELATED_CAREER_GROUPS } from '../../src/v2/content/careerGuide.ts';
import type { Question } from '../../src/v2/contract/questionTypes.ts';
import type { AdministrationContext } from '../../src/v2/contract/sessionTypes.ts';
import { sampleContext } from './fixtures/sampleAdministration.ts';

type Input = string | null;

interface Plan {
  readonly begin?: Input;
  /** Inputs for a question, used in order; when used up, Enter is sent (keep the earlier answer). */
  readonly answers?: Record<string, Input[]>;
  readonly end?: Input[];
  readonly confirm?: Input[];
}

/** Fake terminal: works out which question is on screen and replies from the plan. */
class ScriptedIO implements TerminalIO {
  out = '';
  readonly context: AdministrationContext;
  readonly plan: Plan;
  readonly queues = new Map<string, Input[]>();
  /** Snapshot of the output each time input was requested. */
  readonly screens: string[] = [];
  reads = 0;
  constructor(context: AdministrationContext, plan: Plan = {}) {
    this.context = context;
    this.plan = plan;
  }
  write(text: string): void {
    this.out += text;
  }
  private currentQuestion(): Question | undefined {
    const matches = [...this.out.matchAll(/Question (\d+) of \d+/g)];
    const last = matches.at(-1);
    return last === undefined ? undefined : this.context.questions[Number(last[1]) - 1];
  }
  async readLine(prompt: string): Promise<string | null> {
    this.out += prompt;
    this.screens.push(this.out);
    this.reads += 1;
    if (this.reads > 3000) throw new Error('scripted IO: too many reads (loop?)');
    if (prompt.startsWith('Press Enter to begin')) return this.plan.begin === undefined ? '' : this.plan.begin;
    if (prompt.startsWith('Type y to stop')) return this.plan.confirm?.shift() ?? 'y';
    if (prompt.startsWith('Press Enter to see your results')) {
      const queue = this.plan.end;
      return queue !== undefined && queue.length > 0 ? queue.shift()! : '';
    }
    const question = this.currentQuestion()!;
    if (!this.queues.has(question.id)) this.queues.set(question.id, [...(this.plan.answers?.[question.id] ?? defaultAnswer(question))]);
    const queue = this.queues.get(question.id)!;
    return queue.length > 0 ? queue.shift()! : '';
  }
}

function defaultAnswer(question: Question): Input[] {
  if (question.type === 'rating') return ['5'];
  if (question.type === 'multi_select') return ['1', 'd'];
  return ['1'];
}

const OPTIONS = { guide: { careers: CAREER_GUIDE }, exploration: { groups: RELATED_CAREER_GROUPS, pairs: COMPARISON_PAIRS }, sessionId: 'sess_terminal' };
const short = sampleContext('short');
const full = sampleContext('full');
const run = (context: AdministrationContext, io: ScriptedIO) => runTerminalAssessment(io, { context, ...OPTIONS });
const responseTo = (outcome: Awaited<ReturnType<typeof run>>, id: string) => outcome.session!.responses.find((r) => r.questionId === id);

describe('terminal journey', () => {
  it('runs a whole short form and prints the report', async () => {
    const io = new ScriptedIO(short);
    const outcome = await run(short, io);
    expect(outcome.end).toBe('completed');
    expect(outcome.session!.state).toBe('completed');
    expect(outcome.session!.responses).toHaveLength(short.questions.length);
    expect(outcome.report!.status).toBe('complete');
    expect(io.out).toContain('This is not a test.');
    expect(io.out).toContain('Nothing you type is saved.');
    expect(io.out).toContain(`Question 1 of ${short.questions.length}`);
    expect(io.out).toContain(`Question ${short.questions.length} of ${short.questions.length}`);
    expect(io.out.endsWith(outcome.reportText!)).toBe(true);
  });

  it('shows one question at a time, in form order', async () => {
    const io = new ScriptedIO(short);
    await run(short, io);
    const firstQuestionScreen = io.screens.find((s) => s.includes('Question 1 of'))!;
    expect(firstQuestionScreen).not.toContain('Question 2 of');
    const order = [...io.out.matchAll(/Question (\d+) of/g)].map((m) => Number(m[1]));
    expect(order).toEqual(short.questions.map((_, i) => i + 1));
  });

  it('shows the scenario context before a scenario question', async () => {
    const io = new ScriptedIO(short);
    await run(short, io);
    const scenario = short.questions.find((q) => q.type === 'scenario')!;
    if (scenario.type !== 'scenario') throw new Error('expected a scenario');
    const at = io.out.indexOf(scenario.scenarioContext.split(' ').slice(0, 5).join(' '));
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(io.out.indexOf(scenario.text.split(' ').slice(0, 5).join(' '), at));
  });

  it('records a skip as skipped, never as an answer', async () => {
    const first = short.questions[0]!;
    const outcome = await run(short, new ScriptedIO(short, { answers: { [first.id]: ['s'] } }));
    expect(responseTo(outcome, first.id)!.status).toBe('skipped');
    expect(outcome.report!.summary.skipped).toBe(1);
  });

  it('refuses to skip when the policy does not allow it', async () => {
    const strict = sampleContext('short', { allowSkip: false });
    const first = strict.questions[0]!;
    const io = new ScriptedIO(strict, { answers: { [first.id]: ['s', '2'] } });
    const outcome = await run(strict, io);
    expect(io.out).toContain('Skipping is not available');
    expect(io.out).not.toContain('s = skip');
    expect(responseTo(outcome, first.id)).toMatchObject({ status: 'answered', scalePoint: 2 });
  });

  it('re-asks after input it does not understand', async () => {
    const first = short.questions[0]!;
    const io = new ScriptedIO(short, { answers: { [first.id]: ['9', 'abc', '0', '1.5', '', '4'] } });
    const outcome = await run(short, io);
    expect(io.out).toContain('Please type a number from 1 to 5.');
    expect(responseTo(outcome, first.id)).toMatchObject({ scalePoint: 4 });
  });

  it('goes back, shows the earlier answer and replaces it', async () => {
    const [q1, q2] = short.questions;
    const io = new ScriptedIO(short, { answers: { [q1!.id]: ['5', '1'], [q2!.id]: ['b', '3'] } });
    const outcome = await run(short, io);
    expect(io.out).toContain('Your earlier answer: Very much. Press Enter to keep it.');
    expect(responseTo(outcome, q1!.id)).toMatchObject({ scalePoint: 1 });
    expect(responseTo(outcome, q2!.id)).toMatchObject({ scalePoint: 3 });
    expect(outcome.session!.responses.filter((r) => r.questionId === q1!.id)).toHaveLength(1);
  });

  it('keeps an earlier answer when Enter is pressed', async () => {
    const [q1, q2] = short.questions;
    const io = new ScriptedIO(short, { answers: { [q1!.id]: ['2'], [q2!.id]: ['b', '4'] } });
    const outcome = await run(short, io);
    // Back on q1 the queue is empty, so Enter keeps "2".
    expect(responseTo(outcome, q1!.id)).toMatchObject({ scalePoint: 2 });
  });

  it('says so when going back from the first question', async () => {
    const first = short.questions[0]!;
    const io = new ScriptedIO(short, { answers: { [first.id]: ['b', '3'] } });
    await run(short, io);
    expect(io.out).toContain('This is the first question.');
  });

  it('lets the student go back from the end and change the last answer', async () => {
    const last = short.questions.at(-1)!;
    const io = new ScriptedIO(short, { answers: { [last.id]: ['1', '2'] }, end: ['b', 'what', ''] });
    const outcome = await run(short, io);
    expect(outcome.end).toBe('completed');
    expect(io.out).toContain('Please press Enter to see your results');
    expect(responseTo(outcome, last.id)).toMatchObject({ status: 'answered' });
  });

  it('stops after q and confirmation, keeping only the answers given', async () => {
    const third = short.questions[2]!;
    const outcome = await run(short, new ScriptedIO(short, { answers: { [third.id]: ['q'] }, confirm: ['y'] }));
    expect(outcome.end).toBe('stopped');
    expect(outcome.session!.state).toBe('abandoned');
    expect(outcome.session!.responses).toHaveLength(2);
    expect(outcome.report!.status).toBe('abandoned');
    expect(outcome.report!.summary.unanswered).toBe(short.questions.length - 2);
  });

  it('continues when the stop is not confirmed', async () => {
    const third = short.questions[2]!;
    const outcome = await run(short, new ScriptedIO(short, { answers: { [third.id]: ['q', '4'] }, confirm: [''] }));
    expect(outcome.end).toBe('completed');
    expect(responseTo(outcome, third.id)).toMatchObject({ scalePoint: 4 });
  });

  it('treats end of input as stopping, without inventing answers', async () => {
    const fourth = short.questions[3]!;
    const outcome = await run(short, new ScriptedIO(short, { answers: { [fourth.id]: [null] }, confirm: [null] }));
    expect(outcome.end).toBe('stopped');
    expect(outcome.session!.responses).toHaveLength(3);
    expect(outcome.session!.responses.every((r) => r.status === 'answered')).toBe(true);
  });

  it('leaves without a session when the student quits before starting', async () => {
    for (const begin of ['q', null]) {
      const io = new ScriptedIO(short, { begin });
      const outcome = await run(short, io);
      expect(outcome).toMatchObject({ end: 'stopped_before_start', session: undefined, report: undefined });
      expect(io.out).not.toContain('Question 1 of');
    }
  });

  it('applies the multi-select rules while choosing', async () => {
    const multi = full.questions.find((q) => q.type === 'multi_select')!;
    if (multi.type !== 'multi_select') throw new Error('expected multi-select');
    const noneIndex = String(multi.options.findIndex((o) => o.isNoneOption === true) + 1);
    const io = new ScriptedIO(full, {
      answers: { [multi.id]: ['d', '1', '2', '3', '4', noneIndex, '2', '2', '', '9', 'd', '5', 'd'] },
    });
    const outcome = await run(full, io);
    expect(io.out).toContain('Please select at least one option');
    expect(io.out).toContain(`You can choose up to ${multi.maxSelections}.`);
    expect(io.out).toContain('cannot be combined with other options');
    expect(io.out).toContain('"None of these" was unselected because you chose an option.');
    expect(io.out).toContain('Please type a number from 1 to');
    expect(io.out).toContain('Nothing selected.');
    // 1-3 chosen, 4 refused, "none" cleared them, 2 cleared "none", 2 again unselected it, then 5 was chosen.
    expect(responseTo(outcome, multi.id)).toMatchObject({ status: 'answered', optionIds: [multi.options[4]!.id] });
  });

  it('gives the same report for the same answers', async () => {
    const a = await run(short, new ScriptedIO(short));
    const b = await run(short, new ScriptedIO(short));
    expect(a.reportText).toBe(b.reportText);
  });
});

describe('terminal journey with the full and extended forms', () => {
  for (const kind of ['full', 'extended'] as const) {
    it(`runs the whole ${kind} form and reports all areas and all 16 directions`, async () => {
      const context = sampleContext(kind);
      const io = new ScriptedIO(context);
      const outcome = await run(context, io);
      expect(outcome.end).toBe('completed');
      expect(outcome.session!.responses).toHaveLength(context.questions.length);
      expect(outcome.report!.mode).toBe('descriptive');
      expect(outcome.report!.areas.interests).toHaveLength(15);
      expect(outcome.report!.allCareers).toHaveLength(16);
      expect(outcome.reportText).toContain('ALL 16 CAREER DIRECTIONS');
      expect(outcome.reportText).not.toContain('EXPERIMENTAL CALCULATION');
    });
  }
});

describe('terminal journey in experimental calculation mode', () => {
  const runExperimental = (context: AdministrationContext, io: ScriptedIO) =>
    runTerminalAssessment(io, { context, ...OPTIONS, experimentalCalculations: true });

  it('says so before starting and adds the calculations to the report', async () => {
    const io = new ScriptedIO(full);
    const outcome = await runExperimental(full, io);
    expect(io.out.indexOf('EXPERIMENTAL CALCULATION MODE is on')).toBeLessThan(io.out.indexOf('Question 1 of'));
    expect(outcome.report!.mode).toBe('experimental_calculation');
    expect(outcome.report!.allCareers.every((c) => c.calculation !== undefined)).toBe(true);
    expect(outcome.reportText).toContain('CAREER COMPARISON (EXPERIMENTAL CALCULATION)');
    expect(outcome.reportText).toContain('HOW THE NUMBERS WERE CALCULATED');
    expect(io.out.endsWith(outcome.reportText!)).toBe(true);
  });

  it('keeps the question flow identical to the default mode', async () => {
    const plain = new ScriptedIO(short);
    const experimental = new ScriptedIO(short);
    const a = await run(short, plain);
    const b = await runExperimental(short, experimental);
    expect(b.session!.responses).toEqual(a.session!.responses);
    const questions = (out: string) => [...out.matchAll(/Question (\d+) of/g)].map((m) => m[1]);
    expect(questions(experimental.out)).toEqual(questions(plain.out));
  });

  it('reports a stopped session in experimental mode without inventing answers', async () => {
    const third = full.questions[2]!;
    const outcome = await runExperimental(full, new ScriptedIO(full, { answers: { [third.id]: ['q'] }, confirm: ['y'] }));
    expect(outcome.end).toBe('stopped');
    expect(outcome.report!.status).toBe('abandoned');
    expect(outcome.report!.mode).toBe('experimental_calculation');
    const insufficient = outcome.report!.allCareers.filter((c) => c.calculation?.position.startsWith('Insufficient evidence'));
    expect(insufficient.length).toBeGreaterThan(0);
  });
});

describe('parseCliArguments', () => {
  it('accepts the form kind and the no-skip flag', () => {
    expect(parseCliArguments([])).toEqual({ kind: 'short', allowSkip: true, experimentalCalculations: false });
    expect(parseCliArguments(['full'])).toEqual({ kind: 'full', allowSkip: true, experimentalCalculations: false });
    expect(parseCliArguments(['short', '--no-skip'])).toEqual({ kind: 'short', allowSkip: false, experimentalCalculations: false });
  });

  it('accepts the extended form and the experimental calculation flag, which is off by default', () => {
    expect(parseCliArguments(['extended'])).toEqual({ kind: 'extended', allowSkip: true, experimentalCalculations: false });
    expect(parseCliArguments(['full', '--experimental-scores'])).toEqual({ kind: 'full', allowSkip: true, experimentalCalculations: true });
    expect(parseCliArguments(['--experimental-scores', '--no-skip', 'extended'])).toEqual({
      kind: 'extended',
      allowSkip: false,
      experimentalCalculations: true,
    });
  });

  it('rejects anything else with a usage message', () => {
    expect(parseCliArguments(['--save', 'x'])).toMatch(/Unknown argument "--save"/);
  });
});
