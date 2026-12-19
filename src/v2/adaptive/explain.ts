/**
 * DevTrack V2 — technical explanation of one adaptive session (DEVELOPMENT ONLY).
 *
 * Renders, for a technical reviewer, how a completed or stopped session moved
 * through the pipeline: configuration → question-bank status → stage-by-stage
 * selection → responses → answer-to-evidence mapping → domain statuses →
 * thinking / work-style notes → career-by-career band decisions → report
 * groups → the student-facing report → limitations.
 *
 * Every value printed here is read from the running engine: the session
 * snapshot, the selection diagnostics recorded by explainSession() inside the
 * real selection loop, the career profiles and the scoring functions. The rule
 * explainers below (statusRuleStep, bandRuleStep) restate scoring.ts step by
 * step; tests check that they always agree with targetStatus() and careerBand().
 *
 * The engine produces no numeric scores: evidence is COUNTS of answer classes,
 * statuses and bands are categories (R2.1 D1, D6; decision #25 PROPOSED).
 * Never available in student release mode (the CLI refuses --explain there).
 */
import type { AdaptiveEngine, ClassDiagnostic, PriorityClass, SessionExplanation, StageDiagnostic } from './engine.ts';
import { replaySession } from './engine.ts';
import type { AdaptiveItem } from './items.ts';
import { analyseMasterBank } from './masterBank.ts';
import { allowsDraftQuestions, isDraftLevel } from './policy.ts';
import type { AdaptiveReport } from './report.ts';
import { questionMix, renderAdaptiveReport, sharedLeadingGroups, targetNames } from './report.ts';
import { DEFAULT_REPORT_WIDTH, wrapText } from '../reporting/renderText.ts';
import {
  answeredCount,
  careerBand,
  EMPTY_COUNTS,
  responseClass,
  sensitivity,
  supportRank,
  targetStatus,
  type CareerBand,
  type ResponseClass,
  type TargetCounts,
  type TargetStatus,
} from './scoring.ts';

// ---------------------------------------------------------------------------
// Rule explainers (restate scoring.ts; tests prove they agree with it)
// ---------------------------------------------------------------------------

export const D1_FORMULA = [
  'n = H + M + L   (answered responses; S = skipped and U = not tried yet are counted separately, never as numbers)',
  'if n = 0: U >= 1 -> unfamiliar; else S >= 1 -> skipped; else pool exhausted -> unavailable; else -> none',
  'else if H >= 1 and L >= 1 -> mixed',
  'else if H > M -> high;  else if L > M -> low',
  'else if H >= 1 and H = M -> leaning_high;  else if L >= 1 and L = M -> leaning_low',
  'else -> middle',
];

/** Which D1 branch fires for these counts, as text (mirrors scoring.targetStatus). */
export function statusRuleStep(c: Pick<TargetCounts, 'H' | 'M' | 'L' | 'U' | 'S' | 'exhausted'>): { status: TargetStatus; step: string } {
  const n = c.H + c.M + c.L;
  if (n === 0) {
    if (c.U >= 1) return { status: 'unfamiliar', step: `n = 0 and U = ${c.U} >= 1` };
    if (c.S >= 1) return { status: 'skipped', step: `n = 0 and S = ${c.S} >= 1` };
    if (c.exhausted) return { status: 'unavailable', step: 'n = 0 and the pool is exhausted' };
    return { status: 'none', step: 'n = 0, nothing asked' };
  }
  if (c.H >= 1 && c.L >= 1) return { status: 'mixed', step: `H = ${c.H} >= 1 and L = ${c.L} >= 1` };
  if (c.H > c.M) return { status: 'high', step: `H = ${c.H} > M = ${c.M}` };
  if (c.L > c.M) return { status: 'low', step: `L = ${c.L} > M = ${c.M}` };
  if (c.H >= 1 && c.H === c.M) return { status: 'leaning_high', step: `H = M = ${c.H}` };
  if (c.L >= 1 && c.L === c.M) return { status: 'leaning_low', step: `L = M = ${c.L}` };
  return { status: 'middle', step: `M = ${c.M} is the plurality` };
}

export const D6_RULES = [
  '1. If any core area is none / skipped / unavailable (no answers): less_reflected if another core area is low or leaning_low, otherwise insufficient_evidence.',
  '2. Otherwise take the LEAST supportive core status, by the order high < leaning_high < mixed < middle = unfamiliar < leaning_low < low.',
  `3. least = high -> stronger if every core area has H >= strongerMinPerCore, otherwise promising.`,
  '4. least = leaning_high -> promising;  mixed -> possible_alternative;  middle or unfamiliar -> worth_exploring;  leaning_low or low -> less_reflected.',
];

const MISSING: readonly TargetStatus[] = ['none', 'skipped', 'unavailable'];
const NEGATIVE: readonly TargetStatus[] = ['low', 'leaning_low'];

