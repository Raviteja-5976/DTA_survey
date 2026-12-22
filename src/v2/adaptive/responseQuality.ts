/**
 * DevTrack V2 adaptive assessment — response-quality and evidence-quality check (PROVISIONAL).
 *
 * Purpose: decide how much confidence the REPORT may express, never what the evidence says.
 *
 * Hard limits on this module (each is tested):
 * - It never changes a career band, a target status, the question order or which questions are asked.
 *   It reads a finished (or stopped) session and returns a separate, explainable verdict.
 * - It never labels a student as careless, dishonest or anything else. Its outputs describe the
 *   ANSWERS ("answers about the same topic pointed in opposite directions"), not the person.
 * - In a session whose other answers agree with each other, one unusual answer can never make the
 *   result inconclusive: every inconclusive rule needs several independent observations (see the
 *   MIN_* rules, and the agreement rule, which needs at least `minComparisonsForAgreementCheck`
 *   comparisons that agree no more often than unconnected answers would).
 * - It is not a suitability score. The verdict is one of six labels and is the same for every career.
 *
 * How answers about one topic are compared (version 0.2):
 * - A "topic" is one target (interest area, thinking style or work-style dimension). Answers are only
 *   compared with answers to statements on the SAME side of the topic: the two sides of a work-style
 *   dimension ("I like working alone" / "I like working with others") are separate statements, and
 *   agreeing with both is a mixed preference, not a contradiction.
 * - Answers about one topic are classed as (see `classifyTopicAnswers`):
 *     consistent    - every answer within one step of the others;
 *     varied        - two or more steps apart, none on both sides of the middle (e.g. "Somewhat" and "Very much");
 *     mixed         - some below and some above the middle, without the scale's bottom answer
 *                     (e.g. "A little" and "Very much": liking some activities in an area more than others);
 *     contradictory - the scale's bottom answer ("Not at all" / "Not like me at all") together with an
 *                     answer above the middle ("Quite a lot" or higher): the labels say opposite things.
 *   Only "contradictory" counts as a conflict. Varied and mixed answers are normal and are reported, not penalised.
 * - Agreement: across all same-topic, same-side pairs of answers, the share within one step of each other,
 *   compared with the share that answers with no connection to each other would reach by chance on the
 *   same scale ((3k - 2) / k^2 for a k-point scale: 52% on a 5-point scale). That chance figure is
 *   arithmetic, not research.
 *
 * Every threshold below is a PROVISIONAL DEVELOPER CHOICE. None comes from research and none has
 * been tested with students. They were set so that the synthetic respondents in
 * tests/v2/adaptive/responseQuality.test.ts are separated (seeded random answers mostly withheld or
 * tentative; consistent, unusual-but-consistent, selective-within-area and both-sides work-style
 * answers never inconclusive). Synthetic separation is not evidence that the rules work for real
 * students. Anna must approve or replace them (decision RQ-1 in docs/v2/V2_RESPONSE_QUALITY.md) before any pilot.
 */

import type { AdaptiveEngine, SessionSnapshot } from './engine.ts';
import { answeredCount, EMPTY_COUNTS, lowDifferentiation, targetStatus, type TargetCounts } from './scoring.ts';

export const RESPONSE_QUALITY_VERSION = 'v2-response-quality-0.2-provisional';

/** Provisional thresholds (RQ-1). Exported so tests and docs quote the exact values. */
export const RESPONSE_QUALITY_RULES = Object.freeze({
  /** Q1 insufficient evidence: fewer than this share of interest areas has at least one rated answer. */
  minShareOfAreasAnswered: 0.5,
  /** Q2 contradiction: at least this many topics must contain contradictory answers (one unusual answer is never enough). */
  minConflictingTopics: 3,
  /** Q2: and contradictory topics must be at least this share of the topics with two or more comparable answers. */
  minConflictShare: 0.3,
  /** Q2b: fewer contradictory topics than Q2 but at least this many marks the result tentative (never inconclusive). */
  minConflictsForTentative: 2,
  /** Q6 agreement: the agreement check is only made with at least this many same-topic comparisons. */
  minComparisonsForAgreementCheck: 6,
  /**
   * Q6: answers "do not agree more than chance" when the agreeing share is at most chance + this margin.
   * With at least one contradictory topic the result is inconclusive; without one it is tentative.
   */
  agreementMarginOverChance: 0.15,
  /** Q3 identical answers: at least this many rated answers ... */
  minAnswersForIdenticalCheck: 12,
  /** Q3: ... of which at least this share use one single answer category, AND every answered area has the same status. */
  identicalShare: 0.9,
  /** Q4 many skips: skipped share of the scored questions shown. */
  manySkippedShare: 0.4,
  /** Q5 limited differentiation: more careers than this in the top group shown to the student. */
  maxLeadingGroup: 5,
});

