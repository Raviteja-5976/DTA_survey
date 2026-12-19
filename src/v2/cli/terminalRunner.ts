/**
 * DevTrack V2 — terminal student journey (one question at a time).
 *
 * Drives Tasks 5B–8 end to end through a small IO interface, so the same
 * code runs in a real terminal (main.ts) and in tests with scripted input.
 * Questions are shown in the form's fixed order; nothing is adaptive. Nothing
 * is saved: the session lives only in memory for the length of the run.
 *
 * Commands while answering: a number chooses an answer, Enter keeps an
 * earlier answer when going back, "s" skips (when the policy allows it),
 * "b" goes back one question, "q" stops. End of input stops as well.
 */
import type { ReportGuide } from '../reporting/report.ts';
import { buildAssessmentReport } from '../reporting/report.ts';
import { DEFAULT_REPORT_WIDTH, renderReportText, wrapText } from '../reporting/renderText.ts';
import { calculateCareerResults } from '../calculation/careerCalculations.ts';
import { buildEvidenceProfile } from '../evidence/evidenceProfile.ts';
import { exploreCareers } from '../matching/careerExploration.ts';
import { abandonSession, completeSession, getProgress, recordResponse, skipQuestion, startSession } from '../session/administration.ts';
import { toggleMultiSelectOption } from '../session/multiSelect.ts';
import type { ExplorationOptions } from '../contract/explorationTypes.ts';
import type { MultiSelectQuestion, Question } from '../contract/questionTypes.ts';
import type { AssessmentReport } from '../contract/reportTypes.ts';
import type { QuestionResponse } from '../contract/responseTypes.ts';
import type { AdministrationContext, AssessmentSession, SessionResult } from '../contract/sessionTypes.ts';

/** Text in and out. `readLine` resolves to null at end of input. */
export interface TerminalIO {
  write(text: string): void;
  readLine(prompt: string): Promise<string | null>;
}

export interface TerminalRunOptions {
  readonly context: AdministrationContext;
  readonly guide: ReportGuide;
  readonly exploration: ExplorationOptions;
  /** Fixed session ID for tests; a random one is generated otherwise. */
  readonly sessionId?: string;
  /**
   * Adds the EXPERIMENTAL 0–100 calculations to the report (off by default:
   * research doc §19 item 8 keeps numbers out of the approved student report).
   */
  readonly experimentalCalculations?: boolean;
  readonly width?: number;
}

export type TerminalRunEnd = 'completed' | 'stopped' | 'stopped_before_start';

export interface TerminalRunOutcome {
  readonly end: TerminalRunEnd;
  readonly session: AssessmentSession | undefined;
  readonly report: AssessmentReport | undefined;
  readonly reportText: string | undefined;
}

/** The result of reading one answer: a response to record, or a navigation command. */
type Step =
  | { readonly kind: 'answer'; readonly response: Record<string, unknown> }
  | { readonly kind: 'skip' }
  | { readonly kind: 'keep' }
  | { readonly kind: 'back' }
  | { readonly kind: 'quit' };

const COMMAND_HELP = 'Type the number of your answer and press Enter. Other keys: s = skip, b = back, q = stop.';
const COMMAND_HELP_NO_SKIP = 'Type the number of your answer and press Enter. Other keys: b = back, q = stop.';

function introText(context: AdministrationContext): string[] {
  return [
    'DevTrack - explore technology careers',
    '',
    'This is not a test. There are no right or wrong answers, and nothing here checks what you know.',
    'Answer the way you really feel, not the way you think you should.',
    `There are ${context.questions.length} questions. They are shown one at a time.`,
    context.policy.allowSkip
      ? 'You can skip any question you do not want to answer. Skipped questions are never counted against you.'
      : 'Please answer every question. You can go back and change an answer.',
    'You do not need any programming knowledge or experience.',
    '',
    'EXPERIMENTAL PROTOTYPE: these are sample questions that have not yet been reviewed by experts or tested with students.',
    'Nothing you type is saved. Your answers stay on this computer only while this program runs.',
  ];
}

const CALCULATION_INTRO = 'EXPERIMENTAL CALCULATION MODE is on: your results will include values from 0 to 100 worked out from your answers. They describe your answers only; they are not chances of success or measures of ability.';

function answerLabel(question: Question, response: QuestionResponse): string {
  if (response.status === 'skipped') return 'skipped';
  switch (response.type) {
    case 'rating':
      return question.type === 'rating' ? (question.scale.anchors[response.scalePoint - 1] ?? String(response.scalePoint)) : '';
    case 'multi_select': {
      const options = question.type === 'multi_select' ? question.options : [];
      return response.optionIds.map((id) => options.find((o) => o.id === id)?.label ?? id).join('; ');
    }
    default: {
      const options: readonly { id: string; label: string }[] = question.type === 'rating' ? [] : question.options;
      return options.find((o) => o.id === response.optionId)?.label ?? response.optionId;
    }
  }
}

