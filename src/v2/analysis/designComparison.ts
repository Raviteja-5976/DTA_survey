/**
 * DevTrack V2 — T4 adaptive design comparison (SYNTHETIC, analysis only).
 *
 * Runs deterministic synthetic respondents through the existing adaptive
 * engine under several documented design variants and summarises session
 * length, coverage, exposure, overlap and result stability.
 *
 * - SYNTHETIC DATA ONLY. Respondents are rules, not students. Nothing here is
 *   evidence about real students, validity, reliability or prediction.
 * - The production policy is untouched: variants are built in memory with
 *   `withPolicy` / `devDraftPolicy`. The engine default stays Configuration A.
 * - No variant is declared a winner. Decisions #1, #20 and #23 stay with the owner.
 * - Answer noise and profile levels are arbitrary simulation assumptions,
 *   recorded in ASSUMPTIONS; they are not estimates of real answer behaviour.
 */
import { createAdaptiveEngine, type AdaptiveResponse } from '../adaptive/engine.ts';
import type { AdaptiveItem, ItemModel } from '../adaptive/items.ts';
import { CONFIG_A, CONFIG_B, devDraftPolicy, fnv1a32, withPolicy, type SelectionPolicy } from '../adaptive/policy.ts';
import { randomRespondent, runSynthetic, type Respondent } from '../adaptive/simulation.ts';

// ---------------------------------------------------------------------------
// Variants (all documented options; none approved)
// ---------------------------------------------------------------------------

export interface DesignVariant {
  readonly id: string;
  readonly label: string;
  readonly source: string;
  readonly policy: SelectionPolicy;
}

export function designVariants(): readonly DesignVariant[] {
  const a = devDraftPolicy(CONFIG_A);
  const b = devDraftPolicy(CONFIG_B);
  return Object.freeze([
    { id: 'A-rotation', label: 'A 10x5, seeded deferral, re-check on (CURRENT DEFAULT)', source: 'policy.ts defaults; #1, #20, #23 unresolved', policy: a },
    { id: 'A-fixed', label: 'A 10x5, fixed deferral, re-check on', source: '#23 option "fixed" (supported by policy.ts)', policy: withPolicy(a, { stageConfig: Object.freeze({ ...CONFIG_A, deferral: 'fixed' as const }) }) },
    { id: 'A-norecheck', label: 'A 10x5, seeded deferral, re-check off', source: '#20 alternative', policy: withPolicy(a, { lowSingleAnswerRecheck: false }) },
    { id: 'B', label: 'B 15/14/7/7/7, re-check on', source: 'R2.1 / auditor recommendation (#1 option B)', policy: b },
    { id: 'B-norecheck', label: 'B 15/14/7/7/7, re-check off', source: '#1 option B + #20 alternative', policy: withPolicy(b, { lowSingleAnswerRecheck: false }) },
  ]);
}

// ---------------------------------------------------------------------------
// Synthetic respondents
// ---------------------------------------------------------------------------

export const ASSUMPTIONS: readonly string[] = Object.freeze([
  'Each profile is a rule: a base level (1-5) per interest area; areas not listed have base 2. Thinking and work-style ratings have base 3.',
  'Noise: for noisy profiles each rating answer is the base plus a deterministic offset from hash(seed, item): -1 (25%), 0 (50%), +1 (25%), clamped to 1-5. This is an arbitrary assumption, not an estimate of real answer behaviour.',
  'Uniform profiles (all high / middle / low) have no noise.',
  'Report-only items: learning ratings answer 4; experience items choose the first option ("Not tried yet"). They never affect career results.',
  'Each run uses its own session seed, as different students would; the same seeds are used for every variant so variants are compared on identical respondents.',
  'Career results are "leading" when the band is stronger or promising (the report\'s "leading directions").',
]);

function offset(seed: string, itemId: string): number {
  const h = fnv1a32(`${seed}|${itemId}`) % 4;
  return h === 0 ? -1 : h === 3 ? 1 : 0;
}
const clamp = (n: number): number => Math.max(1, Math.min(5, n));

function reportOnly(item: AdaptiveItem): AdaptiveResponse | undefined {
  if (item.kind === 'experience') return { itemId: item.id, status: 'answered', optionId: item.optionIds[0] ?? '' };
  if (item.channel === 'learning') return { itemId: item.id, status: 'answered', category: 4 };
  return undefined;
}

