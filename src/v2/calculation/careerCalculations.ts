/**
 * DevTrack V2 — EXPERIMENTAL transparent calculations (see
 * contract/calculationTypes.ts and docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md).
 *
 * Reads only the evidence profile's career-fit ratings (U-07) and the
 * configured career mappings. Never reads learning willingness, experience or
 * descriptive choices, so they cannot change any number here. Values are kept
 * as exact fractions so that ties are decided exactly; display rounding
 * happens only in formatIndex.
 */
import { copyData, describeValue } from '../config/validationPrimitives.ts';
import {
  CALCULATION_RULES_VERSION,
  INDEX_SCALE,
  type CareerCalculation,
  type CareerCalculationResult,
  type CareerComponent,
  type CareerPlacement,
  type ComponentInput,
  type ComponentKind,
  type CoverageStatus,
  type EvidencePoint,
  type ExactFraction,
  type MainInterestRelation,
  type PairCalculation,
  type StatementContribution,
  type TargetCalculation,
  type TieGroup,
} from '../contract/calculationTypes.ts';
import type { EvidenceProfile, FacetEvidence, RatingObservation, TargetEvidence } from '../contract/evidenceTypes.ts';
import type { ExplorationOptions } from '../contract/explorationTypes.ts';
import type { CareerDefinition, V2Config } from '../contract/types.ts';

function frozen<T>(value: T): T {
  const copy = copyData(value);
  copy.freeze();
  return copy.value as T;
}

// ---------------------------------------------------------------------------
// Exact fractions (values between 0 and 1).

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x === 0 ? 1 : x;
}

function fraction(numerator: number, denominator: number): ExactFraction {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || denominator <= 0) {
    throw new Error(`Internal error: invalid fraction ${numerator}/${denominator}.`);
  }
  const g = gcd(numerator, denominator);
  return { numerator: numerator / g, denominator: denominator / g };
}

function add(a: ExactFraction, b: ExactFraction): ExactFraction {
  return fraction(a.numerator * b.denominator + b.numerator * a.denominator, a.denominator * b.denominator);
}

function mean(values: readonly ExactFraction[]): ExactFraction {
  const sum = values.reduce(add, fraction(0, 1));
  return fraction(sum.numerator, sum.denominator * values.length);
}

/** Negative when a < b, zero when equal, positive when a > b. */
export function compareExact(a: ExactFraction, b: ExactFraction): number {
  return a.numerator * b.denominator - b.numerator * a.denominator;
}

function complement(a: ExactFraction): ExactFraction {
  return fraction(a.denominator - a.numerator, a.denominator);
}

function toIndex(a: ExactFraction): number {
  return (a.numerator * 100) / a.denominator;
}

const HALF = fraction(1, 2);

