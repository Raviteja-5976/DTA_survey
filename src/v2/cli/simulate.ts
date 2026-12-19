/**
 * DevTrack V2 — synthetic simulation of the adaptive engine.
 *
 *   node src/v2/cli/simulate.ts                 (Configuration A, seed "sim")
 *   node src/v2/cli/simulate.ts --config B
 *   node src/v2/cli/simulate.ts --seeds 200     (invariant sweep over many seeds)
 *
 * SYNTHETIC DATA ONLY. Results check software behaviour; they are not
 * evidence about students, validity or prediction accuracy.
 */
import { buildItemModel } from '../adaptive/items.ts';
import { createAdaptiveEngine, replaySession } from '../adaptive/engine.ts';
import { CONFIG_A, CONFIG_B, devDraftPolicy } from '../adaptive/policy.ts';
import { randomRespondent, runSynthetic, syntheticProfiles } from '../adaptive/simulation.ts';
import { createCareerConfig } from '../content/careerConfig.ts';
import { createSampleQuestionBank } from '../content/sampleQuestionBank.ts';

export function runSimulationReport(configName: 'A' | 'B', seeds: number): { text: string; defects: string[] } {
  const built = buildItemModel(createCareerConfig(), createSampleQuestionBank());
  if (!built.ok) throw new Error(built.message);
  const policy = devDraftPolicy(configName === 'B' ? CONFIG_B : CONFIG_A);
  const engine = createAdaptiveEngine(built.model, policy, 'sim');
  const lines: string[] = [];
  const defects: string[] = [];
  const nameOf = new Map(engine.profiles.map((p) => [p.id, p.name] as const));
  lines.push(`DevTrack V2 adaptive engine - synthetic simulation (Configuration ${configName}, policy ${policy.policyId}, seed "sim")`);
  lines.push('SYNTHETIC DATA ONLY: this checks software behaviour, not students, validity or prediction accuracy.');
  lines.push('');
  for (const profile of syntheticProfiles()) {
    const r = runSynthetic(engine, profile.id, profile.respondent);
    const leading = r.report.careers.filter((c) => c.band === 'stronger' || c.band === 'promising');
    const alt = r.report.careers.filter((c) => c.band === 'possible_alternative');
    const explore = r.report.careers.filter((c) => c.band === 'worth_exploring');
    const insufficient = r.report.careers.filter((c) => c.band === 'insufficient_evidence');
    lines.push(`${profile.id}: ${profile.description}`);
    lines.push(`  questions ${r.snapshot.presentedCount} (scored ${r.snapshot.scoredPresented}), answered ${r.report.answered}, skipped ${r.report.skipped}, not tried yet ${r.report.notTriedYet}, ended ${r.ended}`);
    lines.push(`  leading: ${leading.map((c) => `${c.name} [${c.band}]`).join(', ') || 'none'}`);
    if (alt.length > 0) lines.push(`  alternatives: ${alt.map((c) => c.name).join(', ')}`);
    if (explore.length > 0) lines.push(`  worth exploring: ${explore.length === 16 ? 'all 16' : explore.map((c) => c.name).join(', ')}`);
    if (insufficient.length > 0) lines.push(`  insufficient evidence: ${insufficient.length === 16 ? 'all 16' : insufficient.map((c) => c.name).join(', ')}`);
    if (r.report.flags.lowDifferentiation) lines.push('  flag: LOW_DIFFERENTIATION');
    if (profile.expectedLeading !== undefined) {
      const ok = profile.expectedLeading.every((id) => leading.some((c) => c.careerId === id));
      const extra = leading.filter((c) => !profile.expectedLeading!.includes(c.careerId));
      lines.push(`  check: expected ${profile.expectedLeading.map((id) => nameOf.get(id)).join(' + ')} leading -> ${ok ? 'yes' : 'NO'}${extra.length > 0 ? `; also leading: ${extra.map((c) => c.name).join(', ')}` : ''}`);
      if (!ok) defects.push(`${profile.id}: expected ${profile.expectedLeading.join(', ')} among leading directions.`);
    }
    lines.push('');
  }
  // Invariant sweep over many seeds with random respondents.
  let maxLen = 0;
  let minLen = Infinity;
  let total = 0;
  const failures: string[] = [];
  const eventCounts: Record<string, number> = {};
  for (let s = 0; s < seeds; s += 1) {
    const e = createAdaptiveEngine(built.model, policy, `seed-${s}`);
    const r = runSynthetic(e, `random-${s}`, randomRespondent(`resp-${s}`, 0.15, 0.15));
    const ids = r.snapshot.trace.map((t) => t.itemId);
    const groups = ids.map((id) => built.model.byId.get(id)!.similarityGroup);
    if (new Set(ids).size !== ids.length) failures.push(`seed-${s}: an item was presented twice`);
    if (new Set(groups).size !== groups.length) failures.push(`seed-${s}: two items from one similarity group`);
    if (ids.length > policy.maxQuestions) failures.push(`seed-${s}: ${ids.length} questions`);
    const replay = replaySession(e, r.snapshot.log);
    if (JSON.stringify(replay.trace) !== JSON.stringify(r.snapshot.trace)) failures.push(`seed-${s}: replay differs`);
    const tail = r.snapshot.trace.slice(-3).map((t) => t.priorityClass);
    if (r.ended === 'completed' && tail.some((c) => c !== 'report_only')) failures.push(`seed-${s}: report-only block is not last`);
    for (const ev of r.snapshot.events) eventCounts[ev.code] = (eventCounts[ev.code] ?? 0) + 1;
    maxLen = Math.max(maxLen, ids.length);
    minLen = Math.min(minLen, ids.length);
    total += ids.length;
  }
  lines.push(`Invariant sweep: ${seeds} seeds, random answers with 15% skips and 15% "not tried yet".`);
  lines.push(`  questions per session: min ${minLen}, mean ${(total / Math.max(1, seeds)).toFixed(1)}, max ${maxLen}`);
  lines.push(`  exhaustion events: ${Object.keys(eventCounts).length === 0 ? 'none' : Object.entries(eventCounts).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  lines.push(`  invariant failures: ${failures.length === 0 ? 'none' : failures.slice(0, 10).join('; ')}`);
  defects.push(...failures);
  return { text: `${lines.join('\n')}\n`, defects };
}

const invokedPath = process.argv[1]?.replace(/\\/g, '/') ?? '';
if (invokedPath.endsWith('/src/v2/cli/simulate.ts')) {
  const argv = process.argv.slice(2);
  const config = argv.includes('--config') && argv[argv.indexOf('--config') + 1] === 'B' ? 'B' : 'A';
  const seedsArg = argv.includes('--seeds') ? Number(argv[argv.indexOf('--seeds') + 1]) : 100;
  const { text, defects } = runSimulationReport(config, Number.isInteger(seedsArg) && seedsArg > 0 ? seedsArg : 100);
  process.stdout.write(text);
  process.stdout.write(defects.length === 0 ? '\nNo defects detected by the automatic checks.\n' : `\nDEFECTS (${defects.length}):\n${defects.map((d) => `  - ${d}`).join('\n')}\n`);
}