export interface ProfileOptions {
  readonly levels: Readonly<Record<string, number>>;
  readonly otherDomains?: number;
  readonly nonDomain?: number;
  readonly noise?: boolean;
  readonly pSkip?: number;
  readonly pNotTried?: number;
  readonly quitAfter?: number;
}

/** A levels-based respondent with optional deterministic noise, skipping, "not tried yet" and early stop. */
export function levelRespondent(seed: string, o: ProfileOptions): Respondent {
  return (item, position, allowNotTriedYet) => {
    if (o.quitAfter !== undefined && position >= o.quitAfter) return 'quit';
    const fixed = reportOnly(item);
    if (fixed !== undefined) return fixed;
    const roll = (fnv1a32(`${seed}#${item.id}`) % 1000) / 1000;
    if (o.pSkip !== undefined && roll < o.pSkip) return { itemId: item.id, status: 'skipped' };
    if (allowNotTriedYet && o.pNotTried !== undefined && roll < (o.pSkip ?? 0) + o.pNotTried) return { itemId: item.id, status: 'not_tried_yet' };
    const base = item.channel === 'domain' ? o.levels[item.targetId ?? ''] ?? o.otherDomains ?? 2 : o.nonDomain ?? 3;
    const category = clamp(base + (o.noise === false ? 0 : offset(seed, item.id)));
    return { itemId: item.id, status: 'answered', category: Math.min(category, item.labels.length) };
  };
}

export interface ComparisonProfile {
  readonly id: string;
  readonly description: string;
  readonly make: (seed: string) => Respondent;
  /** Careers a reader would expect among the leading directions (a software sanity check, not a validity claim). */
  readonly expectedLeading?: readonly string[];
}

const lv = (levels: Record<string, number>, extra: Omit<ProfileOptions, 'levels'> = {}) => (seed: string): Respondent => levelRespondent(seed, { levels, ...extra });

export function comparisonProfiles(): readonly ComparisonProfile[] {
  return Object.freeze([
    { id: 'frontend', description: 'Strong UI/front-end interest (ui 5, design 4)', make: lv({ ui_frontend: 5, visual_interaction_design: 4 }), expectedLeading: ['frontend-engineer'] },
    { id: 'backend', description: 'Strong back-end interest (server 5, data 4)', make: lv({ server_apis: 5, data_pipelines: 4 }), expectedLeading: ['backend-engineer'] },
    { id: 'full-stack', description: 'Strong front-end AND back-end interest (ui 5, server 5)', make: lv({ ui_frontend: 5, server_apis: 5 }), expectedLeading: ['full-stack-engineer'] },
    { id: 'ai-ml', description: 'AI/ML interest (AI apps 5, ML 5, data 4)', make: lv({ ai_applications: 5, ml_modeling: 5, data_pipelines: 4 }), expectedLeading: ['ai-engineer', 'ml-engineer'] },
    { id: 'data', description: 'Data interest (data 5, server 3, cloud 3)', make: lv({ data_pipelines: 5, server_apis: 3, cloud_infrastructure: 3 }), expectedLeading: ['data-engineer'] },
    { id: 'security', description: 'Cybersecurity interest (security 5, low-level 3)', make: lv({ security_defense: 5, low_level_systems: 3 }), expectedLeading: ['cybersecurity'] },
    { id: 'cloud-devops', description: 'Cloud/DevOps interest (cloud 5, automation 5)', make: lv({ cloud_infrastructure: 5, automation_reliability: 5 }), expectedLeading: ['cloud-engineer', 'devops-platform'] },
    { id: 'embedded', description: 'Robotics/embedded interest (embedded 5, low-level 4)', make: lv({ embedded_hardware: 5, low_level_systems: 4 }), expectedLeading: ['embedded-iot'] },
    { id: 'mixed', description: 'Mixed, unrelated moderate-high interests (design 4, security 4, data 4)', make: lv({ visual_interaction_design: 4, security_defense: 4, data_pipelines: 4 }) },
    { id: 'uniform-high', description: 'Top answer to everything (no noise)', make: lv({}, { otherDomains: 5, nonDomain: 5, noise: false }) },
    { id: 'uniform-middle', description: '"Somewhat" to everything (no noise)', make: lv({}, { otherDomains: 3, nonDomain: 3, noise: false }) },
    { id: 'uniform-low', description: 'Bottom answer to everything (no noise)', make: lv({}, { otherDomains: 1, nonDomain: 1, noise: false }) },
    { id: 'random', description: 'Seeded random answers, 5% skips, 5% "not tried yet"', make: (seed) => randomRespondent(seed, 0.05, 0.05) },
    { id: 'heavy-skip', description: 'Front-end profile, ~50% of questions skipped', make: lv({ ui_frontend: 5, visual_interaction_design: 4 }, { pSkip: 0.5 }), expectedLeading: ['frontend-engineer'] },
    { id: 'all-skip', description: 'Skips every question', make: () => (item) => ({ itemId: item.id, status: 'skipped' }) },
    { id: 'not-tried', description: 'Front-end profile, ~60% of interest questions "not tried yet"', make: lv({ ui_frontend: 5, visual_interaction_design: 4 }, { pNotTried: 0.6 }) },
    { id: 'stop-10', description: 'Front-end profile, stops after 10 questions', make: lv({ ui_frontend: 5, visual_interaction_design: 4 }, { quitAfter: 10 }) },
    { id: 'stop-20', description: 'Front-end profile, stops after 20 questions', make: lv({ ui_frontend: 5, visual_interaction_design: 4 }, { quitAfter: 20 }) },
    { id: 'stop-30', description: 'Front-end profile, stops after 30 questions', make: lv({ ui_frontend: 5, visual_interaction_design: 4 }, { quitAfter: 30 }) },
    { id: 'embedded-stop-20', description: 'Embedded profile, stops after 20 questions (embedded is always deferred under A-fixed)', make: lv({ embedded_hardware: 5, low_level_systems: 4 }, { quitAfter: 20 }), expectedLeading: ['embedded-iot'] },
  ] as ComparisonProfile[]);
}

