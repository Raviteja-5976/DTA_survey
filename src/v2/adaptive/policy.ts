/**
 * DevTrack V2 adaptive engine — selection policy (R2.1 D0, PROVISIONAL).
 *
 * Every value here is a named setting recorded in the policy hash, so a
 * session can be replayed exactly. Nothing in this file is owner-approved:
 * see docs/V2_R2.1_DECISION_FREEZE_SPEC.md §2 and docs/V2_WORKING_MODEL.md.
 *
 * - Stage sizes default to Configuration A (10 × 5): CL-39 says A remains the
 *   requirement until the owner approves B (decision #1). B is available as
 *   configuration only.
 * - Configuration A's deferral rule is undefined in R2.1 (decision #23,
 *   UNRESOLVED). The default here is a seeded rotation (what the R2.1
 *   simulation used); 'fixed' is also supported.
 * - minReleaseStatus: the student policy uses 'expert_reviewed' (D0). No item
 *   has reached it, so the demonstration uses the separately named
 *   'dev-draft' policy (a proposal in the freeze spec, not in R2.1).
 */

export type StageId = 1 | 2 | 3 | 4 | 5;

export const LIFECYCLE_ORDER = Object.freeze([
  'draft',
  'content_reviewed',
  'expert_reviewed',
  'cognitively_tested',
  'pilot_ready',
  'pilot_analyzed',
  'operational',
] as const);
export type ReleaseStatus = (typeof LIFECYCLE_ORDER)[number];
export type LifecycleStatus = ReleaseStatus | 'revision_needed' | 'retired';

/** True when `status` is at or beyond `minimum` in the C11 order (revision_needed / retired never are). */
export function meetsReleaseStatus(status: LifecycleStatus, minimum: ReleaseStatus): boolean {
  const at = (LIFECYCLE_ORDER as readonly string[]).indexOf(status);
  return at >= 0 && at >= LIFECYCLE_ORDER.indexOf(minimum);
}

export type StageConfigName = 'A' | 'B';

export interface StageConfig {
  readonly name: StageConfigName;
  readonly sizes: readonly [number, number, number, number, number];
  /** Configuration A only: how deferred domains and constructs are chosen. [UNRESOLVED #23] */
  readonly deferral: 'rotation' | 'fixed';
}

export interface SelectionPolicy {
  readonly policyId: string;
  readonly maxQuestions: number;
  readonly stageConfig: StageConfig;
  readonly reportOnlyBlock: { readonly learningRatings: number; readonly experienceItems: number };
  readonly discoveryReservedSlots: number;
  readonly maxNonEvidenceRetriesPerTarget: number;
  readonly maxDiscoveryPerTarget: number;
  readonly cap: { readonly domain: number; readonly facet: number; readonly construct: number };
  readonly strongerMinPerCore: number;
  readonly contrastiveScenariosEnabled: false;
  readonly minReleaseStatus: ReleaseStatus;
  readonly carryForward: boolean;
  /** Discovery overflow re-checks single middle/low answers. [UNRESOLVED #20] */
  readonly lowSingleAnswerRecheck: boolean;
  /** Which channels offer "Not tried yet". RD-7 option (a): domain ratings only. [PROPOSED] */
  readonly notTriedYetChannels: readonly ('domain' | 'construct' | 'facet')[];
  readonly tieHash: 'fnv1a32';
}

export const CONFIG_A: StageConfig = Object.freeze({ name: 'A', sizes: Object.freeze([10, 10, 10, 10, 10]) as unknown as readonly [number, number, number, number, number], deferral: 'rotation' });
export const CONFIG_B: StageConfig = Object.freeze({ name: 'B', sizes: Object.freeze([15, 14, 7, 7, 7]) as unknown as readonly [number, number, number, number, number], deferral: 'fixed' });

/** The only policy ID that may be used with real students (R2.1 D0 release gate). */
export const STUDENT_POLICY_ID = 'student-r21';
/** Development-only policy ID. Every policy that admits questions below expert_reviewed must use the "dev-" prefix. */
export const DEV_POLICY_ID = 'dev-draft';
export const DEV_POLICY_PREFIX = 'dev-';
/** The release status the student policy requires (D0; decision #14). Changing it needs owner approval. */
export const STUDENT_MIN_RELEASE_STATUS: ReleaseStatus = 'expert_reviewed';

/** True when the policy admits any question that has not reached expert review. Decided by the gate itself, never by the policy name. */
export function allowsDraftQuestions(policy: Pick<SelectionPolicy, 'minReleaseStatus'>): boolean {
  return !meetsReleaseStatus(policy.minReleaseStatus, STUDENT_MIN_RELEASE_STATUS);
}

/** True when an item has NOT reached expert review (it must be labelled as a draft wherever it is shown). */
export function isDraftLevel(status: LifecycleStatus): boolean {
  return !meetsReleaseStatus(status, STUDENT_MIN_RELEASE_STATUS);
}

function basePolicy(policyId: string, stageConfig: StageConfig, minReleaseStatus: ReleaseStatus): SelectionPolicy {
  return Object.freeze({
    policyId,
    maxQuestions: 50,
    stageConfig,
    reportOnlyBlock: Object.freeze({ learningRatings: 2, experienceItems: 1 }),
    discoveryReservedSlots: 2,
    maxNonEvidenceRetriesPerTarget: 1,
    maxDiscoveryPerTarget: 1,
    cap: Object.freeze({ domain: 3, facet: 2, construct: 1 }),
    strongerMinPerCore: 2,
    contrastiveScenariosEnabled: false as const,
    minReleaseStatus,
    carryForward: true,
    lowSingleAnswerRecheck: true,
    notTriedYetChannels: Object.freeze(['domain'] as const),
    tieHash: 'fnv1a32' as const,
  });
}

