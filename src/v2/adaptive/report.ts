/**
 * DevTrack V2 adaptive engine — report (R2.1 D4–D7, E5, E6; PROVISIONAL).
 *
 * Builds a structured report from a session snapshot and renders it as text.
 * - All 16 careers and all 15 domains are always listed (D7).
 * - Careers are grouped by band in the D6 order and listed alphabetically
 *   within a band; "Insufficient evidence" is a separate section (D7).
 * - No percentages, scores, probabilities or rankings (E6, F5). Uncertainty is
 *   shown as answer counts, the D5 label and D4 flags only (D10).
 * - Learning willingness is report-only and experience is descriptive: neither
 *   affects any band (ED-3).
 * Band headings are R2.1 drafts pending cognitive testing (decision #7).
 */
import { wrapText, DEFAULT_REPORT_WIDTH } from '../reporting/renderText.ts';
import { CAREER_GUIDE } from '../content/careerGuide.ts';
import type { AdaptiveEngine, ExhaustionEvent, SessionSnapshot, TraceEntry } from './engine.ts';
import type { CareerProfile } from './profiles.ts';
import { allowsDraftQuestions, isDraftLevel } from './policy.ts';
import {
  answeredCount,
  BAND_HEADINGS,
  BAND_NAMES,
  BAND_ORDER,
  bandCareers,
  EMPTY_COUNTS,
  lowDifferentiation,
  SENSITIVITY_TEXT,
  targetStatus,
  type CareerBand,
  type SensitivityLabel,
  type TargetCounts,
  type TargetStatus,
} from './scoring.ts';

import { assessResponseQuality, type ResponseQuality } from './responseQuality.ts';

export const ADAPTIVE_REPORT_VERSION = 'v2-adaptive-report-0.1-provisional';

export type Coverage = 'none' | 'single_answer' | 'multiple_answers' | 'unfamiliar' | 'skipped' | 'unavailable';

export interface TargetResult {
  readonly targetId: string;
  readonly name: string;
  readonly status: TargetStatus;
  readonly statusText: string;
  readonly answered: number;
  readonly notTriedYet: number;
  readonly skipped: number;
  readonly coverage: Coverage;
  readonly mixed: boolean;
}

/** 'both_sides': the student described both sides of the dimension as like them (a mixed preference, not a contradiction). */
export type WorkStyleRelation = 'matches' | 'opposite' | 'both_sides' | 'mixed_or_no_clear_lean' | 'no_evidence';

export interface WorkStyleNote {
  readonly facetId: string;
  readonly facetName: string;
  readonly careerPole: string;
  readonly relation: WorkStyleRelation;
}

export interface CareerEntry {
  readonly careerId: string;
  readonly name: string;
  readonly band: CareerBand;
  readonly coreEvidence: readonly TargetResult[];
  readonly supportingEvidence: readonly TargetResult[];
  readonly workStyle: readonly WorkStyleNote[];
  readonly thinking: readonly TargetResult[];
  readonly sharesEvidenceWith: readonly string[];
  readonly sensitivity: SensitivityLabel | undefined;
  readonly missingEvidence: readonly string[];
  readonly reasons: readonly string[];
  readonly suggestion: string;
  /** Provisional plain-language definition from content/careerGuide.ts (awaiting practitioner review, U-02). */
  readonly description: string;
  /** How this direction differs from close directions (careerGuide.ts). */
  readonly distinction: string;
  readonly notes: readonly string[];
  /** One small, safe exploration step (careerGuide.ts). */
  readonly tryThis: string;
  /**
   * True when a core area has fewer than 2 answers. The band (R2.1 D6, #25 PROPOSED) is unchanged;
   * the report presents such a result as an early sign / weak signal, never as strong evidence.
   */
  readonly fewAnswers: boolean;
}

export interface AdaptiveReport {
  readonly version: string;
  readonly policyId: string;
  /** From the release gate itself (not the policy name): true when draft questions were allowed. */
  readonly draftQuestionsAllowed: boolean;
  /** Questions shown that have NOT been reviewed by experts. */
  readonly draftQuestionsShown: number;
  readonly seed: string;
  readonly bankHash: string;
  readonly policyHash: string;
  readonly ended: 'completed' | 'stopped_early';
  readonly questionsPresented: number;
  readonly scoredPresented: number;
  readonly answered: number;
  readonly skipped: number;
  readonly notTriedYet: number;
  readonly careers: readonly CareerEntry[];
  readonly domains: readonly TargetResult[];
  readonly constructs: readonly TargetResult[];
  readonly facets: readonly TargetResult[];
  readonly learning: readonly { readonly text: string; readonly answer: string }[];
  readonly experience: readonly { readonly text: string; readonly answer: string }[];
  readonly flags: { readonly lowDifferentiation: boolean; readonly mixedDomains: readonly string[] };
  /**
   * Presentation only: when the R2.1 D4 low-differentiation flag is set (all 15 areas share one status),
   * which status they share. Bands are unchanged; the report explains that no preference was identified.
   */
  readonly uniformPattern: 'low' | 'high' | 'middle' | 'other' | null;
  /**
   * Response-quality check (src/v2/adaptive/responseQuality.ts, PROVISIONAL). Decides only whether the
   * report may present leading directions; it never changes a band.
   */
  readonly quality: ResponseQuality;
  readonly exhaustion: readonly ExhaustionEvent[];
  readonly exploreNext: readonly string[];
  readonly trace: readonly TraceEntry[];
}

