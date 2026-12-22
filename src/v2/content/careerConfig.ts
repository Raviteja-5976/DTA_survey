/**
 * DevTrack V2 — PROVISIONAL career configuration.
 *
 * A direct transcription of the candidate mapping in
 * docs/v2/V2_ASSESSMENT_BLUEPRINT.md §5.3 (domains §5.1, constructs §3, career
 * definitions §2). Every tier and facet target is a DESIGN HYPOTHESIS with no
 * research support (blueprint §5; decision DR-07 "Unresolved"). It must be
 * reviewed by named experts (U-01) before results are shown to students as
 * more than illustrative. Tiers are categories only: nothing here converts
 * them into numbers (U-05).
 *
 * Returned as plain data; pass it through validateV2Config / assertValidV2Config
 * before use.
 */

/** Configuration schema label. A compatibility reference, not a content-release identity. */
export const CAREER_CONFIG_SCHEMA_VERSION = 'v2-config-provisional-0.1';

const DOMAINS: ReadonlyArray<readonly [string, string, string]> = [
  ['ui_frontend', 'Building web pages and apps', 'Building screens people use in a web browser'],
  ['visual_interaction_design', 'Designing how products look and flow', 'Designing how a product looks and flows; studying users'],
  ['mobile_apps', 'Phone and tablet apps', 'Apps on phones: touch, device features and offline use'],
  ['server_apis', 'Behind-the-scenes app logic', 'Behind-the-scenes logic, accounts, rules and connections between services'],
  ['data_pipelines', 'Moving and organising data', 'Moving, cleaning and storing large amounts of data reliably'],
  ['ml_modeling', 'Teaching computers from examples', 'Training and evaluating models that learn from data'],
  ['ai_applications', 'Building with existing AI tools', 'Building products on existing AI models: integrating and evaluating them'],
  ['cloud_infrastructure', 'Online computers and networks', 'Setting up servers, networks and capacity in the cloud'],
  ['automation_reliability', 'Automating work and keeping systems running', 'Automating releases, monitoring and keeping systems running'],
  ['security_defense', 'Protecting systems and people', 'Protecting systems; finding and fixing weaknesses'],
  ['quality_testing', 'Finding problems before users do', 'Designing checks; finding problems before users do'],
  ['embedded_hardware', 'Devices, sensors and gadgets', 'Devices, sensors and the physical world'],
  ['low_level_systems', 'How computers work underneath', 'Operating systems, memory and raw performance'],
  ['system_design', 'Planning how large systems fit together', 'How large systems fit together; trade-offs at scale'],
  ['product_strategy', 'Deciding what to build and why', 'Deciding what to build and why; priorities'],
];

const CONSTRUCTS: ReadonlyArray<readonly [string, string, string]> = [
  ['analytical_thinking', 'Analytical thinking', 'Preference for breaking information or problems into parts to find patterns, causes or explanations.'],
  ['creative_thinking', 'Creative thinking', 'Preference for generating new ideas, alternatives or original approaches.'],
  ['logical_thinking', 'Logical thinking', 'Preference for step-by-step reasoning from rules to consistent conclusions.'],
  ['systematic_thinking', 'Systematic thinking', 'Preference for organising work into ordered, repeatable structures and seeing how parts connect into a whole.'],
  ['attention_to_detail', 'Attention to detail', 'Preference for precision: noticing small errors, inconsistencies or missing pieces and checking work.'],
  ['user_empathy', 'User empathy', 'Preference for considering how other people experience a product or situation, and what they need.'],
  ['technical_curiosity', 'Technical curiosity', 'Desire to understand how technology works inside.'],
  ['collaboration_communication', 'Collaboration and communication', 'Preference for working with others and explaining ideas so others understand.'],
  ['learning_willingness', 'Learning willingness', 'Willingness to keep learning unfamiliar material and to persist when learning becomes difficult. Reported only; never used for career fit.'],
];

