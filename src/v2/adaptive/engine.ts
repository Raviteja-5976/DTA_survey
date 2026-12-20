/**
 * DevTrack V2 adaptive engine — stage controller and D2 selector.
 *
 * The next question is a PURE FUNCTION of (item model, policy, seed, ordered
 * response log): `replaySession` re-runs the whole session from the log every
 * time, so replaying a log always reproduces the same sequence and trace
 * (R2.1 D2 "deterministic reproducibility").
 *
 * Structure (R2.1 B2–B7, D2, D3, D13):
 *   Stage 1  fixed domain screening (Configuration A: 10 domains; B: 15)
 *   Stage 2  fixed facet + construct screening (A: 6 facets + 4 constructs)
 *   Stage 3  adaptive: [A: screen the 5 deferred domains] → coverage retry →
 *            discovery (2 reserved) → depth → tie-break → discovery overflow
 *   Stage 4  adaptive: contested-pair domain needs → explanatory facet
 *            contrasts → fallback (retry, depth, tie-break) → facet seconds
 *   Stage 5  adaptive: domain retries → core depth/tie-break → [A: deferred
 *            constructs] → construct/facet retries → remaining discovery;
 *            then the report-only block (2 learning ratings + 1 experience)
 * An item is served only to meet a need. When no class yields an item the
 * stage ends and its budget carries forward; there is no "serve anything"
 * fallback, so sessions can be shorter than 50. Never more than 50.
 *
 * Contrastive scenarios are not implemented (default off, decision #16).
 */
import type { AdaptiveItem, ItemModel } from './items.ts';
import { admissibleUnder, isSealedItemModel, releaseEvidence, targetChannel } from './items.ts';
import { allowsDraftQuestions, assertValidPolicy, currentPolicyHash, meetsReleaseStatus, policyHash, snapshotPolicy, tieHash, type SelectionPolicy, type StageId } from './policy.ts';
import {
  adjacencyConflicts,
  adjacencyViolations,
  buildCareerProfiles,
  buildContrastPairs,
  DOMAIN_SCREENING_CYCLE,
  validateProfiles,
  type CareerProfile,
  type ContrastPair,
} from './profiles.ts';
import { addAnswer, answeredCount, bandCareers, EMPTY_COUNTS, responseClass, targetStatus, type BandedCareer, type CareerBand, type TargetCounts } from './scoring.ts';

export type AdaptiveResponse =
  | { readonly itemId: string; readonly status: 'answered'; readonly category: number }
  | { readonly itemId: string; readonly status: 'answered'; readonly optionId: string }
  | { readonly itemId: string; readonly status: 'not_tried_yet' }
  | { readonly itemId: string; readonly status: 'skipped' };

export type PriorityClass =
  | 'foundation'
  | 'deferred_screening'
  | 'coverage_retry'
  | 'discovery_priority'
  | 'depth'
  | 'tie_break'
  | 'discovery_overflow'
  | 'contrast_domain'
  | 'contrast_facet'
  | 'facet_second'
  | 'core_depth'
  | 'deferred_construct'
  | 'construct_facet_retry'
  | 'remaining_discovery'
  | 'report_only';

export type SessionStage = StageId | 'report_only';

export interface TraceEntry {
  readonly position: number;
  readonly stage: SessionStage;
  readonly priorityClass: PriorityClass;
  readonly targetId: string | null;
  readonly pairId?: string;
  readonly itemId: string;
  readonly sortKey: readonly (string | number)[];
}

export type ExhaustionCode = 'SIMILARITY_BLOCKED' | 'STAGE_INELIGIBLE' | 'POOL_EXHAUSTED';

export interface ExhaustionEvent {
  readonly position: number;
  readonly stage: StageId;
  readonly targetId: string;
  readonly code: ExhaustionCode;
}

export interface AdaptiveEngine {
  readonly model: ItemModel;
  readonly policy: SelectionPolicy;
  readonly seed: string;
  readonly profiles: readonly CareerProfile[];
  readonly pairs: readonly ContrastPair[];
  readonly policyHash: string;
}

export interface FoundationPlan {
  readonly stage1Domains: readonly string[];
  readonly deferredDomains: readonly string[];
  readonly stage2Order: readonly string[];
  readonly deferredConstructs: readonly string[];
}

export type NextStep =
  | { readonly kind: 'present'; readonly item: AdaptiveItem; readonly trace: TraceEntry; readonly allowNotTriedYet: boolean; readonly stage: SessionStage }
  | { readonly kind: 'complete' };

export interface SessionSnapshot {
  readonly next: NextStep;
  readonly plan: FoundationPlan;
  readonly counts: ReadonlyMap<string, TargetCounts>;
  readonly trace: readonly TraceEntry[];
  readonly events: readonly ExhaustionEvent[];
  readonly log: readonly AdaptiveResponse[];
  readonly learning: readonly { readonly itemId: string; readonly category: number | null }[];
  readonly experience: readonly { readonly itemId: string; readonly optionId: string | null }[];
  readonly presentedCount: number;
  readonly scoredPresented: number;
}

export class LogMismatchError extends Error {}

// ---------------------------------------------------------------------------
// Selection diagnostics (development explanation only). Recorded by the same
// code path that selects questions; never used to make a selection.
// ---------------------------------------------------------------------------

