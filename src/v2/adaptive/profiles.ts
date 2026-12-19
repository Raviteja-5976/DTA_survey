/**
 * DevTrack V2 adaptive engine — career profiles and contrast pairs.
 *
 * Profiles are DERIVED from the existing validated career configuration
 * (src/v2/content/careerConfig.ts), so there is still one source of truth in
 * the repository (RD-5 is PROPOSED, not decided):
 *   core domains       = domainTiers 'P'   (identical to R2.1 E2 for all 16)
 *   supporting domains = domainTiers 'S'   (6 careers differ from R2.1 E2)
 *   facet tendencies   = facetTargets 'H' / 'L' (repository poles; 'M' = none)
 *   relevant constructs = constructTiers 'P'
 * Only core domains decide bands (R2.1 D6; decision #5 PROPOSED). Facets and
 * constructs produce notes only.
 *
 * Contrast pairs P1–P8 are the designated pairs of R2.1 E3 (RD-9 option 1a,
 * PROPOSED). P8 is expanded against the 13 "technical implementation" careers
 * proposed in E3 [EXPERT-REVIEW]. Domain contrast targets are computed as the
 * symmetric difference of the two careers' core sets (E2.3 V7), which
 * reproduces every E3 row.
 */
import type { V2Config } from '../contract/types.ts';

export interface CareerProfile {
  readonly id: string;
  readonly name: string;
  readonly coreDomains: readonly string[];
  readonly conjunctive: boolean;
  readonly supportingDomains: readonly string[];
  readonly facetTendencies: readonly { readonly facetId: string; readonly pole: 'high' | 'low' }[];
  readonly relevantConstructs: readonly string[];
}

export interface ContrastPair {
  /** 'P1'..'P7', or 'P8:<implementation career id>'. */
  readonly id: string;
  readonly pairNumber: number;
  readonly careers: readonly [string, string];
  readonly domainTargets: readonly string[];
  /** Explanatory only (CL-32): never changes a band. */
  readonly facetTargets: readonly string[];
}

export function buildCareerProfiles(config: V2Config): readonly CareerProfile[] {
  return Object.freeze(
    config.careers.map((c) => {
      const core = Object.entries(c.domainTiers).filter(([, t]) => t === 'P').map(([d]) => d);
      return Object.freeze({
        id: c.id,
        name: c.name,
        coreDomains: Object.freeze(core),
        conjunctive: core.length > 1,
        supportingDomains: Object.freeze(Object.entries(c.domainTiers).filter(([, t]) => t === 'S').map(([d]) => d)),
        facetTendencies: Object.freeze(
          Object.entries(c.facetTargets)
            .filter(([, level]) => level !== 'M')
            .map(([facetId, level]) => Object.freeze({ facetId, pole: level === 'H' ? ('high' as const) : ('low' as const) }))
        ),
        relevantConstructs: Object.freeze(Object.entries(c.constructTiers).filter(([, t]) => t === 'P').map(([id]) => id)),
      });
    })
  );
}

/** Designated pairs P1–P7 of R2.1 E3 (career IDs from careerConfig.ts) with their facet contrast targets. */
const DESIGNATED: readonly (readonly [number, string, string, readonly string[]])[] = [
  [1, 'ai-engineer', 'ml-engineer', []],
  [2, 'cloud-engineer', 'devops-platform', []],
  [3, 'systems-programmer', 'systems-architect', ['scope']],
  [4, 'frontend-engineer', 'mobile-engineering', []],
  [5, 'frontend-engineer', 'full-stack-engineer', ['scope']],
  [6, 'backend-engineer', 'full-stack-engineer', ['scope']],
  [7, 'qa-testing', 'devops-platform', []],
];

/** P8: Product Management against the 13 careers other than itself, UI/UX Design and Systems Architect. [EXPERT-REVIEW] */
export const P8_PRODUCT_CAREER = 'product-management';
export const P8_EXCLUDED = Object.freeze(['product-management', 'ui-ux-design', 'systems-architect']);

function symmetricDifference(a: readonly string[], b: readonly string[]): string[] {
  return [...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))];
}

export function buildContrastPairs(profiles: readonly CareerProfile[]): readonly ContrastPair[] {
  const byId = new Map(profiles.map((p) => [p.id, p] as const));
  const core = (id: string): readonly string[] => {
    const p = byId.get(id);
    if (p === undefined) throw new Error(`Contrast pair names unknown career "${id}".`);
    return p.coreDomains;
  };
  const pairs: ContrastPair[] = DESIGNATED.map(([n, a, b, facets]) =>
    Object.freeze({ id: `P${n}`, pairNumber: n, careers: Object.freeze([a, b]) as readonly [string, string], domainTargets: Object.freeze(symmetricDifference(core(a), core(b))), facetTargets: Object.freeze([...facets]) })
  );
  for (const p of profiles) {
    if (P8_EXCLUDED.includes(p.id)) continue;
    pairs.push(Object.freeze({ id: `P8:${p.id}`, pairNumber: 8, careers: Object.freeze([P8_PRODUCT_CAREER, p.id]) as readonly [string, string], domainTargets: Object.freeze(symmetricDifference(core(P8_PRODUCT_CAREER), core(p.id))), facetTargets: Object.freeze(['role_focus']) }));
  }
  return Object.freeze(pairs);
}

