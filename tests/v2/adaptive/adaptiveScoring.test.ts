/**
 * R2.1 D1 statuses, D6 bands (incl. CL-42 Full Stack), D5 sensitivity, D4 flags.
 */
import { describe, expect, it } from 'vitest';
import {
  addAnswer,
  careerBand,
  EMPTY_COUNTS,
  lowDifferentiation,
  responseClass,
  sensitivity,
  supportRank,
  targetStatus,
  type CareerBand,
  type ResponseClass,
  type TargetCounts,
} from '../../../src/v2/adaptive/scoring.ts';

function counts(answers: string, extra: Partial<TargetCounts> = {}): TargetCounts {
  let c: TargetCounts = EMPTY_COUNTS;
  for (const ch of answers) c = addAnswer(c, ch === 'H' ? 'high' : ch === 'M' ? 'middle' : 'low');
  return { ...c, ...extra };
}

const BAND_RANK: Record<CareerBand, number> = { stronger: 0, promising: 1, possible_alternative: 2, worth_exploring: 3, less_reflected: 4, insufficient_evidence: 5 };

describe('D1 status rule', () => {
  it('reproduces the D1.2 exhaustive table up to three answers', () => {
    const table: Record<string, string> = {
      H: 'high', M: 'middle', L: 'low',
      HH: 'high', HM: 'leaning_high', HL: 'mixed', MM: 'middle', ML: 'leaning_low', LL: 'low',
      HHH: 'high', HHM: 'high', HMM: 'middle', MMM: 'middle', MML: 'middle', MLL: 'low', LLL: 'low', HHL: 'mixed', HML: 'mixed', HLL: 'mixed',
    };
    for (const [answers, status] of Object.entries(table)) expect(targetStatus(counts(answers)), answers).toBe(status);
    // "After one more answer" column of D1.2.
    const after: Record<string, [string, string, string]> = {
      H: ['high', 'leaning_high', 'mixed'], M: ['leaning_high', 'middle', 'leaning_low'], L: ['mixed', 'leaning_low', 'low'],
      HH: ['high', 'high', 'mixed'], HM: ['high', 'middle', 'mixed'], MM: ['middle', 'middle', 'middle'], ML: ['mixed', 'middle', 'low'], LL: ['mixed', 'low', 'low'],
    };
    for (const [answers, expected] of Object.entries(after)) {
      expect(['H', 'M', 'L'].map((x) => targetStatus(counts(answers + x))), answers).toEqual(expected);
    }
  });

  it('uses the n = 0 precedence unfamiliar > skipped > unavailable > none', () => {
    expect(targetStatus({ ...EMPTY_COUNTS, U: 1, S: 1, exhausted: true })).toBe('unfamiliar');
    expect(targetStatus({ ...EMPTY_COUNTS, S: 1, exhausted: true })).toBe('skipped');
    expect(targetStatus({ ...EMPTY_COUNTS, exhausted: true })).toBe('unavailable');
    expect(targetStatus(EMPTY_COUNTS)).toBe('none');
    // Any answered response outranks skips and "not tried yet".
    expect(targetStatus(counts('L', { U: 2, S: 2 }))).toBe('low');
  });

  it('is symmetric: swapping high and low swaps the statuses (all counts up to 3)', () => {
    const swap: Record<string, string> = { high: 'low', low: 'high', leaning_high: 'leaning_low', leaning_low: 'leaning_high', mixed: 'mixed', middle: 'middle' };
    for (let H = 0; H <= 3; H += 1) for (let M = 0; M <= 3; M += 1) for (let L = 0; L <= 3; L += 1) {
      if (H + M + L === 0) continue;
      const a = targetStatus({ ...EMPTY_COUNTS, H, M, L });
      const b = targetStatus({ ...EMPTY_COUNTS, H: L, M, L: H });
      expect(b, `${H}${M}${L}`).toBe(swap[a]);
    }
  });

  it('treats mixed as terminal: further answers never change it', () => {
    for (const base of ['HL', 'HML', 'HHL', 'HLL']) for (const x of ['H', 'M', 'L', 'HH', 'MM', 'LL']) expect(targetStatus(counts(base + x))).toBe('mixed');
  });

  it('keys categories and maps them to classes (reverse keying; even scales have no middle)', () => {
    expect([1, 2, 3, 4, 5].map((c) => responseClass(c, 5, true))).toEqual(['low', 'low', 'middle', 'high', 'high']);
    expect([1, 2, 3, 4, 5].map((c) => responseClass(c, 5, false))).toEqual(['high', 'high', 'middle', 'low', 'low']);
    expect([1, 2, 3, 4].map((c) => responseClass(c, 4, true))).toEqual(['low', 'low', 'high', 'high']);
  });
});

