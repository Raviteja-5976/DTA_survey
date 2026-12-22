/**
 * DevTrack V2 — descriptive pilot metrics (infrastructure for docs/v2/V2_VALIDATION_METRICS.md).
 *
 * Computes DESCRIPTIVE statistics from adaptive session records (sessionRecord in engine.ts), which
 * contain no personal data: seed, policy and bank hashes, the response log and the trace.
 *
 * What this module never does:
 * - It never produces reliability, validity, fairness or accuracy figures. Those need a research
 *   design, real data and a measurement specialist (docs/v2/V2_PSYCHOMETRIC_VALIDATION_PLAN.md).
 * - It never reads or stores student identity. Group comparisons (fairness review) need a separately
 *   approved, consented data source; this module has no field for it.
 * - It contains no data. Tests use synthetic sessions only, labelled as such.
 */
import { replaySession, type AdaptiveEngine, type SessionRecord } from '../adaptive/engine.ts';
import { buildAdaptiveReport } from '../adaptive/report.ts';
import type { ResponseQualityVerdict } from '../adaptive/responseQuality.ts';

export const PILOT_METRICS_VERSION = 'v2-pilot-metrics-0.1';

export interface ItemUsage {
  readonly itemId: string;
  readonly shown: number;
  readonly answered: number;
  readonly skipped: number;
  readonly notTriedYet: number;
}

export interface PilotMetrics {
  readonly version: string;
  readonly sessions: number;
  /** Records whose bank or policy hash differs from the engine (excluded from every other figure). */
  readonly excludedMismatched: number;
  readonly completed: number;
  readonly stoppedEarly: number;
  /** Number of questions shown when a session stopped early (abandonment points), ascending. */
  readonly stopPositions: readonly number[];
  readonly questionsShown: { readonly min: number; readonly median: number; readonly max: number } | null;
  readonly verdicts: Readonly<Record<ResponseQualityVerdict, number>>;
  /** Size of the top career group shown to the student (0 when none is suggested), per session. */
  readonly leadingGroupSizes: readonly number[];
  readonly items: readonly ItemUsage[];
}

const EMPTY_VERDICTS: Record<ResponseQualityVerdict, number> = {
  adequate: 0,
  limited: 0,
  no_clear_preference: 0,
  inconclusive_insufficient: 0,
  inconclusive_contradictory: 0,
  inconclusive_inconsistent: 0,
};

function median(sorted: readonly number[]): number {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * Descriptive metrics for a set of session records administered with `engine`.
 * `ended` says, per record (same order), whether the student finished or stopped early; the record
 * itself cannot tell a deliberate stop from a finished session that ran out of questions.
 */
export function pilotMetrics(engine: AdaptiveEngine, records: readonly SessionRecord[], ended: readonly ('completed' | 'stopped_early')[]): PilotMetrics {
  if (ended.length !== records.length) throw new RangeError('pilotMetrics: "ended" must have one entry per record.');
  const verdicts = { ...EMPTY_VERDICTS };
  const usage = new Map<string, { shown: number; answered: number; skipped: number; notTriedYet: number }>();
  const shownCounts: number[] = [];
  const stopPositions: number[] = [];
  const leading: number[] = [];
  let excluded = 0;
  let completed = 0;
  let stopped = 0;
  records.forEach((record, i) => {
    if (record.bankHash !== engine.model.bankHash || record.policyHash !== engine.policyHash) {
      excluded += 1;
      return;
    }
    const snapshot = replaySession(engine, record.log);
    const end = ended[i]!;
    const report = buildAdaptiveReport(engine, snapshot, end);
    if (end === 'completed') completed += 1;
    else {
      stopped += 1;
      stopPositions.push(snapshot.presentedCount);
    }
    shownCounts.push(snapshot.presentedCount);
    verdicts[report.quality.verdict] += 1;
    leading.push(report.quality.mayShowLeadingDirections ? report.quality.measures.leadingGroupSize : 0);
    for (const r of record.log) {
      const u = usage.get(r.itemId) ?? { shown: 0, answered: 0, skipped: 0, notTriedYet: 0 };
      u.shown += 1;
      if (r.status === 'answered') u.answered += 1;
      else if (r.status === 'skipped') u.skipped += 1;
      else u.notTriedYet += 1;
      usage.set(r.itemId, u);
    }
  });
  const sortedShown = [...shownCounts].sort((a, b) => a - b);
  return Object.freeze({
    version: PILOT_METRICS_VERSION,
    sessions: records.length,
    excludedMismatched: excluded,
    completed,
    stoppedEarly: stopped,
    stopPositions: Object.freeze(stopPositions.sort((a, b) => a - b)),
    questionsShown: sortedShown.length === 0 ? null : Object.freeze({ min: sortedShown[0]!, median: median(sortedShown), max: sortedShown[sortedShown.length - 1]! }),
    verdicts: Object.freeze(verdicts),
    leadingGroupSizes: Object.freeze(leading),
    items: Object.freeze([...usage.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([itemId, u]) => Object.freeze({ itemId, ...u }))),
  });
}