// ---------------------------------------------------------------------------
// Metrics
// ---------------------------------------------------------------------------

export interface ProfileMetrics {
  readonly profileId: string;
  readonly runs: number;
  readonly questionsMean: number;
  readonly questionsMin: number;
  readonly questionsMax: number;
  /** Mean number of the 15 interest areas with at least one / at least two real answers. */
  readonly domainsAnswered1: number;
  readonly domainsAnswered2: number;
  readonly skippedMean: number;
  readonly notTriedMean: number;
  readonly leadingMean: number;
  /** Share of runs where every expected career was leading (undefined when no expectation). */
  readonly expectedHit: number | undefined;
  /** Mean pairwise Jaccard similarity of the leading set between runs (1 = identical every time). */
  readonly leadingStability: number;
  readonly frontendLeading: number;
  readonly backendLeading: number;
  readonly fullStackLeading: number;
  readonly lowDifferentiationRate: number;
  readonly insufficientMean: number;
  readonly earlySignRate: number;
}

export interface VariantMetrics {
  readonly variantId: string;
  readonly label: string;
  readonly source: string;
  readonly sessions: number;
  readonly profiles: readonly ProfileMetrics[];
  /** Over all sessions of the "typical" profiles (excludes all-skip and early stops). */
  readonly exposure: {
    readonly sessions: number;
    readonly itemsEverShown: number;
    readonly bankItemsUsable: number;
    readonly itemsInNearlyAll: number;
    readonly maxExposure: number;
    readonly meanPairwiseOverlap: number;
    readonly meanFirstDomainPosition: number;
  };
}

function jaccard(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  let shared = 0;
  for (const x of a) if (b.has(x)) shared++;
  return shared / (a.size + b.size - shared);
}
const mean = (xs: readonly number[]): number => (xs.length === 0 ? 0 : xs.reduce((s, x) => s + x, 0) / xs.length);
const r2 = (n: number): number => Math.round(n * 100) / 100;

const ATYPICAL = new Set(['all-skip', 'stop-10', 'stop-20', 'stop-30', 'embedded-stop-20']);