/** Labels shown as numbered choices for a single-choice question. */
function choiceLabels(question: Question): string[] {
  if (question.type === 'rating') return [...question.scale.anchors];
  return question.options.map((o) => o.label);
}

export class TerminalRunner {
  readonly io: TerminalIO;
  readonly options: TerminalRunOptions;
  readonly width: number;
  // Plain fields, not parameter properties, so Node can run this file with type stripping.
  constructor(io: TerminalIO, options: TerminalRunOptions) {
    this.io = io;
    this.options = options;
    this.width = options.width ?? DEFAULT_REPORT_WIDTH;
  }

  private say(text = '', indent = ''): void {
    if (text === '') {
      this.io.write('\n');
      return;
    }
    for (const line of wrapText(text, this.width, indent)) this.io.write(`${line}\n`);
  }

  private get context(): AdministrationContext {
    return this.options.context;
  }

  private help(): string {
    return this.context.policy.allowSkip ? COMMAND_HELP : COMMAND_HELP_NO_SKIP;
  }

  private showQuestion(question: Question, index: number, previous: QuestionResponse | undefined): void {
    const total = this.context.questions.length;
    this.say();
    this.say(`Question ${index + 1} of ${total}`);
    if (question.type === 'scenario') this.say(question.scenarioContext);
    this.say(question.text);
    if (question.type === 'multi_select') {
      this.say(`Choose up to ${question.maxSelections}. Type a number to select or unselect it, then type d when you are done.`);
    }
    choiceLabels(question).forEach((label, i) => this.say(`${i + 1}. ${label}`, '  '));
    if (previous !== undefined) this.say(`Your earlier answer: ${answerLabel(question, previous)}. Press Enter to keep it.`);
  }

  /** Reads one line; any read that hits end of input becomes "quit". */
  private async read(prompt: string): Promise<string | null> {
    const line = await this.io.readLine(prompt);
    return line === null ? null : line.trim();
  }

  private async readSingle(question: Exclude<Question, MultiSelectQuestion>, previous: QuestionResponse | undefined): Promise<Step> {
    const labels = choiceLabels(question);
    for (;;) {
      const input = await this.read('> ');
      if (input === null) return { kind: 'quit' };
      const command = this.command(input, previous);
      if (command !== undefined) return command;
      if (input === '') {
        this.say(this.help());
        continue;
      }
      const n = /^\d+$/.test(input) ? Number(input) : NaN;
      if (Number.isInteger(n) && n >= 1 && n <= labels.length) {
        const common = { questionId: question.id, questionVersion: question.metadata.version, type: question.type, status: 'answered' };
        return {
          kind: 'answer',
          response: question.type === 'rating' ? { ...common, scalePoint: n } : { ...common, optionId: question.options[n - 1]!.id },
        };
      }
      this.say(`Please type a number from 1 to ${labels.length}. ${this.help()}`);
    }
  }

  private async readMulti(question: MultiSelectQuestion, previous: QuestionResponse | undefined): Promise<Step> {
    let selected: readonly string[] = previous?.status === 'answered' && previous.type === 'multi_select' ? previous.optionIds : [];
    for (;;) {
      const input = await this.read(selected.length > 0 ? 'Number to change, d when done > ' : 'Number to select > ');
      if (input === null) return { kind: 'quit' };
      if (input.toLowerCase() === 'd') {
        if (selected.length === 0) {
          this.say(this.context.policy.allowSkip
            ? 'Please select at least one option, choose "None of these", or type s to skip.'
            : 'Please select at least one option, or choose "None of these".');
          continue;
        }
        return { kind: 'answer', response: { questionId: question.id, questionVersion: question.metadata.version, type: question.type, status: 'answered', optionIds: [...selected] } };
      }
      const command = this.command(input, previous);
      if (command !== undefined) return command;
      if (input === '') {
        this.say(this.help());
        continue;
      }
      const n = /^\d+$/.test(input) ? Number(input) : NaN;
      const option = Number.isInteger(n) && n >= 1 ? question.options[n - 1] : undefined;
      if (option === undefined) {
        this.say(`Please type a number from 1 to ${question.options.length}, or d when you are done. ${this.help()}`);
        continue;
      }
      const result = toggleMultiSelectOption(question, selected, option.id);
      selected = result.selected;
      if (result.outcome === 'limit_reached') this.say(`You can choose up to ${question.maxSelections}. Unselect one first by typing its number.`);
      if (result.outcome === 'none_cleared_others') this.say(`"${option.label}" cannot be combined with other options, so the others were unselected.`);
      if (result.outcome === 'others_cleared_none') this.say('"None of these" was unselected because you chose an option.');
      const labels = selected.map((id) => question.options.find((o) => o.id === id)!.label);
      this.say(labels.length > 0 ? `Selected: ${labels.join('; ')}` : 'Nothing selected.');
    }
  }

