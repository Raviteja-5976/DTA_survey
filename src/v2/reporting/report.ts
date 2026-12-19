/**
 * DevTrack V2 — results report builder (Task 8).
 *
 * Turns the evidence profile and the career exploration into plain-language
 * report sections. All wording lives here so it can be reviewed in one place
 * (U-09). In the default descriptive mode nothing is computed beyond counting
 * statements: no scores, percentages, rankings or confidence values. When an
 * experimental calculation result is passed in, its values are added with
 * their formulas, coverage and limitations (experimental_calculation mode).
 */
import { formatIndex } from '../calculation/careerCalculations.ts';
import { copyData, describeValue } from '../config/validationPrimitives.ts';
import type { CareerGuideEntry } from '../content/careerGuide.ts';
import type { CareerCalculation, CareerCalculationResult, CareerComponent, ComponentKind, TargetCalculation, TieGroup } from '../contract/calculationTypes.ts';
import type { EvidenceProfile, FacetEvidence, TargetEvidence } from '../contract/evidenceTypes.ts';
import type { CareerExploration, CareerExplorationResult, DistinguishingEvidence, EvidenceNote, FacetLink, InterestConnection, PairComparison } from '../contract/explorationTypes.ts';
import {
  REPORT_RULES_VERSION,
  type AreaResult,
  type AssessmentReport,
  type CalculatedComparison,
  type CareerOverview,
  type CareerSection,
  type PreferenceSummary,
  type RelatedSection,
  type ReportLine,
  type ReportStatus,
} from '../contract/reportTypes.ts';

export interface ReportGuide {
  readonly careers: readonly CareerGuideEntry[];
}

function frozen<T>(value: T): T {
  const copy = copyData(value);
  copy.freeze();
  return copy.value as T;
}

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

function answeredCount(e: TargetEvidence | FacetEvidence): number {
  return e.observations.length;
}

function noInfoDetail(e: TargetEvidence | FacetEvidence): string {
  switch (e.availability) {
    case 'not_measured': return 'Not asked about in this set of questions.';
    case 'skipped': return 'You skipped the question(s) about this.';
    default: return 'Not answered yet.';
  }
}

/** How many of a target's statements were answered, skipped or left unanswered. */
function coverageText(e: TargetEvidence | FacetEvidence): string {
  const total = e.ratingQuestionIds.length;
  if (total === 0) return 'Not asked in this set of questions.';
  const parts = [`${e.observations.length} of ${plural(total, 'statement')} answered`];
  if (e.skippedQuestionIds.length > 0) parts.push(`${e.skippedQuestionIds.length} skipped`);
  if (e.unansweredQuestionIds.length > 0) parts.push(`${e.unansweredQuestionIds.length} not answered`);
  return `${parts.join('; ')}.`;
}

/** Adds the coverage when some statements were not answered, so low coverage is never hidden. */
function withPartialCoverage(e: TargetEvidence | FacetEvidence, detail: string): string {
  return e.observations.length > 0 && e.observations.length < e.ratingQuestionIds.length ? `${detail} ${coverageText(e)}` : detail;
}

function targetDetail(e: TargetEvidence): string {
  const n = answeredCount(e);
  if (n === 1) return withPartialCoverage(e, 'Based on a single statement.');
  const parts = [`${e.counts.toward} toward`, `${e.counts.away} away`, `${e.counts.neutral} in the middle`].filter((p) => !p.startsWith('0 '));
  return withPartialCoverage(e, `Based on ${plural(n, 'statement')}: ${parts.join(', ')}.`);
}

function preferenceSummary(list: readonly TargetEvidence[]): PreferenceSummary {
  const line = (e: TargetEvidence, detail: string): ReportLine => ({ id: e.targetId, name: e.name, detail });
  return {
    leaningToward: list.filter((e) => e.lean === 'toward').map((e) => line(e, targetDetail(e))),
    leaningAway: list.filter((e) => e.lean === 'away').map((e) => line(e, targetDetail(e))),
    mixedOrMiddle: list.filter((e) => e.lean === 'mixed' || e.lean === 'neutral').map((e) => line(e, targetDetail(e))),
    noInformation: list.filter((e) => e.lean === 'no_evidence').map((e) => line(e, noInfoDetail(e))),
  };
}