export type ResponseQualityVerdict =
  /** The report may present its leading directions as usual (still provisional, still not validated). */
  | 'adequate'
  /** Leading directions are shown, but marked tentative, with the reasons. */
  | 'limited'
  /** Every area was answered the same way: no preference can be identified. Not a quality problem. */
  | 'no_clear_preference'
  /** Too few usable answers: no direction is suggested. Not a negative result. */
  | 'inconclusive_insufficient'
  /** Many answers about the same topics pointed in opposite directions: no direction is suggested. */
  | 'inconclusive_contradictory'
  /**
   * Answers about the same topics agreed with each other no more often than unconnected answers would,
   * and at least one topic had opposite answers: the pattern cannot support a suggestion.
   */
  | 'inconclusive_inconsistent';

export type ResponseQualitySignal =
  | 'insufficient_evidence'
  | 'contradictory_answers'
  | 'answers_do_not_agree'
  | 'some_conflicting_answers'
  | 'answers_vary_within_topics'
  | 'consistency_not_checkable'
  | 'identical_answers'
  | 'many_skipped'
  | 'leading_based_on_single_answers'
  | 'large_leading_group';

export interface ResponseQualityFinding {
  readonly signal: ResponseQualitySignal;
  /** Plain-language description of the answers (never of the student). */
  readonly text: string;
}

export type TopicPattern = 'consistent' | 'varied' | 'mixed' | 'contradictory';

export interface ResponseQualityMeasures {
  readonly areas: number;
  readonly areasAnswered: number;
  readonly ratedAnswers: number;
  readonly scoredShown: number;
  readonly skipped: number;
  readonly notTriedYet: number;
  /** Topics with at least two answers to statements on the same side. */
  readonly topicsWithTwoOrMore: number;
  /** Topics whose answers are contradictory (see `classifyTopicAnswers`), sorted. */
  readonly conflictingTopics: readonly string[];
  /** Topics whose answers are mixed (normal variation across the middle; not a conflict), sorted. */
  readonly mixedTopics: readonly string[];
  /** Topics whose answers are varied (two or more steps apart, not across the middle; not a conflict), sorted. */
  readonly variedTopics: readonly string[];
  /** Same-topic, same-side pairs of answers compared. */
  readonly comparisons: number;
  /** Of those, pairs within one step of each other. */
  readonly agreeingComparisons: number;
  /** Share of comparisons that unconnected answers would agree on by chance (scale arithmetic). */
  readonly chanceAgreement: number;
  readonly mostCommonCategoryShare: number;
  readonly leadingGroupSize: number;
}

export interface ResponseQuality {
  readonly version: string;
  readonly verdict: ResponseQualityVerdict;
  /** False for the three inconclusive verdicts and for no_clear_preference. */
  readonly mayShowLeadingDirections: boolean;
  readonly findings: readonly ResponseQualityFinding[];
  readonly measures: ResponseQualityMeasures;
}

const LEADING_BANDS = ['stronger', 'promising', 'possible_alternative'] as const;

/**
 * Minimal view of the banded careers the check needs. Passed in (rather than recomputed) so the
 * check provably uses the same bands as the report and cannot alter them.
 */
export interface QualityCareerView {
  readonly band: string;
  readonly fewAnswers: boolean;
}

