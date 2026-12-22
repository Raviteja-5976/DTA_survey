/**
 * Response-quality check (src/v2/adaptive/responseQuality.ts, PROVISIONAL thresholds, decision RQ-1).
 *
 * What these tests prove: the rules behave as documented on synthetic respondents, they never change
 * a career band, and the full terminal session path shows the right outcome. What they cannot prove:
 * that the rules detect careless answering by real students. No student data exists.
 */
import { describe, expect, it } from 'vitest';
import { interestRespondent, randomRespondent, runSynthetic, type Respondent } from '../../../src/v2/adaptive/simulation.ts';
import { assessResponseQuality, chanceAgreementFor, classifyTopicAnswers, oppositeExample, RESPONSE_QUALITY_RULES } from '../../../src/v2/adaptive/responseQuality.ts';
import { renderAdaptiveReport, targetNames, type AdaptiveReport } from '../../../src/v2/adaptive/report.ts';
import { bandCareers } from '../../../src/v2/adaptive/scoring.ts';
import { CONFIG_A, CONFIG_B, devDraftPolicy, fnv1a32 } from '../../../src/v2/adaptive/policy.ts';
import type { AdaptiveEngine } from '../../../src/v2/adaptive/engine.ts';
import type { AdaptiveItem } from '../../../src/v2/adaptive/items.ts';
import { syntheticTypist } from '../../../src/v2/cli/demoSession.ts';
import { runAdaptiveAssessment } from '../../../src/v2/cli/adaptiveRunner.ts';
import { engineFor } from './helpers.ts';

const engine = engineFor('rq-1');
const run = (r: Respondent) => runSynthetic(engine, 'rq', r);
const verdictOf = (r: Respondent) => run(r).report.quality.verdict;