function facetLine(f: FacetEvidence): ReportLine {
  const n = answeredCount(f);
  let detail: string;
  switch (f.lean) {
    case 'high_pole': detail = `You leaned toward "${f.highPole}" rather than "${f.lowPole}".`; break;
    case 'low_pole': detail = `You leaned toward "${f.lowPole}" rather than "${f.highPole}".`; break;
    case 'mixed': detail = `Your answers pointed both ways between "${f.lowPole}" and "${f.highPole}".`; break;
    case 'neutral': detail = `You placed yourself in the middle between "${f.lowPole}" and "${f.highPole}".`; break;
    default: detail = noInfoDetail(f);
  }
  if (n === 1) detail += ' Based on a single statement.';
  return { id: f.targetId, name: f.name, detail: withPartialCoverage(f, detail) };
}

const LEAN_TEXT: Readonly<Record<'domain' | 'construct', Readonly<Record<'toward' | 'away' | 'mixed' | 'neutral', string>>>> = Object.freeze({
  domain: { toward: 'You said you would enjoy this.', away: 'You said you would not much enjoy this.', mixed: 'Your answers pointed both ways.', neutral: 'You chose the middle of the scale.' },
  construct: { toward: 'Sounds like you.', away: 'Sounds less like you.', mixed: 'Your answers pointed both ways.', neutral: 'You chose the middle of the scale.' },
});

function areaResult(e: TargetEvidence | FacetEvidence, calc: TargetCalculation | undefined): AreaResult {
  let result: string;
  if (e.kind === 'facet') result = facetLine(e).detail;
  else if (e.lean === 'no_evidence') result = noInfoDetail(e);
  else result = LEAN_TEXT[e.kind === 'domain' ? 'domain' : 'construct'][e.lean];
  return {
    id: e.targetId,
    name: e.name,
    coverage: coverageText(e),
    result,
    ...(calc !== undefined && calc.index !== null ? { value: formatIndex(calc.index) } : {}),
    ...(calc !== undefined ? { calculation: calc.formula } : {}),
  };
}

function learningLine(e: TargetEvidence): ReportLine {
  const texts: Record<TargetEvidence['lean'], string> = {
    toward: 'Your answers suggest you like to keep going when learning gets hard.',
    away: 'Your answers suggest that sticking with hard new topics can feel difficult right now. That is common and can change; it does not affect any career suggestion.',
    mixed: 'Your answers about keeping going when learning gets hard pointed both ways.',
    neutral: 'You placed yourself in the middle about keeping going when learning gets hard.',
    no_evidence: noInfoDetail(e),
  };
  return { id: e.targetId, name: e.name, detail: `${texts[e.lean]} This is shown for your own reflection only and never changes which careers are suggested.` };
}

function experienceLines(evidence: EvidenceProfile): ReportLine[] {
  return evidence.experience.map((entry) => {
    let detail: string;
    if (entry.status === 'skipped') detail = 'Skipped.';
    else if (entry.status === 'unanswered') detail = 'Not answered.';
    else if (entry.level === 'not_tried_yet') detail = 'Not tried yet. That is completely normal, and it is never counted against you.';
    else detail = `${entry.optionLabel ?? entry.level}. Shown as a possible starting point only.`;
    return { id: entry.questionId, name: entry.subjectDomainName, detail };
  });
}

function poleText(link: FacetLink, level: 'L' | 'H'): string {
  return level === 'H' ? link.highPole : link.lowPole;
}

