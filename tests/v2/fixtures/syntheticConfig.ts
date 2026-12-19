/**
 * SYNTHETIC test fixture for the DevTrack V2 configuration validator.
 *
 * All IDs, names and tier assignments are placeholders invented for testing
 * validator behaviour only. They are NOT career research data and must never
 * be used as real career profiles.
 */

export function createSyntheticConfig(): Record<string, unknown> {
  return {
    schemaVersion: 'test-0',
    domains: [
      { id: 'dom_alpha', name: 'Synthetic Domain Alpha', description: 'Test-only domain.' },
      { id: 'dom_beta', name: 'Synthetic Domain Beta', description: 'Test-only domain.' },
      { id: 'dom_gamma', name: 'Synthetic Domain Gamma', description: 'Test-only domain.' },
    ],
    constructs: [
      { id: 'con_one', name: 'Synthetic Construct One', definition: 'Test-only construct.' },
      { id: 'con_two', name: 'Synthetic Construct Two', definition: 'Test-only construct.' },
      { id: 'con_learning', name: 'Synthetic Learning Construct', definition: 'Test-only reported construct.' },
    ],
    facets: [
      { id: 'fac_x', name: 'Synthetic Facet X', lowPole: 'Test low pole', highPole: 'Test high pole' },
      { id: 'fac_y', name: 'Synthetic Facet Y', lowPole: 'Test low pole', highPole: 'Test high pole' },
    ],
    evidenceTypes: [
      { id: 'ev_interest', name: 'Synthetic Interest', channel: 'domain' },
      { id: 'ev_thinking', name: 'Synthetic Thinking', channel: 'construct' },
      { id: 'ev_work', name: 'Synthetic Work', channel: 'facet' },
      { id: 'ev_learning', name: 'Synthetic Learning', channel: 'learning', reportedConstructId: 'con_learning' },
      { id: 'ev_experience', name: 'Synthetic Experience', channel: 'experience' },
    ],
    careers: [
      {
        id: 'career-a',
        name: 'Synthetic Career A',
        domainTiers: { dom_alpha: 'P', dom_beta: 'S' },
        constructTiers: { con_one: 'P', con_two: 'S' },
        facetTargets: { fac_x: 'H', fac_y: 'L' },
      },
      {
        id: 'career-b',
        name: 'Synthetic Career B',
        domainTiers: { dom_beta: 'P' },
        constructTiers: { con_two: 'P' },
        facetTargets: { fac_x: 'M', fac_y: 'M' },
      },
      {
        id: 'career-c',
        name: 'Synthetic Career C',
        domainTiers: { dom_gamma: 'P', dom_alpha: 'S' },
        constructTiers: { con_one: 'S', con_two: 'P' },
        facetTargets: { fac_x: 'L', fac_y: 'H' },
      },
    ],
  };
}

/** Builds a synthetic career entry valid against createSyntheticConfig(). */
export function createSyntheticCareer(id: string): Record<string, unknown> {
  return {
    id,
    name: `Synthetic Career ${id}`,
    domainTiers: { dom_alpha: 'P' },
    constructTiers: { con_one: 'P' },
    facetTargets: { fac_x: 'M', fac_y: 'M' },
  };
}