export function compareDesigns(model: ItemModel, runsPerProfile: number): readonly VariantMetrics[] {
  const out: VariantMetrics[] = [];
  for (const variant of designVariants()) {
    const profiles: ProfileMetrics[] = [];
    const exposureSets: Set<string>[] = [];
    const exposureCount = new Map<string, number>();
    const firstDomainPositions: number[] = [];
    let sessions = 0;
    for (const profile of comparisonProfiles()) {
      const q: number[] = [];
      const d1: number[] = [];
      const d2: number[] = [];
      const sk: number[] = [];
      const nt: number[] = [];
      const leadN: number[] = [];
      const leadingSets: Set<string>[] = [];
      let hit = 0;
      let fe = 0;
      let be = 0;
      let fs = 0;
      let lowDiff = 0;
      let early = 0;
      const insuff: number[] = [];
      for (let n = 0; n < runsPerProfile; n++) {
        const seed = `${profile.id}-${n}`;
        const engine = createAdaptiveEngine(model, variant.policy, seed);
        const r = runSynthetic(engine, profile.id, profile.make(seed));
        sessions++;
        const rep = r.report;
        q.push(rep.questionsPresented);
        d1.push(rep.domains.filter((d) => d.answered >= 1).length);
        d2.push(rep.domains.filter((d) => d.answered >= 2).length);
        sk.push(rep.skipped);
        nt.push(rep.notTriedYet);
        const leading = rep.careers.filter((c) => c.band === 'stronger' || c.band === 'promising');
        const set = new Set(leading.map((c) => c.careerId));
        leadingSets.push(set);
        leadN.push(set.size);
        if (profile.expectedLeading !== undefined && profile.expectedLeading.every((id) => set.has(id))) hit++;
        if (set.has('frontend-engineer')) fe++;
        if (set.has('backend-engineer')) be++;
        if (set.has('full-stack-engineer')) fs++;
        if (rep.flags.lowDifferentiation) lowDiff++;
        if (leading.some((c) => c.fewAnswers)) early++;
        insuff.push(rep.careers.filter((c) => c.band === 'insufficient_evidence').length);
        if (!ATYPICAL.has(profile.id)) {
          const ids = new Set(r.snapshot.trace.map((t) => t.itemId));
          exposureSets.push(ids);
          for (const id of ids) exposureCount.set(id, (exposureCount.get(id) ?? 0) + 1);
          const positions = new Map<string, number>();
          for (const t of r.snapshot.trace) {
            const item = model.byId.get(t.itemId);
            if (item?.channel === 'domain' && item.targetId !== null && !positions.has(item.targetId)) positions.set(item.targetId, t.position);
          }
          firstDomainPositions.push(mean([...positions.values()]));
        }
      }
      const pairSims: number[] = [];
      for (let i = 0; i < leadingSets.length; i++) for (let j = i + 1; j < leadingSets.length; j++) pairSims.push(jaccard(leadingSets[i] as Set<string>, leadingSets[j] as Set<string>));
      const runs = runsPerProfile;
      profiles.push({
        profileId: profile.id,
        runs,
        questionsMean: r2(mean(q)),
        questionsMin: Math.min(...q),
        questionsMax: Math.max(...q),
        domainsAnswered1: r2(mean(d1)),
        domainsAnswered2: r2(mean(d2)),
        skippedMean: r2(mean(sk)),
        notTriedMean: r2(mean(nt)),
        leadingMean: r2(mean(leadN)),
        expectedHit: profile.expectedLeading === undefined ? undefined : r2(hit / runs),
        leadingStability: r2(mean(pairSims)),
        frontendLeading: r2(fe / runs),
        backendLeading: r2(be / runs),
        fullStackLeading: r2(fs / runs),
        lowDifferentiationRate: r2(lowDiff / runs),
        insufficientMean: r2(mean(insuff)),
        earlySignRate: r2(early / runs),
      });
    }
    const overlaps: number[] = [];
    // Pairwise overlap across sessions (all pairs; deterministic).
    for (let i = 0; i < exposureSets.length; i++) for (let j = i + 1; j < exposureSets.length; j++) overlaps.push(jaccard(exposureSets[i] as Set<string>, exposureSets[j] as Set<string>));
    const nTypical = exposureSets.length;
    const usable = model.items.filter((i) => i.kind !== 'unused').length;
    out.push({
      variantId: variant.id,
      label: variant.label,
      source: variant.source,
      sessions,
      profiles,
      exposure: {
        sessions: nTypical,
        itemsEverShown: exposureCount.size,
        bankItemsUsable: usable,
        itemsInNearlyAll: [...exposureCount.values()].filter((c) => c >= 0.95 * nTypical).length,
        maxExposure: r2(Math.max(...exposureCount.values()) / Math.max(1, nTypical)),
        meanPairwiseOverlap: r2(mean(overlaps)),
        meanFirstDomainPosition: r2(mean(firstDomainPositions)),
      },
    });
  }
  return Object.freeze(out);
}

