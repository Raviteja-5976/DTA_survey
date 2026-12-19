/**
 * DevTrack V2 — career exploration and related-career comparison (Task 7).
 *
 * Reads the evidence profile (Task 6) and the configured career mappings.
 * Uses only categories: a target's lean, a career's P/S tier or L/M/H facet
 * target. It never converts them into numbers, never sums anything and never
 * orders careers by fit. Learning willingness and experience are not read at
 * all: they cannot influence any career here. See contract/explorationTypes.ts
 * for each rule.
 */
import { copyData, describeValue } from '../config/validationPrimitives.ts';
import type { EvidenceProfile, FacetEvidence, TargetEvidence } from '../contract/evidenceTypes.ts';
import {
  EXPLORATION_RULES_VERSION,
  INTEREST_CONNECTIONS,
  type CareerExploration,
  type CareerExplorationResult,
  type DistinguishingEvidence,
  type EvidenceNote,
  type ExplorationOptions,
  type FacetLink,
  type FacetRelation,
  type GroupComparison,
  type InterestConnection,
  type PairComparison,
  type PairOutcome,
  type TargetLink,
} from '../contract/explorationTypes.ts';
import type { CareerDefinition, FacetLevel, TierLevel, V2Config } from '../contract/types.ts';

function frozen<T>(value: T): T {
  const copy = copyData(value);
  copy.freeze();
  return copy.value as T;
}

/** Order used only to say which of two categories is "more": P over S over unlisted; H over M over L. */
const TIER_ORDER: Readonly<Record<TierLevel | '-', number>> = Object.freeze({ P: 2, S: 1, '-': 0 });
const FACET_ORDER: Readonly<Record<FacetLevel, number>> = Object.freeze({ L: 0, M: 1, H: 2 });

function links(tiers: Record<string, TierLevel>, evidence: readonly TargetEvidence[]): TargetLink[] {
  const linked = evidence
    .filter((e) => Object.prototype.hasOwnProperty.call(tiers, e.targetId))
    .map((e) => ({ targetId: e.targetId, name: e.name, tier: tiers[e.targetId] as TierLevel, lean: e.lean, availability: e.availability }));
  return [...linked.filter((l) => l.tier === 'P'), ...linked.filter((l) => l.tier === 'S')];
}

export function facetRelation(target: FacetLevel, lean: FacetEvidence['lean']): FacetRelation {
  if (lean === 'no_evidence') return 'no_evidence';
  if (lean === 'mixed' || lean === 'neutral') return 'no_clear_lean';
  if (target === 'M') return 'middle_target';
  return (target === 'H') === (lean === 'high_pole') ? 'matches' : 'differs';
}

/** See InterestConnection. Only primary interest domains decide it. */
export function interestConnection(primary: readonly TargetLink[]): InterestConnection {
  const evidenced = primary.filter((l) => l.lean !== 'no_evidence');
  if (evidenced.length === 0) return 'insufficient_evidence';
  const toward = evidenced.some((l) => l.lean === 'toward');
  const away = evidenced.some((l) => l.lean === 'away');
  if (toward) return away ? 'connected_with_mixed_signals' : 'connected';
  return 'not_connected';
}

function exploreCareer(career: CareerDefinition, evidence: EvidenceProfile): CareerExploration {
  const interests = links(career.domainTiers, evidence.careerFit.domains);
  const thinking = links(career.constructTiers, evidence.careerFit.constructs);
  const work: FacetLink[] = evidence.careerFit.facets
    .filter((f) => Object.prototype.hasOwnProperty.call(career.facetTargets, f.targetId))
    .map((f) => {
      const target = career.facetTargets[f.targetId] as FacetLevel;
      return { facetId: f.targetId, name: f.name, lowPole: f.lowPole, highPole: f.highPole, target, lean: f.lean, relation: facetRelation(target, f.lean) };
    });

  const supporting: EvidenceNote[] = [];
  const contrasting: EvidenceNote[] = [];
  const unclear: EvidenceNote[] = [];
  const missing: EvidenceNote[] = [];
  for (const [channel, list] of [['domain', interests], ['construct', thinking]] as const) {
    for (const link of list) {
      const note = { channel, targetId: link.targetId, name: link.name, careerLevel: link.tier };
      if (link.lean === 'toward') supporting.push(note);
      else if (link.lean === 'away') contrasting.push(note);
      else if (link.lean === 'no_evidence') missing.push(note);
      else unclear.push(note);
    }
  }
  for (const link of work) {
    const note = { channel: 'facet' as const, targetId: link.facetId, name: link.name, careerLevel: link.target };
    if (link.relation === 'matches') supporting.push(note);
    else if (link.relation === 'differs') contrasting.push(note);
    else if (link.relation === 'no_evidence') missing.push(note);
    else if (link.relation === 'no_clear_lean') unclear.push(note);
    // middle_target: the student's lean neither supports nor contrasts; shown in `work` only.
  }

  return {
    careerId: career.id,
    name: career.name,
    interestConnection: interestConnection(interests.filter((l) => l.tier === 'P')),
    interests,
    thinking,
    work,
    supporting,
    contrasting,
    unclear,
    missing,
  };
}

function tierOf(map: Record<string, TierLevel>, id: string): TierLevel | '-' {
  return Object.prototype.hasOwnProperty.call(map, id) ? (map[id] as TierLevel) : '-';
}