/** The D6 decision for one career, step by step (mirrors scoring.careerBand). */
export function bandRuleStep(coreDomains: readonly string[], counts: (d: string) => TargetCounts, strongerMinPerCore: number): { band: CareerBand; steps: string[]; least: TargetStatus | null } {
  const statuses = coreDomains.map((d) => [d, targetStatus(counts(d))] as const);
  const missing = statuses.filter(([, s]) => MISSING.includes(s));
  if (missing.length > 0) {
    const negative = statuses.filter(([, s]) => NEGATIVE.includes(s));
    const band: CareerBand = negative.length > 0 ? 'less_reflected' : 'insufficient_evidence';
    return {
      band,
      least: null,
      steps: [`rule 1: core area ${missing.map(([d, s]) => `${d} (${s})`).join(', ')} has no answers`, negative.length > 0 ? `another core area is negative (${negative.map(([d, s]) => `${d} ${s}`).join(', ')}) -> less_reflected` : 'no other core area is negative -> insufficient_evidence'],
    };
  }
  const least = statuses.reduce((worst, [, s]) => (supportRank(s) > supportRank(worst) ? s : worst), 'high' as TargetStatus);
  const steps = [`rule 2: core statuses ${statuses.map(([d, s]) => `${d}=${s}`).join(', ')}; least supportive = ${least}`];
  let band: CareerBand;
  if (least === 'high') {
    const hs = coreDomains.map((d) => `${d} H=${counts(d).H}`).join(', ');
    band = coreDomains.every((d) => counts(d).H >= strongerMinPerCore) ? 'stronger' : 'promising';
    steps.push(`rule 3: ${hs}; every H >= ${strongerMinPerCore}? ${band === 'stronger' ? 'yes -> stronger' : 'no -> promising'}`);
  } else {
    band = least === 'leaning_high' ? 'promising' : least === 'mixed' ? 'possible_alternative' : least === 'middle' || least === 'unfamiliar' ? 'worth_exploring' : 'less_reflected';
    steps.push(`rule 4: least = ${least} -> ${band}`);
  }
  return { band, steps, least };
}

/** The report group a band appears in (report.ts summary), including the early-sign presentation rule. */
export function reportGroup(band: CareerBand, fewAnswers: boolean): string {
  if (band === 'stronger' || band === 'promising') return fewAnswers ? 'Early signs (single answer in a core area)' : 'Leading directions';
  if (band === 'possible_alternative') return 'Alternative directions';
  if (band === 'worth_exploring') return 'Worth exploring';
  if (band === 'less_reflected') return 'Less reflected';
  return 'Not enough answers to say';
}

/** When each priority class produces needs (restates engine.ts; all needs also skip closed targets and the target just skipped). */
export const CLASS_RULES: Readonly<Record<PriorityClass, string>> = Object.freeze({
  foundation: 'fixed plan for stages 1-2 (one question per planned target)',
  deferred_screening: 'deferred domains with no response yet',
  coverage_retry: 'targets whose only responses are skips (status "skipped")',
  discovery_priority: 'up to 2 per stage: domains that are unfamiliar, or have one middle/low answer',
  depth: 'domains with status high from exactly 1 answer',
  tie_break: 'domains leaning_high / leaning_low from exactly 2 answers',
  discovery_overflow: 'domains unfamiliar (or one middle/low answer when lowSingleAnswerRecheck is on)',
  contrast_domain: 'core domains of designated career pairs where BOTH careers are stronger/promising/possible, with < 2 answers or still leaning',
  contrast_facet: 'work-style facets of those contested pairs with < 2 answers (explanatory only)',
  facet_second: 'facets of stronger/promising careers with exactly 1 answer',
  core_depth: 'core domains of stronger/promising/possible careers needing depth or a tie-break',
  deferred_construct: 'deferred thinking constructs with no response yet',
  construct_facet_retry: 'constructs/facets whose only responses are skips',
  remaining_discovery: 'domains unfamiliar (or one middle/low answer when lowSingleAnswerRecheck is on)',
  report_only: 'fixed report-only block: learning ratings, then one experience item',
});

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const CLASS_LETTER: Readonly<Record<ResponseClass, string>> = Object.freeze({ high: 'H', middle: 'M', low: 'L' });

function pad(text: string, width: number): string {
  return text.length >= width ? text : text + ' '.repeat(width - text.length);
}

function table(headers: readonly string[], rows: readonly (readonly string[])[]): string[] {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => (r[i] ?? '').length)));
  const line = (cells: readonly string[]) => `  ${cells.map((c, i) => pad(c, widths[i]!)).join(' | ')}`.trimEnd();
  return [line(headers), `  ${widths.map((w) => '-'.repeat(w)).join('-+-')}`, ...rows.map(line)];
}

function countsText(c: TargetCounts): string {
  return `H=${c.H} M=${c.M} L=${c.L} S=${c.S} U=${c.U}`;
}

function channelUse(item: AdaptiveItem): string {
  if (item.kind === 'experience') return 'information only (experience; never used for careers)';
  switch (item.channel) {
    case 'domain':
      return 'CAREER EVIDENCE (interest domain)';
    case 'construct':
      return 'descriptive note (thinking construct)';
    case 'facet':
      return 'descriptive note (work-style facet)';
    case 'learning':
      return 'information only (learning willingness)';
    default:
      return 'not used';
  }
}

