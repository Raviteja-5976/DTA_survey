/**
 * DevTrack V2 — terminal entry point.
 *
 *   node src/v2/cli/main.ts --dev-demo            (short sample form, 34 questions)
 *   node src/v2/cli/main.ts --dev-demo full       (full sample form, 72 questions)
 *   node src/v2/cli/main.ts --dev-demo extended   (extended sample form, 86 questions)
 *   node src/v2/cli/main.ts --dev-demo short --no-skip
 *   node src/v2/cli/main.ts --dev-demo full --experimental-scores
 *
 * --dev-demo is required: every question here is a DRAFT, so there is no student release mode.
 *
 * --experimental-scores adds the transparent 0–100 calculations to the report.
 * They are off by default (research doc §19 item 8).
 *
 * Runs on Node 22.18+ / 24 with built-in TypeScript type stripping. It uses
 * the PROVISIONAL sample content only and saves nothing to disk.
 */
import { createInterface } from 'node:readline';
import { createAssessmentForm } from '../config/formValidator.ts';
import { createCareerConfig } from '../content/careerConfig.ts';
import { CAREER_GUIDE, COMPARISON_PAIRS, RELATED_CAREER_GROUPS } from '../content/careerGuide.ts';
import { createSampleFormRequest, SAMPLE_FORM_KINDS, type SampleFormKind } from '../content/sampleForms.ts';
import { createSampleQuestionBank } from '../content/sampleQuestionBank.ts';
import { DEVELOPMENT_RELEASE, loadAdministration } from '../session/administration.ts';
import { runTerminalAssessment, type TerminalIO } from './terminalRunner.ts';

export interface CliArguments {
  readonly kind: SampleFormKind;
  readonly allowSkip: boolean;
  readonly experimentalCalculations: boolean;
}

/** Parses the command line. Returns an error message for anything it does not understand. */
export function parseCliArguments(argv: readonly string[]): CliArguments | string {
  let kind: SampleFormKind = 'short';
  let allowSkip = true;
  let experimentalCalculations = false;
  for (const arg of argv) {
    if ((SAMPLE_FORM_KINDS as readonly string[]).includes(arg)) kind = arg as SampleFormKind;
    else if (arg === '--no-skip') allowSkip = false;
    else if (arg === '--experimental-scores') experimentalCalculations = true;
    else return `Unknown argument "${arg}". Usage: node src/v2/cli/main.ts [${SAMPLE_FORM_KINDS.join('|')}] [--no-skip] [--experimental-scores]`;
  }
  return { kind, allowSkip, experimentalCalculations };
}

/** A line reader over stdin that keeps buffered lines, so piped input works as well as typing. */
function readlineIO(): { io: TerminalIO; close: () => void } {
  const rl = createInterface({ input: process.stdin, terminal: false });
  const buffered: string[] = [];
  const waiting: Array<(line: string | null) => void> = [];
  let ended = false;
  rl.on('line', (line) => {
    const next = waiting.shift();
    if (next !== undefined) next(line);
    else buffered.push(line);
  });
  rl.on('close', () => {
    ended = true;
    for (const next of waiting.splice(0)) next(null);
  });
  const io: TerminalIO = {
    write: (text) => {
      process.stdout.write(text);
    },
    readLine: (prompt) => {
      process.stdout.write(prompt);
      const line = buffered.shift();
      if (line !== undefined) return Promise.resolve(line);
      if (ended) return Promise.resolve(null);
      return new Promise((resolve) => waiting.push(resolve));
    },
  };
  return { io, close: () => rl.close() };
}

/** Message shown when the fixed-form terminal is started without the development flag. */
export const FIXED_FORM_GATE_MESSAGE =
  'The fixed-form V2 terminal uses only DRAFT sample questions that have not been reviewed by experts, so it has no student release mode.\n' +
  'To run it as a development demonstration, add --dev-demo, for example: node src/v2/cli/main.ts --dev-demo\n';

export async function main(argv: readonly string[]): Promise<number> {
  // Release safety: draft questions are shown only after an explicit development opt-in.
  if (!argv.includes('--dev-demo')) {
    process.stderr.write(FIXED_FORM_GATE_MESSAGE);
    return 3;
  }
  const args = parseCliArguments(argv.filter((a) => a !== '--dev-demo'));
  if (typeof args === 'string') {
    process.stderr.write(`${args}\n`);
    return 2;
  }
  const config = createCareerConfig();
  const bank = createSampleQuestionBank();
  const form = createAssessmentForm(createSampleFormRequest(args.kind), config, bank);
  if (!form.ok) {
    process.stderr.write(`The sample form is invalid:\n${JSON.stringify(form.issues, null, 2)}\n`);
    return 1;
  }
  // --dev-demo was required above: this is explicitly a development demonstration of DRAFT questions.
  const loaded = loadAdministration(config, bank, form.form, { allowSkip: args.allowSkip }, DEVELOPMENT_RELEASE);
  if (!loaded.ok) {
    process.stderr.write(`The sample content could not be loaded:\n${JSON.stringify(loaded.issues, null, 2)}\n`);
    return 1;
  }
  process.stdout.write('Mode: DEVELOPMENT DEMONSTRATION (fixed-form sample; all questions are DRAFT and not reviewed by experts). Not for use with real students.\n\n');
  const { io, close } = readlineIO();
  try {
    await runTerminalAssessment(io, {
      context: loaded.context,
      guide: { careers: CAREER_GUIDE },
      exploration: { groups: RELATED_CAREER_GROUPS, pairs: COMPARISON_PAIRS },
      experimentalCalculations: args.experimentalCalculations,
    });
  } finally {
    close();
  }
  return 0;
}

// Run only when executed directly, not when imported by tests.
const invokedPath = process.argv[1]?.replace(/\\/g, '/') ?? '';
if (invokedPath.endsWith('/src/v2/cli/main.ts')) {
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error: unknown) => {
      process.stderr.write(`Unexpected error: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 1;
    }
  );
}