function noteText(note: EvidenceNote, kind: 'why' | 'differs' | 'missing', career: CareerExploration): string {
  if (note.channel === 'facet') {
    const link = career.work.find((w) => w.facetId === note.targetId)!;
    if (kind === 'missing') return `No answers about ${link.name.toLowerCase()}.`;
    const careerPole = poleText(link, note.careerLevel === 'H' ? 'H' : 'L');
    if (kind === 'why') return `You prefer "${careerPole}", which is typical of this work.`;
    const yourPole = link.lean === 'high_pole' ? link.highPole : link.lowPole;
    return `This work is usually "${careerPole}", while you leaned toward "${yourPole}".`;
  }
  const role = note.careerLevel === 'P' ? 'a main' : 'a related';
  const what = note.channel === 'domain' ? 'interest area' : 'thinking preference';
  if (kind === 'missing') return `No answers about ${note.name.toLowerCase()} (${role} ${what} here).`;
  if (note.channel === 'domain') {
    return kind === 'why'
      ? `You said you would enjoy ${note.name.toLowerCase()} (${role} ${what} here).`
      : `You said you would not much enjoy ${note.name.toLowerCase()} (${role} ${what} here).`;
  }
  return kind === 'why'
    ? `You described ${note.name.toLowerCase()} as like you (${role} ${what} here).`
    : `You described ${note.name.toLowerCase()} as not much like you (${role} ${what} here).`;
}

function careerSection(career: CareerExploration, guide: ReportGuide): CareerSection {
  const entry = guide.careers.find((g) => g.careerId === career.careerId);
  if (entry === undefined) throw new TypeError(`buildAssessmentReport: no guide entry for career ${describeValue(career.careerId)}.`);
  return {
    careerId: career.careerId,
    name: career.name,
    description: entry.description,
    distinction: entry.distinction,
    notes: [...entry.notes],
    whyItAppears: career.supporting.map((n) => noteText(n, 'why', career)),
    whatDiffers: career.contrasting.map((n) => noteText(n, 'differs', career)),
    notAskedOrAnswered: career.missing.map((n) => noteText(n, 'missing', career)),
    tryThis: entry.tryThis,
  };
}

function distinguishingText(d: DistinguishingEvidence, facets: ReadonlyMap<string, FacetEvidence>): string {
  if (d.channel === 'facet') {
    const facet = facets.get(d.targetId)!;
    return `your preference for "${d.lean === 'high_pole' ? facet.highPole : facet.lowPole}"`;
  }
  return d.name.toLowerCase();
}

function pairText(pair: PairComparison, names: ReadonlyMap<string, string>, facets: ReadonlyMap<string, FacetEvidence>): string {
  const a = names.get(pair.firstCareerId)!;
  const b = names.get(pair.secondCareerId)!;
  const reasons = (careerId: string): string => pair.distinguishing
    .filter((d) => d.favours === careerId)
    .map((d) => distinguishingText(d, facets))
    .join('; ');
  switch (pair.outcome) {
    case 'points_to_first': return `${a} or ${b}: your answers lean toward ${a} (${reasons(pair.firstCareerId)}).`;
    case 'points_to_second': return `${a} or ${b}: your answers lean toward ${b} (${reasons(pair.secondCareerId)}).`;
    case 'mixed': return `${a} or ${b}: some answers fit ${a} (${reasons(pair.firstCareerId)}) and some fit ${b} (${reasons(pair.secondCareerId)}).`;
    default: return `${a} or ${b}: none of your answers points to one more than the other.`;
  }
}

function relatedSections(exploration: CareerExplorationResult, evidence: EvidenceProfile, relevant: ReadonlySet<string>): RelatedSection[] {
  const names = new Map(exploration.careers.map((c) => [c.careerId, c.name]));
  const facets = new Map(evidence.careerFit.facets.map((f) => [f.targetId, f]));
  const sections: RelatedSection[] = [];
  for (const group of exploration.groups) {
    if (!group.careerIds.some((id) => relevant.has(id))) continue;
    sections.push({
      title: group.title,
      statement: `These directions are easy to confuse. ${group.reason} ${group.separatedByAnswers
        ? 'Your answers give some hints about how they differ for you.'
        : 'Your answers do not clearly separate them, so it makes sense to explore them together.'}`,
      details: group.pairs.map((p) => pairText(p, names, facets)),
    });
  }
  for (const pair of exploration.pairs) {
    if (!relevant.has(pair.firstCareerId) && !relevant.has(pair.secondCareerId)) continue;
    sections.push({
      title: `${names.get(pair.firstCareerId)} or ${names.get(pair.secondCareerId)}`,
      statement: 'These two directions are often confused.',
      details: [pairText(pair, names, facets)],
    });
  }
  return sections;
}