const DOMAIN_STATUS_TEXT: Readonly<Record<TargetStatus, string>> = Object.freeze({
  high: 'higher interest',
  leaning_high: 'leaning towards interest',
  mixed: 'mixed answers',
  middle: 'in the middle',
  leaning_low: 'leaning towards less interest',
  low: 'lower current interest',
  unfamiliar: 'not tried yet',
  skipped: 'skipped',
  unavailable: 'we ran out of suitable questions for this area',
  none: 'not asked',
});

const CONSTRUCT_STATUS_TEXT: Readonly<Record<TargetStatus, string>> = Object.freeze({
  ...DOMAIN_STATUS_TEXT,
  high: 'sounds like you',
  leaning_high: 'leaning towards sounding like you',
  middle: 'somewhat like you',
  leaning_low: 'leaning towards not sounding like you',
  low: 'sounds less like you',
});

function coverageOf(c: TargetCounts): Coverage {
  const n = answeredCount(c);
  if (n >= 2) return 'multiple_answers';
  if (n === 1) return 'single_answer';
  if (c.U > 0) return 'unfamiliar';
  if (c.S > 0) return 'skipped';
  if (c.exhausted) return 'unavailable';
  return 'none';
}

function countText(r: TargetResult): string {
  const parts = [`${r.answered} answer${r.answered === 1 ? '' : 's'}`];
  if (r.notTriedYet > 0) parts.push(`${r.notTriedYet} not tried yet`);
  if (r.skipped > 0) parts.push(`${r.skipped} skipped`);
  return parts.join(', ');
}

/**
 * For work-style dimensions with mixed answers: 'both' when statements on BOTH sides were rated as
 * describing the student (above the middle), 'neither' when statements on both sides were rated below
 * the middle. Each work-style statement describes one side only, so liking both sides is a mixed
 * preference, not a contradiction (response-quality rules 0.2). Presentation only.
 */
function facetSides(engine: AdaptiveEngine, snapshot: SessionSnapshot): ReadonlyMap<string, 'both' | 'neither'> {
  const poles = new Map<string, { high: number[]; low: number[]; mid: number }>();
  for (const r of snapshot.log) {
    if (r.status !== 'answered' || !('category' in r)) continue;
    const item = engine.model.byId.get(r.itemId);
    if (item === undefined || item.kind !== 'rating' || item.channel !== 'facet' || item.targetId === null) continue;
    const entry = poles.get(item.targetId) ?? { high: [], low: [], mid: (item.labels.length + 1) / 2 };
    (item.keyedHigh ? entry.high : entry.low).push(r.category);
    poles.set(item.targetId, entry);
  }
  const out = new Map<string, 'both' | 'neither'>();
  for (const [facetId, { high, low, mid }] of poles) {
    if (high.length === 0 || low.length === 0) continue;
    if (high.some((c) => c > mid) && low.some((c) => c > mid)) out.set(facetId, 'both');
    else if (high.every((c) => c < mid) && low.every((c) => c < mid)) out.set(facetId, 'neither');
  }
  return out;
}

function facetLeanText(status: TargetStatus, lowPole: string, highPole: string, sides?: 'both' | 'neither'): string {
  if (status === 'mixed' && sides === 'both') return `both "${lowPole}" and "${highPole}" sound like you (a mixed preference, which is common; not a contradiction)`;
  if (status === 'mixed' && sides === 'neither') return `neither "${lowPole}" nor "${highPole}" clearly sounds like you`;
  switch (status) {
    case 'high':
      return `leans towards "${highPole}"`;
    case 'leaning_high':
      return `slightly towards "${highPole}"`;
    case 'low':
      return `leans towards "${lowPole}"`;
    case 'leaning_low':
      return `slightly towards "${lowPole}"`;
    case 'middle':
      return 'no clear lean';
    default:
      return DOMAIN_STATUS_TEXT[status];
  }
}

function facetDirection(status: TargetStatus): 'high' | 'low' | 'unclear' | 'none' {
  if (status === 'high' || status === 'leaning_high') return 'high';
  if (status === 'low' || status === 'leaning_low') return 'low';
  if (status === 'mixed' || status === 'middle') return 'unclear';
  return 'none';
}

const SUGGESTION: Readonly<Record<CareerBand, string>> = Object.freeze({
  stronger: 'Worth exploring further: try a beginner project or talk to someone who does this work.',
  promising: 'Worth exploring further; a few more experiences would tell you more.',
  possible_alternative: 'Your answers pointed different ways here; trying a small task could help you decide.',
  worth_exploring: "You were unsure or haven't tried this yet. A short taster activity could help.",
  less_reflected: 'Your current answers point elsewhere. Interests can change, so you can come back to this.',
  insufficient_evidence: 'There were not enough answers to say anything here. You could answer more questions about it later.',
});

