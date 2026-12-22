/**
 * DevTrack V2 — registry of people authorised to give expert review.
 *
 * EMPTY ON PURPOSE. No reviewer has been engaged, so nobody is listed and no
 * review record can count as expert-review evidence. Never add an entry for a
 * person who has not agreed to review, and never add one to make a test or
 * demo pass (tests pass their own registry to the pure functions instead).
 *
 * An entry is added by the project owner (or someone they name) when a
 * reviewer is engaged; `registeredBy` records who added it and must not be the
 * reviewer. Changes to this file should be reviewed like any release change.
 * See docs/v2/V2_REVIEW_INTEGRITY.md.
 */
import type { ReviewerRegistryEntry } from './reviewIntegrity.ts';

export const REVIEWER_REGISTRY: readonly ReviewerRegistryEntry[] = Object.freeze([]);