const CATEGORY_TEXT: Readonly<Record<InterestConnection, string>> = Object.freeze({
  connected: 'Connected to interests you showed',
  connected_with_mixed_signals: 'Some answers fit and some do not',
  not_connected: 'Your answers did not point toward its main interest area',
  insufficient_evidence: 'Not enough answers to say anything yet',
});

function shortNote(note: EvidenceNote, career: CareerExploration): string {
  if (note.channel === 'facet') {
    const link = career.work.find((w) => w.facetId === note.targetId)!;
    return `work that is usually "${poleText(link, note.careerLevel === 'H' ? 'H' : 'L')}"`;
  }
  const role = note.careerLevel === 'P' ? 'main' : 'related';
  return `${note.name.toLowerCase()} (${role} ${note.channel === 'domain' ? 'interest area' : 'thinking preference'})`;
}

function answeredOf<T extends { readonly lean: string }>(list: readonly T[]): string {
  return `${list.filter((l) => l.lean !== 'no_evidence').length} of ${list.length}`;
}

function careerExplanation(career: CareerExploration): string {
  const main = career.interests.filter((l) => l.tier === 'P');
  const names = main.map((l) => l.name.toLowerCase()).join(' and ');
  const areas = main.length === 1 ? 'main interest area' : 'main interest areas';
  switch (career.interestConnection) {
    case 'connected': return `Your answers about its ${areas} (${names}) leaned toward it.`;
    case 'connected_with_mixed_signals': return `Your answers about its ${areas} (${names}) pointed both ways.`;
    case 'not_connected': return `Your answers about its ${areas} (${names}) did not lean toward it. This says nothing about whether you could do this work.`;
    default: return `There are no answers about its ${areas} (${names}), so nothing can be said about it yet.`;
  }
}

const COMPONENT_LABEL: Readonly<Record<ComponentKind, string>> = Object.freeze({
  main_interest: 'Main interest',
  related_interest: 'Related interest',
  main_thinking: 'Main thinking preferences',
  related_thinking: 'Related thinking preferences',
  work_style: 'Work-style match',
});

function componentLine(c: CareerComponent): string {
  const value = c.index === null ? 'no result' : `${formatIndex(c.index)} out of 100`;
  const excluded = c.excluded.length > 0 ? ` Not used because this direction sits in the middle: ${c.excluded.join(', ')}.` : '';
  const formula = c.formula.charAt(0).toUpperCase() + c.formula.slice(1);
  return `${COMPONENT_LABEL[c.kind]}: ${value}. ${formula}${excluded}`;
}

const PLACEMENT_TEXT: Readonly<Record<CareerCalculation['placement'], string>> = Object.freeze({
  leading: 'Leading exploratory direction (main interest above 50)',
  related_to_leading: 'Closely related to a leading direction',
  other: 'Other possible direction',
  insufficient_evidence: 'Insufficient evidence (no main-interest result)',
});

function positionText(calc: CareerCalculation, withResult: number, names: ReadonlyMap<string, string>): string {
  if (calc.orderPosition === null) return `${PLACEMENT_TEXT[calc.placement]}.`;
  const tie = calc.tiedWith.length > 0 ? `, tied with ${calc.tiedWith.map((id) => names.get(id)).join(', ')}` : '';
  return `${PLACEMENT_TEXT[calc.placement]}. Order by main interest: ${calc.orderPosition} of ${withResult}${tie}.`;
}