export type NeedOutcome = 'selected' | 'closed' | 'just_non_evidence' | 'no_candidate' | 'not_reached';

export interface NeedDiagnostic {
  readonly targetId: string;
  readonly rank: number;
  readonly pairId?: string;
  readonly outcome: NeedOutcome;
  /** For no_candidate: the exhaustion code; for closed: why the target is closed. */
  readonly detail?: string;
}

export interface ClassDiagnostic {
  readonly priorityClass: PriorityClass;
  readonly needs: readonly NeedDiagnostic[];
}

export interface CandidateDiagnostic {
  readonly itemId: string;
  readonly status: 'selected' | 'candidate' | 'excluded';
  readonly reason?: string;
  readonly sortKey?: readonly (string | number)[];
}

export interface SelectionDiagnostic {
  readonly position: number;
  readonly stage: SessionStage;
  readonly priorityClass: PriorityClass;
  readonly targetId: string | null;
  readonly itemId: string;
  readonly rule: string;
  /** Classes checked in order for this position, with every need and what happened to it. */
  readonly classesTried: readonly ClassDiagnostic[];
  /** Every item in the chosen target's pool, with its exclusion reason or sort key. */
  readonly candidates: readonly CandidateDiagnostic[];
}

export interface StageDiagnostic {
  readonly stage: 3 | 4 | 5;
  readonly size: number;
  readonly carryIn: number;
  readonly reservedForReportOnly: number;
  readonly budget: number;
  readonly used: number;
  readonly endReason: 'budget_used' | 'question_limit' | 'no_remaining_needs';
  /** When the stage ended for lack of needs: each class and why it had nothing to ask. */
  readonly finalCheck: readonly ClassDiagnostic[];
}

export interface SessionExplanation {
  readonly snapshot: SessionSnapshot;
  readonly selections: readonly SelectionDiagnostic[];
  readonly stages: readonly StageDiagnostic[];
}

export const ADAPTIVE_ORDER_RULE = 'needs ordered by (need rank, tieHash(seed, target), target); items by (foundation first for screening classes, tieHash(seed, item), item id)';
export const FIXED_ORDER_RULE = 'fixed plan: first eligible item for the target, foundation item first, then bank order';

/** Builds an engine. Throws when the policy or the career profiles break a structural rule. */
export function createAdaptiveEngine(model: ItemModel, policy: SelectionPolicy, seed: string): AdaptiveEngine {
  // The engine keeps a deeply frozen snapshot, never the caller's (possibly mutable) policy object.
  const snapshot = snapshotPolicy(policy);
  assertReleaseIntegrity(model, snapshot);
  const profiles = buildCareerProfiles(model.config);
  const pairs = buildContrastPairs(profiles);
  const issues = validateProfiles(model.config, profiles, pairs);
  if (issues.length > 0) throw new Error(`Career profiles are invalid: ${issues.map((i) => `${i.code} ${i.message}`).join('; ')}`);
  return Object.freeze({ model, policy: snapshot, seed, profiles, pairs, policyHash: policyHash(snapshot) });
}

/** A session runs only under the policy the engine's hash names (an engine object rebuilt by hand cannot swap it). */
function assertPolicyIdentity(engine: AdaptiveEngine): void {
  if (currentPolicyHash(engine.policy) !== engine.policyHash) {
    throw new RangeError(`The engine's policy (hash ${currentPolicyHash(engine.policy)}) is not the policy it was created with (hash ${engine.policyHash}). Create a new engine with createAdaptiveEngine instead of changing its policy.`);
  }
}

/**
 * Release safety, checked when an engine is created AND whenever a session runs
 * (so an engine object rebuilt by hand cannot skip it):
 * - the policy obeys the structural rules (a student policy ID never admits drafts);
 * - under a student release policy, a status raised by a caller override is not a review;
 * - under a student release policy, the model must be the one buildItemModel produced.
 * Item-level review evidence is checked on every eligibility decision (Run.eligible).
 */
function assertReleaseIntegrity(model: ItemModel, policy: SelectionPolicy): void {
  assertValidPolicy(policy);
  if (allowsDraftQuestions(policy)) return;
  if (model.unauditedPromotions.length > 0) {
    throw new RangeError(`Policy "${policy.policyId}" is a student release policy, but ${model.unauditedPromotions.length} question(s) had their review status raised by an unaudited override (for example "${model.unauditedPromotions[0]}"). Only the review status recorded in the question bank counts.`);
  }
  if (!isSealedItemModel(model)) {
    throw new RangeError(`Policy "${policy.policyId}" is a student release policy, but the item model was not produced by buildItemModel (it was built by hand or copied). Only a model built from the question bank can be used for student release.`);
  }
}

function rotate<T>(list: readonly T[], offset: number): T[] {
  if (list.length === 0) return [];
  const o = ((offset % list.length) + list.length) % list.length;
  return [...list.slice(o), ...list.slice(0, o)];
}