/**
 * Classes the answers (raw categories, 1..points) to statements on ONE side of one topic.
 * See the module comment for the meaning of each class.
 */
export function classifyTopicAnswers(categories: readonly number[], points: number): TopicPattern {
  if (categories.length < 2) return 'consistent';
  const mid = (points + 1) / 2;
  const min = Math.min(...categories);
  const max = Math.max(...categories);
  if (min === 1 && max > mid) return 'contradictory';
  if (min < mid && max > mid) return 'mixed';
  if (max - min >= 2) return 'varied';
  return 'consistent';
}

/** Share of pairs of independent, uniformly chosen answers on a k-point scale that are within one step. */
export function chanceAgreementFor(points: number): number {
  return (3 * points - 2) / (points * points);
}

interface StatementGroup {
  readonly targetId: string;
  readonly channel: 'domain' | 'construct' | 'facet';
  readonly labels: readonly string[];
  readonly categories: number[];
}

/** Raw categories of every rated answer, grouped by target AND side (keying), in answer order. */
function statementGroups(engine: AdaptiveEngine, snapshot: SessionSnapshot): StatementGroup[] {
  const out = new Map<string, StatementGroup>();
  for (const r of snapshot.log) {
    if (r.status !== 'answered' || !('category' in r)) continue;
    const item = engine.model.byId.get(r.itemId);
    if (item === undefined || item.kind !== 'rating' || item.targetId === null) continue;
    if (item.channel !== 'domain' && item.channel !== 'construct' && item.channel !== 'facet') continue;
    const key = `${item.targetId}|${item.keyedHigh ? 'high' : 'low'}|${item.labels.join('/')}`;
    const g = out.get(key) ?? { targetId: item.targetId, channel: item.channel, labels: item.labels, categories: [] };
    g.categories.push(r.category);
    out.set(key, g);
  }
  return [...out.values()];
}

/** Raw (unkeyed) categories of every scored rating answer, for the identical-answer check. */
function rawCategories(engine: AdaptiveEngine, snapshot: SessionSnapshot): number[] {
  const out: number[] = [];
  for (const r of snapshot.log) {
    if (r.status !== 'answered' || !('category' in r)) continue;
    const item = engine.model.byId.get(r.itemId);
    if (item === undefined || item.kind !== 'rating') continue;
    if (item.channel !== 'domain' && item.channel !== 'construct' && item.channel !== 'facet') continue;
    out.push(r.category);
  }
  return out;
}

/** Most to least serious; a topic takes the most serious pattern of any of its sides. */
const PATTERN_ORDER: readonly TopicPattern[] = ['contradictory', 'mixed', 'varied', 'consistent'];

/**
 * Example of an opposite pair, in the words of the scale(s) the student actually saw for the given
 * groups: e.g. `"Not at all" and "Quite a lot" or higher`. When several scales are involved, each is
 * named with the kind of question it belongs to.
 */
export function oppositeExample(groups: readonly Pick<StatementGroup, 'channel' | 'labels'>[]): string {
  const byScale = new Map<string, { labels: readonly string[]; kinds: Set<string> }>();
  for (const g of groups) {
    const key = g.labels.join('|');
    const entry = byScale.get(key) ?? { labels: g.labels, kinds: new Set<string>() };
    entry.kinds.add(g.channel === 'domain' ? 'interest questions' : 'statements about you');
    byScale.set(key, entry);
  }
  const phrases = [...byScale.values()].map(({ labels, kinds }) => {
    const endorse = labels[Math.floor((labels.length + 1) / 2)] ?? labels[labels.length - 1] ?? '';
    const pair = `"${labels[0] ?? ''}" and "${endorse}" or higher`;
    return byScale.size > 1 ? `${pair} for ${[...kinds].sort().join(' and ')}` : pair;
  });
  return `for example ${phrases.sort().join('; or ')}`;
}

/**
 * Assesses the quality of the evidence in a session. Deterministic: depends only on the engine's
 * model, the response log and counts in the snapshot, and the career bands passed in.
 */
