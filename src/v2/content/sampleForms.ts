/**
 * DevTrack V2 — PROVISIONAL sample fixed-form requests (Task 5A format).
 *
 * Forms for engineering and manual testing of the sample bank:
 * - "short" (34): one rating statement per domain, construct and facet, plus a
 *   few learning, experience and descriptive questions;
 * - "full" (72): the original 72-question sample bank (two rating statements
 *   per target). Its question list is fixed: expanding the bank does not change it;
 * - "extended" (86, added 2026-12-19): three interest statements per domain,
 *   added because the coverage analysis (src/v2/analysis/bankCoverage.ts)
 *   shows the short form rests every domain on one statement and the full
 *   form on two. Three is the smallest number per domain at which a one-factor
 *   measurement model can be estimated for that domain alone in a pilot
 *   (a general measurement-modelling property, not DevTrack evidence), and it
 *   gives the experimental calculation finer steps (about 8.3 on the 0–100
 *   range, against 12.5 with two statements and 25 with one), so fewer
 *   artificial ties. It is not a recommended length.
 * Lengths are NOT recommendations: the administered length is unresolved
 * (U-04; ~50 questions is a planning assumption only). Questions are grouped
 * by channel in a fixed order; there is no adaptive selection.
 */
import { CAREER_CONFIG_SCHEMA_VERSION } from './careerConfig.ts';
import { SAMPLE_BANK_SCHEMA_VERSION, sampleQuestionId } from './sampleQuestionBank.ts';

export const SAMPLE_DOMAIN_IDS = Object.freeze([
  'ui_frontend', 'visual_interaction_design', 'mobile_apps', 'server_apis', 'data_pipelines', 'ml_modeling',
  'ai_applications', 'cloud_infrastructure', 'automation_reliability', 'security_defense', 'quality_testing',
  'embedded_hardware', 'low_level_systems', 'system_design', 'product_strategy',
] as const);
export const SAMPLE_CONSTRUCT_IDS = Object.freeze([
  'analytical_thinking', 'creative_thinking', 'logical_thinking', 'systematic_thinking',
  'attention_to_detail', 'user_empathy', 'technical_curiosity', 'collaboration_communication',
] as const);
export const SAMPLE_FACET_IDS = Object.freeze([
  'output_visibility', 'work_rhythm', 'problem_shape', 'scope', 'role_focus', 'feedback_horizon',
] as const);

export const SAMPLE_FORM_KINDS = Object.freeze(['short', 'full', 'extended'] as const);
export type SampleFormKind = (typeof SAMPLE_FORM_KINDS)[number];

const COVERAGE = {
  domainIds: [...SAMPLE_DOMAIN_IDS],
  constructIds: [...SAMPLE_CONSTRUCT_IDS],
  facetIds: [...SAMPLE_FACET_IDS],
};

function shortQuestionIds(): string[] {
  return [
    ...SAMPLE_DOMAIN_IDS.map((id) => sampleQuestionId.interest(id, 1)),
    ...SAMPLE_CONSTRUCT_IDS.map((id) => sampleQuestionId.thinking(id, 1)),
    // Alternate poles so the short form does not lean on one wording direction.
    ...SAMPLE_FACET_IDS.map((id, i) => sampleQuestionId.work(id, i % 2 === 0 ? 'high' : 'low')),
    sampleQuestionId.learning(1),
    'cmp_ai_vs_ml',
    'scn_timetable_problem',
    'exp_ui_frontend',
    'exp_product_strategy',
  ];
}

function fullQuestionIds(): string[] {
  return [
    ...SAMPLE_DOMAIN_IDS.map((id) => sampleQuestionId.interest(id, 1)),
    ...SAMPLE_DOMAIN_IDS.map((id) => sampleQuestionId.interest(id, 2)),
    'pick_activities',
    'cmp_ai_vs_ml',
    'cmp_cloud_vs_devops',
    'cmp_web_vs_mobile',
    ...SAMPLE_CONSTRUCT_IDS.map((id) => sampleQuestionId.thinking(id, 1)),
    ...SAMPLE_CONSTRUCT_IDS.map((id) => sampleQuestionId.thinking(id, 2)),
    'scn_timetable_problem',
    ...SAMPLE_FACET_IDS.map((id) => sampleQuestionId.work(id, 'high')),
    ...SAMPLE_FACET_IDS.map((id) => sampleQuestionId.work(id, 'low')),
    'scn_project_role',
    sampleQuestionId.learning(1),
    sampleQuestionId.learning(2),
    'scn_learning_stuck',
    'exp_ui_frontend',
    'exp_visual_interaction_design',
    'exp_data_pipelines',
    'exp_embedded_hardware',
    'exp_product_strategy',
  ];
}

function extendedQuestionIds(): string[] {
  return [
    ...[1, 2, 3].flatMap((n) => SAMPLE_DOMAIN_IDS.map((id) => sampleQuestionId.interest(id, n))),
    'cmp_ai_vs_ml',
    'cmp_cloud_vs_devops',
    'cmp_web_vs_mobile',
    'cmp_sysprog_vs_sysarch',
    ...SAMPLE_CONSTRUCT_IDS.map((id) => sampleQuestionId.thinking(id, 1)),
    ...SAMPLE_CONSTRUCT_IDS.map((id) => sampleQuestionId.thinking(id, 2)),
    'scn_timetable_problem',
    ...SAMPLE_FACET_IDS.map((id) => sampleQuestionId.work(id, 'high')),
    ...SAMPLE_FACET_IDS.map((id) => sampleQuestionId.work(id, 'low')),
    sampleQuestionId.learning(1),
    sampleQuestionId.learning(2),
    'scn_learning_stuck',
    'exp_ui_frontend',
    'exp_visual_interaction_design',
    'exp_data_pipelines',
    'exp_embedded_hardware',
    'exp_product_strategy',
  ];
}

const QUESTION_IDS: Readonly<Record<SampleFormKind, () => string[]>> = Object.freeze({
  short: shortQuestionIds,
  full: fullQuestionIds,
  extended: extendedQuestionIds,
});

/** A fresh form request for createAssessmentForm (Task 5A). */
export function createSampleFormRequest(kind: SampleFormKind): Record<string, unknown> {
  return {
    formId: `sample-${kind}`,
    formVersion: 1,
    questionIds: QUESTION_IDS[kind](),
    bankReference: { schemaVersion: SAMPLE_BANK_SCHEMA_VERSION },
    configReference: { schemaVersion: CAREER_CONFIG_SCHEMA_VERSION },
    coverage: { domainIds: [...COVERAGE.domainIds], constructIds: [...COVERAGE.constructIds], facetIds: [...COVERAGE.facetIds] },
  };
}