/** Which targets are screened in the fixed stages and which are deferred (Configuration A). */
export function planFoundation(engine: AdaptiveEngine): FoundationPlan {
  const { model, policy, seed } = engine;
  const [s1, s2] = policy.stageConfig.sizes;
  const cycle = [...DOMAIN_SCREENING_CYCLE.filter((d) => model.domainIds.includes(d)), ...model.domainIds.filter((d) => !DOMAIN_SCREENING_CYCLE.includes(d))];
  const rotation = policy.stageConfig.deferral === 'rotation';
  const domains = rotate(cycle, rotation ? tieHash(seed, 'deferral:domains') : 0);
  const stage1Domains = domains.slice(0, Math.min(s1, domains.length));
  const deferredDomains = domains.slice(stage1Domains.length);
  const constructs = rotate(model.constructIds, rotation ? tieHash(seed, 'deferral:constructs') : 0);
  const constructSlots = Math.max(0, Math.min(constructs.length, s2 - model.facetIds.length));
  const stage2Constructs = constructs.slice(0, constructSlots);
  const facets = model.facetIds.slice(0, s2);
  const stage2Order: string[] = [];
  for (let i = 0; i < Math.max(facets.length, stage2Constructs.length); i += 1) {
    if (i < facets.length) stage2Order.push(facets[i]!);
    if (i < stage2Constructs.length) stage2Order.push(stage2Constructs[i]!);
  }
  return Object.freeze({
    stage1Domains: Object.freeze(stage1Domains),
    deferredDomains: Object.freeze(deferredDomains),
    stage2Order: Object.freeze(stage2Order),
    deferredConstructs: Object.freeze(constructs.slice(constructSlots)),
  });
}

/** The fixed Stage 1 order never puts two domains of a designated pair next to each other. */
export function stage1AdjacencyViolations(engine: AdaptiveEngine, plan: FoundationPlan): string[] {
  const conflicts = adjacencyConflicts(engine.profiles, engine.pairs);
  return [...adjacencyViolations(plan.stage1Domains, conflicts), ...adjacencyViolations(plan.deferredDomains, conflicts)];
}

interface Need {
  readonly targetId: string;
  readonly rank: number;
  readonly pairId?: string;
}

const SCREENING_CLASSES: readonly PriorityClass[] = ['foundation', 'deferred_screening', 'deferred_construct'];
const DISCOVERY_CLASSES: readonly PriorityClass[] = ['discovery_priority', 'discovery_overflow', 'remaining_discovery'];

/** Mutable state of one replay. Never escapes this module except as a frozen snapshot. */
class Run {
  readonly engine: AdaptiveEngine;
  readonly log: readonly AdaptiveResponse[];
  readonly plan: FoundationPlan;
  readonly counts = new Map<string, TargetCounts>();
  readonly presented: string[] = [];
  readonly usedGroups = new Set<string>();
  readonly discoveryOffered = new Set<string>();
  readonly trace: TraceEntry[] = [];
  readonly events: ExhaustionEvent[] = [];
  readonly eventKeys = new Set<string>();
  readonly learning: { itemId: string; category: number | null }[] = [];
  readonly experience: { itemId: string; optionId: string | null }[] = [];
  scoredPresented = 0;
  discoveryUsedInStage = 0;
  lastNonEvidenceTarget: string | null = null;
  pending: NextStep | undefined;
  /** Set only by explainSession. */
  diag: { selections: SelectionDiagnostic[]; stages: StageDiagnostic[] } | null = null;
  nextDiag: Omit<SelectionDiagnostic, 'position' | 'stage' | 'priorityClass' | 'targetId' | 'itemId'> | null = null;
  lastPickCode: ExhaustionCode | null = null;

  constructor(engine: AdaptiveEngine, log: readonly AdaptiveResponse[]) {
    assertReleaseIntegrity(engine.model, engine.policy);
    assertPolicyIdentity(engine);
    this.engine = engine;
    this.log = log;
    this.plan = planFoundation(engine);
  }

  get policy(): SelectionPolicy {
    return this.engine.policy;
  }

  get model(): ItemModel {
    return this.engine.model;
  }

  countsOf = (targetId: string): TargetCounts => this.counts.get(targetId) ?? EMPTY_COUNTS;

  cap(targetId: string): number {
    const ch = targetChannel(this.model, targetId);
    return ch === 'domain' ? this.policy.cap.domain : ch === 'facet' ? this.policy.cap.facet : this.policy.cap.construct;
  }

  closed(targetId: string): boolean {
    const c = this.countsOf(targetId);
    return answeredCount(c) >= this.cap(targetId) || c.S + c.U > this.policy.maxNonEvidenceRetriesPerTarget || c.exhausted;
  }

  eligible(item: AdaptiveItem): boolean {
    // Student release: the status alone is never enough; the item needs verified expert-review evidence.
    return admissibleUnder(item, this.policy);
  }

  ineligibleReason(item: AdaptiveItem): string {
    if (!meetsReleaseStatus(item.lifecycle, this.policy.minReleaseStatus)) return `review status "${item.lifecycle}" is below the policy minimum "${this.policy.minReleaseStatus}"`;
    return `no verified expert-review evidence: ${releaseEvidence(item).reasons[0] ?? 'unknown'}`;
  }

  bands(): readonly BandedCareer[] {
    return bandCareers(this.engine.profiles, this.countsOf, this.policy.strongerMinPerCore);
  }