/** Domain pairs that must not be adjacent in a fixed screening order (B4): the core domains of every designated pair. */
export function adjacencyConflicts(profiles: readonly CareerProfile[], pairs: readonly ContrastPair[]): ReadonlySet<string> {
  const byId = new Map(profiles.map((p) => [p.id, p] as const));
  const out = new Set<string>();
  for (const pair of pairs) {
    const domains = [...new Set(pair.careers.flatMap((c) => byId.get(c)?.coreDomains ?? []))];
    for (const a of domains) for (const b of domains) if (a !== b) out.add(`${a}|${b}`);
  }
  return out;
}

/**
 * A fixed cyclic screening order of the 15 domains in which no two neighbours
 * (including last → first) come from a designated pair, P8 sub-pairs included.
 * Any contiguous run of it is therefore also valid, which lets Configuration A
 * defer a contiguous window of 5 domains without creating forbidden neighbours
 * (fixes simulation defect 6, the Embedded/IoT – Product adjacency).
 */
export const DOMAIN_SCREENING_CYCLE: readonly string[] = Object.freeze([
  'visual_interaction_design',
  'product_strategy',
  'system_design',
  'ui_frontend',
  'ai_applications',
  'server_apis',
  'ml_modeling',
  'cloud_infrastructure',
  'quality_testing',
  'mobile_apps',
  'data_pipelines',
  'automation_reliability',
  'security_defense',
  'embedded_hardware',
  'low_level_systems',
]);

/** Returns the forbidden neighbours in `order` (empty when the order is valid). */
export function adjacencyViolations(order: readonly string[], conflicts: ReadonlySet<string>, cyclic = false): string[] {
  const out: string[] = [];
  const last = cyclic ? order.length : order.length - 1;
  for (let i = 0; i < last; i += 1) {
    const a = order[i]!;
    const b = order[(i + 1) % order.length]!;
    if (conflicts.has(`${a}|${b}`)) out.push(`${a}|${b}`);
  }
  return out;
}

export type ProfileRuleCode = 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6' | 'V7' | 'V8';

/** R2.1 E2.3 profile validator rules V1–V8. Returns violations (empty when valid). */
export function validateProfiles(config: V2Config, profiles: readonly CareerProfile[], pairs: readonly ContrastPair[]): { code: ProfileRuleCode; message: string }[] {
  const issues: { code: ProfileRuleCode; message: string }[] = [];
  const domains = new Set(config.domains.map((d) => d.id));
  const facets = new Set(config.facets.map((f) => f.id));
  const constructs = new Set(config.constructs.map((c) => c.id));
  const singleCoreOwner = new Map<string, string[]>();
  for (const p of profiles) {
    if (p.coreDomains.length === 0) issues.push({ code: 'V1', message: `${p.id} has no core domain.` });
    for (const d of [...p.coreDomains, ...p.supportingDomains]) if (!domains.has(d)) issues.push({ code: 'V1', message: `${p.id} uses unknown domain ${d}.` });
    if (p.coreDomains.length === 1) singleCoreOwner.set(p.coreDomains[0]!, [...(singleCoreOwner.get(p.coreDomains[0]!) ?? []), p.id]);
    for (const d of p.coreDomains) if (p.supportingDomains.includes(d)) issues.push({ code: 'V4', message: `${p.id}: ${d} is both core and supporting.` });
    if (new Set(p.coreDomains).size !== p.coreDomains.length || new Set(p.supportingDomains).size !== p.supportingDomains.length) issues.push({ code: 'V5', message: `${p.id} repeats a domain.` });
    for (const t of p.facetTendencies) if (!facets.has(t.facetId)) issues.push({ code: 'V6', message: `${p.id}: unknown facet ${t.facetId}.` });
    for (const c of p.relevantConstructs) if (!constructs.has(c)) issues.push({ code: 'V6', message: `${p.id}: unknown construct ${c}.` });
  }
  for (const d of domains) {
    const owners = singleCoreOwner.get(d) ?? [];
    if (owners.length !== 1) issues.push({ code: 'V2', message: `Domain ${d} is the single core of ${owners.length} careers (expected exactly 1).` });
  }
  for (const p of profiles) {
    if (p.coreDomains.length > 1) {
      if (!p.conjunctive) issues.push({ code: 'V3', message: `${p.id} has several core domains but is not conjunctive.` });
      for (const d of p.coreDomains) if ((singleCoreOwner.get(d) ?? []).length !== 1) issues.push({ code: 'V3', message: `${p.id}: core ${d} is not another career's single core.` });
    }
  }
  const coreKeys = new Map<string, string>();
  for (const p of profiles) {
    const key = [...p.coreDomains].sort().join('+');
    const other = coreKeys.get(key);
    if (other !== undefined) issues.push({ code: 'V8', message: `${p.id} and ${other} have identical core sets.` });
    coreKeys.set(key, p.id);
  }
  const byId = new Map(profiles.map((p) => [p.id, p] as const));
  for (const pair of pairs) {
    const [a, b] = pair.careers.map((c) => byId.get(c));
    if (a === undefined || b === undefined) {
      issues.push({ code: 'V7', message: `${pair.id} names an unknown career.` });
      continue;
    }
    const diff = symmetricDifference(a.coreDomains, b.coreDomains);
    for (const t of pair.domainTargets) if (!diff.includes(t)) issues.push({ code: 'V7', message: `${pair.id}: ${t} is outside the symmetric difference of the core sets.` });
    for (const f of pair.facetTargets) if (!facets.has(f)) issues.push({ code: 'V7', message: `${pair.id}: unknown facet ${f}.` });
  }
  return issues;
}