function relatedNames(careerId: string, exploration: CareerExplorationResult, names: ReadonlyMap<string, string>): string[] {
  const ids = new Set<string>();
  for (const g of exploration.groups) if (g.careerIds.includes(careerId)) for (const id of g.careerIds) ids.add(id);
  for (const p of exploration.pairs) {
    if (p.firstCareerId === careerId) ids.add(p.secondCareerId);
    if (p.secondCareerId === careerId) ids.add(p.firstCareerId);
  }
  ids.delete(careerId);
  return exploration.careers.filter((c) => ids.has(c.careerId)).map((c) => names.get(c.careerId)!);
}

function careerOverview(career: CareerExploration, exploration: CareerExplorationResult, names: ReadonlyMap<string, string>, calculations: CareerCalculationResult | undefined): CareerOverview {
  const calc = calculations?.careers.find((c) => c.careerId === career.careerId);
  const withResult = calculations?.careers.filter((c) => c.orderPosition !== null).length ?? 0;
  const main = career.interests.filter((l) => l.tier === 'P');
  const related = career.interests.filter((l) => l.tier === 'S');
  const facetsWithEvidence = career.work.filter((w) => w.relation !== 'no_evidence').length;
  return {
    careerId: career.careerId,
    name: career.name,
    category: CATEGORY_TEXT[career.interestConnection],
    coverage: `Answered: main interest areas ${answeredOf(main)}; related interest areas ${answeredOf(related)}; thinking preferences ${answeredOf(career.thinking)}; work preferences ${facetsWithEvidence} of ${career.work.length}.`,
    fits: career.supporting.map((n) => shortNote(n, career)),
    differs: career.contrasting.map((n) => shortNote(n, career)),
    noInformation: career.missing.map((n) => shortNote(n, career)),
    explanation: careerExplanation(career),
    compareWith: relatedNames(career.careerId, exploration, names),
    ...(calc !== undefined
      ? {
          calculation: {
            position: positionText(calc, withResult, names),
            lines: [calc.mainInterest, calc.relatedInterest, calc.mainThinking, calc.relatedThinking, calc.workStyle].map(componentLine),
          },
        }
      : {}),
  };
}

function tieLine(group: TieGroup, names: ReadonlyMap<string, string>): string {
  const list = group.careerIds.map((id) => names.get(id)).join(', ');
  return `${formatIndex(group.index)} out of 100: ${list}${group.careerIds.length > 1 ? ' (tied)' : ''}`;
}

function calculatedComparison(calculations: CareerCalculationResult, names: ReadonlyMap<string, string>): CalculatedComparison {
  const c = calculations.comparison;
  const byId = new Map(calculations.careers.map((k) => [k.careerId, k]));
  const relevant = new Set(calculations.careers.filter((k) => k.placement === 'leading' || k.placement === 'related_to_leading').map((k) => k.careerId));
  const shown = (v: number | null) => (v === null ? 'no result' : formatIndex(v));
  const pairDifferences = c.pairs
    .filter((p) => relevant.has(p.firstCareerId) || relevant.has(p.secondCareerId))
    .map((p) => {
      const parts = p.components.map((d) => `${COMPONENT_LABEL[d.kind].toLowerCase()} ${shown(d.first)} vs ${shown(d.second)}${d.first !== null && d.first === d.second ? ' (equal)' : ''}`);
      const main = p.mainInterest === 'tied' ? ' The main-interest comparison cannot separate them.' : p.mainInterest === 'not_comparable' ? ' At least one has no main-interest result.' : '';
      return `${names.get(p.firstCareerId)} vs ${names.get(p.secondCareerId)}: ${parts.join('; ')}.${main}`;
    });
  return {
    leading: c.leading.map((g) => tieLine(g, names)),
    relatedAlternatives: c.relatedToLeading.map((id) => `${names.get(id)} (main interest ${shown(byId.get(id)!.mainInterest.index)})`),
    otherDirections: c.other.map((g) => tieLine(g, names)),
    insufficientEvidence: c.insufficientEvidence.map((id) => names.get(id)!),
    pairDifferences,
    note: c.leading.length === 0
      ? 'No direction has a main-interest result above 50, so none is called leading. This is common for beginners and is not a bad result.'
      : 'Directions are ordered by main interest only; equal values are shown as ties. Small differences are not meaningful, because no tested margin exists for deciding when two values really differ.',
  };
}