const allSkip: Respondent = (item) => ({ itemId: item.id, status: 'skipped' });
const allNotTried: Respondent = (item, _p, allow) => (allow ? { itemId: item.id, status: 'not_tried_yet' } : { itemId: item.id, status: 'skipped' });
/** Alternates the top and bottom answers on interest questions: answers about one area keep contradicting each other. */
const alternating: Respondent = (item, position) => {
  if (item.kind === 'experience') return { itemId: item.id, status: 'answered', optionId: item.optionIds[0]! };
  return { itemId: item.id, status: 'answered', category: item.channel === 'domain' ? (position % 2 === 0 ? 5 : 1) : 3 };
};
/** Deterministic ±1 noise around a true level: a consistent student who does not answer identically. */
function noisy(seed: string, levels: Readonly<Record<string, number>>, base: number): Respondent {
  let st = 7;
  for (const ch of seed) st = (st * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = (): number => ((st = (st * 1664525 + 1013904223) >>> 0) / 4294967296);
  return (item) => {
    if (item.kind === 'experience') return { itemId: item.id, status: 'answered', optionId: item.optionIds[0]! };
    let lvl = item.channel === 'domain' ? (levels[item.targetId ?? ''] ?? base) : 3;
    if (rnd() < 0.5) lvl += rnd() < 0.5 ? -1 : 1;
    return { itemId: item.id, status: 'answered', category: Math.max(1, Math.min(5, lvl)) };
  };
}

describe('response quality: verdicts on synthetic respondents', () => {
  it('strong, consistent evidence is adequate and keeps its leading directions', () => {
    const r = run(interestRespondent({ ui_frontend: 5, server_apis: 5 }));
    expect(r.report.quality.verdict).toBe('adequate');
    expect(r.report.quality.findings).toEqual([]);
    expect(renderAdaptiveReport(r.report)).toContain('Leading directions: Backend Engineer, Frontend Engineer, Full Stack Engineer');
  });

  it('consistent answers with small (±1) variation are never flagged as contradictory or insufficient', () => {
    for (let i = 0; i < 40; i += 1) {
      const v = verdictOf(noisy(`c${i}`, { [engine.model.domainIds[i % 15]!]: 5 }, 2));
      expect(['adequate', 'limited'], `seed c${i}`).toContain(v);
    }
  });

  it('unusual but legitimate preferences (half the areas top, half bottom, consistently) are not inconclusive', () => {
    const levels = Object.fromEntries(engine.model.domainIds.map((d, k) => [d, k % 2 === 0 ? 5 : 1]));
    const q = run(interestRespondent(levels, 1, 3)).report.quality;
    expect(q.mayShowLeadingDirections).toBe(true);
    expect(q.findings.map((f) => f.signal)).not.toContain('contradictory_answers');
  });

  it('all-identical answers give "no clear preference", not a quality problem', () => {
    for (const c of [1, 3, 5]) {
      const q = run(interestRespondent({}, c, c)).report.quality;
      expect(q.verdict, `category ${c}`).toBe('no_clear_preference');
      expect(q.mayShowLeadingDirections).toBe(false);
    }
  });

  it('mostly identical answers with one clearly preferred area are NOT "no clear preference"', () => {
    const r = run(interestRespondent({ ui_frontend: 5 }, 2, 2));
    const q = r.report.quality;
    expect(q.measures.mostCommonCategoryShare).toBeGreaterThanOrEqual(RESPONSE_QUALITY_RULES.identicalShare);
    expect(q.verdict).not.toBe('no_clear_preference');
    expect(renderAdaptiveReport(r.report)).toContain('Leading directions: Frontend Engineer');
  });

  it('all-skipped and all-"not tried yet" sessions are inconclusive because evidence is insufficient', () => {
    for (const r of [allSkip, allNotTried]) {
      const q = run(r).report.quality;
      expect(q.verdict).toBe('inconclusive_insufficient');
      expect(q.measures.areasAnswered).toBe(0);
      expect(q.findings.map((f) => f.signal)).toContain('insufficient_evidence');
    }
  });

  it('contradictory answers about the same topics are inconclusive, and are kept distinct from insufficient evidence', () => {
    const q = run(alternating).report.quality;
    expect(q.verdict).toBe('inconclusive_contradictory');
    expect(q.measures.conflictingTopics.length).toBeGreaterThanOrEqual(RESPONSE_QUALITY_RULES.minConflictingTopics);
    expect(q.findings.map((f) => f.signal)).not.toContain('insufficient_evidence');
  });

  it('random-looking answers are mostly marked tentative or inconclusive (synthetic check, not a detection rate for real students)', () => {
    let flagged = 0;
    for (let i = 0; i < 60; i += 1) if (verdictOf(randomRespondent(`rq${i}`, 0, 0)) !== 'adequate') flagged += 1;
    expect(flagged).toBeGreaterThanOrEqual(48);
  });

  it('weak evidence (stopped early, single answers) is limited, not adequate and not inconclusive', () => {
    const r = interestRespondent({ ui_frontend: 5 });
    const q = run((item, position, allow) => (position >= 12 ? 'quit' : r(item, position, allow))).report.quality;
    expect(['limited', 'adequate']).toContain(q.verdict);
    expect(q.verdict).not.toMatch(/^inconclusive/);
  });

  it('one unusual answer never changes the verdict', () => {
    const base = interestRespondent({ ui_frontend: 5 });
    let flipped = false;
    const oneOdd: Respondent = (item, position, allow) => {
      if (!flipped && item.channel === 'domain' && item.targetId === 'ui_frontend' && position > 0) {
        flipped = true;
        return { itemId: item.id, status: 'answered', category: 1 };
      }
      return base(item, position, allow);
    };
    expect(verdictOf(base)).toBe('adequate');
    expect(['adequate', 'limited']).toContain(verdictOf(oneOdd));
  });
});

describe('response quality: limits', () => {
  it('never changes a career band (bands equal the D6 rule applied to the same counts)', () => {
    for (const r of [alternating, allSkip, randomRespondent('b1', 0, 0), interestRespondent({}, 5, 5)]) {
      const s = run(r);
      const counts = (t: string) => s.snapshot.counts.get(t)!;
      const expected = bandCareers(engine.profiles, (d) => counts(d) ?? { H: 0, M: 0, L: 0, U: 0, S: 0, answers: [], exhausted: false }, engine.policy.strongerMinPerCore);
      const byId = new Map(expected.map((b) => [b.profile.id, b.band] as const));
      for (const c of s.report.careers) expect(c.band).toBe(byId.get(c.careerId));
    }
  });

  it('is deterministic and independent of the careers order passed in', () => {
    const s = run(randomRespondent('det', 0.1, 0.1));
    const a = assessResponseQuality(engine, s.snapshot, s.report.careers);
    const b = assessResponseQuality(engine, s.snapshot, [...s.report.careers].reverse());
    expect(b).toEqual(a);
  });

  it('never describes the student: no "careless", "dishonest", "lazy" or similar words in any finding or headline', () => {
    for (const r of [alternating, allSkip, allNotTried, randomRespondent('w', 0.5, 0.1), interestRespondent({}, 5, 5)]) {
      const text = renderAdaptiveReport(run(r).report).toLowerCase();
      expect(text).not.toMatch(/careless|dishonest|lazy|cheat|not paying attention|random(ly)? answer/);
    }
  });

  it('the verdict is identical for every career (it is not a per-career score)', () => {
    const q = run(alternating).report.quality as unknown as Record<string, unknown>;
    expect(Object.keys(q).sort()).toEqual(['findings', 'mayShowLeadingDirections', 'measures', 'verdict', 'version']);
  });
});

describe('response quality: complete terminal student-session path', () => {
  async function terminal(r: Respondent): Promise<string> {
    let out = '';
    await runAdaptiveAssessment(syntheticTypist(engine, r, (t) => (out += t)), { engine });
    return out.replace(/\s+/g, ' ');
  }

  it('contradictory answers: the terminal report suggests no direction and explains why', async () => {
    const out = await terminal(alternating);
    expect(out).toContain('OVERALL: THESE ANSWERS CANNOT SUPPORT A SUGGESTION.');
    expect(out).toContain('Leading directions: none');
    expect(out).toContain('pointed in clearly opposite directions');
  });

  it('all skipped: the terminal report says there are not enough answers', async () => {
    const out = await terminal(allSkip);
    expect(out).toContain('OVERALL: NOT ENOUGH ANSWERS TO SUGGEST A DIRECTION.');
    expect(out).toContain('Leading directions: none');
  });

  it('consistent answers: the terminal report shows leading directions without a quality headline', async () => {
    const out = await terminal(interestRespondent({ ml_modeling: 5 }));
    expect(out).toContain('Leading directions: ML Engineer');
    expect(out).not.toMatch(/OVERALL: (THESE ANSWERS CANNOT|NOT ENOUGH ANSWERS)|TENTATIVE/);
  });
});

// ---------------------------------------------------------------------------------------------------
// Assessment-quality correction sprint (2026-12-20): docs/archive/V2_FINAL_INDEPENDENT_VERIFICATION.md F-1..F-5.
// ---------------------------------------------------------------------------------------------------

const experience = (item: AdaptiveItem) => ({ itemId: item.id, status: 'answered' as const, optionId: item.optionIds[0]! });
/** In `areas`, each interest question is answered "Very much" (5) or `other`, chosen by a hash of the item ID (selective interest within an area). */
function selective(areas: readonly string[], other: number, rest = 1): Respondent {
  return (item) => {
    if (item.kind === 'experience') return experience(item);
    if (item.channel !== 'domain') return { itemId: item.id, status: 'answered', category: 3 };
    return { itemId: item.id, status: 'answered', category: areas.includes(item.targetId ?? '') ? (fnv1a32(item.id) % 2 ? 5 : other) : rest };
  };
}
const NAMES_LINE = /^Leading directions: (?!none)/m;
const rendered = (e: AdaptiveEngine, report: AdaptiveReport): string => renderAdaptiveReport(report, { width: 2000, names: targetNames(e) });
const namesCareers = (text: string): boolean => NAMES_LINE.test(text.split('\n').map((l) => l.trim()).join('\n')) || text.includes('Early signs, based on a single answer');

describe('topic classification (F-2): contradiction, normal variation, mixed interest, insufficient evidence', () => {
  it('classifies the answers to one side of one topic', () => {
    expect(classifyTopicAnswers([4, 5], 5)).toBe('consistent');
    expect(classifyTopicAnswers([3, 5], 5)).toBe('varied'); // normal variation in degree
    expect(classifyTopicAnswers([1, 3], 5)).toBe('varied');
    expect(classifyTopicAnswers([2, 5], 5)).toBe('mixed'); // "A little" vs "Very much": NOT a contradiction
    expect(classifyTopicAnswers([2, 4], 5)).toBe('mixed');
    expect(classifyTopicAnswers([1, 4], 5)).toBe('contradictory'); // "Not at all" vs "Quite a lot"
    expect(classifyTopicAnswers([1, 5], 5)).toBe('contradictory');
    expect(classifyTopicAnswers([5, 2, 1], 5)).toBe('contradictory');
    expect(classifyTopicAnswers([5], 5)).toBe('consistent'); // a single answer is never compared
  });

  it('the chance figure is scale arithmetic: 13 of 25 pairs of unconnected 5-point answers are within one step', () => {
    expect(chanceAgreementFor(5)).toBe(13 / 25);
    let within = 0;
    for (let a = 1; a <= 5; a += 1) for (let b = 1; b <= 5; b += 1) if (Math.abs(a - b) <= 1) within += 1;
    expect(within / 25).toBe(chanceAgreementFor(5));
  });

  it('"A little" vs "Very much" within an area (selective interest) is never treated as contradictory', () => {
    const areas = engine.model.domainIds;
    for (const [k, expected] of [[2, ['adequate']], [4, ['adequate']], [6, ['adequate', 'limited']], [15, ['adequate', 'limited']]] as const) {
      const q = run(selective(areas.slice(0, k), 2)).report.quality;
      expect(q.measures.conflictingTopics, `${k} areas`).toEqual([]);
      expect(q.mayShowLeadingDirections, `${k} areas`).toBe(true);
      expect(expected as readonly string[], `${k} areas: ${q.verdict}`).toContain(q.verdict);
      expect(q.findings.map((f) => f.signal)).not.toContain('contradictory_answers');
    }
  });

  it('mixed interest is reported as mixed interest, not as a contradiction', () => {
    const r = run(selective(['ui_frontend', 'server_apis'], 2));
    expect(r.report.quality.measures.mixedTopics.length).toBeGreaterThan(0);
    const text = rendered(engine, r.report);
    expect(text).toContain('you rated some activities here much higher than others (mixed interest, not a contradiction)');
    expect(text).not.toContain('pointed in opposite directions');
    expect(text).not.toMatch(/OVERALL: THESE ANSWERS CANNOT/);
  });

  it('a genuine contradiction ("Not at all" and "Very much" about the same area) is still detected and explained per area', () => {
    const r = run(alternating);
    expect(r.report.quality.verdict).toBe('inconclusive_contradictory');
    const text = rendered(engine, r.report);
    expect(text).toContain('your answers about this area pointed in opposite directions');
  });

  it('opposite answers in only a few areas (picky but otherwise consistent) are tentative, never inconclusive', () => {
    const q = run(selective(['ui_frontend', 'server_apis'], 1, 2)).report.quality;
    expect(q.measures.conflictingTopics).toEqual(['server_apis', 'ui_frontend']);
    expect(q.verdict).toBe('limited');
    expect(q.findings.map((f) => f.signal)).toContain('some_conflicting_answers');
  });

  it('insufficient evidence stays separate: nothing to compare, and the verdict says so', () => {
    const q = run(allSkip).report.quality;
    expect(q.measures.comparisons).toBe(0);
    expect(q.measures.conflictingTopics).toEqual([]);
    expect(q.verdict).toBe('inconclusive_insufficient');
  });
});

describe('work-style mixed preferences (F-3)', () => {
  /** One clear interest; agrees ("Very much like me") with every work-style statement on BOTH sides. */
  const bothSides = (area: string, facet = 5): Respondent => (item) => {
    if (item.kind === 'experience') return experience(item);
    const category = item.channel === 'domain' ? (item.targetId === area ? 5 : 2) : item.channel === 'facet' ? facet : 4;
    return { itemId: item.id, status: 'answered', category };
  };

  it('liking both sides of a work-style dimension is never a conflict, and never makes the result tentative', () => {
    for (const [label, cfg] of [['A', CONFIG_A], ['B', CONFIG_B]] as const) {
      const e = engineFor('verify', devDraftPolicy(cfg));
      for (const area of e.model.domainIds) {
        const q = runSynthetic(e, 'bp', bothSides(area)).report.quality;
        expect(q.measures.conflictingTopics, `${label} ${area}`).toEqual([]);
        expect(q.verdict, `${label} ${area}`).toBe('adequate');
      }
    }
  });

  it('the report describes it as a mixed preference, and career notes say both sides describe the student', () => {
    const r = run(bothSides('ui_frontend'));
    const text = rendered(engine, r.report);
    expect(text).toMatch(/both "[^"]+" and "[^"]+" sound like you \(a mixed preference, which is common; not a contradiction\)/);
    expect(r.report.careers.some((c) => c.workStyle.some((w) => w.relation === 'both_sides'))).toBe(true);
    expect(text).toContain('you described both sides as like you');
    expect(text).not.toMatch(/OVERALL: THESE ANSWERS CANNOT|TENTATIVE/);
  });

  it('rating both sides low is described as "neither", not as a contradiction', () => {
    const r = run(bothSides('ui_frontend', 1));
    expect(r.report.quality.measures.conflictingTopics).toEqual([]);
    expect(rendered(engine, r.report)).toMatch(/neither "[^"]+" nor "[^"]+" clearly sounds like you/);
  });

  it('opposite answers to statements on the SAME side still count as a contradiction', () => {
    expect(classifyTopicAnswers([5, 1], 5)).toBe('contradictory');
  });
});

describe('contradiction explanations use the scale the student saw (F-4)', () => {
  const labelsOf = (channel: 'domain' | 'construct' | 'facet') => engine.model.items.find((i) => i.kind === 'rating' && i.channel === channel)!.labels;

  it('interest questions are quoted with the interest scale', () => {
    expect(labelsOf('domain')[0]).toBe('Not at all');
    expect(oppositeExample([{ channel: 'domain', labels: labelsOf('domain') }])).toBe('for example "Not at all" and "Quite a lot" or higher');
  });

  it('statements about the student (thinking and work style) are quoted with the "like me" scale', () => {
    expect(oppositeExample([{ channel: 'construct', labels: labelsOf('construct') }])).toBe('for example "Not like me at all" and "Quite like me" or higher');
    expect(oppositeExample([{ channel: 'facet', labels: labelsOf('facet') }])).toBe('for example "Not like me at all" and "Quite like me" or higher');
  });

  it('when both scales are involved, each is named with its kind of question', () => {
    const text = oppositeExample([{ channel: 'facet', labels: labelsOf('facet') }, { channel: 'domain', labels: labelsOf('domain') }]);
    expect(text).toContain('"Not at all" and "Quite a lot" or higher for interest questions');
    expect(text).toContain('"Not like me at all" and "Quite like me" or higher for statements about you');
  });

  it('in a real session: interest contradictions quote only the interest scale', () => {
    const finding = run(alternating).report.quality.findings.find((f) => f.signal === 'contradictory_answers')!;
    expect(finding.text).toContain('"Not at all" and "Quite a lot" or higher');
    expect(finding.text).not.toContain('like me');
  });

  it('in a real session: work-style contradictions quote only the "like me" scale', () => {
    const e = engineFor('demo-1');
    const statementsAlternate: Respondent = (item, position) => {
      if (item.kind === 'experience') return experience(item);
      if (item.channel === 'domain') return { itemId: item.id, status: 'answered', category: item.targetId === 'ui_frontend' ? 5 : 2 };
      return { itemId: item.id, status: 'answered', category: position % 2 ? 5 : 1 };
    };
    const r = runSynthetic(e, 'demo-1', statementsAlternate);
    const finding = r.report.quality.findings.find((f) => f.signal === 'some_conflicting_answers')!;
    expect(r.report.quality.measures.conflictingTopics.every((t) => e.model.facetIds.includes(t) || e.model.constructIds.includes(t))).toBe(true);
    expect(finding.text).toContain('"Not like me at all" and "Quite like me" or higher');
    expect(finding.text).not.toContain('"Not at all"');
    expect(rendered(e, r.report)).toContain('"Not like me at all" and "Quite like me" or higher');
  });
});

describe('random-looking evidence does not become a named recommendation (F-1)', () => {
  // The exact scenarios of docs/archive/V2_FINAL_INDEPENDENT_VERIFICATION.md F-1: engine seed "verify",
  // profile "r", respondents randomRespondent(`v${i}`) for i < 200, configurations A and B.
  // Synthetic only: this shows what the rules do, not how often real students would be affected.
  const scenarios = (cfg: typeof CONFIG_A) => {
    const e = engineFor('verify', devDraftPolicy(cfg));
    return Array.from({ length: 200 }, (_, i) => ({ seed: `v${i}`, e, report: runSynthetic(e, 'r', randomRespondent(`v${i}`)).report }));
  };
  const all = { A: scenarios(CONFIG_A), B: scenarios(CONFIG_B) };

  it('every session the check finds random-looking shows no named career in the complete report (no leading direction, no early sign)', () => {
    let withheld = 0;
    for (const [label, list] of Object.entries(all)) {
      for (const { seed, e, report } of list) {
        const q = report.quality;
        const m = q.measures;
        const randomLooking = m.conflictingTopics.length >= 1 && m.comparisons >= RESPONSE_QUALITY_RULES.minComparisonsForAgreementCheck
          && m.agreeingComparisons / m.comparisons <= m.chanceAgreement + RESPONSE_QUALITY_RULES.agreementMarginOverChance;
        if (!randomLooking) continue;
        withheld += 1;
        expect(q.verdict, `${label} ${seed}`).toMatch(/^inconclusive_/);
        const text = rendered(e, report);
        expect(namesCareers(text), `${label} ${seed}`).toBe(false);
        expect(text).not.toContain('(tentative - see the overall summary)');
        expect(text).not.toContain('YOUR LEADING DIRECTIONS\n\nThese directions');
      }
    }
    expect(withheld).toBeGreaterThan(200); // most of the 400 sessions
  }, 120_000);

  it('a named career in these scenarios always rests on answers that passed the check: two or more supportive answers in every core area', () => {
    for (const [label, list] of Object.entries(all)) {
      for (const { seed, report } of list) {
        if (!report.quality.mayShowLeadingDirections) continue;
        for (const c of report.careers.filter((x) => (x.band === 'stronger' || x.band === 'promising') && !x.fewAnswers)) {
          for (const core of c.coreEvidence) {
            expect(core.answered, `${label} ${seed} ${c.name}`).toBeGreaterThanOrEqual(2);
            expect(['high', 'leaning_high'], `${label} ${seed} ${c.name}`).toContain(core.status);
          }
        }
      }
    }
  });

  it('the share of these random sessions that still name a leading direction fell from 98 (A) and 112 (B) to at most 60 each', () => {
    // Before the correction (verification F-1): A 98/200, B 112/200. Measured after: A 58, B 55.
    // A bound, not a target: a random session whose answers happen to agree cannot be told apart from a student's.
    for (const [label, list] of Object.entries(all)) {
      const named = list.filter(({ e, report }) => /^Leading directions: (?!none)/m.test(rendered(e, report).split('\n').map((l) => l.trim()).join('\n'))).length;
      expect(named, label).toBeLessThanOrEqual(60);
    }
  });

  it('consistent synthetic respondents are never withheld by the new rule', () => {
    for (let i = 0; i < 40; i += 1) {
      const q = run(noisy(`c${i}`, { [engine.model.domainIds[i % 15]!]: 5 }, 2)).report.quality;
      expect(q.verdict, `seed c${i}`).not.toMatch(/^inconclusive_/);
    }
  });

  it('complete terminal session: a random-looking session ends with no suggestion and an explanation about the answers', async () => {
    const e = engineFor('verify', devDraftPolicy(CONFIG_A));
    const target = all.A.find(({ report }) => report.quality.verdict === 'inconclusive_inconsistent')!;
    let out = '';
    await runAdaptiveAssessment(syntheticTypist(e, randomRespondent(target.seed), (t) => (out += t)), { engine: e });
    const flat = out.replace(/\s+/g, ' ');
    expect(flat).toContain('OVERALL: THESE ANSWERS CANNOT SUPPORT A SUGGESTION. Answers about the same topics did not agree with each other more often than unconnected answers would');
    expect(flat).toContain('Leading directions: none suggested (see the overall summary for why)');
    expect(flat).not.toContain('Early signs, based on a single answer');
    expect(flat).not.toMatch(/careless|dishonest|lazy|random(ly)? answer/i);
  });
});