  /** Offers an item at the next position: consumes the logged response, or records it as the pending step. */
  offer(item: AdaptiveItem, stage: SessionStage, priorityClass: PriorityClass, need: Need | null, sortKey: readonly (string | number)[]): boolean {
    const position = this.presented.length;
    const trace: TraceEntry = Object.freeze({ position, stage, priorityClass, targetId: need?.targetId ?? item.targetId, ...(need?.pairId !== undefined ? { pairId: need.pairId } : {}), itemId: item.id, sortKey: Object.freeze([...sortKey]) });
    const allowNotTriedYet = item.kind === 'rating' && (this.policy.notTriedYetChannels as readonly string[]).includes(item.channel);
    if (position >= this.log.length) {
      this.pending = Object.freeze({ kind: 'present', item, trace, allowNotTriedYet, stage });
      return false;
    }
    const response = this.log[position]!;
    if (response.itemId !== item.id) throw new LogMismatchError(`Response ${position + 1} is for "${response.itemId}" but the session presented "${item.id}".`);
    const problem = responseProblem(item, response, allowNotTriedYet);
    if (problem !== undefined) throw new LogMismatchError(`Response ${position + 1}: ${problem}`);
    this.presented.push(item.id);
    this.usedGroups.add(item.similarityGroup);
    this.trace.push(trace);
    if (this.diag !== null) {
      const d = this.nextDiag ?? { rule: 'report-only block (fixed: learning ratings, then one experience item)', classesTried: [], candidates: [] };
      this.diag.selections.push(Object.freeze({ position, stage, priorityClass, targetId: trace.targetId, itemId: item.id, ...d }));
    }
    this.nextDiag = null;
    if (DISCOVERY_CLASSES.includes(priorityClass) && item.targetId !== null) this.discoveryOffered.add(item.targetId);
    if (priorityClass === 'discovery_priority') this.discoveryUsedInStage += 1;
    this.apply(item, response);
    return true;
  }

  apply(item: AdaptiveItem, response: AdaptiveResponse): void {
    this.lastNonEvidenceTarget = null;
    if (item.kind === 'experience') {
      this.experience.push({ itemId: item.id, optionId: response.status === 'answered' && 'optionId' in response ? response.optionId : null });
      return;
    }
    if (item.channel === 'learning') {
      this.learning.push({ itemId: item.id, category: response.status === 'answered' && 'category' in response ? response.category : null });
      return;
    }
    const t = item.targetId;
    if (t === null) return;
    this.scoredPresented += 1;
    const c = this.countsOf(t);
    if (response.status === 'answered' && 'category' in response) {
      this.counts.set(t, addAnswer(c, responseClass(response.category, item.labels.length, item.keyedHigh)));
    } else if (response.status === 'not_tried_yet') {
      this.counts.set(t, Object.freeze({ ...c, U: c.U + 1 }));
      this.lastNonEvidenceTarget = t;
    } else {
      this.counts.set(t, Object.freeze({ ...c, S: c.S + 1 }));
      this.lastNonEvidenceTarget = t;
    }
  }

  /** First eligible screening item for a target (the provisional foundation item first). */
  screeningItem(targetId: string, stage: StageId): AdaptiveItem | undefined {
    const items = (this.model.ratingsByTarget.get(targetId) ?? []).filter((i) => this.eligible(i) && i.stages.includes(stage) && !this.presented.includes(i.id) && !this.usedGroups.has(i.similarityGroup));
    return items.find((i) => i.foundation) ?? items[0];
  }

  /** Candidate items for a need, best first (D2 item ordering); logs an exhaustion event when there are none. */
  pick(need: Need, stage: StageId, priorityClass: PriorityClass): { item: AdaptiveItem; key: (string | number)[] } | undefined {
    const pool = this.model.ratingsByTarget.get(need.targetId) ?? [];
    const unpresented = pool.filter((i) => this.eligible(i) && !this.presented.includes(i.id));
    const candidates = unpresented.filter((i) => i.stages.includes(stage) && !this.usedGroups.has(i.similarityGroup));
    if (candidates.length === 0) {
      const remaining = unpresented.filter((i) => i.stages.some((s) => s >= stage));
      let code: ExhaustionCode;
      if (remaining.length === 0) code = 'POOL_EXHAUSTED';
      else if (remaining.some((i) => !this.usedGroups.has(i.similarityGroup))) code = 'STAGE_INELIGIBLE';
      else code = 'SIMILARITY_BLOCKED';
      this.lastPickCode = code;
      if (code === 'POOL_EXHAUSTED') this.counts.set(need.targetId, Object.freeze({ ...this.countsOf(need.targetId), exhausted: true }));
      const key = `${stage}|${need.targetId}|${code}`;
      if (!this.eventKeys.has(key)) {
        this.eventKeys.add(key);
        this.events.push(Object.freeze({ position: this.presented.length, stage, targetId: need.targetId, code }));
      }
      return undefined;
    }
    const screening = SCREENING_CLASSES.includes(priorityClass);
    const keyed = candidates.map((item) => ({ item, key: [screening && item.foundation ? 0 : 1, tieHash(this.engine.seed, item.id), item.id] as (string | number)[] }));
    keyed.sort((a, b) => compareKeys(a.key, b.key));
    return keyed[0];
  }