/** Builds the structured report for a session (finished or stopped early). */
export function buildAdaptiveReport(engine: AdaptiveEngine, snapshot: SessionSnapshot, ended: 'completed' | 'stopped_early'): AdaptiveReport {
  const { model, profiles } = engine;
  const counts = (t: string): TargetCounts => snapshot.counts.get(t) ?? EMPTY_COUNTS;
  const domainName = new Map(model.config.domains.map((d) => [d.id, d.name] as const));
  const constructName = new Map(model.config.constructs.map((c) => [c.id, c.name] as const));
  const facetDef = new Map(model.config.facets.map((f) => [f.id, f] as const));

  const domainResult = (t: string): TargetResult => targetResult(t, domainName.get(t) ?? t, counts(t), DOMAIN_STATUS_TEXT[targetStatus(counts(t))]);
  const constructResult = (t: string): TargetResult => targetResult(t, constructName.get(t) ?? t, counts(t), CONSTRUCT_STATUS_TEXT[targetStatus(counts(t))]);
  const sides = facetSides(engine, snapshot);
  const facetResult = (t: string): TargetResult => {
    const f = facetDef.get(t);
    return targetResult(t, f?.name ?? t, counts(t), f === undefined ? DOMAIN_STATUS_TEXT[targetStatus(counts(t))] : facetLeanText(targetStatus(counts(t)), f.lowPole, f.highPole, sides.get(t)));
  };

  const banded = bandCareers(profiles, counts, engine.policy.strongerMinPerCore);
  const careers: CareerEntry[] = banded.map(({ profile, band, sensitivity }) => {
    const coreEvidence = profile.coreDomains.map(domainResult);
    const workStyle = profile.facetTendencies.map((t): WorkStyleNote => {
      const f = facetDef.get(t.facetId);
      const dir = facetDirection(targetStatus(counts(t.facetId)));
      const relation: WorkStyleRelation = dir === 'none' ? 'no_evidence' : dir === 'unclear' ? (sides.get(t.facetId) === 'both' && targetStatus(counts(t.facetId)) === 'mixed' ? 'both_sides' : 'mixed_or_no_clear_lean') : dir === t.pole ? 'matches' : 'opposite';
      return { facetId: t.facetId, facetName: f?.name ?? t.facetId, careerPole: (t.pole === 'high' ? f?.highPole : f?.lowPole) ?? t.pole, relation };
    });
    const shares = profiles.filter((p) => p.id !== profile.id && p.coreDomains.some((d) => profile.coreDomains.includes(d))).map((p) => p.name).sort();
    const missing = profile.coreDomains.filter((d) => answeredCount(counts(d)) === 0).map((d) => domainName.get(d) ?? d);
    const guide = CAREER_GUIDE.find((g) => g.careerId === profile.id);
    return Object.freeze({
      careerId: profile.id,
      name: profile.name,
      band,
      coreEvidence,
      supportingEvidence: profile.supportingDomains.map(domainResult),
      workStyle,
      thinking: profile.relevantConstructs.map(constructResult),
      sharesEvidenceWith: shares,
      sensitivity,
      missingEvidence: missing,
      reasons: careerReasons(profile, band, coreEvidence),
      suggestion: SUGGESTION[band],
      description: guide?.description ?? '',
      distinction: guide?.distinction ?? '',
      notes: guide?.notes ?? [],
      tryThis: guide?.tryThis ?? '',
      fewAnswers: coreEvidence.some((e) => e.answered < 2),
    });
  });
  careers.sort((a, b) => BAND_ORDER.indexOf(a.band) - BAND_ORDER.indexOf(b.band) || a.name.localeCompare(b.name));

  const domains = model.domainIds.map(domainResult);
  const all = [...snapshot.counts.values()];
  const learningById = new Map(model.learningItems.map((i) => [i.id, i] as const));
  const experienceById = new Map(model.experienceItems.map((i) => [i.id, i] as const));
  const quality = assessResponseQuality(engine, snapshot, careers);
  const opposite = new Set(quality.measures.conflictingTopics);
  const exploreNext = [
    ...domains.filter((d) => d.status === 'unfamiliar').map((d) => `${d.name}: you have not tried this yet, so a short taster could tell you more.`),
    ...domains.filter((d) => d.coverage === 'single_answer' && (d.status === 'low' || d.status === 'middle')).map((d) => `${d.name}: based on one answer - worth a second look if you're curious.`),
    ...domains.filter((d) => d.status === 'mixed').map((d) => (opposite.has(d.targetId)
      ? `${d.name}: your answers pointed in opposite directions, so it is unclear how you feel about this area.`
      : `${d.name}: you rated some activities here much higher than others (mixed interest); trying one of each kind could show which parts you enjoy.`)),
  ];
  return Object.freeze({
    version: ADAPTIVE_REPORT_VERSION,
    policyId: engine.policy.policyId,
    draftQuestionsAllowed: allowsDraftQuestions(engine.policy),
    draftQuestionsShown: snapshot.trace.filter((t) => isDraftLevel(model.byId.get(t.itemId)?.bankLifecycle ?? 'draft')).length,
    seed: engine.seed,
    bankHash: model.bankHash,
    policyHash: engine.policyHash,
    ended,
    questionsPresented: snapshot.presentedCount,
    scoredPresented: snapshot.scoredPresented,
    answered: all.reduce((n, c) => n + answeredCount(c), 0),
    skipped: all.reduce((n, c) => n + c.S, 0),
    notTriedYet: all.reduce((n, c) => n + c.U, 0),
    careers: Object.freeze(careers),
    domains: Object.freeze(domains),
    constructs: Object.freeze(model.constructIds.map(constructResult)),
    facets: Object.freeze(model.facetIds.map(facetResult)),
    learning: Object.freeze(snapshot.learning.map((l) => {
      const item = learningById.get(l.itemId);
      return { text: item?.text ?? l.itemId, answer: l.category === null ? 'skipped' : item?.labels[l.category - 1] ?? String(l.category) };
    })),
    experience: Object.freeze(snapshot.experience.map((e) => {
      const item = experienceById.get(e.itemId);
      const i = e.optionId === null ? -1 : item?.optionIds.indexOf(e.optionId) ?? -1;
      return { text: item?.text ?? e.itemId, answer: i < 0 ? 'skipped' : item?.labels[i] ?? String(e.optionId) };
    })),
    flags: Object.freeze({ lowDifferentiation: lowDifferentiation(model.domainIds, counts), mixedDomains: domains.filter((d) => d.mixed).map((d) => d.name) }),
    uniformPattern: uniformPatternOf(lowDifferentiation(model.domainIds, counts), domains[0]?.status),
    quality,
    exhaustion: snapshot.events,
    exploreNext: Object.freeze(exploreNext),
    trace: snapshot.trace,
  });
}