const FACETS: ReadonlyArray<readonly [string, string, string, string]> = [
  ['output_visibility', 'Visibility of your work', 'Behind the scenes', 'Visible, user-facing results'],
  ['work_rhythm', 'Rhythm of the work', 'Planned and steady', 'Reactive, responding to surprises'],
  ['problem_shape', 'Shape of the problems', 'Well-defined tasks', 'Open-ended exploration'],
  ['scope', 'Breadth of the work', 'Deep in one area', 'Broad across many parts'],
  ['role_focus', 'Building or coordinating', 'Hands-on building', 'Coordinating and deciding'],
  ['feedback_horizon', 'When you see results', 'Immediate, visible feedback', 'Long-term outcomes'],
];

const FACET_ORDER = FACETS.map(([id]) => id);

type Tier = 'P' | 'S';
type FacetRow = readonly ['L' | 'M' | 'H', 'L' | 'M' | 'H', 'L' | 'M' | 'H', 'L' | 'M' | 'H', 'L' | 'M' | 'H', 'L' | 'M' | 'H'];

interface CareerRow {
  readonly id: string;
  readonly name: string;
  readonly primaryDomains: readonly string[];
  readonly secondaryDomains: readonly string[];
  readonly primaryConstructs: readonly string[];
  readonly secondaryConstructs: readonly string[];
  /** F1–F6 in FACET_ORDER: output_visibility, work_rhythm, problem_shape, scope, role_focus, feedback_horizon. */
  readonly facets: FacetRow;
}

const AN = 'analytical_thinking';
const CR = 'creative_thinking';
const LO = 'logical_thinking';
const SY = 'systematic_thinking';
const AD = 'attention_to_detail';
const UE = 'user_empathy';
const TC = 'technical_curiosity';
const CC = 'collaboration_communication';

/** Blueprint §5.3, row by row. */
const CAREERS: readonly CareerRow[] = [
  { id: 'frontend-engineer', name: 'Frontend Engineer', primaryDomains: ['ui_frontend'], secondaryDomains: ['visual_interaction_design', 'server_apis'], primaryConstructs: [UE, AD], secondaryConstructs: [CR, LO], facets: ['H', 'M', 'M', 'M', 'L', 'L'] },
  { id: 'backend-engineer', name: 'Backend Engineer', primaryDomains: ['server_apis'], secondaryDomains: ['data_pipelines', 'system_design'], primaryConstructs: [LO, SY], secondaryConstructs: [AD, AN], facets: ['L', 'M', 'M', 'M', 'L', 'M'] },
  { id: 'full-stack-engineer', name: 'Full Stack Engineer', primaryDomains: ['ui_frontend', 'server_apis'], secondaryDomains: ['data_pipelines'], primaryConstructs: [LO, UE], secondaryConstructs: [TC, SY], facets: ['M', 'M', 'M', 'H', 'L', 'L'] },
  { id: 'ai-engineer', name: 'AI Engineer', primaryDomains: ['ai_applications'], secondaryDomains: ['server_apis', 'ml_modeling', 'product_strategy'], primaryConstructs: [CR, TC], secondaryConstructs: [LO, UE], facets: ['M', 'M', 'H', 'M', 'L', 'L'] },
  { id: 'ml-engineer', name: 'ML Engineer', primaryDomains: ['ml_modeling'], secondaryDomains: ['data_pipelines', 'ai_applications'], primaryConstructs: [AN, LO], secondaryConstructs: [TC, AD], facets: ['L', 'L', 'H', 'L', 'L', 'H'] },
  { id: 'data-engineer', name: 'Data Engineer', primaryDomains: ['data_pipelines'], secondaryDomains: ['server_apis', 'cloud_infrastructure'], primaryConstructs: [SY, AD], secondaryConstructs: [AN, LO], facets: ['L', 'M', 'L', 'L', 'L', 'M'] },
  { id: 'cloud-engineer', name: 'Cloud Engineer', primaryDomains: ['cloud_infrastructure'], secondaryDomains: ['automation_reliability', 'security_defense'], primaryConstructs: [SY, TC], secondaryConstructs: [AD, LO], facets: ['L', 'M', 'L', 'H', 'L', 'M'] },
  { id: 'cybersecurity', name: 'Cybersecurity', primaryDomains: ['security_defense'], secondaryDomains: ['low_level_systems', 'cloud_infrastructure'], primaryConstructs: [AN, AD], secondaryConstructs: [TC, LO], facets: ['L', 'H', 'H', 'M', 'L', 'M'] },
  { id: 'qa-testing', name: 'QA / Testing', primaryDomains: ['quality_testing'], secondaryDomains: ['ui_frontend', 'automation_reliability'], primaryConstructs: [AD, SY], secondaryConstructs: [UE, AN], facets: ['M', 'L', 'L', 'H', 'L', 'L'] },
  { id: 'embedded-iot', name: 'Embedded / IoT', primaryDomains: ['embedded_hardware'], secondaryDomains: ['low_level_systems'], primaryConstructs: [TC, LO], secondaryConstructs: [AD, SY], facets: ['M', 'M', 'M', 'M', 'L', 'L'] },
  { id: 'systems-programmer', name: 'Systems Programmer', primaryDomains: ['low_level_systems'], secondaryDomains: ['embedded_hardware', 'system_design'], primaryConstructs: [LO, AD], secondaryConstructs: [TC, AN], facets: ['L', 'L', 'M', 'L', 'L', 'H'] },
  { id: 'systems-architect', name: 'Systems Architect', primaryDomains: ['system_design'], secondaryDomains: ['cloud_infrastructure', 'server_apis', 'security_defense'], primaryConstructs: [SY, AN], secondaryConstructs: [CC, LO], facets: ['L', 'L', 'M', 'H', 'H', 'H'] },
  { id: 'product-management', name: 'Product Management', primaryDomains: ['product_strategy'], secondaryDomains: ['visual_interaction_design'], primaryConstructs: [UE, CC], secondaryConstructs: [AN, CR], facets: ['H', 'M', 'H', 'H', 'H', 'M'] },
  { id: 'ui-ux-design', name: 'UI/UX Design', primaryDomains: ['visual_interaction_design'], secondaryDomains: ['product_strategy', 'ui_frontend'], primaryConstructs: [UE, CR], secondaryConstructs: [CC, AN], facets: ['H', 'L', 'H', 'M', 'M', 'L'] },
  { id: 'devops-platform', name: 'DevOps / Platform Engineering', primaryDomains: ['automation_reliability'], secondaryDomains: ['cloud_infrastructure', 'quality_testing'], primaryConstructs: [SY, AD], secondaryConstructs: [CC, TC], facets: ['L', 'H', 'L', 'H', 'L', 'M'] },
  { id: 'mobile-engineering', name: 'Mobile Engineering', primaryDomains: ['mobile_apps'], secondaryDomains: ['ui_frontend', 'server_apis'], primaryConstructs: [UE, AD], secondaryConstructs: [CR, TC], facets: ['H', 'M', 'M', 'M', 'L', 'L'] },
];