  /** D2 need ordering: (need rank, tieHash(seed, target), target). */
  orderNeeds(needs: Need[]): Need[] {
    return needs
      .filter((n) => n.targetId !== this.lastNonEvidenceTarget && !this.closed(n.targetId))
      .map((n) => ({ n, key: [n.rank, tieHash(this.engine.seed, n.targetId), n.targetId] as (string | number)[] }))
      .sort((a, b) => compareKeys(a.key, b.key))
      .map((x) => x.n);
  }

  // ---- Needs per priority class -----------------------------------------

  untouched(t: string): boolean {
    const c = this.countsOf(t);
    return answeredCount(c) + c.S + c.U === 0;
  }

  deferredScreeningNeeds(targets: readonly string[]): Need[] {
    return targets.flatMap((t, i) => (this.untouched(t) ? [{ targetId: t, rank: i }] : []));
  }

  coverageRetryNeeds(targets: readonly string[]): Need[] {
    return targets.flatMap((t) => (targetStatus(this.countsOf(t)) === 'skipped' ? [{ targetId: t, rank: 0 }] : []));
  }

  discoveryNeeds(includeSingleAnswers: boolean): Need[] {
    return this.model.domainIds.flatMap((t) => {
      if (this.discoveryOfferedCount(t) >= this.policy.maxDiscoveryPerTarget) return [];
      const c = this.countsOf(t);
      const s = targetStatus(c);
      if (s === 'unfamiliar') return [{ targetId: t, rank: 0 }];
      if (includeSingleAnswers && answeredCount(c) === 1 && s === 'middle') return [{ targetId: t, rank: 1 }];
      if (includeSingleAnswers && answeredCount(c) === 1 && s === 'low') return [{ targetId: t, rank: 2 }];
      return [];
    });
  }

  discoveryOfferedCount(t: string): number {
    return this.discoveryOffered.has(t) ? 1 : 0;
  }

  depthNeeds(targets: readonly string[]): Need[] {
    return targets.flatMap((t) => {
      const c = this.countsOf(t);
      return targetStatus(c) === 'high' && answeredCount(c) === 1 ? [{ targetId: t, rank: 0 }] : [];
    });
  }

  tieBreakNeeds(targets: readonly string[]): Need[] {
    return targets.flatMap((t) => {
      const c = this.countsOf(t);
      const s = targetStatus(c);
      return (s === 'leaning_high' || s === 'leaning_low') && answeredCount(c) === 2 ? [{ targetId: t, rank: 0 }] : [];
    });
  }

  /** D3: contested pairs, ordered; domain needs first (one Need list), then explanatory facet needs. */
  contrastNeeds(): { domain: Need[]; facet: Need[] } {
    const bandOf = new Map(this.bands().map((b) => [b.profile.id, b.band] as const));
    const live: readonly CareerBand[] = ['stronger', 'promising', 'possible_alternative'];
    const strongish: readonly CareerBand[] = ['stronger', 'promising'];
    const contested = this.engine.pairs.filter((p) => p.careers.every((c) => live.includes(bandOf.get(c) ?? 'insufficient_evidence')));
    const domainNeedOf = (t: string): boolean => {
      const c = this.countsOf(t);
      const s = targetStatus(c);
      return !this.closed(t) && (answeredCount(c) < 2 || ((s === 'leaning_high' || s === 'leaning_low') && answeredCount(c) < this.cap(t)));
    };
    const ordered = contested
      .map((p) => ({
        p,
        strong: p.careers.filter((c) => strongish.includes(bandOf.get(c) ?? 'insufficient_evidence')).length,
        unmet: p.domainTargets.filter(domainNeedOf).length,
      }))
      .sort((a, b) => b.strong - a.strong || b.unmet - a.unmet || a.p.pairNumber - b.p.pairNumber || (a.p.id < b.p.id ? -1 : a.p.id > b.p.id ? 1 : 0));
    const domain: Need[] = [];
    const facet: Need[] = [];
    let rank = 0;
    for (const { p } of ordered) {
      const targets = p.domainTargets.filter(domainNeedOf).sort((a, b) => answeredCount(this.countsOf(a)) - answeredCount(this.countsOf(b)));
      for (const t of targets) domain.push({ targetId: t, rank: rank++, pairId: p.id });
    }
    for (const { p } of ordered) {
      for (const f of p.facetTargets) if (answeredCount(this.countsOf(f)) < 2) facet.push({ targetId: f, rank: rank++, pairId: p.id });
    }
    return { domain, facet };
  }

  facetSecondNeeds(): Need[] {
    const facets = new Set<string>();
    for (const b of this.bands()) if (b.band === 'stronger' || b.band === 'promising') for (const t of b.profile.facetTendencies) facets.add(t.facetId);
    return [...facets].flatMap((f) => (answeredCount(this.countsOf(f)) === 1 ? [{ targetId: f, rank: 0 }] : []));
  }

  coreDepthNeeds(): Need[] {
    const cores = new Set<string>();
    for (const b of this.bands()) if (b.band === 'stronger' || b.band === 'promising' || b.band === 'possible_alternative') for (const d of b.profile.coreDomains) cores.add(d);
    const list = [...cores];
    return [...this.depthNeeds(list), ...this.tieBreakNeeds(list)];
  }

