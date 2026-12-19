/**
 * DevTrack V2 — adaptive terminal assessment (one question at a time).
 *
 * Uses the same TerminalIO interface and text wrapping as the fixed-form
 * runner (terminalRunner.ts), so it runs in a real terminal (adaptive.ts) and
 * in tests with scripted input. Questions come from the adaptive engine
 * (src/v2/adaptive/engine.ts). Nothing is saved to disk.
 *
 * Keys: a number answers, n = "not tried yet" (interest questions only),
 * s = skip, ? = why was I asked this, q = stop. End of input stops.
 * Going back is not offered in adaptive sessions (RD-4 is undecided; changing
 * an earlier answer would change which questions follow).
 */
import { wrapText, DEFAULT_REPORT_WIDTH } from '../reporting/renderText.ts';
import {
  replaySession,
  sessionRecord,
  submitResponse,
  type AdaptiveEngine,
  type AdaptiveResponse,
  type SessionRecord,
  type SessionSnapshot,
} from '../adaptive/engine.ts';
import { buildAdaptiveReport, renderAdaptiveReport, targetNames, traceReason, type AdaptiveReport } from '../adaptive/report.ts';
import { allowsDraftQuestions, isDraftLevel } from '../adaptive/policy.ts';
import type { TerminalIO } from './terminalRunner.ts';

export interface AdaptiveRunOptions {
  readonly engine: AdaptiveEngine;
  readonly width?: number;
  /** Adds "why each question was asked" to the report. */
  readonly includeTrace?: boolean;
  /** Offer to finish after this many skips / "not tried yet" in a row. [UNRESOLVED #22: no default] */
  readonly offerFinishAfter?: number;
  /** Bold headings with ANSI codes; only for an interactive terminal (adaptive.ts decides). */
  readonly color?: boolean;
}

export type AdaptiveRunEnd = 'completed' | 'stopped_early' | 'stopped_before_start';

export interface AdaptiveRunOutcome {
  readonly end: AdaptiveRunEnd;
  readonly snapshot: SessionSnapshot | undefined;
  readonly report: AdaptiveReport | undefined;
  readonly reportText: string | undefined;
  readonly record: SessionRecord | undefined;
}

type Input = { kind: 'response'; response: AdaptiveResponse } | { kind: 'quit' };

/** Why a stage can have nothing to ask (engine.ts: an item is served only to meet a need; unused budget carries forward). */
const EMPTY_STAGE_REASON: Readonly<Record<number, string>> = Object.freeze({
  3: 'Your earlier answers left no follow-up questions for this stage. Its question allowance moves to the next stage.',
  4: 'This stage compares careers that your answers support and adds follow-ups for areas you rated highly. Your answers so far left nothing for it to compare, so its question allowance moves to Stage 5.',
  5: 'Your earlier answers left nothing for this stage to check.',
});

/**
 * What each stage is about, in plain words. Accurate to the engine's stage plan (engine.ts planFoundation and
 * the priority classes of stages 3-5); no internal class names are shown to students.
 */
const STAGE_INTRO: Readonly<Record<number, string>> = Object.freeze({
  1: 'Your interests: one question about each of 10 areas of technology work.',
  2: 'How you like to think and work. These answers add notes to your report; they do not decide career groups.',
  3: 'Follow-up questions chosen from your earlier answers, plus the interest areas not asked about yet.',
  4: 'Questions that check the directions your answers point to, and help tell close ones apart.',
  5: 'Final checks on areas that are still unclear, and any remaining questions about how you think and work.',
});
const REPORT_ONLY_INTRO = 'A few questions about learning and experience. They appear in your report only and do not affect any result.';

export class AdaptiveTerminalRunner {
  readonly io: TerminalIO;
  readonly options: AdaptiveRunOptions;
  readonly width: number;
  readonly names: ReadonlyMap<string, string>;

  constructor(io: TerminalIO, options: AdaptiveRunOptions) {
    this.io = io;
    this.options = options;
    this.width = options.width ?? DEFAULT_REPORT_WIDTH;
    this.names = targetNames(options.engine);
  }

  private say(text = '', indent = ''): void {
    if (text === '') {
      this.io.write('\n');
      return;
    }
    for (const line of wrapText(text, this.width, indent)) this.io.write(`${line}\n`);
  }