function targetResult(targetId: string, name: string, c: TargetCounts, statusText: string): TargetResult {
  const status = targetStatus(c);
  return Object.freeze({ targetId, name, status, statusText, answered: answeredCount(c), notTriedYet: c.U, skipped: c.S, coverage: coverageOf(c), mixed: status === 'mixed' });
}

function careerReasons(profile: CareerProfile, band: CareerBand, core: readonly TargetResult[]): string[] {
  const lines = core.map((r) => `Core area "${r.name}": ${r.statusText} (${countText(r)}).`);
  if (profile.conjunctive) lines.push(`This direction needs interest in all of its ${core.length} core areas, so it can never be placed above either of them on its own.`);
  if (band === 'insufficient_evidence') lines.push('At least one core area has no answers yet.');
  return lines;
}

// ---------------------------------------------------------------------------
// Text rendering
// ---------------------------------------------------------------------------

export const LIMITATIONS_PARAGRAPH =
  'This is an exploratory tool, not a test. It has not been validated with students, it is based on a short set of questions, and interests change over time. Results describe your current answers only. They do not measure ability and do not say which career you will succeed in.';

export const PROVISIONAL_NOTICE =
  'PROVISIONAL PROTOTYPE: the questions are draft sample content that has not been reviewed by experts or tested with students, and the result rules (R2.1 proposals) have not been approved.';

const RELATION_TEXT: Readonly<Record<WorkStyleRelation, string>> = Object.freeze({
  matches: 'matches your answers',
  opposite: 'your answers lean the other way',
  both_sides: 'you described both sides as like you',
  mixed_or_no_clear_lean: 'no clear lean in your answers',
  no_evidence: 'no answers yet',
});

/** Why a question was asked, in plain words (D2 "why was I asked this?"). */
export function traceReason(entry: TraceEntry, names: ReadonlyMap<string, string>): string {
  const t = entry.targetId === null ? '' : names.get(entry.targetId) ?? entry.targetId;
  switch (entry.priorityClass) {
    case 'foundation':
    case 'deferred_screening':
    case 'deferred_construct':
      return `Everyone is asked about "${t}" once.`;
    case 'coverage_retry':
    case 'construct_facet_retry':
      return `You skipped a question about "${t}", so a different one was offered once.`;
    case 'discovery_priority':
    case 'discovery_overflow':
    case 'remaining_discovery':
      return `A second look at "${t}", which you had not tried or answered only once.`;
    case 'depth':
    case 'core_depth':
      return `You showed interest in "${t}"; a second question checks it.`;
    case 'tie_break':
      return `Your answers about "${t}" were evenly split; one more question helps.`;
    case 'contrast_domain':
    case 'contrast_facet':
      return `Helps tell apart ${entry.pairId === undefined ? 'two directions your answers point to' : names.get(`pair:${entry.pairId}`) ?? 'two directions your answers point to'}, using "${t}".`;
    case 'facet_second':
      return `A second question about your work style ("${t}") for directions your answers point to.`;
    case 'report_only':
      return 'Asked at the end for your report only; it does not affect any result.';
    default:
      return '';
  }
}

/**
 * How the presented questions divide up, from the per-target counts of the report.
 * Every scored question adds exactly one H/M/L/S/U count to one target, so these sums reconcile with
 * scoredPresented. Only interest-area (domain) questions feed career groups (scoring.careerBand).
 */
export interface QuestionMix {
  readonly total: number;
  /** Interest-area questions: the only input to career groups. */
  readonly interest: number;
  readonly interestAnswered: number;
  readonly interestSkipped: number;
  readonly interestNotTried: number;
  /** Thinking-style and work-style questions: descriptive notes only. */
  readonly style: number;
  readonly styleAnswered: number;
  readonly styleSkipped: number;
  /** Learning and experience questions: information only. */
  readonly infoOnly: number;
}

export function questionMix(report: AdaptiveReport): QuestionMix {
  const sum = (list: readonly TargetResult[], pick: (t: TargetResult) => number): number => list.reduce((n, t) => n + pick(t), 0);
  const styles = [...report.constructs, ...report.facets];
  const interestAnswered = sum(report.domains, (t) => t.answered);
  const interestSkipped = sum(report.domains, (t) => t.skipped);
  const interestNotTried = sum(report.domains, (t) => t.notTriedYet);
  const styleAnswered = sum(styles, (t) => t.answered);
  const styleSkipped = sum(styles, (t) => t.skipped + t.notTriedYet);
  return Object.freeze({
    total: report.questionsPresented,
    interest: interestAnswered + interestSkipped + interestNotTried,
    interestAnswered,
    interestSkipped,
    interestNotTried,
    style: styleAnswered + styleSkipped,
    styleAnswered,
    styleSkipped,
    infoOnly: report.questionsPresented - report.scoredPresented,
  });
}

/**
 * Plain-English restatement of when each band is given (R2.1 D6 as implemented in scoring.careerBand;
 * decision #25 PROPOSED). Tests check every statement against the rule on many sessions.
 */