  /** The class order for a stage. Each entry yields needs lazily (state changes after every item). */
  classes(stage: StageId): readonly (readonly [PriorityClass, () => Need[]])[] {
    const domains = this.model.domainIds;
    const deferred: readonly [PriorityClass, () => Need[]] = ['deferred_screening', () => this.deferredScreeningNeeds(this.plan.deferredDomains)];
    if (stage === 3) {
      return [
        deferred,
        ['coverage_retry', () => this.coverageRetryNeeds(domains)],
        ['discovery_priority', () => (this.discoveryUsedInStage < this.policy.discoveryReservedSlots ? this.discoveryNeeds(true) : [])],
        ['depth', () => this.depthNeeds(domains)],
        ['tie_break', () => this.tieBreakNeeds(domains)],
        ['discovery_overflow', () => this.discoveryNeeds(this.policy.lowSingleAnswerRecheck)],
      ];
    }
    if (stage === 4) {
      return [
        ['contrast_domain', () => this.contrastNeeds().domain],
        ['contrast_facet', () => this.contrastNeeds().facet],
        deferred,
        ['coverage_retry', () => this.coverageRetryNeeds(domains)],
        ['depth', () => this.depthNeeds(domains)],
        ['tie_break', () => this.tieBreakNeeds(domains)],
        ['facet_second', () => this.facetSecondNeeds()],
      ];
    }
    return [
      deferred,
      ['coverage_retry', () => this.coverageRetryNeeds(domains)],
      ['core_depth', () => this.coreDepthNeeds()],
      ['deferred_construct', () => this.deferredScreeningNeeds(this.plan.deferredConstructs)],
      ['construct_facet_retry', () => this.coverageRetryNeeds([...this.model.constructIds, ...this.model.facetIds])],
      ['remaining_discovery', () => this.discoveryNeeds(this.policy.lowSingleAnswerRecheck)],
    ];
  }

  selectNext(stage: StageId): { item: AdaptiveItem; cls: PriorityClass; need: Need; key: (string | number)[] } | undefined {
    const tried: ClassDiagnostic[] | null = this.diag !== null ? [] : null;
    for (const [cls, needsOf] of this.classes(stage)) {
      const raw = needsOf();
      const ordered = this.orderNeeds(raw);
      const nd: NeedDiagnostic[] | null = tried !== null ? raw.filter((n) => !ordered.includes(n)).map((n) => this.needDiag(n, this.closed(n.targetId) ? 'closed' : 'just_non_evidence')) : null;
      for (let i = 0; i < ordered.length; i += 1) {
        const need = ordered[i]!;
        const candidates = tried !== null ? this.candidateReport(need.targetId, stage, cls) : null;
        const picked = this.pick(need, stage, cls);
        if (picked !== undefined) {
          if (tried !== null && nd !== null && candidates !== null) {
            nd.push(this.needDiag(need, 'selected'));
            for (const later of ordered.slice(i + 1)) nd.push(this.needDiag(later, 'not_reached'));
            tried.push(Object.freeze({ priorityClass: cls, needs: Object.freeze(nd) }));
            this.nextDiag = { rule: ADAPTIVE_ORDER_RULE, classesTried: Object.freeze(tried), candidates: Object.freeze(candidates.map((c) => (c.itemId === picked.item.id ? Object.freeze({ ...c, status: 'selected' as const }) : c))) };
          }
          return { item: picked.item, cls, need, key: picked.key };
        }
        if (nd !== null) nd.push(this.needDiag(need, 'no_candidate', this.lastPickCode ?? undefined));
      }
      if (tried !== null && nd !== null) tried.push(Object.freeze({ priorityClass: cls, needs: Object.freeze(nd) }));
    }
    this.lastStageCheck = tried;
    return undefined;
  }

  lastStageCheck: ClassDiagnostic[] | null = null;

  needDiag(n: Need, outcome: NeedOutcome, detail?: string): NeedDiagnostic {
    let why = detail;
    if (outcome === 'closed') {
      const c = this.countsOf(n.targetId);
      why = answeredCount(c) >= this.cap(n.targetId) ? `cap reached (${answeredCount(c)} answers, cap ${this.cap(n.targetId)})` : c.exhausted ? 'pool exhausted' : `${c.S + c.U} skip/not-tried responses (limit ${this.policy.maxNonEvidenceRetriesPerTarget})`;
    }
    if (outcome === 'just_non_evidence') why = 'the previous question for this target was skipped or not tried; never retried immediately';
    return Object.freeze({ targetId: n.targetId, rank: n.rank, ...(n.pairId !== undefined ? { pairId: n.pairId } : {}), outcome, ...(why !== undefined ? { detail: why } : {}) });
  }

  /** Every item in a target's pool with the actual reason it can or cannot be asked now (pure; mirrors pick()). */
  candidateReport(targetId: string, stage: StageId, priorityClass: PriorityClass | 'fixed'): CandidateDiagnostic[] {
    const screening = priorityClass === 'fixed' || SCREENING_CLASSES.includes(priorityClass);
    return (this.model.ratingsByTarget.get(targetId) ?? []).map((item): CandidateDiagnostic => {
      if (!this.eligible(item)) return Object.freeze({ itemId: item.id, status: 'excluded', reason: this.ineligibleReason(item) });
      if (this.presented.includes(item.id)) return Object.freeze({ itemId: item.id, status: 'excluded', reason: 'already asked in this session' });
      if (!item.stages.includes(stage)) return Object.freeze({ itemId: item.id, status: 'excluded', reason: `not eligible in stage ${stage}` });
      if (this.usedGroups.has(item.similarityGroup)) {
        const by = this.presented.find((id) => this.model.byId.get(id)?.similarityGroup === item.similarityGroup);
        return Object.freeze({ itemId: item.id, status: 'excluded', reason: `similarity group "${item.similarityGroup}" already used by ${by ?? 'an earlier question'}` });
      }
      const key = priorityClass === 'fixed' ? [item.foundation ? 0 : 1] : [screening && item.foundation ? 0 : 1, tieHash(this.engine.seed, item.id), item.id];
      return Object.freeze({ itemId: item.id, status: 'candidate', sortKey: Object.freeze(key) });
    });
  }