function statusOf(evidence: EvidenceProfile): ReportStatus {
  if (evidence.accounting.sessionState === 'completed') return 'complete';
  return evidence.accounting.sessionState === 'abandoned' ? 'abandoned' : 'incomplete';
}

const STATUS_TEXT: Readonly<Record<ReportStatus, string>> = Object.freeze({
  complete: 'You reached the end and every question was answered or skipped.',
  incomplete: 'You have not finished yet, so this uses only the answers given so far.',
  abandoned: 'You stopped before the end, so this uses only the answers you gave.',
});

const NOTICE: readonly string[] = Object.freeze([
  'EXPERIMENTAL PROTOTYPE: these results come from sample questions and career links that have not yet been reviewed by experts or tested with students.',
  'Treat everything below as ideas to explore, not as conclusions about you.',
]);

const CALCULATION_NOTICE = 'EXPERIMENTAL CALCULATION MODE: this report also shows values from 0 to 100 calculated from your answers. They describe your answers only. They are not chances of success, percentages of suitability or measures of ability, and they have not been tested for reliability.';

const CALCULATION_LIMITATIONS: readonly string[] = Object.freeze([
  'The 0 to 100 values are averages of your rescaled answers, not percentages, probabilities or scores of ability.',
  'Every statement counts equally and main and related areas are never weighted. Treating them equally is itself an untested assumption.',
  'Directions are ordered by main interest only. Small differences between values are not meaningful: no tested margin exists for deciding when two values really differ.',
  'A value from a single statement can only be 0, 25, 50, 75 or 100, so ties are common, especially in the short form.',
]);

/**
 * Builds the report. Evidence, exploration and (optional) calculations must
 * come from the same session; passing calculations switches the report to
 * experimental_calculation mode.
 */