export const BAND_MEANING: Readonly<Record<CareerBand, string>> = Object.freeze({
  stronger: 'Every core area of this direction got higher-interest answers - at least 2 in each - and no lower-interest ones.',
  promising: 'Your answers lean towards interest in every core area, but a core area has only one higher-interest answer, or its higher and middle answers are tied.',
  possible_alternative: 'In at least one core area your answers pointed both ways (some higher, some lower interest). No core area was lower overall.',
  worth_exploring: 'In at least one core area your answers were in the middle, or you have not tried it yet. No core area showed lower interest.',
  less_reflected: 'At least one core area got lower-interest answers and no higher-interest ones.',
  insufficient_evidence: 'At least one core area has no answers yet (not asked, skipped, or no suitable question was left), and no core area showed lower interest.',
});

const EARLY_SIGN_HEADING = 'EARLY SIGNS - based on a single answer in a core area (not strong evidence)';
const EARLY_SIGN_MEANING = 'Your answers lean towards interest here, but at least one core area has only one answer, so this is not a leading direction yet.';
const SINGLE_ANSWER_EARLY_SIGN = 'A core area of this career has only one answer, so this is an early sign, not strong evidence. Answering more questions about it would tell you more.';
const SINGLE_ANSWER_WEAK = 'This is based on only one answer, so it is a weak signal. It does not mean this career is wrong for you.';

/** less_reflected careers whose lower-interest core areas each rest on a single answer (shown as weak signals). */
function weakLowerAreas(c: CareerEntry): readonly TargetResult[] {
  if (c.band !== 'less_reflected') return [];
  const lower = c.coreEvidence.filter((e) => e.status === 'low' || e.status === 'leaning_low');
  return lower.length > 0 && lower.every((e) => e.answered <= 1) ? lower : [];
}

export interface RenderReportOptions {
  readonly width?: number;
  readonly includeTrace?: boolean;
  readonly names?: ReadonlyMap<string, string>;
  /** Bold headings with ANSI codes (interactive terminals only). Plain text otherwise. */
  readonly color?: boolean;
}

/**
 * The student-facing report. Order: title and disclaimer; overall summary; results at a glance;
 * leading directions with why each appeared; other career groups; answers by interest area; areas worth
 * exploring next; thinking style; work style; learning and experience; limitations and next steps.
 * Presentation only: every group, status and count comes from buildAdaptiveReport().
 */
