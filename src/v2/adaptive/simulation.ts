/**
 * DevTrack V2 adaptive engine — synthetic respondents (R2.1 F1 software checks).
 *
 * Rule-based answer generators used to check that the engine behaves as
 * specified and produces explainable distinctions. SYNTHETIC DATA ONLY: the
 * results say nothing about real students, validity or prediction accuracy.
 */
import { replaySession, submitResponse, type AdaptiveEngine, type AdaptiveResponse, type SessionSnapshot } from './engine.ts';
import type { AdaptiveItem } from './items.ts';
import { fnv1a32 } from './policy.ts';
import { buildAdaptiveReport, type AdaptiveReport } from './report.ts';

/** Returns the response to an item, or 'quit' to stop the session. */
export type Respondent = (item: AdaptiveItem, position: number, allowNotTriedYet: boolean) => AdaptiveResponse | 'quit';

export interface SyntheticProfile {
  readonly id: string;
  readonly description: string;
  readonly respondent: Respondent;
  /** Career expected among the leading directions (stronger or promising), when the profile targets one. */
  readonly expectedLeading?: readonly string[];
}

export interface SimulationResult {
  readonly profileId: string;
  readonly snapshot: SessionSnapshot;
  readonly report: AdaptiveReport;
  readonly ended: 'completed' | 'stopped_early';
}

export function runSynthetic(engine: AdaptiveEngine, profileId: string, respondent: Respondent): SimulationResult {
  let snapshot = replaySession(engine, []);
  let ended: 'completed' | 'stopped_early' = 'completed';
  let guard = 0;
  while (snapshot.next.kind === 'present') {
    guard += 1;
    if (guard > 1000) throw new Error('Simulation did not terminate.');
    const response = respondent(snapshot.next.item, snapshot.presentedCount, snapshot.next.allowNotTriedYet);
    if (response === 'quit') {
      ended = 'stopped_early';
      break;
    }
    const result = submitResponse(engine, snapshot, response);
    if (!result.ok) throw new Error(`Synthetic respondent gave an invalid answer: ${result.message}`);
    snapshot = result.snapshot;
  }
  return Object.freeze({ profileId, snapshot, report: buildAdaptiveReport(engine, snapshot, ended), ended });
}

/** Default answers for the report-only block and experience item. */
function nonScored(item: AdaptiveItem): AdaptiveResponse | undefined {
  if (item.kind === 'experience') return { itemId: item.id, status: 'answered', optionId: item.optionIds[0]! };
  if (item.channel === 'learning') return { itemId: item.id, status: 'answered', category: 4 };
  return undefined;
}

/** Domain ratings by a domain → category map (default for unlisted domains); construct/facet answers = 3. */
export function interestRespondent(domainCategory: Readonly<Record<string, number>>, otherDomains = 2, nonDomain = 3): Respondent {
  return (item) => {
    const fixed = nonScored(item);
    if (fixed !== undefined) return fixed;
    if (item.channel === 'domain') return { itemId: item.id, status: 'answered', category: domainCategory[item.targetId ?? ''] ?? otherDomains };
    return { itemId: item.id, status: 'answered', category: nonDomain };
  };
}

/** Seeded pseudo-random respondent (mulberry32), including skips and "not tried yet". */
export function randomRespondent(seed: string, pSkip = 0.1, pNotTried = 0.1): Respondent {
  let state = fnv1a32(seed) || 1;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return (item, _position, allowNotTriedYet) => {
    const r = next();
    if (r < pSkip) return { itemId: item.id, status: 'skipped' };
    if (allowNotTriedYet && r < pSkip + pNotTried) return { itemId: item.id, status: 'not_tried_yet' };
    if (item.kind === 'experience') return { itemId: item.id, status: 'answered', optionId: item.optionIds[Math.floor(next() * item.optionIds.length)]! };
    return { itemId: item.id, status: 'answered', category: 1 + Math.floor(next() * item.labels.length) };
  };
}

/** Core domain of each single-core career (from careerConfig.ts). */
const SINGLE_CORE: readonly (readonly [string, string])[] = [
  ['frontend-engineer', 'ui_frontend'],
  ['backend-engineer', 'server_apis'],
  ['ai-engineer', 'ai_applications'],
  ['ml-engineer', 'ml_modeling'],
  ['data-engineer', 'data_pipelines'],
  ['cloud-engineer', 'cloud_infrastructure'],
  ['cybersecurity', 'security_defense'],
  ['qa-testing', 'quality_testing'],
  ['embedded-iot', 'embedded_hardware'],
  ['systems-programmer', 'low_level_systems'],
  ['systems-architect', 'system_design'],
  ['product-management', 'product_strategy'],
  ['ui-ux-design', 'visual_interaction_design'],
  ['devops-platform', 'automation_reliability'],
  ['mobile-engineering', 'mobile_apps'],
];

export function syntheticProfiles(): readonly SyntheticProfile[] {
  const profiles: SyntheticProfile[] = SINGLE_CORE.map(([career, domain]) => ({
    id: `likes-${domain}`,
    description: `Very high interest in ${domain} only; low elsewhere`,
    respondent: interestRespondent({ [domain]: 5 }),
    expectedLeading: [career],
  }));
  profiles.push(
    { id: 'likes-full-stack', description: 'Very high interest in ui_frontend and server_apis; low elsewhere', respondent: interestRespondent({ ui_frontend: 5, server_apis: 5 }), expectedLeading: ['full-stack-engineer', 'frontend-engineer', 'backend-engineer'] },
    { id: 'frontend-not-backend', description: 'High ui_frontend, low server_apis', respondent: interestRespondent({ ui_frontend: 5, server_apis: 1 }), expectedLeading: ['frontend-engineer'] },
    { id: 'ai-not-ml', description: 'High ai_applications, low ml_modeling', respondent: interestRespondent({ ai_applications: 5, ml_modeling: 1 }), expectedLeading: ['ai-engineer'] },
    { id: 'all-middle', description: 'Answers "Somewhat" to everything', respondent: interestRespondent({}, 3, 3) },
    { id: 'all-high', description: 'Answers the top category to everything', respondent: interestRespondent({}, 5, 5) },
    { id: 'all-skip', description: 'Skips every question', respondent: (item) => ({ itemId: item.id, status: 'skipped' }) },
    { id: 'all-not-tried', description: '"Not tried yet" wherever offered, otherwise skip', respondent: (item, _p, allow) => (allow ? { itemId: item.id, status: 'not_tried_yet' } : { itemId: item.id, status: 'skipped' }) },
    {
      id: 'contradictory',
      description: 'Alternates top and bottom categories on interest questions',
      respondent: (item, position) => nonScored(item) ?? { itemId: item.id, status: 'answered', category: item.channel === 'domain' ? (position % 2 === 0 ? 5 : 1) : 3 },
    },
    { id: 'stops-after-12', description: 'High ui_frontend interest, stops after 12 questions', respondent: (item, position, allow) => (position >= 12 ? 'quit' : interestRespondent({ ui_frontend: 5 })(item, position, allow)) },
    { id: 'random-noisy', description: 'Seeded random answers with 10% skips and 10% "not tried yet"', respondent: randomRespondent('random-noisy') }
  );
  return Object.freeze(profiles);
}