function tiers(primary: readonly string[], secondary: readonly string[]): Record<string, Tier> {
  const out: Record<string, Tier> = {};
  for (const id of primary) out[id] = 'P';
  for (const id of secondary) out[id] = 'S';
  return out;
}

/** A fresh, unvalidated copy of the provisional configuration. */
export function createCareerConfig(): Record<string, unknown> {
  return {
    schemaVersion: CAREER_CONFIG_SCHEMA_VERSION,
    domains: DOMAINS.map(([id, name, description]) => ({ id, name, description })),
    constructs: CONSTRUCTS.map(([id, name, definition]) => ({ id, name, definition })),
    facets: FACETS.map(([id, name, lowPole, highPole]) => ({ id, name, lowPole, highPole })),
    evidenceTypes: [
      { id: 'interest', name: 'Interest', channel: 'domain' },
      { id: 'thinking_preference', name: 'Thinking preferences', channel: 'construct' },
      { id: 'work_preference', name: 'Work preferences', channel: 'facet' },
      { id: 'learning_willingness_report', name: 'Learning willingness', channel: 'learning', reportedConstructId: 'learning_willingness' },
      { id: 'experience', name: 'Experience', channel: 'experience' },
    ],
    careers: CAREERS.map((row) => ({
      id: row.id,
      name: row.name,
      domainTiers: tiers(row.primaryDomains, row.secondaryDomains),
      constructTiers: tiers(row.primaryConstructs, row.secondaryConstructs),
      facetTargets: Object.fromEntries(FACET_ORDER.map((facetId, i) => [facetId, row.facets[i]])),
    })),
  };
}