export function renderAdaptiveReport(report: AdaptiveReport, options: RenderReportOptions = {}): string {
  const width = options.width ?? DEFAULT_REPORT_WIDTH;
  const bold = (text: string): string => (options.color === true ? `\u001b[1m${text}\u001b[0m` : text);
  const out: string[] = [];
  const say = (text = '', indent = '', hang = ''): void => {
    if (text === '') out.push('');
    else out.push(...wrapText(text, width, indent, hang));
  };
  const heading = (title: string): void => {
    const lines = wrapText(title, width, '', '  ');
    out.push('', ...lines.map(bold), '-'.repeat(Math.min(Math.max(...lines.map((l) => l.length)), width)));
  };
  const field = (label: string, text: string): void => say(`${label}: ${text}`, '    ', '  ');
  const rule = '='.repeat(Math.min(width, 78));

  // Title and provisional disclaimer ------------------------------------------------------------
  say(rule);
  out.push(bold('DevTrack - your career exploration report'));
  say(rule);
  say(PROVISIONAL_NOTICE);
  if (report.draftQuestionsAllowed || report.draftQuestionsShown > 0) {
    say(`Development policy "${report.policyId}" is active: draft questions are allowed. Not for use with real students.`);
    say(`DEVELOPMENT DEMONSTRATION: ${report.draftQuestionsShown} of the ${report.questionsPresented} questions shown are DRAFT questions that have not been reviewed by experts.`);
  }

  // Overall summary ------------------------------------------------------------------------------
  const mix = questionMix(report);
  heading('OVERALL SUMMARY');
  say(report.ended === 'stopped_early'
    ? `You stopped early, after ${report.questionsPresented} question${report.questionsPresented === 1 ? '' : 's'}. Results below use only the answers you gave; anything not asked is shown as missing, never as a negative.`
    : report.questionsPresented === 0
      ? 'No questions were asked, so there is nothing to report about your interests yet.'
      : `You saw ${report.questionsPresented} questions.`);
  if (report.questionsPresented > 0) {
    say(`- ${mix.interest} about interest areas. Only these decide the career groups below. You answered ${mix.interestAnswered}, skipped ${mix.interestSkipped} and marked ${mix.interestNotTried} as "not tried yet".`, '  ', '  ');
    if (mix.style > 0) say(`- ${mix.style} about how you think and like to work (${mix.styleAnswered} answered, ${mix.styleSkipped} skipped). These add notes only; they never change a career group.`, '  ', '  ');
    if (mix.infoOnly > 0) say(`- ${mix.infoOnly} about learning and experience, for your information only.`, '  ', '  ');
  }
  say('Skips and "not tried yet" never count against you.');
  if (report.skipped >= 10) say('You skipped quite a few questions, so some results below are based on fewer answers. This is a limitation of the report, not a judgement of you.');
  if (report.uniformPattern !== null) {
    say();
    say(UNIFORM_OUTCOME[report.uniformPattern]);
  }
  const quality = report.quality;
  const showLeading = quality.mayShowLeadingDirections;
  const qualityHeadline = QUALITY_HEADLINE[quality.verdict];
  if (qualityHeadline !== null && !(quality.verdict === 'no_clear_preference' && report.uniformPattern !== null)) {
    say();
    say(qualityHeadline);
  }
  if (quality.findings.length > 0 && quality.verdict !== 'adequate') {
    say('What this is based on (it describes the answers, not you):', '  ');
    for (const f of quality.findings) say(`- ${f.text}`, '    ', '  ');
  }

  // Results at a glance ---------------------------------------------------------------------------
  const byBand = (band: CareerBand): CareerEntry[] => report.careers.filter((c) => c.band === band);
  const names = (list: readonly CareerEntry[]): string => (list.length === 0 ? 'none' : list.map((c) => c.name).join(', '));
  // When the response-quality check withholds leading directions, the stronger/promising groups are
  // still listed (every career is always shown) but under OTHER CAREER DIRECTIONS, not as a suggestion.
  const leadingAll = showLeading ? [...byBand('stronger'), ...byBand('promising')] : [];
  const withheld = showLeading ? [] : [...byBand('stronger'), ...byBand('promising')];
  const leading = leadingAll.filter((c) => !c.fewAnswers);
  const early = leadingAll.filter((c) => c.fewAnswers);
  const weak = report.careers.filter((c) => weakLowerAreas(c).length > 0);
  heading('YOUR RESULTS AT A GLANCE');
  say('Careers are listed alphabetically within each group, not ranked.');
  say(showLeading ? `Leading directions: ${quality.verdict === 'limited' && leading.length > 0 ? `${names(leading)} (tentative - see the overall summary)` : names(leading)}` : withheld.length === 0 ? 'Leading directions: none' : 'Leading directions: none suggested (see the overall summary for why)', '  ', '  ');
  if (withheld.length > 0) say(`Not suggested, because the answers cannot support a suggestion (shown for completeness): ${names(withheld)}`, '  ', '  ');
  if (early.length > 0) say(`Early signs, based on a single answer in a core area (not strong evidence): ${names(early)}`, '  ', '  ');
  say(`Alternative directions: ${names(byBand('possible_alternative'))}`, '  ', '  ');
  say(`Worth exploring: ${names(byBand('worth_exploring'))}`, '  ', '  ');
  say(`Less reflected in your current answers: ${names(byBand('less_reflected'))}`, '  ', '  ');
  if (weak.length > 0) say(`(of these, based on only one answer - a weak signal: ${names(weak)})`, '    ', '  ');
  say(`Not enough answers to say (not a negative result): ${names(byBand('insufficient_evidence'))}`, '  ', '  ');
  for (const group of showLeading ? sharedLeadingGroups(report.careers) : []) {
    say(`${group.join(', ')} are in the leading group together because they use the same answers. This version cannot separate them further: the comparison questions designed for this have not been written yet.`);
  }
  say('A "core area" is the interest area a career depends on. Each career below shows its core areas and your answers about them.');

  // One career entry ---------------------------------------------------------------------------------
  const entry = (c: CareerEntry): void => {
    say();
    out.push(`  ${bold(c.name)}`);
    if (c.description !== '') field('What this work involves', c.description);
    if (c.distinction !== '') field('How it differs', c.distinction);
    for (const note of c.notes) say(note, '    ', '  ');
    say('Why it is here:', '    ');
    for (const r of c.reasons) say(`- ${r}`, '      ', '  ');
    const firm: string[] = [];
    if (c.sensitivity !== undefined) firm.push(SENSITIVITY_TEXT[c.sensitivity]);
    if (c.fewAnswers && (c.band === 'stronger' || c.band === 'promising' || c.band === 'possible_alternative')) firm.push(SINGLE_ANSWER_EARLY_SIGN);
    const lowerWeak = weakLowerAreas(c);
    if (lowerWeak.length > 0) {
      firm.push(c.coreEvidence.reduce((n, e) => n + e.answered, 0) <= 1
        ? SINGLE_ANSWER_WEAK
        : `The lower result for ${lowerWeak.map((e) => `"${e.name}"`).join(' and ')} is based on only one answer, so it is a weak signal. It does not mean this career is wrong for you.`);
    }
    if (c.band === 'insufficient_evidence') firm.push('Skipped or unanswered questions are not counted against you; there is simply nothing to go on yet.');
    if (firm.length > 0) field('How firm', firm.join(' '));
    if (c.missingEvidence.length > 0) field('No answers yet for', `${c.missingEvidence.join(', ')} (missing evidence, not a negative result).`);
    if (c.sharesEvidenceWith.length > 0) field('Shares answers with', `${c.sharesEvidenceWith.join(', ')} - the same answers decide these, so this version cannot tell them apart.`);
    const supp = c.supportingEvidence.filter((r) => r.answered + r.notTriedYet + r.skipped > 0);
    if (supp.length > 0) field('Related areas (for context; they do not decide the group)', `${supp.map((r) => `${r.name} (${r.statusText}, ${countText(r)})`).join('; ')}.`);
    const styled = c.workStyle.filter((w) => w.relation !== 'no_evidence');
    if (styled.length > 0) field('Work style often found in this work (note only)', `${styled.map((w) => `"${w.careerPole}" (${RELATION_TEXT[w.relation]})`).join('; ')}.`);
    const thinking = c.thinking.filter((t) => t.answered > 0);
    if (thinking.length > 0) field('Thinking style (note only)', `${thinking.map((t) => `${t.name} - ${t.statusText}`).join('; ')}.`);
    if (c.tryThis !== '' && (c.band === 'stronger' || c.band === 'promising' || c.band === 'possible_alternative' || c.band === 'worth_exploring')) field('Try this', c.tryThis);
  };
  const group = (title: string, meaning: string, next: string, list: readonly CareerEntry[]): void => {
    if (list.length === 0) return;
    say();
    // Long titles break after the dash, so no continuation line starts with "-" (it would look like a bullet).
    const cut = title.indexOf(' - ');
    if (title.length <= width || cut < 0) out.push(bold(title));
    else {
      out.push(bold(`${title.slice(0, cut)} -`));
      out.push(...wrapText(title.slice(cut + 3), width, '  ', '  ').map(bold));
    }
    say(`What this group means: ${meaning}`, '  ', '  ');
    say(`Next step: ${next}`, '  ', '  ');
    for (const c of list) entry(c);
  };
  const bandTitle = (band: CareerBand): string => {
    const sub = band === 'less_reflected' && report.uniformPattern === 'low'
      ? UNIFORM_LOW_HEADING
      : BAND_HEADINGS[band];
    return `${BAND_NAMES[band].toUpperCase()} - ${sub}`;
  };

  // Leading directions -------------------------------------------------------------------------------
  heading('YOUR LEADING DIRECTIONS');
  if (!showLeading) say('No direction is suggested from these answers. The overall summary explains why. Every direction is still listed below.');
  else if (leading.length === 0) say('No direction is leading yet. The groups below show where your answers do and do not point so far.');
  else if (quality.verdict === 'limited') say('These directions are where your current answers point, but treat them as tentative for the reasons in the overall summary. Each one shows why it appeared.');
  else say('These directions are where your current answers point. Each one shows why it appeared.');
  if (showLeading) for (const band of ['stronger', 'promising'] as const) group(bandTitle(band), BAND_MEANING[band], SUGGESTION[band], byBand(band).filter((c) => !c.fewAnswers));

  // Other career groups --------------------------------------------------------------------------------
  heading('OTHER CAREER DIRECTIONS');
  say('All 16 directions are shown somewhere in this report. Work-style and thinking-style lines are notes only; they never change a group.');
  if (early.length > 0) group(EARLY_SIGN_HEADING, EARLY_SIGN_MEANING, SUGGESTION.promising, early);
  if (withheld.length > 0) group(WITHHELD_HEADING, WITHHELD_MEANING, WITHHELD_NEXT, withheld);
  for (const band of ['possible_alternative', 'worth_exploring', 'less_reflected', 'insufficient_evidence'] as const) {
    group(bandTitle(band), BAND_MEANING[band], band === 'less_reflected' && report.uniformPattern === 'low' ? UNIFORM_LOW_SUGGESTION : SUGGESTION[band], byBand(band));
  }

  // Evidence coverage ------------------------------------------------------------------------------------
  heading('YOUR ANSWERS BY INTEREST AREA (all 15 areas)');
  say('"Based on one answer" means a single question decided this; treat it as a first impression.');
  const oppositeAreas = new Set(quality.measures.conflictingTopics);
  const mixedNote = (d: TargetResult): string => (!d.mixed ? '' : oppositeAreas.has(d.targetId)
    ? ' - your answers about this area pointed in opposite directions'
    : ' - you rated some activities here much higher than others (mixed interest, not a contradiction)');
  for (const d of report.domains) say(`${d.name}: ${d.statusText} (${countText(d)})${d.coverage === 'single_answer' ? ' - based on one answer' : ''}${mixedNote(d)}.`, '  ', '  ');

  if (report.exploreNext.length > 0) {
    heading('AREAS WORTH EXPLORING NEXT');
    for (const line of report.exploreNext) say(`- ${line}`, '  ', '  ');
  }

  heading('THINKING STYLE (notes only; never used for career groups)');
  for (const t of report.constructs) say(`${t.name}: ${t.statusText} (${countText(t)}).`, '  ', '  ');

  heading('WORK STYLE (notes only; never used for career groups)');
  say('Note: each work-style question describes one side only (for example "I like visible work"). A low rating is read here as a lean to the other side, which those questions were not written to measure, so treat work-style notes with extra caution.', '  ', '  ');
  for (const t of report.facets) say(`${t.name}: ${t.statusText} (${countText(t)}).`, '  ', '  ');

  if (report.learning.length > 0) {
    heading('LEARNING (for your information only; not used for any career result)');
    for (const l of report.learning) say(`"${l.text}" - ${l.answer}.`, '  ', '  ');
  }
  if (report.experience.length > 0) {
    heading('WHAT YOU HAVE TRIED');
    say('This describes experience only, not ability; not used for any career result.', '  ', '  ');
    for (const e of report.experience) say(`"${e.text}" - ${e.answer}.`, '  ', '  ');
  }

  // Limitations and next steps ------------------------------------------------------------------------
  heading('LIMITATIONS AND NEXT STEPS');
  say(LIMITATIONS_PARAGRAPH, '  ', '');
  const exhausted = report.exhaustion.filter((e) => e.code === 'POOL_EXHAUSTED');
  if (exhausted.length > 0) say(`We ran out of suitable questions for: ${[...new Set(exhausted.map((e) => options.names?.get(e.targetId) ?? e.targetId))].join(', ')}. This is different from a skip.`, '  ', '  ');
  say();
  say('Next steps:', '  ');
  for (const step of NEXT_STEPS) say(`- ${step}`, '  ', '  ');

  if (options.includeTrace === true) {
    heading('WHY EACH QUESTION WAS ASKED');
    const nameMap = options.names ?? new Map<string, string>();
    for (const t of report.trace) say(`${t.position + 1}. ${t.stage === 'report_only' ? 'Last few questions' : `Stage ${t.stage}`}: ${traceReason(t, nameMap)}`, '  ', '    ');
  }
  say();
  say(`Session reference (no personal data): policy ${report.policyId} ${report.policyHash}, bank ${report.bankHash}, seed "${report.seed}", report ${report.version}.`);
  return `${out.join('\n')}\n`;
}