  private async read(prompt: string): Promise<string | null> {
    const line = await this.io.readLine(prompt);
    return line === null ? null : line.trim();
  }

  private bold(text: string): string {
    return this.options.color === true ? `\u001b[1m${text}\u001b[0m` : text;
  }

  private intro(): void {
    const max = this.options.engine.policy.maxQuestions;
    const rule = '='.repeat(Math.min(this.width, 78));
    this.io.write(`${rule}\n${this.bold('DevTrack - explore technology careers (adaptive version)')}\n${rule}\n`);
    for (const line of [
      'This is not a test. There are no right or wrong answers, and nothing here checks what you know.',
      'You do not need any programming knowledge or experience.',
      '',
      `You will see at most ${max} questions in 5 short stages. Later questions depend on your earlier answers, so sessions can be shorter.`,
      '',
      'How to answer:',
    ]) this.say(line);
    for (const line of [
      '- Type the number of your answer and press Enter.',
      '- If you have never tried something, type n for "not tried yet" where it is offered.',
      '- Type s to skip a question. Neither a skip nor "not tried yet" is ever counted against you.',
      '- Type ? to see why a question was asked, or q to stop and see your report.',
    ]) for (const l of wrapText(line, this.width, '  ', '  ')) this.io.write(`${l}\n`);
    this.say();
    for (const line of [
      'PROVISIONAL PROTOTYPE: these are draft sample questions that have not been reviewed by experts or tested with students.',
      'Nothing you type is saved. Your answers stay in this program only while it runs.',
    ]) this.say(line);
    if (allowsDraftQuestions(this.options.engine.policy)) {
      this.say(`Development policy "${this.options.engine.policy.policyId}" is active (draft questions allowed).`);
      this.say('DEVELOPMENT DEMONSTRATION ONLY - not for use with real students. Questions marked [DRAFT] have not been reviewed by experts.');
    }
  }

  private help(allowNotTried: boolean): string {
    return `Type the number of your answer and press Enter. Other keys: ${allowNotTried ? 'n = not tried yet, ' : ''}s = skip, ? = why this question, q = stop.`;
  }

  private async readAnswer(snapshot: SessionSnapshot): Promise<Input> {
    const next = snapshot.next;
    if (next.kind !== 'present') return { kind: 'quit' };
    const { item, allowNotTriedYet, trace } = next;
    for (;;) {
      // The prompt stays exactly '> ': scripted typists (demoSession.ts, tests) recognise a question by it.
      const input = await this.read('> ');
      if (input === null) return { kind: 'quit' };
      const key = input.toLowerCase();
      if (key === 'q') {
        if (await this.confirmStop()) return { kind: 'quit' };
        continue;
      }
      if (key === 's') return { kind: 'response', response: { itemId: item.id, status: 'skipped' } };
      if (key === 'n') {
        if (allowNotTriedYet) return { kind: 'response', response: { itemId: item.id, status: 'not_tried_yet' } };
        this.say(item.kind === 'experience' ? 'Please choose one of the numbered answers (one of them is "Not tried yet").' : '"Not tried yet" is offered only for questions about activities.');
        continue;
      }
      if (key === '?') {
        this.say(traceReason(trace, this.names));
        continue;
      }
      const n = /^\d+$/.test(input) ? Number(input) : NaN;
      if (Number.isInteger(n) && n >= 1 && n <= item.labels.length) {
        return {
          kind: 'response',
          response: item.kind === 'experience' ? { itemId: item.id, status: 'answered', optionId: item.optionIds[n - 1]! } : { itemId: item.id, status: 'answered', category: n },
        };
      }
      this.say(`Please type a number from 1 to ${item.labels.length}. ${this.help(allowNotTriedYet)}`);
    }
  }

  private async confirmStop(): Promise<boolean> {
    this.say('Stop now? You will see a report based on the answers you have given so far. Nothing is saved.');
    const input = await this.read('Type y to stop, or press Enter to continue > ');
    return input === null || input.toLowerCase() === 'y' || input.toLowerCase() === 'yes';
  }