export interface ExplainOptions {
  /** Section 10 (student-facing report) is included unless false. */
  readonly includeStudentReport?: boolean;
  readonly heading?: string;
  /** Wrap width for explanatory text (default 100). Data lines that are searched for verbatim are never broken. */
  readonly width?: number;
  /** Tables wider than this are printed as one record per row instead (default 140). */
  readonly tableWidth?: number;
  /** Bold section headings (interactive terminals only). */
  readonly color?: boolean;
}

export const DEFAULT_EXPLAIN_WIDTH = 100;
export const DEFAULT_EXPLAIN_TABLE_WIDTH = 140;

/** An aligned table when it fits within maxWidth, otherwise one wrapped "header: value" record per row. */
function tableOrRecords(headers: readonly string[], rows: readonly (readonly string[])[], maxWidth: number, wrapWidth: number): string[] {
  const aligned = table(headers, rows);
  if (Math.max(...aligned.map((l) => l.length)) <= maxWidth) return aligned;
  return rows.flatMap((r) => wrapText(r.map((cell, i) => (i === 0 ? cell : `${headers[i]}: ${cell}`)).join(' | '), wrapWidth, '  ', '    '));
}

/** The full technical explanation of one session. */
export function renderExplanation(engine: AdaptiveEngine, explanation: SessionExplanation, report: AdaptiveReport, options: ExplainOptions = {}): string {
  const { model, policy } = engine;
  const snap = explanation.snapshot;
  const width = options.width ?? DEFAULT_EXPLAIN_WIDTH;
  const tableWidth = options.tableWidth ?? DEFAULT_EXPLAIN_TABLE_WIDTH;
  const bold = (text: string): string => (options.color === true ? `\u001b[1m${text}\u001b[0m` : text);
  const counts = (t: string): TargetCounts => snap.counts.get(t) ?? EMPTY_COUNTS;
  const names = targetNames(engine);
  const nm = (t: string | null): string => (t === null ? '-' : `${names.get(t) ?? t} [${t}]`);
  const out: string[] = [];
  /** A data line, printed whole (so it can be searched for verbatim). */
  const say = (line = ''): void => {
    out.push(line);
  };
  /** Explanatory text, wrapped to the width with a hanging indent. */
  const para = (text: string, indent = '', hang = '  '): void => {
    out.push(...wrapText(text, width, indent, hang));
  };
  const bar = '='.repeat(Math.min(78, width));
  const section = (n: number | string, title: string): void => {
    say();
    say(bar);
    for (const l of wrapText(`${n}. ${title}`, width, '', '   ')) say(bold(l));
    say(bar);
  };
  const sub = (title: string): void => {
    say();
    for (const l of wrapText(title, width, '', '  ')) say(bold(l));
    say('-'.repeat(Math.min(title.length, width)));
  };
  const mix = questionMix(report);
  const perStage = (stage: number | 'report_only'): number => snap.trace.filter((t) => t.stage === stage).length;
  const stageDiag = new Map<number, StageDiagnostic>(explanation.stages.map((s) => [s.stage, s]));
  const byGroup = (keep: (c: AdaptiveReport['careers'][number]) => boolean): string[] => report.careers.filter(keep).map((c) => c.name);
  const GROUPS: readonly (readonly [string, string, (c: AdaptiveReport['careers'][number]) => boolean])[] = [
    ['Leading directions', 'band stronger or promising, and every core area has >= 2 answers (scoring.careerBand + report.fewAnswers)', (c) => (c.band === 'stronger' || c.band === 'promising') && !c.fewAnswers],
    ['Early signs', 'band stronger or promising, but a core area has < 2 answers (presentation only; band unchanged)', (c) => (c.band === 'stronger' || c.band === 'promising') && c.fewAnswers],
    ['Alternative directions', 'band possible_alternative (least core status = mixed)', (c) => c.band === 'possible_alternative'],
    ['Worth exploring', 'band worth_exploring (least core status = middle or unfamiliar)', (c) => c.band === 'worth_exploring'],
    ['Less reflected', 'band less_reflected (least core status low/leaning_low, or a missing core next to a negative one)', (c) => c.band === 'less_reflected'],
    ['Not enough answers', 'band insufficient_evidence (a core area has no answers and none is negative)', (c) => c.band === 'insufficient_evidence'],
  ];

  say('#'.repeat(Math.min(78, width)));
  for (const l of wrapText(`TECHNICAL EXPLANATION - DEVELOPMENT DEMONSTRATION ONLY${options.heading !== undefined ? ` - ${options.heading}` : ''}`, width, '', '  ')) say(bold(l));
  para('Synthetic or demonstration responses; not real student evidence. Every value below is read from the running engine.');
  para('Questions are DRAFT (not reviewed by experts). Rules are R2.1 proposals (decision #25 PROPOSED), not validated.');
  say('#'.repeat(Math.min(78, width)));

  // Executive diagnostic summary ----------------------------------------------------------------
  sub('EXECUTIVE DIAGNOSTIC SUMMARY');
  para(`Session reference: policy ${policy.policyId} ${engine.policyHash} | bank ${model.bankHash} | seed "${engine.seed}" | report ${report.version}`, '  ', '    ');
  para(`Policy: ${policy.policyId} (${allowsDraftQuestions(policy) ? 'development; draft questions allowed' : 'student release'}). Session ${report.ended === 'stopped_early' ? `stopped early after ${snap.presentedCount} questions` : 'completed'}.`, '  ', '    ');
  para(`Questions: ${mix.total} shown = ${mix.interest} interest-area (career evidence) + ${mix.style} thinking/work-style (descriptive notes) + ${mix.infoOnly} report-only (information). Maximum ${policy.maxQuestions}.`, '  ', '    ');
  para(`Responses: interest areas - answered ${mix.interestAnswered}, skipped ${mix.interestSkipped}, not tried yet ${mix.interestNotTried}; thinking/work style - answered ${mix.styleAnswered}, skipped ${mix.styleSkipped}.`, '  ', '    ');
  const zero = [1, 2, 3, 4, 5].filter((s) => perStage(s) === 0);
  para(`Stages (5): ${[1, 2, 3, 4, 5].map((s) => `${s}: ${perStage(s)}`).join(' | ')} | report-only: ${perStage('report_only')}. Stages with zero questions: ${zero.length === 0 ? 'none' : zero.join(', ')} (see 3.1 for why).`, '  ', '    ');
  para(`Career groups: ${GROUPS.map(([g, , keep]) => `${g} ${byGroup(keep).length}`).join(' | ')}.`, '  ', '    ');
  const lead = byGroup(GROUPS[0]![2]);
  para(`Leading: ${lead.length === 0 ? 'none' : lead.join(', ')}.`, '  ', '    ');
  para(`Flags: uniform pattern ${report.uniformPattern ?? 'none'}; mixed domains ${report.flags.mixedDomains.length === 0 ? 'none' : report.flags.mixedDomains.join(', ')}; exhaustion events ${snap.events.length}; shared-evidence leading groups ${sharedLeadingGroups(report.careers).map((g) => g.join(' / ')).join('; ') || 'none'}.`, '  ', '    ');
  para('Major limitations: all questions DRAFT (0 expert-reviewed); band rules are provisional (#25 PROPOSED); careers sharing a core area cannot be separated (0 of 16 comparison questions written). Full list: section 11.', '  ', '    ');
  para('How to read this: 1-2 setup | 3.1 stage summary, 3.2 detailed selection trace | 4-9 calculation audit | 10 student report | 11 limitations.', '  ', '    ');

  // 1. Configuration -------------------------------------------------------
  section(1, 'ASSESSMENT CONFIGURATION');
  para(`Policy: ${policy.policyId} (hash ${engine.policyHash}); draft questions allowed: ${allowsDraftQuestions(policy) ? 'yes (development)' : 'no (student release)'}; minimum release status: ${policy.minReleaseStatus}`);
  para(`Seed: "${engine.seed}" (same seed + same answers -> same questions). Bank hash ${model.bankHash}.`);
  para(`Stage configuration ${policy.stageConfig.name}: sizes ${policy.stageConfig.sizes.join(' / ')} (total ${policy.stageConfig.sizes.reduce((a, b) => a + b, 0)}); maximum questions ${policy.maxQuestions}; carry unused budget forward: ${policy.carryForward}.`);
  para(`Report-only block in stage 5: ${policy.reportOnlyBlock.learningRatings} learning ratings + ${policy.reportOnlyBlock.experienceItems} experience item.`);
  para(`Caps (answers per target): domain ${policy.cap.domain}, facet ${policy.cap.facet}, construct ${policy.cap.construct}. A target closes at its cap, after more than ${policy.maxNonEvidenceRetriesPerTarget} skip/not-tried response, or when its pool is exhausted.`);
  para(`strongerMinPerCore = ${policy.strongerMinPerCore}; discovery slots reserved per stage = ${policy.discoveryReservedSlots}; lowSingleAnswerRecheck = ${policy.lowSingleAnswerRecheck}; "not tried yet" offered on: ${policy.notTriedYetChannels.join(', ')}.`);
  para(`Targets: ${model.domainIds.length} interest domains (career evidence), ${model.constructIds.length} thinking constructs (descriptive), ${model.facetIds.length} work-style facets (descriptive); learning and experience are information only.`);
  para(`Careers: ${engine.profiles.length}; designated contrast pairs: ${engine.pairs.length} (comparison scenario questions written: 0 of 16, so pairs are compared through their domains only).`);

  // 2. Bank status -----------------------------------------------------------
  section(2, 'QUESTION-BANK STATUS');
  const bank = analyseMasterBank(model);
  para(`Authored ${bank.tiers.authored} | structurally valid ${bank.tiers.structurallyValid} | matched to an R2.1 slot ${bank.slotted} | unplaced ${bank.unslotted.length}`);
  para(`Complete R2.1 records ${bank.tiers.r21CompleteRecords} | expert-reviewed ${bank.tiers.expertReviewed} | slots ${bank.totalSlots} | missing ${bank.missingItems} (${bank.missingDistinctGroups} with separate similarity groups)`);
  say(`Draft questions shown in this session: ${snap.trace.filter((t) => isDraftLevel(model.byId.get(t.itemId)?.bankLifecycle ?? 'draft')).length} of ${snap.presentedCount}.`);

  // 3. Stage-by-stage selection -------------------------------------------
  section(3, 'STAGE-BY-STAGE ADAPTIVE SELECTION (recorded inside the real selection loop)');
  para(`Plan (seeded): stage 1 domains ${snap.plan.stage1Domains.join(', ')}; deferred to stage 3: ${snap.plan.deferredDomains.join(', ')}.`);
  para(`Stage 2 order: ${snap.plan.stage2Order.join(', ')}; constructs deferred to stage 5: ${snap.plan.deferredConstructs.join(', ')}.`);
  const stagesSeen: (number | 'report_only')[] = [1, 2, 3, 4, 5, 'report_only'];

  sub('3.1 STAGE SUMMARY');
  para('One block per stage: questions asked, budget arithmetic, allowance left, the priority classes checked (in order), and why the stage ended. The engine never asks a question without a need, so a stage can legitimately ask nothing; its unused budget is carried forward.', '', '');
  let cumulative = 0;
  for (const stage of stagesSeen) {
    const sel = explanation.selections.filter((s) => s.stage === stage);
    cumulative += sel.length;
    const d = typeof stage === 'number' ? stageDiag.get(stage) : undefined;
    const left = `allowance left after it: ${policy.maxQuestions - cumulative} of ${policy.maxQuestions}`;
    say();
    if (stage === 'report_only') {
      para(`Report-only block: ${sel.length} question${sel.length === 1 ? '' : 's'} (learning and experience; information only) | ${left}`, '  ', '    ');
      continue;
    }
    if (d !== undefined) {
      para(`Stage ${stage}: ${sel.length} question${sel.length === 1 ? '' : 's'} | budget ${d.budget} = size ${d.size} + carried in ${d.carryIn}${d.reservedForReportOnly > 0 ? ` - reserved for report-only ${d.reservedForReportOnly}` : ''} | carried forward ${Math.max(0, d.budget - d.used)} | ${left}`, '  ', '    ');
      const checked: string[] = [];
      for (const c of [...sel.flatMap((s) => s.classesTried), ...d.finalCheck]) if (!checked.includes(c.priorityClass)) checked.push(c.priorityClass);
      para(`priority classes checked (in order): ${checked.length === 0 ? 'none' : checked.join(', ')}`, '      ', '    ');
      const used = new Map<string, number>();
      for (const s of sel) used.set(s.priorityClass, (used.get(s.priorityClass) ?? 0) + 1);
      para(`questions by class: ${used.size === 0 ? 'none' : [...used].map(([c, n]) => `${c} ${n}`).join(', ')}`, '      ', '    ');
      para(`ended: ${d.endReason === 'budget_used' ? 'budget used' : d.endReason === 'question_limit' ? 'question limit reached' : sel.length === 0 ? 'no class produced an askable need - zero questions, budget carried forward' : 'no remaining needs - unused budget carried forward'}`, '      ', '    ');
    } else if (sel.length > 0 || stage <= 2) {
      para(`Stage ${stage}: ${sel.length} question${sel.length === 1 ? '' : 's'} | fixed plan of ${policy.stageConfig.sizes[stage - 1]} targets, one question each | ${left}`, '  ', '    ');
      if (sel.length < (policy.stageConfig.sizes[stage - 1] ?? 0)) para('ended: the session stopped before the plan was complete', '      ', '    ');
    } else {
      say(`  Stage ${stage}: not reached (the session stopped before this stage)`);
    }
  }

  sub('3.2 DETAILED SELECTION TRACE');
  para('For every question: the classes checked and each need\'s outcome, then every item in the chosen target\'s pool with the actual reason it was excluded or its sort key. Internal identifiers and tie-break hashes are shown on purpose.', '', '');
  for (const stage of stagesSeen) {
    const sel = explanation.selections.filter((s) => s.stage === stage);
    const d = typeof stage === 'number' ? stageDiag.get(stage) : undefined;
    say();
    say(`--- ${stage === 'report_only' ? 'Report-only block' : `Stage ${stage}`}: ${sel.length} question${sel.length === 1 ? '' : 's'} ---`);
    if (d !== undefined) {
      para(`Budget: size ${d.size} + carried in ${d.carryIn}${d.reservedForReportOnly > 0 ? ` - reserved for report-only ${d.reservedForReportOnly}` : ''} = ${d.budget}; used ${d.used}; carried forward ${Math.max(0, d.budget - d.used)}. Ended: ${d.endReason.replace(/_/g, ' ')}.`, '', '  ');
    } else if (stage === 1 || stage === 2) {
      say(`Fixed screening: ${policy.stageConfig.sizes[stage - 1]} planned targets, one question each.`);
    } else if (stage !== 'report_only' && sel.length === 0) {
      say('Not reached (the session stopped before this stage).');
    }
    const rules = [...new Set(sel.map((s) => s.rule))];
    for (const r of rules) para(`Order rule${rules.length > 1 ? ' (some questions)' : ''}: ${r}`, '  ', '    ');
    for (const s of sel) {
      const item = model.byId.get(s.itemId);
      para(`Q${s.position + 1} ${s.itemId} -> ${nm(s.targetId)} via ${s.priorityClass}${item !== undefined && isDraftLevel(item.bankLifecycle) ? ' [DRAFT]' : ''}`, '  ', '      ');
      const checked = s.classesTried.filter((c) => c.needs.length > 0 || c.priorityClass === s.priorityClass);
      const empty = s.classesTried.filter((c) => c.needs.length === 0 && c.priorityClass !== s.priorityClass).map((c) => c.priorityClass);
      if (empty.length > 0) para(`checked first, no needs: ${empty.join(', ')}`, '      ', '    ');
      for (const c of checked) para(`${c.priorityClass}: ${needSummary(c)}`, '      ', '    ');
      if (s.candidates.length > 0) {
        const cands = s.candidates.map((c) => (c.status === 'excluded' ? `${c.itemId} excluded (${c.reason})` : `${c.itemId}${c.status === 'selected' ? ' SELECTED' : ''} key[${(c.sortKey ?? []).join(',')}]`));
        say(`      pool (${cands.length} item${cands.length === 1 ? '' : 's'} for this target, in bank order):`);
        for (const c of cands) para(`- ${c}`, '        ', '    ');
      }
    }
    for (const e of snap.events.filter((ev) => ev.stage === stage)) {
      say(`  Exhaustion at question ${e.position + 1}: ${nm(e.targetId)} ${e.code}`);
      para(EXHAUSTION_TEXT[e.code] ?? '', '      ', '    ');
    }
    if (d !== undefined && d.endReason === 'no_remaining_needs') {
      para(`Why the stage ended${sel.length === 0 ? ' with ZERO questions' : ''}: every priority class was checked and none produced an askable need:`, '  ', '    ');
      for (const c of d.finalCheck) para(`${c.priorityClass}: ${c.needs.length === 0 ? `no needs (${CLASS_RULES[c.priorityClass]})` : needSummary(c)}`, '      ', '    ');
      para('Unused budget is carried forward (policy.carryForward); the engine never asks a question without a need.', '  ', '    ');
    }
    if (typeof stage === 'number' && sel.length > 0) {
      const last = sel[sel.length - 1]!.position + 1;
      const at = replaySession(engine, snap.log.slice(0, last)).counts;
      const statusCount = new Map<string, number>();
      for (const t of model.domainIds) {
        const s = targetStatus(at.get(t) ?? EMPTY_COUNTS);
        statusCount.set(s, (statusCount.get(s) ?? 0) + 1);
      }
      para(`Evidence after stage ${stage} (${last} questions): domains by status: ${[...statusCount].map(([s, n]) => `${s} ${n}`).join(', ')}`, '  ', '    ');
    }
  }

  // 4. Responses -------------------------------------------------------------
  section(4, 'STUDENT RESPONSE SUMMARY');
  const nAnswered = snap.log.filter((r) => r.status === 'answered').length;
  para(`Questions shown ${snap.presentedCount} = interest-area ${mix.interest} (career evidence) + thinking/work-style ${mix.style} (descriptive) + report-only ${mix.infoOnly} (information). Scored (non-report-only) questions: ${snap.scoredPresented}.`);
  para(`All responses: answered ${nAnswered}, skipped ${snap.log.filter((r) => r.status === 'skipped').length}, not tried yet ${snap.log.filter((r) => r.status === 'not_tried_yet').length}. Interest areas only: answered ${mix.interestAnswered}, skipped ${mix.interestSkipped}, not tried yet ${mix.interestNotTried}.`);
  para('No personal data is collected; responses exist in memory only.');

  // 5. Answer -> evidence ------------------------------------------------------
  section(5, 'ANSWER-TO-EVIDENCE MAPPING (one record per response)');
  para('Response class: keyed = category if the item is keyed to the high pole, else (points + 1 - category); with 5 points: keyed 4-5 -> H, 3 -> M, 1-2 -> L (scoring.responseClass). Skips (S) and "not tried yet" (U) are counted separately, never as numbers.');
  para('Line 1: position, stage, question id, type, target and keying. Line 2: the answer, its class and what it is used for.');
  snap.log.forEach((r, i) => {
    const item = model.byId.get(r.itemId)!;
    let answer = r.status === 'skipped' ? 'skipped' : r.status === 'not_tried_yet' ? 'not tried yet' : '';
    let cls = '-';
    let use = channelUse(item);
    if (r.status === 'answered' && 'category' in r) {
      answer = `${r.category} "${item.labels[r.category - 1] ?? ''}"`;
      if (item.kind === 'rating' && item.channel !== 'learning') cls = CLASS_LETTER[responseClass(r.category, item.labels.length, item.keyedHigh)];
    } else if (r.status === 'answered' && 'optionId' in r) {
      answer = `option "${item.labels[item.optionIds.indexOf(r.optionId)] ?? r.optionId}"`;
    } else if (item.kind === 'rating' && item.channel !== 'learning') {
      cls = r.status === 'skipped' ? 'S' : 'U';
      use = `${use}; counted as ${cls}, never as a number`;
    }
    const keyed = item.kind === 'rating' ? `keyed ${item.keyedHigh ? 'high' : 'low'}` : 'not keyed';
    const stage = snap.trace[i]?.stage ?? '-';
    para(`#${String(i + 1).padStart(2)}  stage ${stage}  ${r.itemId}  ${item.kind}/${item.channel} -> ${item.targetId ?? '-'} (${keyed})`, '  ', '      ');
    para(`answer ${answer} -> class ${cls} -> ${use}`, '        ', '  ');
  });

  // 6. Domains ---------------------------------------------------------------
  section(6, 'DOMAIN AGGREGATION (R2.1 D1 status rule; the only input to career groups)');
  for (const f of D1_FORMULA) para(f, '  ', '    ');
  para('No averages, weights or numeric scores are computed. A domain with no answers stays missing (none / skipped / unavailable / unfamiliar), never zero or low. Note: "unfamiliar" (not tried yet) is treated like "middle" by the career rule (rule 4 below), not as missing.');
  const domRows = model.domainIds.map((d) => {
    const c = counts(d);
    const r = statusRuleStep(c);
    const n = answeredCount(c);
    return [d, c.answers.map((a) => CLASS_LETTER[a]).join(',') || '-', countsText(c), String(n), r.step, r.status, n === 0 ? 'missing' : n === 1 ? 'single answer' : 'multiple answers'];
  });
  for (const l of tableOrRecords(['domain', 'answers', 'counts', 'n', 'D1 step that fired', 'status', 'coverage'], domRows, tableWidth, width)) say(l);

  // 7. Thinking / work style / learning / experience ---------------------------
  section(7, 'THINKING, WORK-STYLE, LEARNING AND EXPERIENCE (never used for career groups)');
  para('Thinking constructs: same D1 rule, reported as notes only. Work-style facets: same D1 rule; high/leaning_high = lean to the high pole, low/leaning_low = lean to the low pole (one-sided questions: see limitations).');
  const descRows = [...model.constructIds.map((t) => ['construct', t]), ...model.facetIds.map((t) => ['facet', t])].map(([kind, t]) => {
    const c = counts(t!);
    const r = statusRuleStep(c);
    return [kind!, t!, countsText(c), r.step, r.status, 'descriptive only'];
  });
  for (const l of tableOrRecords(['kind', 'target', 'counts', 'D1 step', 'status', 'use'], descRows, tableWidth, width)) say(l);
  para(`Learning ratings (information only): ${snap.learning.length === 0 ? 'none' : snap.learning.map((l) => `${l.itemId}=${l.category ?? 'skipped'}`).join(', ')}`);
  para(`Experience (information only): ${snap.experience.length === 0 ? 'none' : snap.experience.map((e) => `${e.itemId}=${e.optionId ?? 'skipped'}`).join(', ')}`);
  para('Proof of separation: careerBand() takes only the core-domain counts; constructs, facets, learning and experience are not among its inputs (scoring.ts).');

  // 8. Careers -----------------------------------------------------------------
  section(8, 'CAREER-BY-CAREER CALCULATION (R2.1 D6 band rule; scoring.careerBand)');
  for (const r of D6_RULES) para(r.replace('strongerMinPerCore', `strongerMinPerCore (${policy.strongerMinPerCore})`), '  ', '   ');
  para('D5 sensitivity (stronger/promising/possible only): "based on a single answer" if a core area has n = 1; otherwise drop each answer in turn and re-run D1; any status change -> "depends on one answer".', '  ', '   ');
  const entryOf = new Map(report.careers.map((c) => [c.careerId, c] as const));
  for (const p of engine.profiles) {
    const step = bandRuleStep(p.coreDomains, counts, policy.strongerMinPerCore);
    const entry = entryOf.get(p.id)!;
    say();
    say(`${p.name} [${p.id}]${p.conjunctive ? '  (CONJUNCTIVE: every core area must support it)' : ''}`);
    para(`inputs (core): ${p.coreDomains.map((d) => `${d}: ${countsText(counts(d))} -> ${targetStatus(counts(d))}`).join('; ')}`, '  ', '    ');
    for (const s of step.steps) para(s, '  ', '    ');
    const shows = step.band === 'stronger' || step.band === 'promising' || step.band === 'possible_alternative';
    if (shows) say(`  D5 sensitivity: ${sensitivity(p.coreDomains, counts)}`);
    say(`  band = ${step.band}; report group = ${reportGroup(step.band, entry.fewAnswers)}${entry.fewAnswers && (step.band === 'stronger' || step.band === 'promising') ? ' (a core area has fewer than 2 answers)' : ''}`);
    para(`supporting areas (shown in the report, NOT inputs to the band): ${p.supportingDomains.map((d) => `${d}=${targetStatus(counts(d))}`).join(', ') || 'none'}`, '  ', '    ');
    const shared = engine.profiles.filter((o) => o.id !== p.id && o.coreDomains.some((d) => p.coreDomains.includes(d)));
    if (shared.length > 0) say(`  SHARED EVIDENCE: core area(s) ${p.coreDomains.filter((d) => shared.some((o) => o.coreDomains.includes(d))).join(', ')} also decide ${shared.map((o) => o.name).join(', ')}; these careers are not measured independently.`);
  }

  // 9. Grouping ----------------------------------------------------------------
  section(9, 'CAREER GROUPING DECISIONS (report.ts summary)');
  for (const [group, rule, keep] of GROUPS) {
    const list = byGroup(keep);
    say();
    para(`${group} (${list.length}): ${list.length === 0 ? 'none' : list.join(', ')}`, '  ', '    ');
    para(`rule: ${rule}`, '      ', '    ');
  }
  say();
  const groups = sharedLeadingGroups(report.careers);
  if (groups.length > 0) for (const g of groups) para(`Shared-evidence group in the leading results: ${g.join(', ')} (decided by the same domain answers).`);
  para(`D4 low-differentiation flag (all 15 domains share one status): ${report.flags.lowDifferentiation}${report.uniformPattern !== null ? ` -> uniform pattern "${report.uniformPattern}"; the report states NO CLEAR PREFERENCE YET` : ''}.`);
  para(`D4 mixed domains: ${report.flags.mixedDomains.length === 0 ? 'none' : report.flags.mixedDomains.join(', ')}. Exhaustion events: ${snap.events.length === 0 ? 'none' : snap.events.map((e) => `${e.targetId} ${e.code}`).join(', ')}.`);
  const weakLow = report.careers.filter((c) => c.band === 'less_reflected' && c.coreEvidence.some((e) => e.status === 'low' || e.status === 'leaning_low') && c.coreEvidence.filter((e) => e.status === 'low' || e.status === 'leaning_low').every((e) => e.answered <= 1));
  para(`Less reflected from single answers only (the report calls these weak signals): ${weakLow.length === 0 ? 'none' : weakLow.map((c) => c.name).join(', ')}.`);

  // 10. Student report -----------------------------------------------------------
  if (options.includeStudentReport !== false) {
    section(10, 'FINAL STUDENT-FACING REPORT (exactly what the student sees)');
    out.push(renderAdaptiveReport(report, { names, width: options.width ?? DEFAULT_REPORT_WIDTH }).trimEnd());
  } else {
    section(10, 'STUDENT-FACING REPORT: shown above this explanation (not repeated here)');
  }

  // 11. Limitations ----------------------------------------------------------------
  section(11, 'ALGORITHM LIMITATIONS AND UNRESOLVED DECISIONS');
  for (const l of LIMITATIONS) para(`- ${l}`, '', '  ');
  return `${out.join('\n')}\n`;
}