const NEXT_STEPS: readonly string[] = Object.freeze([
  'Pick one or two directions above and try their "Try this" activity.',
  'Talk about your results with a teacher, a careers adviser or someone who does this work.',
  'Interests change with experience. Taking this again later may give different results, and that is normal.',
]);

/** Which shared status a uniform (D4 low-differentiation) session has. */
function uniformPatternOf(flag: boolean, status: TargetStatus | undefined): AdaptiveReport['uniformPattern'] {
  if (!flag || status === undefined) return null;
  if (status === 'low' || status === 'leaning_low') return 'low';
  if (status === 'high' || status === 'leaning_high') return 'high';
  if (status === 'middle') return 'middle';
  return 'other';
}

const UNIFORM_OUTCOME: Readonly<Record<NonNullable<AdaptiveReport['uniformPattern']>, string>> = Object.freeze({
  low: 'OVERALL: NO CLEAR PREFERENCE YET. You gave every one of the 15 interest areas the same lower rating, so no area stands out from the others and this report cannot point you towards particular careers. This does not mean any career is unsuitable for you, and it says nothing about your ability. Interests often become clearer after trying a few small activities.',
  high: 'OVERALL: NO CLEAR PREFERENCE YET. You gave every one of the 15 interest areas the same high rating, so this report cannot tell which of them you prefer most and suggests no direction. Every direction is still listed below, but none stands out.',
  middle: 'OVERALL: NO CLEAR PREFERENCE YET. You gave every one of the 15 interest areas the same middle rating, so no area stands out and this report cannot point you towards particular careers.',
  other: 'OVERALL: NO CLEAR PREFERENCE YET. Your answers about all 15 interest areas followed the same pattern, so no area stands out and this report cannot point you towards particular careers.',
});
/** Overall-summary headline per response-quality verdict (null: no extra headline). */
const QUALITY_HEADLINE: Readonly<Record<ResponseQuality['verdict'], string | null>> = Object.freeze({
  adequate: null,
  limited: 'HOW FIRM THESE RESULTS ARE: TENTATIVE. Directions are still suggested, but the reasons below make them less certain than usual.',
  no_clear_preference: 'OVERALL: NO CLEAR PREFERENCE YET. Your answers were the same for almost every question, so this report cannot tell which topics you prefer and suggests no direction.',
  inconclusive_insufficient: 'OVERALL: NOT ENOUGH ANSWERS TO SUGGEST A DIRECTION. This is not a negative result and says nothing about your ability. You can take the questions again whenever you like.',
  inconclusive_contradictory: 'OVERALL: THESE ANSWERS CANNOT SUPPORT A SUGGESTION. Many answers about the same topics pointed in opposite directions, so the report suggests no direction. This is not a judgement of you; taking the questions again, slowly, may give a clearer picture.',
  inconclusive_inconsistent: 'OVERALL: THESE ANSWERS CANNOT SUPPORT A SUGGESTION. Answers about the same topics did not agree with each other more often than unconnected answers would, and some pointed in opposite directions, so the report suggests no direction. This is not a judgement of you; taking the questions again, slowly, may give a clearer picture.',
});
const WITHHELD_HEADING = 'NOT SUGGESTED - these groups come from answers that cannot support a suggestion';
const WITHHELD_MEANING = 'Your answers placed these directions in a higher group, but the overall summary explains why that is not reliable enough to suggest them.';
const WITHHELD_NEXT = 'If one of these interests you, try its "Try this" activity or take the questions again later.';
const UNIFORM_LOW_HEADING = 'Lower current interest, the same as every other area - this is not a comparison between careers';
const UNIFORM_LOW_SUGGESTION = 'Every area received the same lower rating, so your answers do not point elsewhere either. This is not a judgement of you or of this career; trying a small activity could show what you enjoy.';

