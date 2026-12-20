/**
 * Descriptive pilot metrics. SYNTHETIC sessions only: these tests check the arithmetic and the
 * safeguards, and say nothing about real students.
 */
import { describe, expect, it } from 'vitest';
import { pilotMetrics } from '../../src/v2/analysis/pilotMetrics.ts';
import { sessionRecord } from '../../src/v2/adaptive/engine.ts';
import { interestRespondent, runSynthetic, type Respondent } from '../../src/v2/adaptive/simulation.ts';
import { engineFor } from './adaptive/helpers.ts';

const engine = engineFor('pilot-metrics');
const allSkip: Respondent = (item) => ({ itemId: item.id, status: 'skipped' });
const stopAfter = (n: number, r: Respondent): Respondent => (item, p, a) => (p >= n ? 'quit' : r(item, p, a));

function sessions(list: readonly Respondent[]) {
  const runs = list.map((r, i) => runSynthetic(engine, `syn-${i}`, r));
  return { records: runs.map((r) => sessionRecord(engine, r.snapshot)), ended: runs.map((r) => r.ended) };
}

describe('pilot metrics (descriptive only, synthetic sessions)', () => {
  it('counts completion, early stops, verdicts and item usage exactly', () => {
    const { records, ended } = sessions([interestRespondent({ ui_frontend: 5 }), allSkip, stopAfter(7, interestRespondent({ ml_modeling: 5 }))]);
    const m = pilotMetrics(engine, records, ended);
    expect(m.sessions).toBe(3);
    expect(m.completed).toBe(2);
    expect(m.stoppedEarly).toBe(1);
    expect(m.stopPositions).toEqual([7]);
    expect(m.verdicts.inconclusive_insufficient).toBeGreaterThanOrEqual(1);
    expect(Object.values(m.verdicts).reduce((a, b) => a + b, 0)).toBe(3);
    const shown = m.items.reduce((n, i) => n + i.shown, 0);
    expect(shown).toBe(records.reduce((n, r) => n + r.log.length, 0));
    for (const i of m.items) expect(i.answered + i.skipped + i.notTriedYet).toBe(i.shown);
    expect(m.leadingGroupSizes[1]).toBe(0); // all-skip: nothing suggested
  });

  it('excludes records from a different bank or policy instead of mixing them in', () => {
    const { records, ended } = sessions([interestRespondent({ ui_frontend: 5 })]);
    const foreign = { ...records[0]!, bankHash: 'ffffffff' };
    const m = pilotMetrics(engine, [records[0]!, foreign], [ended[0]!, ended[0]!]);
    expect(m.excludedMismatched).toBe(1);
    expect(m.completed).toBe(1);
  });

  it('has no field for identity or group membership, and reports no reliability or validity figure', () => {
    const m = pilotMetrics(engine, [], []);
    expect(Object.keys(m).sort()).toEqual(['completed', 'excludedMismatched', 'items', 'leadingGroupSizes', 'questionsShown', 'sessions', 'stopPositions', 'stoppedEarly', 'verdicts', 'version']);
    expect(m.questionsShown).toBeNull();
  });
});