/**
 * The evidence that could tell two careers apart, and which career each
 * answer is more consistent with:
 * - a domain or construct the careers list at different tiers favours the
 *   higher-tier career only when the student leans toward it (leaning away
 *   from one career's area is not taken as interest in the other's);
 * - a facet with different targets favours the career whose target is nearer
 *   the pole the student leans to.
 */
export function compareCareers(first: CareerDefinition, second: CareerDefinition, evidence: EvidenceProfile): PairComparison {
  const distinguishing: DistinguishingEvidence[] = [];
  const tiered = [
    ['domain', first.domainTiers, second.domainTiers, evidence.careerFit.domains],
    ['construct', first.constructTiers, second.constructTiers, evidence.careerFit.constructs],
  ] as const;
  for (const [channel, a, b, list] of tiered) {
    for (const target of list) {
      const firstLevel = tierOf(a, target.targetId);
      const secondLevel = tierOf(b, target.targetId);
      if (firstLevel === secondLevel) continue;
      const higher = TIER_ORDER[firstLevel] > TIER_ORDER[secondLevel] ? first.id : second.id;
      distinguishing.push({ channel, targetId: target.targetId, name: target.name, firstLevel, secondLevel, lean: target.lean, favours: target.lean === 'toward' ? higher : undefined });
    }
  }
  for (const facet of evidence.careerFit.facets) {
    const firstLevel = first.facetTargets[facet.targetId];
    const secondLevel = second.facetTargets[facet.targetId];
    if (firstLevel === undefined || secondLevel === undefined || firstLevel === secondLevel) continue;
    const firstHigher = FACET_ORDER[firstLevel] > FACET_ORDER[secondLevel];
    let favours: string | undefined;
    if (facet.lean === 'high_pole') favours = firstHigher ? first.id : second.id;
    else if (facet.lean === 'low_pole') favours = firstHigher ? second.id : first.id;
    distinguishing.push({ channel: 'facet', targetId: facet.targetId, name: facet.name, firstLevel, secondLevel, lean: facet.lean, favours });
  }
  const favoured = new Set(distinguishing.map((d) => d.favours).filter((id): id is string => id !== undefined));
  let outcome: PairOutcome = 'not_separated';
  if (favoured.size > 1) outcome = 'mixed';
  else if (favoured.has(first.id)) outcome = 'points_to_first';
  else if (favoured.has(second.id)) outcome = 'points_to_second';
  return { firstCareerId: first.id, secondCareerId: second.id, distinguishing, outcome };
}

/**
 * Builds the career exploration result. The evidence must come from the same
 * configuration (checked by its schemaVersion), and every career named in the
 * groups and pairs must exist; otherwise a TypeError is thrown.
 */
export function exploreCareers(config: V2Config, evidence: EvidenceProfile, options: ExplorationOptions): CareerExplorationResult {
  if (evidence.provenance.configSchemaVersion !== config.schemaVersion) {
    throw new TypeError(`exploreCareers: the evidence was built with configuration ${describeValue(evidence.provenance.configSchemaVersion)}, not ${describeValue(config.schemaVersion)}.`);
  }
  const careersById = new Map(config.careers.map((c) => [c.id, c]));
  const career = (id: string, where: string): CareerDefinition => {
    const found = careersById.get(id);
    if (found === undefined) throw new TypeError(`exploreCareers: ${where} names unknown career ${describeValue(id)}.`);
    return found;
  };

  const careers = config.careers.map((c) => exploreCareer(c, evidence));
  const byConnection = Object.fromEntries(
    INTEREST_CONNECTIONS.map((connection) => [connection, careers.filter((c) => c.interestConnection === connection).map((c) => c.careerId)])
  ) as Record<InterestConnection, string[]>;

  const interestHighlights = evidence.careerFit.domains
    .filter((d) => d.lean === 'toward')
    .map((d) => ({
      domainId: d.targetId,
      name: d.name,
      primaryFor: config.careers.filter((c) => c.domainTiers[d.targetId] === 'P').map((c) => c.id),
      secondaryFor: config.careers.filter((c) => c.domainTiers[d.targetId] === 'S').map((c) => c.id),
    }));

  const groups: GroupComparison[] = options.groups.map((group) => {
    const members = group.careerIds.map((id) => career(id, `group ${describeValue(group.groupId)}`));
    const pairs: PairComparison[] = [];
    for (let i = 0; i < members.length; i += 1) {
      for (let j = i + 1; j < members.length; j += 1) pairs.push(compareCareers(members[i]!, members[j]!, evidence));
    }
    return {
      groupId: group.groupId,
      title: group.title,
      careerIds: [...group.careerIds],
      reason: group.reason,
      pairs,
      separatedByAnswers: pairs.length > 0 && pairs.every((p) => p.outcome === 'points_to_first' || p.outcome === 'points_to_second'),
    };
  });
  const pairs = options.pairs.map(([a, b]) => compareCareers(career(a, 'a comparison pair'), career(b, 'a comparison pair'), evidence));

  return frozen<CareerExplorationResult>({
    rulesVersion: EXPLORATION_RULES_VERSION,
    evidenceRulesVersion: evidence.provenance.rulesVersion,
    sessionId: evidence.provenance.sessionId,
    careers,
    byConnection,
    interestHighlights,
    groups,
    pairs,
  });
}