/** Display form of an index: a whole number when exact, otherwise one decimal place. */
export function formatIndex(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

// ---------------------------------------------------------------------------
// Step 1–3: statements and target indices.

/** (scalePoint − 1) / (scalePoints − 1) as an exact fraction; the low pole is turned around. */
export function orientedValue(scalePoint: number, scalePoints: number, pole: 'high' | 'low'): ExactFraction {
  if (!Number.isInteger(scalePoint) || !Number.isInteger(scalePoints) || scalePoints < 2 || scalePoint < 1 || scalePoint > scalePoints) {
    throw new TypeError(`orientedValue: scale point ${describeValue(scalePoint)} is not on a ${describeValue(scalePoints)}-point scale.`);
  }
  const value = fraction(scalePoint - 1, scalePoints - 1);
  return pole === 'high' ? value : complement(value);
}

function contribution(o: RatingObservation): { exact: ExactFraction; entry: StatementContribution } {
  const exact = orientedValue(o.scalePoint, o.scalePoints, o.pole);
  const rescaled = toIndex(fraction(o.scalePoint - 1, o.scalePoints - 1));
  return {
    exact,
    entry: {
      questionId: o.questionId,
      questionVersion: o.questionVersion,
      scalePoint: o.scalePoint,
      scalePoints: o.scalePoints,
      anchor: o.anchor,
      pole: o.pole,
      rescaled,
      oriented: toIndex(exact),
    },
  };
}

function coverageOf(inForm: number, answered: number): CoverageStatus {
  if (inForm === 0) return 'not_in_form';
  if (answered === 0) return 'no_answers';
  return answered === 1 ? 'single_statement' : 'several_statements';
}

function statementText(c: StatementContribution): string {
  return c.pole === 'high' ? formatIndex(c.rescaled) : `(100 - ${formatIndex(c.rescaled)})`;
}

function targetCalculation(channel: TargetCalculation['channel'], e: TargetEvidence | FacetEvidence): TargetCalculation {
  const parts = e.observations.map(contribution);
  const exact = parts.length === 0 ? null : mean(parts.map((p) => p.exact));
  const contributions = parts.map((p) => p.entry);
  let formula: string;
  if (exact === null) {
    formula = e.ratingQuestionIds.length === 0 ? 'Not asked in this form: no result.' : 'No answered statements: no result (skipped or unanswered statements are not counted as 0).';
  } else if (contributions.length === 1) {
    formula = `1 statement: ${statementText(contributions[0]!)} = ${formatIndex(toIndex(exact))}`;
  } else {
    formula = `(${contributions.map(statementText).join(' + ')}) / ${contributions.length} = ${formatIndex(toIndex(exact))}`;
  }
  return {
    channel,
    targetId: e.targetId,
    name: e.name,
    ...(e.kind === 'facet' ? { lowPole: e.lowPole, highPole: e.highPole } : {}),
    statementsInForm: e.ratingQuestionIds.length,
    answered: e.observations.length,
    skipped: e.skippedQuestionIds.length,
    unanswered: e.unansweredQuestionIds.length,
    coverage: coverageOf(e.ratingQuestionIds.length, e.observations.length),
    index: exact === null ? null : toIndex(exact),
    exact,
    contributions,
    formula,
  };
}

// ---------------------------------------------------------------------------
// Step 4–7: career components.

interface Valued {
  readonly input: ComponentInput;
  readonly exact: ExactFraction | null;
}

function component(kind: ComponentKind, rule: 'lowest' | 'mean', inputs: readonly Valued[], excluded: readonly string[] = []): CareerComponent {
  const withValues = inputs.filter((v): v is Valued & { exact: ExactFraction } => v.exact !== null);
  let exact: ExactFraction | null = null;
  if (withValues.length > 0) {
    exact = rule === 'mean'
      ? mean(withValues.map((v) => v.exact))
      : withValues.reduce((low, v) => (compareExact(v.exact, low) < 0 ? v.exact : low), withValues[0]!.exact);
  }
  const shown = (v: Valued) => {
    const value = v.input.value === null ? 'no answers' : formatIndex(v.input.value);
    const turned = v.input.channel === 'facet' && v.input.careerLevel === 'L' && v.input.targetIndex !== null ? ` (100 - ${formatIndex(v.input.targetIndex)})` : '';
    return `${v.input.name}${turned} ${value}`;
  };
  let formula: string;
  if (inputs.length === 0) formula = 'Nothing mapped: no result.';
  else if (exact === null) formula = `No answers for ${inputs.map((v) => v.input.name).join(', ')}: no result.`;
  else {
    const left = inputs.filter((v) => v.exact === null).map((v) => v.input.name);
    const leftText = left.length > 0 ? ` Left out because unanswered (not counted as 0): ${left.join(', ')}.` : '';
    if (withValues.length === 1) formula = `${shown(withValues[0]!)} = ${formatIndex(toIndex(exact))}.${leftText}`;
    else if (rule === 'mean') formula = `(${withValues.map(shown).join(' + ')}) / ${withValues.length} = ${formatIndex(toIndex(exact))}.${leftText}`;
    else formula = `lowest of ${withValues.map(shown).join(' and ')} = ${formatIndex(toIndex(exact))}.${leftText}`;
  }
  return {
    kind,
    rule,
    index: exact === null ? null : toIndex(exact),
    exact,
    mapped: inputs.length,
    withEvidence: withValues.length,
    inputs: inputs.map((v) => v.input),
    excluded: [...excluded],
    formula,
  };
}

function tieredInputs(channel: 'domain' | 'construct', tiers: Record<string, 'P' | 'S'>, level: 'P' | 'S', targets: readonly TargetCalculation[]): Valued[] {
  return targets
    .filter((t) => tiers[t.targetId] === level)
    .map((t) => ({ input: { channel, targetId: t.targetId, name: t.name, careerLevel: level, targetIndex: t.index, value: t.index }, exact: t.exact }));
}

function workInputs(career: CareerDefinition, facets: readonly TargetCalculation[]): { inputs: Valued[]; excluded: string[] } {
  const inputs: Valued[] = [];
  const excluded: string[] = [];
  for (const f of facets) {
    const target = career.facetTargets[f.targetId];
    if (target === undefined) continue;
    if (target === 'M') {
      excluded.push(f.name);
      continue;
    }
    const exact = f.exact === null ? null : target === 'H' ? f.exact : complement(f.exact);
    inputs.push({ input: { channel: 'facet', targetId: f.targetId, name: f.name, careerLevel: target, targetIndex: f.index, value: exact === null ? null : toIndex(exact) }, exact });
  }
  return { inputs, excluded };
}

function evidencePoints(components: readonly CareerComponent[]): Pick<CareerCalculation, 'supporting' | 'weaker' | 'missing'> {
  const supporting: EvidencePoint[] = [];
  const weaker: EvidencePoint[] = [];
  const missing: { kind: ComponentKind; targetId: string; name: string }[] = [];
  for (const c of components) {
    for (const input of c.inputs) {
      if (input.value === null) missing.push({ kind: c.kind, targetId: input.targetId, name: input.name });
      else if (input.value > INDEX_SCALE.midpoint) supporting.push({ kind: c.kind, targetId: input.targetId, name: input.name, value: input.value });
      else if (input.value < INDEX_SCALE.midpoint) weaker.push({ kind: c.kind, targetId: input.targetId, name: input.name, value: input.value });
    }
  }
  return { supporting, weaker, missing };
}

// ---------------------------------------------------------------------------
// Step 8–9: ordering, ties and placement.

function tieGroups(careers: readonly { id: string; exact: ExactFraction }[]): TieGroup[] {
  const sorted = [...careers].sort((a, b) => compareExact(b.exact, a.exact));
  const groups: { exact: ExactFraction; careerIds: string[] }[] = [];
  for (const c of sorted) {
    const last = groups[groups.length - 1];
    if (last !== undefined && compareExact(last.exact, c.exact) === 0) last.careerIds.push(c.id);
    else groups.push({ exact: c.exact, careerIds: [c.id] });
  }
  // Array.prototype.sort is stable, so ties keep configuration order.
  return groups.map((g) => ({ index: toIndex(g.exact), exact: g.exact, careerIds: g.careerIds }));
}

function mainRelation(a: CareerComponent, b: CareerComponent): MainInterestRelation {
  if (a.exact === null || b.exact === null) return 'not_comparable';
  const c = compareExact(a.exact, b.exact);
  if (c === 0) return 'tied';
  return c > 0 ? 'first_higher' : 'second_higher';
}

export const CALCULATION_METHOD: readonly string[] = Object.freeze([
  'Each rating answer is rescaled to 0-100: (chosen point - 1) / (number of points - 1) x 100. On a five-point scale the answers become 0, 25, 50, 75 and 100.',
  'A statement written in the opposite direction (for example a work-preference statement describing the first of its two descriptions) is turned around (100 - value), so every value points the same way. The original answer is kept unchanged.',
  'An area result is the average of its answered statements, each counted once. Skipped and unanswered statements are left out, never counted as 0. An area with no answers has no result.',
  'A work-preference result runs from 0 (fully toward the first description) to 100 (fully toward the second).',
  'Main interest for a direction is the result of its main interest area. Full Stack has two main areas and uses the lower of the two, because the direction means liking both sides; an average would make it just the middle of Frontend and Backend.',
  'Related interest, main thinking and related thinking are averages of the mapped area results that have answers. Tiers (main or related) are never turned into weights.',
  'Work-style match is the average of the work-preference results turned toward the side typical for the direction (100 - value where the typical side is the first description). Preferences where the direction is in the middle are left out.',
  'Directions are put in order by main interest only. Equal values are shown as ties, never split. Thinking and work-style values are shown beside it but not mixed in, because no tested way exists to combine them.',
  'A direction is "leading" when its main interest is above 50, the middle of the scale. If none is above 50, none is called leading.',
  'These numbers summarise your answers. They are not chances of success, not percentages of suitability and not measures of ability, and their reliability has not been tested.',
]);

/**
 * Calculates every target and career result. The evidence must come from the
 * same configuration (checked by schemaVersion) and every career in the
 * groups and pairs must exist; otherwise a TypeError is thrown.
 */
export function calculateCareerResults(config: V2Config, evidence: EvidenceProfile, options: ExplorationOptions): CareerCalculationResult {
  if (evidence.provenance.configSchemaVersion !== config.schemaVersion) {
    throw new TypeError(`calculateCareerResults: the evidence was built with configuration ${describeValue(evidence.provenance.configSchemaVersion)}, not ${describeValue(config.schemaVersion)}.`);
  }
  const careerIds = new Set(config.careers.map((c) => c.id));
  for (const group of options.groups) {
    for (const id of group.careerIds) if (!careerIds.has(id)) throw new TypeError(`calculateCareerResults: group ${describeValue(group.groupId)} names unknown career ${describeValue(id)}.`);
  }
  for (const [a, b] of options.pairs) {
    for (const id of [a, b]) if (!careerIds.has(id)) throw new TypeError(`calculateCareerResults: a comparison pair names unknown career ${describeValue(id)}.`);
  }

  const domains = evidence.careerFit.domains.map((e) => targetCalculation('domain', e));
  const constructs = evidence.careerFit.constructs.map((e) => targetCalculation('construct', e));
  const facets = evidence.careerFit.facets.map((e) => targetCalculation('facet', e));

  const partial = config.careers.map((career) => {
    const main = tieredInputs('domain', career.domainTiers, 'P', domains);
    const work = workInputs(career, facets);
    const components = {
      mainInterest: component('main_interest', 'lowest', main),
      relatedInterest: component('related_interest', 'mean', tieredInputs('domain', career.domainTiers, 'S', domains)),
      mainThinking: component('main_thinking', 'mean', tieredInputs('construct', career.constructTiers, 'P', constructs)),
      relatedThinking: component('related_thinking', 'mean', tieredInputs('construct', career.constructTiers, 'S', constructs)),
      workStyle: component('work_style', 'mean', work.inputs, work.excluded),
    };
    const m = components.mainInterest;
    const status = m.withEvidence === 0 ? 'insufficient_evidence' as const : m.withEvidence < m.mapped ? 'partial' as const : 'calculated' as const;
    return { career, status, components };
  });

  const indexed = partial.filter((p) => p.components.mainInterest.exact !== null).map((p) => ({ id: p.career.id, exact: p.components.mainInterest.exact as ExactFraction }));
  const ordering = tieGroups(indexed);
  const leadingIds = new Set(indexed.filter((c) => compareExact(c.exact, HALF) > 0).map((c) => c.id));
  const relatedIds = new Set<string>();
  const linked = (id: string): string[] => [
    ...options.groups.filter((g) => g.careerIds.includes(id)).flatMap((g) => g.careerIds),
    ...options.pairs.filter(([a, b]) => a === id || b === id).flatMap(([a, b]) => [a, b]),
  ];
  for (const id of leadingIds) for (const other of linked(id)) if (!leadingIds.has(other)) relatedIds.add(other);

  const careers: CareerCalculation[] = partial.map(({ career, status, components }) => {
    const exact = components.mainInterest.exact;
    let placement: CareerPlacement;
    if (exact === null) placement = 'insufficient_evidence';
    else if (leadingIds.has(career.id)) placement = 'leading';
    else if (relatedIds.has(career.id)) placement = 'related_to_leading';
    else placement = 'other';
    const group = exact === null ? undefined : ordering.find((g) => g.careerIds.includes(career.id));
    const higher = exact === null ? 0 : indexed.filter((c) => compareExact(c.exact, exact) > 0).length;
    return {
      careerId: career.id,
      name: career.name,
      status,
      placement,
      ...components,
      orderPosition: exact === null ? null : higher + 1,
      tiedWith: group === undefined ? [] : group.careerIds.filter((id) => id !== career.id),
      ...evidencePoints([components.mainInterest, components.relatedInterest, components.mainThinking, components.relatedThinking, components.workStyle]),
    };
  });

  const byId = new Map(careers.map((c) => [c.careerId, c]));
  const pairOf = (a: string, b: string, groupId: string | undefined): PairCalculation => {
    const first = byId.get(a)!;
    const second = byId.get(b)!;
    return {
      firstCareerId: a,
      secondCareerId: b,
      groupId,
      mainInterest: mainRelation(first.mainInterest, second.mainInterest),
      components: (['mainInterest', 'relatedInterest', 'mainThinking', 'relatedThinking', 'workStyle'] as const).map((key) => ({
        kind: first[key].kind,
        first: first[key].index,
        second: second[key].index,
      })),
    };
  };
  const pairs: PairCalculation[] = [];
  for (const group of options.groups) {
    for (let i = 0; i < group.careerIds.length; i += 1) {
      for (let j = i + 1; j < group.careerIds.length; j += 1) pairs.push(pairOf(group.careerIds[i]!, group.careerIds[j]!, group.groupId));
    }
  }
  for (const [a, b] of options.pairs) pairs.push(pairOf(a, b, undefined));

  return frozen<CareerCalculationResult>({
    rulesVersion: CALCULATION_RULES_VERSION,
    experimental: true,
    sessionId: evidence.provenance.sessionId,
    evidenceRulesVersion: evidence.provenance.rulesVersion,
    configSchemaVersion: config.schemaVersion,
    scale: INDEX_SCALE,
    domains,
    constructs,
    facets,
    careers,
    comparison: {
      ordering,
      leading: ordering.filter((g) => compareExact(g.exact, HALF) > 0),
      relatedToLeading: config.careers.map((c) => c.id).filter((id) => relatedIds.has(id) && byId.get(id)!.placement === 'related_to_leading'),
      other: ordering
        .map((g) => ({ ...g, careerIds: g.careerIds.filter((id) => byId.get(id)!.placement === 'other') }))
        .filter((g) => g.careerIds.length > 0),
      insufficientEvidence: careers.filter((c) => c.placement === 'insufficient_evidence').map((c) => c.careerId),
      pairs,
    },
    method: [...CALCULATION_METHOD],
  });
}