export function buildAssessmentReport(
  evidence: EvidenceProfile,
  exploration: CareerExplorationResult,
  guide: ReportGuide,
  calculations?: CareerCalculationResult
): AssessmentReport {
  if (exploration.sessionId !== evidence.provenance.sessionId || exploration.evidenceRulesVersion !== evidence.provenance.rulesVersion) {
    throw new TypeError('buildAssessmentReport: the career exploration was not built from this evidence profile.');
  }
  if (calculations !== undefined && (
    calculations.sessionId !== evidence.provenance.sessionId ||
    calculations.evidenceRulesVersion !== evidence.provenance.rulesVersion ||
    calculations.configSchemaVersion !== evidence.provenance.configSchemaVersion
  )) {
    throw new TypeError('buildAssessmentReport: the calculations were not built from this evidence profile.');
  }
  const status = statusOf(evidence);
  const byId = new Map(exploration.careers.map((c) => [c.careerId, c]));
  const sectionsFor = (ids: readonly string[]) => ids.map((id) => careerSection(byId.get(id)!, guide));
  const connected = sectionsFor(exploration.byConnection.connected);
  const mixedSignals = sectionsFor(exploration.byConnection.connected_with_mixed_signals);
  const relevant = new Set([...exploration.byConnection.connected, ...exploration.byConnection.connected_with_mixed_signals]);

  const allEvidence = [...evidence.careerFit.domains, ...evidence.careerFit.constructs, ...evidence.careerFit.facets];
  const singleStatement = allEvidence.some((e) => e.observations.length === 1);
  const anyMissing = allEvidence.some((e) => e.lean === 'no_evidence');

  const missingInformation = allEvidence
    .filter((e) => e.availability !== 'answered')
    .map((e) => `${e.name}: ${noInfoDetail(e)}`);

  const limitations = [
    'These results describe what you said you would enjoy and prefer. They do not measure ability, predict success, or decide what you can or cannot do.',
    'The questions and the links between answers and directions are provisional. They have not been reviewed by experts, tried with students in a pilot, or checked for reliability and validity, so nothing here guarantees that a direction suits you.',
    calculations === undefined
      ? 'No scores, percentages or rankings are shown, because no tested scoring method exists yet. Directions are listed in a fixed order, not best first.'
      : 'No tested scoring method exists yet. The 0 to 100 values and the order by main interest are an experimental calculation you turned on; the other lists keep a fixed order, not best first.',
    'Learning willingness and experience are shown separately and never change which directions are suggested.',
    'Not having tried something yet is normal and is never counted against you. No programming knowledge, marks or qualifications are used.',
    'Some directions are hard to tell apart with these questions. Where your answers do not separate them, they are shown together.',
    ...(singleStatement ? ['Some areas were asked about with only one statement, so a single answer decided how they are described.'] : []),
    ...(anyMissing ? ['Areas without answers are listed as having no information. They are not treated as low interest.'] : []),
    'Every interest area and every direction is listed, including those with little or no information.',
    ...(calculations !== undefined ? CALCULATION_LIMITATIONS : []),
  ];
  const names = new Map(exploration.careers.map((c) => [c.careerId, c.name]));
  const calcFor = (list: readonly TargetCalculation[] | undefined, id: string) => list?.find((t) => t.targetId === id);

  const nextSteps = [
    ...[...connected, ...mixedSignals].map((s) => `${s.name}: ${s.tryThis}`),
    ...(relevant.size === 0
      ? ['Your answers did not point clearly toward any direction. That is common for beginners. Try one small activity from an area you rated in the middle, then take the questions again later.']
      : []),
    'Talk to someone who works in a direction that interests you and ask what a normal day looks like.',
    'Your interests can change as you try things. Treat these results as a starting point you can revisit.',
  ];

  return frozen<AssessmentReport>({
    rulesVersion: REPORT_RULES_VERSION,
    experimental: true,
    mode: calculations === undefined ? 'descriptive' : 'experimental_calculation',
    status,
    sessionState: evidence.accounting.sessionState,
    notice: calculations === undefined ? [...NOTICE] : [...NOTICE, CALCULATION_NOTICE],
    summary: {
      total: evidence.accounting.total,
      answered: evidence.accounting.answered,
      skipped: evidence.accounting.skipped,
      unanswered: evidence.accounting.unanswered,
      statusText: STATUS_TEXT[status],
    },
    interests: preferenceSummary(evidence.careerFit.domains),
    thinking: preferenceSummary(evidence.careerFit.constructs),
    work: evidence.careerFit.facets.map(facetLine),
    learning: evidence.learning.map((l) => learningLine(l.evidence)),
    experience: experienceLines(evidence),
    careers: {
      connected,
      mixedSignals,
      notConnected: exploration.byConnection.not_connected.map((id) => byId.get(id)!.name),
      insufficientEvidence: exploration.byConnection.insufficient_evidence.map((id) => byId.get(id)!.name),
    },
    related: relatedSections(exploration, evidence, relevant),
    areas: {
      interests: evidence.careerFit.domains.map((e) => areaResult(e, calcFor(calculations?.domains, e.targetId))),
      thinking: evidence.careerFit.constructs.map((e) => areaResult(e, calcFor(calculations?.constructs, e.targetId))),
      work: evidence.careerFit.facets.map((e) => areaResult(e, calcFor(calculations?.facets, e.targetId))),
    },
    allCareers: exploration.careers.map((c) => careerOverview(c, exploration, names, calculations)),
    ...(calculations !== undefined ? { comparison: calculatedComparison(calculations, names), method: [...calculations.method] } : {}),
    missingInformation,
    limitations,
    nextSteps,
    provenance: {
      sessionId: evidence.provenance.sessionId,
      formId: evidence.provenance.formId,
      formVersion: evidence.provenance.formVersion,
      bankSchemaVersion: evidence.provenance.bankSchemaVersion,
      configSchemaVersion: evidence.provenance.configSchemaVersion,
      evidenceRulesVersion: evidence.provenance.rulesVersion,
      explorationRulesVersion: exploration.rulesVersion,
      ...(calculations !== undefined ? { calculationRulesVersion: calculations.rulesVersion } : {}),
    },
  });
}