  /** Runs the stage machine until the log is used up (pending step) or the session is complete. */
  run(): NextStep {
    const max = this.policy.maxQuestions;
    // Release gate: when no scored item meets minReleaseStatus, nothing can be asked. This is not pool
    // exhaustion (no area "ran out"), so no exhaustion events are logged and every area stays "none".
    if (!this.model.items.some((i) => i.kind === 'rating' && i.channel !== 'learning' && this.eligible(i))) return Object.freeze({ kind: 'complete' });
    const block = this.policy.reportOnlyBlock.learningRatings + this.policy.reportOnlyBlock.experienceItems;
    // Stage 1 and 2: fixed screening.
    for (const [stage, targets] of [[1, this.plan.stage1Domains], [2, this.plan.stage2Order]] as const) {
      for (const t of targets) {
        const candidates = this.diag !== null ? this.candidateReport(t, stage, 'fixed') : null;
        const item = this.screeningItem(t, stage);
        if (item !== undefined && candidates !== null) {
          this.nextDiag = { rule: FIXED_ORDER_RULE, classesTried: [], candidates: Object.freeze(candidates.map((c) => (c.itemId === item.id ? Object.freeze({ ...c, status: 'selected' as const }) : c))) };
        }
        if (item === undefined) {
          this.pick({ targetId: t, rank: 0 }, stage, 'foundation'); // logs the exhaustion event
          continue;
        }
        if (!this.offer(item, stage, 'foundation', { targetId: t, rank: 0 }, [0, t])) return this.pending!;
      }
    }
    // Stages 3–5: adaptive.
    let carry = 0;
    for (const stage of [3, 4, 5] as const) {
      const size = this.policy.stageConfig.sizes[stage - 1]!;
      const budget = size + (this.policy.carryForward ? carry : 0) - (stage === 5 ? block : 0);
      this.discoveryUsedInStage = 0;
      let used = 0;
      let ended: StageDiagnostic['endReason'] = 'budget_used';
      this.lastStageCheck = null;
      while (used < budget && this.presented.length < max - block) {
        const next = this.selectNext(stage);
        if (next === undefined) {
          ended = 'no_remaining_needs';
          break;
        }
        if (!this.offer(next.item, stage, next.cls, next.need, next.key)) return this.pending!;
        used += 1;
      }
      if (ended !== 'no_remaining_needs' && used < budget) ended = 'question_limit';
      if (this.diag !== null) {
        this.diag.stages.push(Object.freeze({ stage, size, carryIn: this.policy.carryForward ? carry : 0, reservedForReportOnly: stage === 5 ? block : 0, budget, used, endReason: ended, finalCheck: Object.freeze(ended === 'no_remaining_needs' ? [...(this.lastStageCheck ?? [])] : []) }));
      }
      carry = Math.max(0, budget - used);
    }
    // Report-only block: learning ratings, then one experience item (descriptive only).
    const learning = this.reportOnlyLearning();
    for (const item of learning) {
      if (this.presented.length >= max) break;
      if (!this.offer(item, 'report_only', 'report_only', null, [tieHash(this.engine.seed, item.id), item.id])) return this.pending!;
    }
    const exp = this.reportOnlyExperience();
    if (exp !== undefined && this.presented.length < max) {
      if (!this.offer(exp, 'report_only', 'report_only', null, [exp.targetId ?? '', exp.id])) return this.pending!;
    }
    return Object.freeze({ kind: 'complete' });
  }

  reportOnlyLearning(): AdaptiveItem[] {
    const out: AdaptiveItem[] = [];
    const groups = new Set<string>();
    const sorted = this.model.learningItems
      .filter((i) => this.eligible(i) && !this.presented.includes(i.id) && !this.usedGroups.has(i.similarityGroup))
      .map((item) => ({ item, key: [tieHash(this.engine.seed, item.id), item.id] as (string | number)[] }))
      .sort((a, b) => compareKeys(a.key, b.key));
    for (const { item } of sorted) {
      if (out.length >= this.policy.reportOnlyBlock.learningRatings) break;
      if (groups.has(item.similarityGroup)) continue;
      groups.add(item.similarityGroup);
      out.push(item);
    }
    return out;
  }