const EXHAUSTION_TEXT: Readonly<Record<string, string>> = Object.freeze({
  POOL_EXHAUSTED: 'no unasked item exists for this target; it is marked "unavailable" (missing evidence, never negative) and closed',
  STAGE_INELIGIBLE: 'the remaining items are allowed only in a later stage; they can be asked there',
  SIMILARITY_BLOCKED: 'every remaining item shares a similarity group with a question already asked; the target is not marked exhausted',
});

function needSummary(c: ClassDiagnostic): string {
  if (c.needs.length === 0) return 'no needs';
  return c.needs.map((n) => `${n.targetId}${n.pairId !== undefined ? `/${n.pairId}` : ''} r${n.rank} ${n.outcome.replace(/_/g, ' ')}${n.detail !== undefined ? ` (${n.detail})` : ''}`).join('; ');
}

function listOf(report: AdaptiveReport, keep: (c: AdaptiveReport['careers'][number]) => boolean): string {
  const list = report.careers.filter(keep).map((c) => c.name);
  return list.length === 0 ? 'none' : list.join(', ');
}

export const LIMITATIONS: readonly string[] = Object.freeze([
  'No question is expert-reviewed; all are DRAFT. Nothing here is validated, reliable or predictive of career success.',
  'Statuses and bands are categorical rules from R2.1 D1/D4/D5/D6, adopted provisionally (decision #25 PROPOSED). No research-backed weights or thresholds exist.',
  'Careers that share a core domain (Frontend / Backend / Full Stack, among others) are decided by the same answers; the 16 comparison scenario questions that could separate them are not written (0 of 16).',
  'Stage sizes (#1), the deferral of 5 domains and 4 constructs (#23), the early-finish offer (#22), the release threshold (#14) and "not tried yet" placement (RD-7) are unresolved.',
  'lowSingleAnswerRecheck is a provisional engine choice; with consistent answers different students share most questions (D-12).',
  'Work-style questions are one-sided statements read as two-sided leans (#6); they are notes only and never change a group.',
  'Synthetic respondents demonstrate software behaviour only. They are not students and produce no evidence about real people.',
]);