/** The policy R2.1 D0 describes for students. With today's all-draft bank it can present no scored item. */
export function studentPolicy(stageConfig: StageConfig = CONFIG_A): SelectionPolicy {
  return basePolicy(STUDENT_POLICY_ID, stageConfig, STUDENT_MIN_RELEASE_STATUS);
}

/** Development/demonstration policy: admits draft items. Never for real students. */
export function devDraftPolicy(stageConfig: StageConfig = CONFIG_A): SelectionPolicy {
  return basePolicy(DEV_POLICY_ID, stageConfig, 'draft');
}

/** Returns a copy of `policy` with some values replaced (tests and simulations). */
export function withPolicy(policy: SelectionPolicy, changes: Partial<SelectionPolicy>): SelectionPolicy {
  return Object.freeze({ ...policy, ...changes });
}

/** Throws when a policy breaks a structural rule (ED-1: never more than 50 questions). */
export function assertValidPolicy(policy: SelectionPolicy): void {
  const total = policy.stageConfig.sizes.reduce((a, b) => a + b, 0);
  const block = policy.reportOnlyBlock.learningRatings + policy.reportOnlyBlock.experienceItems;
  if (!Number.isInteger(policy.maxQuestions) || policy.maxQuestions < 1 || policy.maxQuestions > 50) {
    throw new RangeError(`maxQuestions must be an integer from 1 to 50 (found ${policy.maxQuestions}).`);
  }
  if (total > policy.maxQuestions) throw new RangeError(`Stage sizes add up to ${total}, more than maxQuestions (${policy.maxQuestions}).`);
  if (policy.stageConfig.sizes.some((s) => !Number.isInteger(s) || s < 0)) throw new RangeError('Stage sizes must be non-negative integers.');
  if (block > policy.stageConfig.sizes[4]) throw new RangeError('The report-only block does not fit in Stage 5.');
  // Release-gate separation: a development policy can never pass as the student policy, and vice versa.
  if (!(LIFECYCLE_ORDER as readonly string[]).includes(policy.minReleaseStatus)) {
    throw new RangeError(`minReleaseStatus "${String(policy.minReleaseStatus)}" is not a release status.`);
  }
  if (policy.policyId === STUDENT_POLICY_ID && allowsDraftQuestions(policy)) {
    throw new RangeError(`The student policy "${STUDENT_POLICY_ID}" must require "${STUDENT_MIN_RELEASE_STATUS}"; it cannot admit draft questions (found "${policy.minReleaseStatus}").`);
  }
  if (allowsDraftQuestions(policy) && !policy.policyId.startsWith(DEV_POLICY_PREFIX)) {
    throw new RangeError(`A policy that admits questions below "${STUDENT_MIN_RELEASE_STATUS}" must be a development policy (ID starting "${DEV_POLICY_PREFIX}"); found "${policy.policyId}".`);
  }
}

// ---------------------------------------------------------------------------
// FNV-1a 32-bit hash (D0 tieHash) and stable hashing of plain data.
// ---------------------------------------------------------------------------

export function fnv1a32(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** D2 tie-break key: FNV-1a of seed + ":" + id. */
export function tieHash(seed: string, id: string): number {
  return fnv1a32(`${seed}:${id}`);
}

/** JSON with object keys sorted, so equal data always hashes the same. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.keys(value as Record<string, unknown>).sort().map((k) => `${JSON.stringify(k)}:${stableStringify((value as Record<string, unknown>)[k])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export function hashData(value: unknown): string {
  return fnv1a32(stableStringify(value)).toString(16).padStart(8, '0');
}

export function policyHash(policy: SelectionPolicy): string {
  return hashData(policy);
}

/** Policies created by snapshotPolicy, with their hash (they are deeply frozen, so the hash cannot go stale). */
const SNAPSHOT_HASHES = new WeakMap<SelectionPolicy, string>();

function deepFrozenCopy(value: unknown): unknown {
  if (Array.isArray(value)) return Object.freeze(value.map(deepFrozenCopy));
  if (typeof value === 'object' && value !== null) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value)) out[key] = deepFrozenCopy((value as Record<string, unknown>)[key]);
    return Object.freeze(out);
  }
  return value;
}

/**
 * A deeply frozen copy of `policy` that the caller does not own. The adaptive
 * engine keeps only this snapshot, so later changes to the caller's object
 * cannot change the engine's behaviour or make its policy hash inconsistent.
 */
export function snapshotPolicy(policy: SelectionPolicy): SelectionPolicy {
  if (SNAPSHOT_HASHES.has(policy)) return policy;
  const snapshot = deepFrozenCopy(policy) as SelectionPolicy;
  SNAPSHOT_HASHES.set(snapshot, policyHash(snapshot));
  return snapshot;
}

/** The current hash of `policy` (cached for snapshots, recomputed for any other object). */
export function currentPolicyHash(policy: SelectionPolicy): string {
  return SNAPSHOT_HASHES.get(policy) ?? policyHash(policy);
}