  /** Shared commands. Returns undefined when the input is not a command. */
  private command(input: string, previous: QuestionResponse | undefined): Step | undefined {
    const key = input.toLowerCase();
    if (key === 'q') return { kind: 'quit' };
    if (key === 'b') return { kind: 'back' };
    if (key === 's') {
      if (this.context.policy.allowSkip) return { kind: 'skip' };
      this.say('Skipping is not available for this set of questions.');
      return undefined;
    }
    if (key === '' && previous !== undefined) return { kind: 'keep' };
    return undefined;
  }

  private async confirmStop(): Promise<boolean> {
    this.say('Stop now? You will see a short summary of the answers you have given so far. Nothing is saved.');
    const input = await this.read('Type y to stop, or press Enter to continue > ');
    return input === null || input.toLowerCase() === 'y' || input.toLowerCase() === 'yes';
  }

  private finish(session: AssessmentSession, end: TerminalRunEnd): TerminalRunOutcome {
    const evidence = buildEvidenceProfile(this.context, session);
    const exploration = exploreCareers(this.context.config, evidence, this.options.exploration);
    const calculations = this.options.experimentalCalculations === true
      ? calculateCareerResults(this.context.config, evidence, this.options.exploration)
      : undefined;
    const report = buildAssessmentReport(evidence, exploration, this.options.guide, calculations);
    const reportText = renderReportText(report, this.width);
    this.say();
    this.io.write(reportText);
    return Object.freeze({ end, session, report, reportText });
  }

  private stop(session: AssessmentSession): TerminalRunOutcome {
    const abandoned = abandonSession(this.context, session);
    if (!abandoned.ok) throw new Error(`Could not stop the session: ${abandoned.issues.map((i) => i.message).join(' ')}`);
    return this.finish(abandoned.session, 'stopped');
  }

  /** Returns the updated session, or shows why the change was refused. */
  private apply(result: SessionResult): AssessmentSession | undefined {
    if (result.ok) return result.session;
    for (const issue of result.issues) this.say(issue.message);
    return undefined;
  }

  /** Runs the whole journey: introduction, questions, review, report. */
  async run(): Promise<TerminalRunOutcome> {
    for (const line of introText(this.context)) this.say(line);
    if (this.options.experimentalCalculations === true) this.say(CALCULATION_INTRO);
    this.say();
    const begin = await this.read('Press Enter to begin, or type q to leave > ');
    if (begin === null || begin.toLowerCase() === 'q') {
      this.say('No questions were answered. Goodbye.');
      return Object.freeze({ end: 'stopped_before_start', session: undefined, report: undefined, reportText: undefined });
    }
    this.say(this.help());

    let session = startSession(this.context, this.options.sessionId);
    const questions = this.context.questions;
    let index = 0;
    for (;;) {
      if (index >= questions.length) {
        const progress = getProgress(this.context, session);
        this.say();
        this.say(`That was the last question. You answered ${progress.answered} and skipped ${progress.skipped}.`);
        const input = await this.read('Press Enter to see your results, or type b to go back > ');
        if (input === null) return this.stop(session);
        if (input.toLowerCase() === 'b') {
          index = questions.length - 1;
          continue;
        }
        if (input.toLowerCase() === 'q') {
          if (await this.confirmStop()) return this.stop(session);
          continue;
        }
        if (input !== '') {
          this.say('Please press Enter to see your results, type b to go back, or q to stop.');
          continue;
        }
        const done = completeSession(this.context, session);
        if (done.ok) return this.finish(done.session, 'completed');
        for (const issue of done.issues) this.say(issue.message);
        const first = getProgress(this.context, session).nextQuestionId;
        index = first === undefined ? 0 : questions.findIndex((q) => q.id === first);
        continue;
      }

      const question = questions[index]!;
      const previous = session.responses.find((r) => r.questionId === question.id);
      this.showQuestion(question, index, previous);
      const step = question.type === 'multi_select' ? await this.readMulti(question, previous) : await this.readSingle(question, previous);
      switch (step.kind) {
        case 'quit': {
          // End of input cannot answer a confirmation, so it stops at once.
          if (await this.confirmStop()) return this.stop(session);
          break;
        }
        case 'back':
          if (index === 0) this.say('This is the first question.');
          else index -= 1;
          break;
        case 'keep':
          index += 1;
          break;
        case 'skip': {
          const next = this.apply(skipQuestion(this.context, session, question.id));
          if (next !== undefined) {
            session = next;
            index += 1;
          }
          break;
        }
        case 'answer': {
          const next = this.apply(recordResponse(this.context, session, step.response));
          if (next !== undefined) {
            session = next;
            index += 1;
          }
          break;
        }
      }
    }
  }
}

/** Convenience wrapper around TerminalRunner. */
export function runTerminalAssessment(io: TerminalIO, options: TerminalRunOptions): Promise<TerminalRunOutcome> {
  return new TerminalRunner(io, options).run();
}