describe('D6 career bands', () => {
  const single = (c: TargetCounts): CareerBand => careerBand(['d'], () => c, 2);
  it('applies the single-core band table', () => {
    expect(single(counts('HH'))).toBe('stronger');
    expect(single(counts('H'))).toBe('promising');
    expect(single(counts('HM'))).toBe('promising');
    expect(single(counts('HL'))).toBe('possible_alternative');
    expect(single(counts('M'))).toBe('worth_exploring');
    expect(single({ ...EMPTY_COUNTS, U: 1 })).toBe('worth_exploring');
    expect(single(counts('ML'))).toBe('less_reflected');
    expect(single(counts('L'))).toBe('less_reflected');
    expect(single(EMPTY_COUNTS)).toBe('insufficient_evidence');
    expect(single({ ...EMPTY_COUNTS, S: 2 })).toBe('insufficient_evidence');
    expect(single({ ...EMPTY_COUNTS, exhausted: true })).toBe('insufficient_evidence');
    // HHM is "high" with two high answers.
    expect(single(counts('HHM'))).toBe('stronger');
  });

  it('handles Full Stack as conjunctive, including CL-42', () => {
    const fs = (a: TargetCounts, b: TargetCounts): CareerBand => careerBand(['ui', 'server'], (d) => (d === 'ui' ? a : b), 2);
    expect(fs(counts('HH'), counts('HH'))).toBe('stronger');
    expect(fs(counts('HH'), counts('H'))).toBe('promising');
    expect(fs(counts('HH'), counts('HL'))).toBe('possible_alternative');
    expect(fs(counts('HH'), counts('L'))).toBe('less_reflected');
    expect(fs(counts('HH'), EMPTY_COUNTS)).toBe('insufficient_evidence');
    expect(fs(counts('L'), EMPTY_COUNTS)).toBe('less_reflected'); // CL-42: an answered low core decides
    expect(fs(counts('ML'), { ...EMPTY_COUNTS, S: 1 })).toBe('less_reflected');
    expect(fs(counts('M'), EMPTY_COUNTS)).toBe('insufficient_evidence');
    // Never more supportive than either single-core career.
    const samples = ['H', 'HH', 'HM', 'HL', 'M', 'ML', 'L', ''];
    for (const a of samples) for (const b of samples) {
      const full = fs(counts(a), counts(b));
      for (const one of [counts(a), counts(b)]) {
        const s = single(one);
        if (full !== 'insufficient_evidence' && s !== 'insufficient_evidence') expect(BAND_RANK[full]).toBeGreaterThanOrEqual(BAND_RANK[s]);
      }
    }
  });

  it('never gives a less supportive band because of missing evidence or "not tried yet" instead of a skip', () => {
    const samples = ['H', 'HH', 'HM', 'HL', 'M', 'MM', 'ML', 'L', 'LL'];
    for (const a of samples) {
      const withSkip = careerBand(['x', 'y'], (d) => (d === 'x' ? counts(a) : { ...EMPTY_COUNTS, S: 1 }), 2);
      const withNotTried = careerBand(['x', 'y'], (d) => (d === 'x' ? counts(a) : { ...EMPTY_COUNTS, U: 1 }), 2);
      if (withSkip !== 'insufficient_evidence') expect(BAND_RANK[withNotTried]).toBeLessThanOrEqual(BAND_RANK[withSkip]);
      // A negative band always rests on an answered negative response (invariant 11).
      if (withSkip === 'less_reflected') expect(['low', 'leaning_low']).toContain(targetStatus(counts(a)));
    }
    expect(careerBand(['x'], () => ({ ...EMPTY_COUNTS, S: 2 }), 2)).not.toBe('less_reflected');
  });

  it('orders supportiveness high > leaning_high > mixed > middle = unfamiliar > leaning_low > low', () => {
    const order = ['high', 'leaning_high', 'mixed', 'middle', 'leaning_low', 'low'] as const;
    for (let i = 1; i < order.length; i += 1) expect(supportRank(order[i]!)).toBeGreaterThan(supportRank(order[i - 1]!));
    expect(supportRank('unfamiliar')).toBe(supportRank('middle'));
  });
});

describe('D5 sensitivity and D4 flags', () => {
  const s = (a: string): string => sensitivity(['d'], () => counts(a));
  it('labels leave-one-out stability', () => {
    expect(s('H')).toBe('based_on_single_answer');
    expect(s('HH')).toBe('not_dependent_on_single_answer');
    expect(s('HM')).toBe('depends_on_one_answer');
    expect(s('HL')).toBe('depends_on_one_answer');
    expect(s('HHH')).toBe('not_dependent_on_single_answer');
  });

  it('raises LOW_DIFFERENTIATION only when every domain was answered with the same status', () => {
    const ids = ['a', 'b', 'c'];
    expect(lowDifferentiation(ids, () => counts('M'))).toBe(true);
    expect(lowDifferentiation(ids, (d) => (d === 'a' ? counts('H') : counts('M')))).toBe(false);
    expect(lowDifferentiation(ids, () => EMPTY_COUNTS)).toBe(false);
    expect(lowDifferentiation(ids, (d) => (d === 'a' ? EMPTY_COUNTS : counts('M')))).toBe(false);
  });

  it('never turns skips or "not tried yet" into answered evidence', () => {
    const c = { ...EMPTY_COUNTS, U: 3, S: 3 };
    expect(c.H + c.M + c.L).toBe(0);
    const classes: ResponseClass[] = [];
    expect(addAnswer(EMPTY_COUNTS, 'low').answers).toEqual([...classes, 'low']);
  });
});
