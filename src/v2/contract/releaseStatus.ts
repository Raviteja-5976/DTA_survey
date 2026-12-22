/**
 * DevTrack V2 — question release statuses and the minimum a student may see.
 *
 * Shared by the adaptive policy (src/v2/adaptive/policy.ts) and the student
 * release gate (src/v2/review/releaseGate.ts), so neither imports the other for it.
 */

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

/** The release status the student policy requires (D0; decision #14). Changing it needs owner approval. */
export const STUDENT_MIN_RELEASE_STATUS: ReleaseStatus = 'expert_reviewed';