/**
 * Groups of leading careers (stronger or promising) that share a core area, so
 * their bands come from the same answers. Maximal groups only, names sorted.
 */
export function sharedLeadingGroups(careers: readonly CareerEntry[]): readonly (readonly string[])[] {
  const leading = careers.filter((c) => c.band === 'stronger' || c.band === 'promising');
  const leadingNames = new Set(leading.map((c) => c.name));
  const groups = leading
    .map((c) => [c.name, ...c.sharesEvidenceWith.filter((n) => leadingNames.has(n))].sort())
    .filter((g) => g.length > 1);
  const unique = [...new Map(groups.map((g) => [g.join('|'), g])).values()];
  return unique.filter((g) => !unique.some((o) => o.length > g.length && g.every((n) => o.includes(n))));
}

/** Display names for every target (domains, constructs, facets). */
export function targetNames(engine: AdaptiveEngine): ReadonlyMap<string, string> {
  const c = engine.model.config;
  const career = new Map(engine.profiles.map((p) => [p.id, p.name] as const));
  const pairs = engine.pairs.map((p) => [`pair:${p.id}`, `${career.get(p.careers[0]) ?? p.careers[0]} and ${career.get(p.careers[1]) ?? p.careers[1]}`] as const);
  return new Map([...c.domains.map((d) => [d.id, d.name] as const), ...c.constructs.map((x) => [x.id, x.name] as const), ...c.facets.map((f) => [f.id, f.name] as const), ...pairs]);
}
