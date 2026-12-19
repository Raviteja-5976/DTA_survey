/**
 * DevTrack V2 — repeatable demonstration of a complete adaptive session.
 *
 *   node src/v2/cli/demoSession.ts                      (profile "likes-full-stack", seed "demo-1")
 *   node src/v2/cli/demoSession.ts frontend-not-backend
 *   node src/v2/cli/demoSession.ts random-noisy --seed demo-2 --trace
 *   node src/v2/cli/demoSession.ts --list
 *
 * Runs the real adaptive terminal runner. A SYNTHETIC student "types" each
 * answer, and the typed key is echoed after the prompt, so the transcript
 * shows every question, every answer and the final report. Synthetic answers
 * only: this demonstrates software behaviour, not real results.
 */
import { buildItemModel } from '../adaptive/items.ts';
import { createAdaptiveEngine, replaySession, type AdaptiveEngine, type AdaptiveResponse } from '../adaptive/engine.ts';
import { devDraftPolicy } from '../adaptive/policy.ts';
import { syntheticProfiles, type Respondent } from '../adaptive/simulation.ts';
import { createCareerConfig } from '../content/careerConfig.ts';
import { createSampleQuestionBank } from '../content/sampleQuestionBank.ts';
import { runAdaptiveAssessment, type AdaptiveRunOutcome } from './adaptiveRunner.ts';
import type { TerminalIO } from './terminalRunner.ts';

/** A terminal that types for a synthetic respondent and echoes each key. */
export function syntheticTypist(engine: AdaptiveEngine, respondent: Respondent, write: (text: string) => void): TerminalIO {
  const log: AdaptiveResponse[] = [];
  return {
    write,
    readLine: (prompt) => {
      write(prompt);
      let key: string | null = '';
      if (prompt.startsWith('> ')) {
        const snapshot = replaySession(engine, log);
        if (snapshot.next.kind !== 'present') key = null;
        else {
          const { item, allowNotTriedYet } = snapshot.next;
          const response = respondent(item, snapshot.presentedCount, allowNotTriedYet);
          if (response === 'quit') key = 'q';
          else {
            log.push(response);
            if (response.status === 'skipped') key = 's';
            else if (response.status === 'not_tried_yet') key = 'n';
            else if ('optionId' in response) key = String(item.optionIds.indexOf(response.optionId) + 1);
            else key = String(response.category);
          }
        }
      } else if (prompt.startsWith('Type y to stop')) key = 'y';
      write(`${key ?? ''}\n`);
      return Promise.resolve(key);
    },
  };
}

export async function runDemo(profileId: string, seed: string, includeTrace: boolean, write: (text: string) => void): Promise<AdaptiveRunOutcome> {
  const profile = syntheticProfiles().find((p) => p.id === profileId);
  if (profile === undefined) throw new Error(`Unknown profile "${profileId}". Use --list to see the profiles.`);
  const built = buildItemModel(createCareerConfig(), createSampleQuestionBank());
  if (!built.ok) throw new Error(built.message);
  const engine = createAdaptiveEngine(built.model, devDraftPolicy(), seed);
  write(`DEVELOPMENT DEMONSTRATION (policy ${engine.policy.policyId}; draft questions labelled [DRAFT]; not for use with real students) with a SYNTHETIC student: profile "${profile.id}" (${profile.description}), seed "${seed}".\n\n`);
  return runAdaptiveAssessment(syntheticTypist(engine, profile.respondent, write), { engine, includeTrace });
}

const invokedPath = process.argv[1]?.replace(/\\/g, '/') ?? '';
if (invokedPath.endsWith('/src/v2/cli/demoSession.ts')) {
  const argv = process.argv.slice(2);
  if (argv.includes('--list')) {
    for (const p of syntheticProfiles()) process.stdout.write(`${p.id.padEnd(34)} ${p.description}\n`);
  } else {
    const seedAt = argv.indexOf('--seed');
    const seed = seedAt >= 0 && argv[seedAt + 1] !== undefined ? argv[seedAt + 1]! : 'demo-1';
    const profileId = argv.find((a, i) => !a.startsWith('--') && (seedAt < 0 || i !== seedAt + 1)) ?? 'likes-full-stack';
    runDemo(profileId, seed, argv.includes('--trace'), (t) => process.stdout.write(t)).then(
      (outcome) => process.stdout.write(`\n[demo] session ${outcome.end}: ${outcome.snapshot?.presentedCount ?? 0} questions presented.\n`),
      (error: unknown) => {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 1;
      }
    );
  }
}
