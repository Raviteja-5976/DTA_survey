/**
 * DevTrack V2 — configuration contract.
 *
 * All career, construct, domain, facet and evidence-type IDs are supplied by
 * configuration. Nothing here fixes how many careers exist or how large the
 * question bank is. These types are independent of the V1 contract in
 * src/types/contract.ts, which remains unchanged.
 *
 * The exported lists are frozen: code that imports them cannot add, remove or
 * replace values at run time, so it cannot change what the validator accepts.
 */

/** Scoring channels. Every evidence type routes to exactly one channel. */
export const SCORING_CHANNELS = Object.freeze([
  'domain',
  'construct',
  'facet',
  'learning',
  'experience',
] as const);
export type ScoringChannel = (typeof SCORING_CHANNELS)[number];

/**
 * Channels whose evidence may contribute to career rankings. Derived from the
 * channel itself (not configurable per evidence type) so configuration cannot
 * contradict it. Learning and experience are reported only.
 */
export const RANKED_CHANNELS: readonly ScoringChannel[] = Object.freeze(['domain', 'construct', 'facet'] as const);

/** Career relevance tiers for domains and constructs: Primary or Secondary. */
export const TIER_LEVELS = Object.freeze(['P', 'S'] as const);
export type TierLevel = (typeof TIER_LEVELS)[number];

/** Career facet targets: Low, Medium or High on the facet's low↔high axis. */
export const FACET_LEVELS = Object.freeze(['L', 'M', 'H'] as const);
export type FacetLevel = (typeof FACET_LEVELS)[number];

export interface DomainDefinition {
  id: string;
  name: string;
  description: string;
}

export interface ConstructDefinition {
  id: string;
  name: string;
  definition: string;
}

export interface FacetDefinition {
  id: string;
  name: string;
  lowPole: string;
  highPole: string;
}

export interface EvidenceTypeDefinition {
  id: string;
  name: string;
  channel: ScoringChannel;
  /**
   * Required only for the evidence type routed to the 'learning' channel.
   * Names the construct that is measured and reported but never used as a
   * career suitability weight (e.g. learning willingness).
   */
  reportedConstructId?: string;
}

export interface CareerDefinition {
  id: string;
  name: string;
  /** Domain ID → tier. Unlisted domains carry no weight. */
  domainTiers: Record<string, TierLevel>;
  /** Construct ID → tier. Must never include a reported-only construct. */
  constructTiers: Record<string, TierLevel>;
  /** Facet ID → target level. Every configured facet must be present. */
  facetTargets: Record<string, FacetLevel>;
}

export interface V2Config {
  schemaVersion: string;
  careers: CareerDefinition[];
  constructs: ConstructDefinition[];
  domains: DomainDefinition[];
  facets: FacetDefinition[];
  evidenceTypes: EvidenceTypeDefinition[];
}

export type ValidationCode =
  | 'INVALID_TYPE'
  | 'MISSING_FIELD'
  | 'EMPTY_COLLECTION'
  | 'INVALID_ID'
  | 'DUPLICATE_ID'
  | 'ID_COLLISION'
  | 'UNKNOWN_REFERENCE'
  | 'INVALID_TIER'
  | 'NO_PRIMARY_TIER'
  | 'REPORTED_ONLY_CONSTRUCT_WEIGHTED'
  | 'INVALID_FACET_TARGET'
  | 'MISSING_FACET_TARGET'
  | 'INVALID_CHANNEL'
  | 'MISSING_CHANNEL_ROUTE'
  | 'UNEXPECTED_FIELD';

export interface ValidationIssue {
  code: ValidationCode;
  /** Location in the configuration, e.g. "careers[2].constructTiers.learning". */
  path: string;
  /** Human-readable explanation including how to fix the problem. */
  message: string;
}

export type ValidationResult =
  | { ok: true; config: V2Config }
  | { ok: false; issues: ValidationIssue[] };