// ---------------------------------------------------------------------------
// Rendering (Markdown tables, so the output can be pasted into documentation)
// ---------------------------------------------------------------------------

const pct = (x: number | undefined): string => (x === undefined ? '–' : `${Math.round(x * 100)}%`);

export function renderDesignComparison(results: readonly VariantMetrics[], runsPerProfile: number): string {
  const L: string[] = [];
  L.push('# DevTrack V2 — adaptive design comparison (SYNTHETIC)');
  L.push('');
  L.push(`SYNTHETIC RESPONDENTS ONLY — not student data. ${runsPerProfile} runs per profile per variant; identical respondents across variants.`);
  L.push('');
  L.push('## Variants');
  L.push('');
  L.push('| Variant | Design | Source |');
  L.push('|---|---|---|');
  for (const v of results) L.push(`| ${v.variantId} | ${v.label} | ${v.source} |`);
  L.push('');
  L.push('## Exposure and overlap (typical profiles; excludes all-skip and early stops)');
  L.push('');
  L.push('| Variant | Sessions | Items ever shown / usable | Items in >=95% of sessions | Max exposure | Mean pairwise overlap | Mean position of first answer per area |');
  L.push('|---|---|---|---|---|---|---|');
  for (const v of results) {
    const e = v.exposure;
    L.push(`| ${v.variantId} | ${e.sessions} | ${e.itemsEverShown} / ${e.bankItemsUsable} | ${e.itemsInNearlyAll} | ${pct(e.maxExposure)} | ${e.meanPairwiseOverlap} | ${e.meanFirstDomainPosition} |`);
  }
  const profileIds = results[0]?.profiles.map((p) => p.profileId) ?? [];
  const table = (title: string, cell: (p: ProfileMetrics) => string): void => {
    L.push('');
    L.push(`## ${title}`);
    L.push('');
    L.push(`| Profile | ${results.map((v) => v.variantId).join(' | ')} |`);
    L.push(`|---|${results.map(() => '---').join('|')}|`);
    for (const id of profileIds) {
      L.push(`| ${id} | ${results.map((v) => { const p = v.profiles.find((x) => x.profileId === id); return p === undefined ? '' : cell(p); }).join(' | ')} |`);
    }
  };
  table('Questions per respondent (mean [min–max])', (p) => `${p.questionsMean} [${p.questionsMin}–${p.questionsMax}]`);
  table('Interest areas with >=1 / >=2 real answers (mean of 15)', (p) => `${p.domainsAnswered1} / ${p.domainsAnswered2}`);
  table('Expected career leading (share of runs)', (p) => pct(p.expectedHit));
  table('Leading-set stability across runs (mean pairwise Jaccard) and mean leading count', (p) => `${p.leadingStability} (${p.leadingMean})`);
  table('Frontend / Backend / Full Stack leading (share of runs)', (p) => `${pct(p.frontendLeading)} / ${pct(p.backendLeading)} / ${pct(p.fullStackLeading)}`);
  table('Low-differentiation flag rate / mean careers with insufficient evidence', (p) => `${pct(p.lowDifferentiationRate)} / ${p.insufficientMean}`);
  table('Runs with a leading result based on fewer than 2 core answers ("early sign")', (p) => pct(p.earlySignRate));
  table('Skipped / not-tried-yet answers (mean)', (p) => `${p.skippedMean} / ${p.notTriedMean}`);
  L.push('');
  L.push('## Assumptions');
  L.push('');
  for (const a of ASSUMPTIONS) L.push(`- ${a}`);
  return `${L.join('\n')}\n`;
}
