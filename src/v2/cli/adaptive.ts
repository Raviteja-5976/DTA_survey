/**
 * DevTrack V2 — adaptive terminal assessment entry point.
 *
 *   node src/v2/cli/adaptive.ts                          (STUDENT release mode, the default:
 *                                                          only expert_reviewed questions; none qualifies today)
 *   node src/v2/cli/adaptive.ts --dev-demo --seed demo-1 (DEVELOPMENT demonstration: draft questions,
 *                                                          each labelled [DRAFT]; never for real students)
 *   --trace                (report explains every question)
 *   --explain              (DEVELOPMENT ONLY, needs --dev-demo: after the report, prints the full technical
 *                           explanation - selection diagnostics, evidence counts, rule steps, career bands)
 *   --config B             (Configuration B: NOT approved, decision #1)
 *   --student-policy       (states student release mode explicitly; cannot be combined with --dev-demo)
 *   --offer-finish-after 5
 *
 * Runs on Node 22.18+ / 24 with built-in TypeScript type stripping, uses the
 * PROVISIONAL sample content only, and saves nothing to disk.
 */
import { createInterface } from 'node:readline';
import { buildItemModel } from '../adaptive/items.ts';
import { createAdaptiveEngine, explainSession } from '../adaptive/engine.ts';
import { renderExplanation } from '../adaptive/explain.ts';
import { DEFAULT_REPORT_WIDTH } from '../reporting/renderText.ts';
import { detectLayout, diagnosticWidth, readingWidth } from './terminalLayout.ts';
import { allowsDraftQuestions, CONFIG_A, CONFIG_B, devDraftPolicy, studentPolicy } from '../adaptive/policy.ts';
import { createCareerConfig } from '../content/careerConfig.ts';
import { createSampleQuestionBank } from '../content/sampleQuestionBank.ts';
import { runAdaptiveAssessment } from './adaptiveRunner.ts';
import type { TerminalIO } from './terminalRunner.ts';

export interface AdaptiveCliArguments {
  readonly config: 'A' | 'B';
  readonly seed: string | undefined;
  readonly trace: boolean;
  readonly studentPolicy: boolean;
  readonly offerFinishAfter: number | undefined;
  /** Present (true) only with --explain, which requires --dev-demo. */
  readonly explain?: true;
}

const USAGE = 'Usage: node src/v2/cli/adaptive.ts [--dev-demo | --student-policy] [--seed <text>] [--config A|B] [--trace] [--explain (needs --dev-demo)] [--offer-finish-after <n>]';

export function parseAdaptiveArguments(argv: readonly string[]): AdaptiveCliArguments | string {
  let config: 'A' | 'B' = 'A';
  let seed: string | undefined;
  let trace = false;
  let devDemo = false;
  let explicitStudent = false;
  let offerFinishAfter: number | undefined;
  let explain = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    const value = argv[i + 1];
    if (arg === '--seed' && value !== undefined && value !== '' && !value.startsWith('--')) {
      seed = value;
      i += 1;
    } else if (arg === '--config' && (value === 'A' || value === 'B')) {
      config = value;
      i += 1;
    } else if (arg === '--offer-finish-after' && value !== undefined && /^[1-9]\d*$/.test(value)) {
      offerFinishAfter = Number(value);
      i += 1;
    } else if (arg === '--trace') trace = true;
    else if (arg === '--student-policy') explicitStudent = true;
    else if (arg === '--dev-demo') devDemo = true;
    else if (arg === '--explain') explain = true;
    else return `Unknown or incomplete argument "${arg}". ${USAGE}`;
  }
  if (devDemo && explicitStudent) return `--dev-demo and --student-policy cannot be combined. ${USAGE}`;
  // Student release mode is the default; draft questions need the explicit --dev-demo flag.
  // Diagnostics expose draft question text and internals: development demonstration only.
  if (explain && !devDemo) return `--explain is available only in the development demonstration (add --dev-demo). Student release mode never shows diagnostics. ${USAGE}`;
  return { config, seed, trace, studentPolicy: !devDemo, offerFinishAfter, ...(explain ? { explain: true as const } : {}) };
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

export async function main(argv: readonly string[]): Promise<number> {
  const args = parseAdaptiveArguments(argv);
  if (typeof args === 'string') {
    process.stderr.write(`${args}\n`);
    return 2;
  }
  const built = buildItemModel(createCareerConfig(), createSampleQuestionBank());
  if (!built.ok) {
    process.stderr.write(`${built.message}\n`);
    return 1;
  }
  const stageConfig = args.config === 'B' ? CONFIG_B : CONFIG_A;
  const policy = args.studentPolicy ? studentPolicy(stageConfig) : devDraftPolicy(stageConfig);
  const seed = args.seed ?? globalThis.crypto.randomUUID();
  const engine = createAdaptiveEngine(built.model, policy, seed);
  process.stdout.write(args.studentPolicy
    ? `Mode: STUDENT RELEASE (policy ${policy.policyId}; only questions reviewed by experts are used).\n`
    : `Mode: DEVELOPMENT DEMONSTRATION (policy ${policy.policyId}; draft questions allowed and labelled [DRAFT]). Not for use with real students.\n`);
  process.stdout.write(`Session seed: ${seed} (use --seed to repeat this exact session). Stage configuration ${stageConfig.name}${stageConfig.name === 'B' ? ' (not approved; decision #1)' : ''}.\n\n`);
  const { io, close } = readlineIO();
  const layout = detectLayout(process.stdout);
  try {
    const outcome = await runAdaptiveAssessment(io, { engine, includeTrace: args.trace, width: readingWidth(layout, DEFAULT_REPORT_WIDTH), color: layout.color, ...(args.offerFinishAfter !== undefined ? { offerFinishAfter: args.offerFinishAfter } : {}) });
    // Second guard: diagnostics are printed only under a development policy.
    if (args.explain === true && allowsDraftQuestions(engine.policy) && outcome.record !== undefined && outcome.report !== undefined) {
      process.stdout.write(`
${renderExplanation(engine, explainSession(engine, outcome.record.log), outcome.report, { includeStudentReport: false, heading: 'your session', color: layout.color, ...(diagnosticWidth(layout) !== undefined ? { width: diagnosticWidth(layout)!, tableWidth: diagnosticWidth(layout)! } : {}) })}`);
    }
  } finally {
    close();
  }
  return 0;
}

const invokedPath = process.argv[1]?.replace(/\\/g, '/') ?? '';
if (invokedPath.endsWith('/src/v2/cli/adaptive.ts')) {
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