  /**
   * One existing experience single-select, about the core area of the first
   * career (alphabetically) in the most supportive non-empty band among
   * stronger / promising / possible; otherwise chosen by the seeded hash.
   * Stand-in for the R2.1 experience checklist, which does not exist yet.
   */
  reportOnlyExperience(): AdaptiveItem | undefined {
    if (this.policy.reportOnlyBlock.experienceItems < 1) return undefined;
    const items = this.model.experienceItems.filter((i) => this.eligible(i) && !this.presented.includes(i.id));
    if (items.length === 0) return undefined;
    const bands = this.bands();
    for (const band of ['stronger', 'promising', 'possible_alternative'] as const) {
      const careers = bands.filter((b) => b.band === band).map((b) => b.profile).sort((a, b) => a.name.localeCompare(b.name));
      for (const career of careers) {
        for (const d of career.coreDomains) {
          const found = items.find((i) => i.targetId === d);
          if (found !== undefined) return found;
        }
      }
    }
    return [...items].sort((a, b) => compareKeys([tieHash(this.engine.seed, a.id), a.id], [tieHash(this.engine.seed, b.id), b.id]))[0];
  }
}

export function compareKeys(a: readonly (string | number)[], b: readonly (string | number)[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const x = a[i];
    const y = b[i];
    if (x === y) continue;
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    return String(x) < String(y) ? -1 : 1;
  }
  return 0;
}

/** Why a response cannot be recorded for an item, or undefined when it can. */
export function responseProblem(item: AdaptiveItem, response: AdaptiveResponse, allowNotTriedYet: boolean): string | undefined {
  if (response.itemId !== item.id) return `the response is for "${response.itemId}", not "${item.id}".`;
  switch (response.status) {
    case 'skipped':
      return undefined;
    case 'not_tried_yet':
      return allowNotTriedYet ? undefined : `"Not tried yet" is not offered for "${item.id}".`;
    case 'answered':
      if (item.kind === 'experience') {
        return 'optionId' in response && item.optionIds.includes(response.optionId) ? undefined : `choose one of the options for "${item.id}".`;
      }
      if (!('category' in response) || !Number.isInteger(response.category) || response.category < 1 || response.category > item.labels.length) {
        return `the answer must be a whole number from 1 to ${item.labels.length}.`;
      }
      return undefined;
    default:
      return 'unknown response status.';
  }
}

/** Replays a response log and returns the session state and the next step. Throws LogMismatchError on an inconsistent log. */
export function replaySession(engine: AdaptiveEngine, log: readonly AdaptiveResponse[]): SessionSnapshot {
  return snapshotOf(new Run(engine, log), log);
}

/**
 * Development explanation: replays the log exactly as replaySession does, and also
 * records, for every question, the classes and needs checked, each candidate item
 * with its actual exclusion reason or sort key, and each adaptive stage's budget.
 */
export function explainSession(engine: AdaptiveEngine, log: readonly AdaptiveResponse[]): SessionExplanation {
  const run = new Run(engine, log);
  run.diag = { selections: [], stages: [] };
  const snapshot = snapshotOf(run, log);
  return Object.freeze({ snapshot, selections: Object.freeze([...run.diag.selections]), stages: Object.freeze([...run.diag.stages]) });
}

function snapshotOf(run: Run, log: readonly AdaptiveResponse[]): SessionSnapshot {
  const next = run.run();
  if (next.kind === 'complete' && run.presented.length < log.length) {
    throw new LogMismatchError(`The log has ${log.length} responses but the session ended after ${run.presented.length}.`);
  }
  return Object.freeze({
    next,
    plan: run.plan,
    counts: new Map(run.counts),
    trace: Object.freeze([...run.trace]),
    events: Object.freeze([...run.events]),
    log: Object.freeze([...log]),
    learning: Object.freeze(run.learning.map((l) => Object.freeze({ ...l }))),
    experience: Object.freeze(run.experience.map((e) => Object.freeze({ ...e }))),
    presentedCount: run.presented.length,
    scoredPresented: run.scoredPresented,
  });
}

export type SubmitResult = { readonly ok: true; readonly log: readonly AdaptiveResponse[]; readonly snapshot: SessionSnapshot } | { readonly ok: false; readonly message: string };

/** Records one response to the pending question. Never changes the given log. */
export function submitResponse(engine: AdaptiveEngine, snapshot: SessionSnapshot, response: AdaptiveResponse): SubmitResult {
  const next = snapshot.next;
  if (next.kind !== 'present') return { ok: false, message: 'The session is complete; no question is waiting for an answer.' };
  const problem = responseProblem(next.item, response, next.allowNotTriedYet);
  if (problem !== undefined) return { ok: false, message: `Cannot record this answer: ${problem}` };
  const log = Object.freeze([...snapshot.log, Object.freeze({ ...response })]);
  return { ok: true, log, snapshot: replaySession(engine, log) };
}

/** Everything needed to reproduce a session (D2): no student identity data. */
export interface SessionRecord {
  readonly bankHash: string;
  readonly policyHash: string;
  readonly policyId: string;
  readonly seed: string;
  readonly log: readonly AdaptiveResponse[];
  readonly trace: readonly TraceEntry[];
  readonly events: readonly ExhaustionEvent[];
}

export function sessionRecord(engine: AdaptiveEngine, snapshot: SessionSnapshot): SessionRecord {
  return Object.freeze({ bankHash: engine.model.bankHash, policyHash: engine.policyHash, policyId: engine.policy.policyId, seed: engine.seed, log: snapshot.log, trace: snapshot.trace, events: snapshot.events });
}