  private finish(snapshot: SessionSnapshot, end: 'completed' | 'stopped_early'): AdaptiveRunOutcome {
    const report = buildAdaptiveReport(this.options.engine, snapshot, end);
    const reportText = renderAdaptiveReport(report, { width: this.width, includeTrace: this.options.includeTrace === true, names: this.names, color: this.options.color === true });
    this.say();
    this.io.write(reportText);
    return Object.freeze({ end, snapshot, report, reportText, record: sessionRecord(this.options.engine, snapshot) });
  }

  async run(): Promise<AdaptiveRunOutcome> {
    const engine = this.options.engine;
    this.intro();
    this.say();
    const begin = await this.read('Press Enter to begin, or type q to leave > ');
    if (begin === null || begin.toLowerCase() === 'q') {
      this.say('No questions were answered. Goodbye.');
      return Object.freeze({ end: 'stopped_before_start', snapshot: undefined, report: undefined, reportText: undefined, record: undefined });
    }
    let snapshot = replaySession(engine, []);
    if (snapshot.next.kind === 'complete') {
      this.say('No questions are available under the current release policy (no question has reached the required review status).');
      return this.finish(snapshot, 'completed');
    }
    let stage: string | undefined;
    let shownStage = 0;
    let nonEvidenceRun = 0;
    let offered = false;
    while (snapshot.next.kind === 'present') {
      const { item, allowNotTriedYet } = snapshot.next;
      const stageLabel = snapshot.next.stage === 'report_only' ? 'Last few questions (for your report only)' : `Stage ${snapshot.next.stage} of 5`;
      if (stageLabel !== stage) {
        // A stage with no need to ask anything is still shown, with the reason, so all five stages appear in order.
        const target = snapshot.next.stage === 'report_only' ? 6 : snapshot.next.stage;
        for (let skipped = shownStage + 1; skipped < target; skipped += 1) {
          this.say();
          this.io.write(`${this.bold(`--- Stage ${skipped} of 5: no questions needed ---`)}\n`);
          this.say(EMPTY_STAGE_REASON[skipped] ?? 'Your earlier answers left nothing for this stage to check.');
          this.say('This is normal: questions are only asked when your answers need them.');
        }
        if (target <= 5) shownStage = target;
        else shownStage = 5;
        stage = stageLabel;
        this.say();
        this.io.write(`${this.bold(`--- ${stageLabel} ---`)}\n`);
        this.say(snapshot.next.stage === 'report_only' ? REPORT_ONLY_INTRO : STAGE_INTRO[snapshot.next.stage] ?? '');
        this.say(this.help(snapshot.next.allowNotTriedYet));
      }
      const where = snapshot.next.stage === 'report_only' ? 'last few questions' : `Stage ${snapshot.next.stage} of 5`;
      this.say();
      this.io.write(`${this.bold(`Question ${snapshot.presentedCount + 1} of up to ${engine.policy.maxQuestions}`)} (${where})${isDraftLevel(item.bankLifecycle) ? ' [DRAFT - not reviewed by experts]' : ''}\n`);
      this.say(item.text);
      item.labels.forEach((label, i) => this.say(`${i + 1}. ${label}`, '  '));
      if (allowNotTriedYet) this.say('n. Not tried yet', '  ');
      const input = await this.readAnswer(snapshot);
      if (input.kind === 'quit') return this.finish(snapshot, 'stopped_early');
      const result = submitResponse(engine, snapshot, input.response);
      if (!result.ok) {
        this.say(result.message);
        continue;
      }
      snapshot = result.snapshot;
      nonEvidenceRun = input.response.status === 'answered' ? 0 : nonEvidenceRun + 1;
      const limit = this.options.offerFinishAfter;
      if (limit !== undefined && !offered && nonEvidenceRun >= limit && snapshot.next.kind === 'present') {
        offered = true;
        this.say();
        this.say(`You have skipped or marked "not tried yet" ${nonEvidenceRun} times in a row. That is fine. Would you like to finish now and see your report?`);
        const answer = await this.read('Type y to finish now, or press Enter to continue > ');
        if (answer === null || answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes') return this.finish(snapshot, 'stopped_early');
      }
    }
    return this.finish(snapshot, 'completed');
  }
}

export function runAdaptiveAssessment(io: TerminalIO, options: AdaptiveRunOptions): Promise<AdaptiveRunOutcome> {
  return new AdaptiveTerminalRunner(io, options).run();
}