export function assessResponseQuality(engine: AdaptiveEngine, snapshot: SessionSnapshot, careers: readonly QualityCareerView[]): ResponseQuality {
  const R = RESPONSE_QUALITY_RULES;
  const counts = (t: string): TargetCounts => snapshot.counts.get(t) ?? EMPTY_COUNTS;
  const areas = engine.model.domainIds;
  const areasAnswered = areas.filter((d) => answeredCount(counts(d)) > 0).length;

  // Same-topic, same-side comparisons --------------------------------------------------------------
  const groups = statementGroups(engine, snapshot);
  const topicPattern = new Map<string, TopicPattern>();
  let comparisons = 0;
  let agreeing = 0;
  let chanceSum = 0;
  for (const g of groups) {
    if (g.categories.length < 2) continue;
    const pattern = classifyTopicAnswers(g.categories, g.labels.length);
    const prev = topicPattern.get(g.targetId);
    if (prev === undefined || PATTERN_ORDER.indexOf(pattern) < PATTERN_ORDER.indexOf(prev)) topicPattern.set(g.targetId, pattern);
    const chance = chanceAgreementFor(g.labels.length);
    for (let i = 0; i < g.categories.length; i += 1) {
      for (let j = i + 1; j < g.categories.length; j += 1) {
        comparisons += 1;
        chanceSum += chance;
        if (Math.abs(g.categories[i]! - g.categories[j]!) <= 1) agreeing += 1;
      }
    }
  }
  const topicsWith = (p: TopicPattern): string[] => [...topicPattern.entries()].filter(([, v]) => v === p).map(([t]) => t).sort();
  const conflicting = topicsWith('contradictory');
  const conflictGroups = groups.filter((g) => g.categories.length >= 2 && classifyTopicAnswers(g.categories, g.labels.length) === 'contradictory');
  const chanceAgreement = comparisons === 0 ? 0 : chanceSum / comparisons;
  const agreementShare = comparisons === 0 ? 1 : agreeing / comparisons;
  const agreementCheckable = comparisons >= R.minComparisonsForAgreementCheck;
  const notAboveChance = agreementCheckable && agreementShare <= chanceAgreement + R.agreementMarginOverChance;

  const raw = rawCategories(engine, snapshot);
  const tally = new Map<number, number>();
  for (const c of raw) tally.set(c, (tally.get(c) ?? 0) + 1);
  const mostCommon = raw.length === 0 ? 0 : Math.max(...tally.values()) / raw.length;

  let skipped = 0;
  let notTried = 0;
  for (const c of snapshot.counts.values()) {
    skipped += c.S;
    notTried += c.U;
  }
  const leading = careers.filter((c) => (LEADING_BANDS as readonly string[]).includes(c.band));
  const topBand = LEADING_BANDS.find((b) => leading.some((c) => c.band === b));
  const leadingGroup = topBand === undefined ? [] : leading.filter((c) => c.band === topBand);

  const measures: ResponseQualityMeasures = Object.freeze({
    areas: areas.length,
    areasAnswered,
    ratedAnswers: raw.length,
    scoredShown: snapshot.scoredPresented,
    skipped,
    notTriedYet: notTried,
    topicsWithTwoOrMore: topicPattern.size,
    conflictingTopics: Object.freeze(conflicting),
    mixedTopics: Object.freeze(topicsWith('mixed')),
    variedTopics: Object.freeze(topicsWith('varied')),
    comparisons,
    agreeingComparisons: agreeing,
    chanceAgreement,
    mostCommonCategoryShare: mostCommon,
    leadingGroupSize: leadingGroup.length,
  });

  const findings: ResponseQualityFinding[] = [];
  const insufficient = areas.length > 0 && areasAnswered / areas.length < R.minShareOfAreasAnswered;
  if (insufficient) {
    findings.push({
      signal: 'insufficient_evidence',
      text: `Only ${areasAnswered} of the ${areas.length} interest areas have a rated answer (the rest were skipped, marked "not tried yet" or not reached). That is too little to suggest a direction. This is not a negative result.`,
    });
  }
  const contradictory = conflicting.length >= R.minConflictingTopics && topicPattern.size > 0 && conflicting.length / topicPattern.size >= R.minConflictShare;
  if (contradictory) {
    findings.push({
      signal: 'contradictory_answers',
      text: `For ${conflicting.length} of the ${topicPattern.size} topics asked about more than once, the answers pointed in clearly opposite directions (${oppositeExample(conflictGroups)}). Interests can genuinely differ within a topic, but with this many differences the report cannot tell which directions fit your answers.`,
    });
  }
  const inconsistent = !contradictory && conflicting.length >= 1 && notAboveChance;
  if (inconsistent) {
    findings.push({
      signal: 'answers_do_not_agree',
      text: `Answers about the same topic were within one step of each other in ${agreeing} of ${comparisons} comparisons. Answers with no connection to each other would be that close in about ${Math.round(chanceAgreement * comparisons)} of ${comparisons}, and ${conflicting.length === 1 ? 'one topic' : `${conflicting.length} topics`} had opposite answers (${oppositeExample(conflictGroups)}). So these answers do not show a pattern the report can rely on.`,
    });
  }
  if (!contradictory && !inconsistent && conflicting.length >= R.minConflictsForTentative) {
    findings.push({
      signal: 'some_conflicting_answers',
      text: `For ${conflicting.length} topics, your answers pointed in clearly opposite directions (${oppositeExample(conflictGroups)}). That can be a real difference within a topic, so it is shown, not corrected.`,
    });
  }
  if (notAboveChance && conflicting.length === 0) {
    findings.push({
      signal: 'answers_vary_within_topics',
      text: `Answers about the same topic often differed in degree: they were within one step of each other in ${agreeing} of ${comparisons} comparisons. That is normal when you like some parts of an area much more than others, and none of these answers were opposite, so nothing is withheld; but the directions are less certain.`,
    });
  }
  if (!insufficient && !agreementCheckable && raw.length > 0) {
    findings.push({
      signal: 'consistency_not_checkable',
      text: `Only ${comparisons} pair${comparisons === 1 ? ' of answers was' : 's of answers were'} about the same topic, too few to check that answers about one topic agree with each other.`,
    });
  }
  const answeredStatuses = new Set(areas.filter((d) => answeredCount(counts(d)) > 0).map((d) => targetStatus(counts(d))));
  const identical = raw.length >= R.minAnswersForIdenticalCheck && mostCommon >= R.identicalShare && answeredStatuses.size === 1;
  if (identical) {
    findings.push({
      signal: 'identical_answers',
      text: `${Math.round(mostCommon * 100)}% of your ${raw.length} rated answers used the same answer, so the questions could not show which topics you prefer.`,
    });
  }
  if (snapshot.scoredPresented > 0 && skipped / snapshot.scoredPresented >= R.manySkippedShare) {
    findings.push({ signal: 'many_skipped', text: `You skipped ${skipped} of the ${snapshot.scoredPresented} questions used for results, so the results rest on fewer answers.` });
  }
  if (leadingGroup.length > 0 && leadingGroup.every((c) => c.fewAnswers)) {
    findings.push({ signal: 'leading_based_on_single_answers', text: 'The leading directions rest on a single answer in at least one of their core areas.' });
  }
  if (leadingGroup.length > R.maxLeadingGroup) {
    findings.push({ signal: 'large_leading_group', text: `${leadingGroup.length} directions share the top group, so your answers do not separate them.` });
  }

  const uniform = lowDifferentiation(areas, counts) || identical;
  let verdict: ResponseQualityVerdict;
  if (insufficient) verdict = 'inconclusive_insufficient';
  else if (contradictory) verdict = 'inconclusive_contradictory';
  else if (inconsistent) verdict = 'inconclusive_inconsistent';
  else if (uniform) verdict = 'no_clear_preference';
  else if (findings.length > 0) verdict = 'limited';
  else verdict = 'adequate';

  return Object.freeze({
    version: RESPONSE_QUALITY_VERSION,
    verdict,
    mayShowLeadingDirections: verdict === 'adequate' || verdict === 'limited',
    findings: Object.freeze(findings.map((f) => Object.freeze(f))),
    measures,
  });
}
