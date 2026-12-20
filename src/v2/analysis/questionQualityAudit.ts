/**
 * DevTrack V2 — read-only content-quality audit of the authored question bank.
 *
 * Two layers:
 *   1. AUTOMATED SCREENS (deterministic text checks). They only nominate
 *      candidates; a screen hit is never a finding by itself.
 *   2. RECORDED REVIEWER JUDGEMENTS (the tables below), written by reading every
 *      question. Every screen candidate must have a recorded verdict; anything
 *      without one is reported as UNREVIEWED so the audit cannot silently pass.
 *
 * Nothing here changes the bank, the validators, scoring or selection. The
 * screening limits (word counts, overlap ratio) are audit heuristics chosen to
 * nominate items for a human to read; they are not readability standards,
 * psychometric thresholds or scoring values.
 *
 * The judgements are the auditor's (an AI-assisted development review, not an
 * expert panel). They are not expert review and do not change any lifecycle
 * status.
 */
import { validateV2Config } from '../config/validator.ts';
import { validateQuestionBank, formatQuestionBankIssues } from '../config/questionBankValidator.ts';
import type { Question } from '../contract/questionTypes.ts';

// ---------------------------------------------------------------------------
// Categories and levels
// ---------------------------------------------------------------------------

export const CATEGORIES = Object.freeze({
  C1: 'Double-barrelled (asks two things at once)',
  C2: 'Ambiguous or confusing wording',
  C3: 'Technical jargon or unexplained term',
  C4: 'Beginner accessibility / reading difficulty',
  C5: 'Leading, socially desirable or biased wording',
  C6: 'Repetition and near-duplicates',
  C7: 'Answer options or scale fit',
  C8: 'Work-style pole balance',
  C9: 'Fit to declared domain / construct / evidence channel',
  C10: 'Suitability for college students',
} as const);
export type CategoryId = keyof typeof CATEGORIES;

/**
 * defect  — confirmed: the wording objectively has the problem described.
 * concern — potential problem; reasonable reviewers could disagree.
 * expert  — needs domain or measurement expertise to decide.
 */
export type FindingLevel = 'defect' | 'concern' | 'expert';

export interface ReviewFinding {
  readonly ids: readonly string[];
  readonly category: CategoryId;
  readonly level: FindingLevel;
  readonly reason: string;
}

// ---------------------------------------------------------------------------
// Recorded reviewer judgements — findings
// ---------------------------------------------------------------------------

export const REVIEW_FINDINGS: readonly ReviewFinding[] = Object.freeze([
  // C1 — double-barrelled ---------------------------------------------------
  { ids: ['int_product_strategy_1'], category: 'C1', level: 'defect', reason: 'Asks about deciding a priority AND explaining it. A student can enjoy one but not the other (deciding vs. presenting).' },
  { ids: ['int_automation_reliability_2'], category: 'C1', level: 'defect', reason: 'Joins quiet monitoring ("keeping watch") with urgent repair ("getting it working again"). These are different activities and different work rhythms.' },
  { ids: ['int_visual_interaction_design_1'], category: 'C1', level: 'defect', reason: 'Joins visual layout ("how the screens should look") with navigation flow ("the order people move through them"). Both are in the same domain, so the effect on domain evidence is small, but the answer is uninterpretable for either part.' },
  { ids: ['int_ml_modeling_2'], category: 'C1', level: 'defect', reason: 'Joins evaluating accuracy with improving the model. A student may enjoy measuring but not tuning, or the reverse.' },
  { ids: ['int_security_defense_5'], category: 'C1', level: 'defect', reason: 'Joins auditing access ("checking who is allowed") with fixing ("closing any gaps"). Same domain; minor.' },
  { ids: ['int_data_pipelines_1'], category: 'C1', level: 'defect', reason: 'Joins collecting data from many places with cleaning it. Separable steps; same domain; minor.' },
  { ids: ['thk_collaboration_communication_3'], category: 'C1', level: 'defect', reason: 'Joins speaking ("sharing my ideas in a group") with listening ("hearing what others think"). A student may like one and not the other.' },
  { ids: ['thk_collaboration_communication_4'], category: 'C1', level: 'concern', reason: '"Writing or presenting": a student who likes writing but dislikes presenting has no clear answer.' },
  { ids: ['int_embedded_hardware_3'], category: 'C1', level: 'concern', reason: 'Reading sensor values and using them in a program are linked steps of one activity; probably acceptable, listed for reviewer confirmation.' },
  { ids: ['wrk_problem_shape_low'], category: 'C1', level: 'concern', reason: '"A clear goal and a clear way to know when they are done" — two conditions on the same pole; minor.' },
  { ids: ['cmp_learning_vs_data'], category: 'C1', level: 'concern', reason: 'Option 2 bundles three aims ("complete, tidy and delivered on time") against a single aim in option 1.' },
  { ids: ['cmp_qa_vs_devops'], category: 'C1', level: 'concern', reason: 'Option 2 bundles "updates and monitoring" (release automation and service monitoring).' },

  // C2 — ambiguity -------------------------------------------------------------
  { ids: ['int_ml_modeling_3'], category: 'C2', level: 'concern', reason: '"So that it learns fairly" is open to several readings (balanced data, ethical fairness, a fair test). Beginners may not know what is meant.' },
  { ids: ['int_automation_reliability_5'], category: 'C2', level: 'concern', reason: '"Prepare a new workspace" can be read as a physical desk or a folder rather than a computing environment.' },
  { ids: ['int_low_level_systems_5'], category: 'C2', level: 'concern', reason: '"A tool that other programmers use to create their own programs" could describe almost any developer tool (an editor, a website builder), not specifically systems work.' },
  { ids: ['scn_club_app_first'], category: 'C2', level: 'concern', reason: '"Which part would you most like to start with?" asks about order of work, which a student may answer by logic ("design first") rather than interest.' },
  { ids: ['thk_attention_to_detail_4'], category: 'C2', level: 'concern', reason: 'Statement with no verb of preference ("catch my eye"); fine as a tendency, but "inconsistencies" may be unfamiliar (see C4).' },

  // C3 — jargon ------------------------------------------------------------------
  { ids: ['int_system_design_2'], category: 'C3', level: 'defect', reason: '"Trade-offs" is an unexplained term that many beginners will not know in this sense.' },
  { ids: ['exp_low_level_systems'], category: 'C3', level: 'concern', reason: '"Task manager" is a Windows-specific name; students using other systems (or only phones) may not recognise it.' },
  { ids: ['int_visual_interaction_design_5'], category: 'C3', level: 'concern', reason: '"Paper mock-ups" is design vocabulary; "rough paper drawings" would be plainer.' },

  // C4 — reading difficulty -------------------------------------------------------
  { ids: ['int_security_defense_3'], category: 'C4', level: 'concern', reason: '"Trickster" is an uncommon word, harder for students reading in a second language.' },
  { ids: ['thk_logical_thinking_4'], category: 'C4', level: 'concern', reason: '"An argument jumps to a conclusion that was never shown" is abstract and idiomatic.' },
  { ids: ['thk_attention_to_detail_4'], category: 'C4', level: 'concern', reason: '"Inconsistencies" is a long, abstract word for the intended reading level.' },

  // C5 — leading / desirability ------------------------------------------------------
  { ids: ['thk_attention_to_detail_1'], category: 'C5', level: 'defect', reason: 'Asks students to rate an ability relative to others ("mistakes ... that other people miss"), not a preference. Invites self-flattery and departs from the preference-only design.' },
  { ids: ['lrn_rating_1', 'lrn_rating_2', 'lrn_rating_3', 'lrn_rating_4', 'lrn_rating_5'], category: 'C5', level: 'concern', reason: 'All five learning statements describe a clearly desirable attitude and all are keyed high, so agreement may reflect wanting to look like a good learner. No low-keyed statement exists to check this.' },
  { ids: ['scn_learning_stuck', 'scn_learning_new_tool', 'scn_learning_feedback'], category: 'C5', level: 'concern', reason: 'Each scenario has two acceptable-sounding options and one that reads as giving up. The "There is no right answer" note conflicts with an obvious wrong answer.' },
  { ids: ['wrk_feedback_horizon_high_3'], category: 'C5', level: 'concern', reason: '"I would be patient" names a virtue; students may agree because patience sounds good, not because they prefer long feedback cycles.' },
  { ids: ['thk_user_empathy_5', 'thk_collaboration_communication_5'], category: 'C5', level: 'concern', reason: 'Inclusive, socially valued statements; agreement may be inflated.' },
  { ids: ['wrk_scope_high_3'], category: 'C5', level: 'concern', reason: '"Help with whatever part of a project needs me most" sounds helpful and flexible; it may attract agreement regardless of scope preference.' },

  // C7 — options / scale fit ----------------------------------------------------------
  { ids: ['scn_team_role'], category: 'C7', level: 'defect', reason: 'The low-pole option ("Film and edit the video yourself") ties hands-on making to one specific skill. A student who prefers making things but dislikes video editing is pushed to the other option.' },
  { ids: ['wrk_output_visibility_low_3'], category: 'C7', level: 'defect', reason: 'Contrasts a "tricky" hidden problem with something that "looks impressive" — difficulty and visibility both change, so the answer cannot be attributed to visibility.' },
  { ids: ['wrk_scope_high', 'wrk_scope_high_2', 'wrk_scope_low_2', 'wrk_output_visibility_low_2', 'wrk_problem_shape_low_3', 'wrk_role_focus_low', 'wrk_role_focus_low_3', 'thk_user_empathy_4'], category: 'C7', level: 'concern', reason: 'A comparison ("rather than", "more than") rated on a one-sided "like me" scale. A middle answer is ambiguous: like both, like neither, or no preference.' },
  { ids: ['cmp_ai_vs_ml', 'cmp_cloud_vs_devops', 'cmp_web_vs_mobile', 'cmp_sysprog_vs_sysarch', 'cmp_qa_vs_devops', 'cmp_build_vs_design', 'cmp_design_vs_product', 'cmp_security_vs_testing', 'cmp_logic_vs_data', 'cmp_device_vs_computer', 'cmp_learning_vs_data', 'cmp_capacity_vs_protection', 'cmp_app_layer', 'cmp_ai_use_vs_decide'], category: 'C7', level: 'concern', reason: 'Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).' },
  { ids: ['exp_ui_frontend', 'exp_visual_interaction_design', 'exp_data_pipelines', 'exp_embedded_hardware', 'exp_product_strategy', 'exp_mobile_apps', 'exp_server_apis', 'exp_ml_modeling', 'exp_ai_applications', 'exp_cloud_infrastructure', 'exp_automation_reliability', 'exp_security_defense', 'exp_quality_testing', 'exp_low_level_systems', 'exp_system_design'], category: 'C7', level: 'concern', reason: 'A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.' },

  // C8 — pole balance -------------------------------------------------------------------
  { ids: ['wrk_output_visibility_low', 'wrk_feedback_horizon_high'], category: 'C8', level: 'concern', reason: 'Phrased as tolerance ("would be happy ... even if"), not preference. A student who prefers the other pole can still agree, which weakens the contrast with the opposite-pole items.' },
  { ids: ['wrk_work_rhythm_low_3'], category: 'C8', level: 'expert', reason: '"I work best when I can focus on one task ... without interruptions" measures preference for uninterrupted focus and self-rated performance ("work best"), not planned vs. reactive days. Needs the facet definition confirmed.' },
  { ids: ['wrk_problem_shape_low_3'], category: 'C8', level: 'expert', reason: '"Improving something that already exists more than inventing something new" contrasts improving with inventing (novelty), not clear vs. open problems. Needs the facet definition confirmed.' },

  // C9 — construct / channel fit ----------------------------------------------------------
  { ids: ['exp_cloud_infrastructure', 'exp_ai_applications'], category: 'C9', level: 'defect', reason: 'Asks about everyday consumer use (sharing files online; using an AI chat tool) that most students will have done. It does not indicate experience of the domain activity (running infrastructure; building with AI).' },
  { ids: ['exp_security_defense', 'exp_automation_reliability', 'exp_server_apis', 'exp_product_strategy', 'exp_system_design', 'exp_low_level_systems', 'exp_data_pipelines'], category: 'C9', level: 'expert', reason: 'Beginner proxies (two-step sign-in, a scheduled reminder, an online form, planning an event, drawing a diagram, opening task manager, sorting a spreadsheet) are only loosely connected to the domain. Acceptable for information-only use if experts agree; must not be read as domain experience.' },
  { ids: ['cmp_ai_vs_ml', 'cmp_cloud_vs_devops', 'cmp_web_vs_mobile', 'cmp_sysprog_vs_sysarch', 'cmp_qa_vs_devops', 'cmp_build_vs_design', 'cmp_design_vs_product', 'cmp_security_vs_testing', 'cmp_logic_vs_data', 'cmp_device_vs_computer', 'cmp_learning_vs_data', 'cmp_capacity_vs_protection', 'cmp_app_layer', 'cmp_ai_use_vs_decide', 'pick_activities', 'pick_behind_scenes', 'pick_ai_and_data', 'scn_club_app_first', 'scn_robot_team'], category: 'C9', level: 'concern', reason: 'Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.' },
  { ids: ['int_quality_testing_3', 'int_automation_reliability_3'], category: 'C9', level: 'expert', reason: 'Both describe checking that an app still works after a change (manual vs. automatic). They sit in the designated QA / DevOps contrast and may blur it.' },
  { ids: ['int_visual_interaction_design_6', 'int_product_strategy_3'], category: 'C9', level: 'expert', reason: 'Both describe talking to users to learn their needs. Expert needed on whether user research belongs to UI/UX, Product, or both.' },
  { ids: ['int_ai_applications_4'], category: 'C9', level: 'expert', reason: 'Checking AI answers for accuracy is close to quality testing; confirm it is AI-application interest.' },
  { ids: ['int_quality_testing_5'], category: 'C9', level: 'expert', reason: 'Defining what "working correctly" means before building is close to requirements work (Product).' },
  { ids: ['int_system_design_5'], category: 'C9', level: 'expert', reason: 'Explaining a design to a team measures communication as much as system-design interest.' },
  { ids: ['int_low_level_systems_1', 'int_low_level_systems_3'], category: 'C9', level: 'expert', reason: 'Phrased as finding out / learning how a computer works, which overlaps the technical-curiosity thinking construct (thk_technical_curiosity_*) rather than describing a systems-programming activity.' },
  { ids: ['int_low_level_systems_5'], category: 'C9', level: 'expert', reason: 'Building tools for programmers may fit several careers; confirm the domain.' },
  { ids: ['int_security_defense_4'], category: 'C9', level: 'expert', reason: 'Teaching people to spot phishing measures interest in teaching as much as in security.' },
  { ids: ['thk_systematic_thinking_3'], category: 'C9', level: 'expert', reason: 'Keeping files or belongings tidy is personal organisation; confirm it reflects systematic thinking.' },
  { ids: ['thk_systematic_thinking_2'], category: 'C9', level: 'expert', reason: 'Turning tasks into routines overlaps the work-rhythm facet (planned days) and automation interest.' },
  { ids: ['thk_analytical_thinking_4'], category: 'C9', level: 'expert', reason: 'Checking whether evidence supports a claim could equally be logical thinking.' },
  { ids: ['thk_analytical_thinking_5'], category: 'C9', level: 'expert', reason: 'Breaking a problem into pieces could equally be systematic thinking.' },
  { ids: ['thk_logical_thinking_5'], category: 'C9', level: 'expert', reason: 'Preferring rule-based decisions overlaps the clear-problem pole of the problem-shape facet.' },
  { ids: ['thk_creative_thinking_5'], category: 'C9', level: 'expert', reason: '"Things that show my own style" leans to artistic self-expression; confirm it reflects creative problem-solving.' },
  { ids: ['scn_slow_app'], category: 'C9', level: 'expert', reason: '"Go through each step of using the app, one by one" (mapped to systematic thinking) could equally be read as investigating the cause (analytical).' },
  { ids: ['scn_learning_stuck', 'scn_learning_feedback'], category: 'C9', level: 'expert', reason: '"Take a break / put it aside and try again another day" is mapped to high learning willingness; it could also indicate avoidance. Confirm the mapping.' },

  // C10 — college suitability ---------------------------------------------------------------
  { ids: ['scn_timetable_problem', 'scn_poster_check', 'scn_robot_team', 'scn_open_or_clear', 'scn_slow_app'], category: 'C10', level: 'concern', reason: 'Set in school contexts ("a school event", "your school", "a teacher offers", "homework-sharing app", "classmates"). College students may find these juvenile; a college, club or internship setting would fit the intended audience better.' },
] as ReviewFinding[]);

// ---------------------------------------------------------------------------
// Recorded reviewer judgements — similarity by meaning
// ---------------------------------------------------------------------------

/**
 * near_duplicate — the same activity or attitude in different words.
 * overlap        — share a sub-activity; a reviewer must decide.
 * mirror         — the same content keyed to opposite poles (useful, not a duplicate).
 * distinct       — words overlap, meaning does not.
 */
export type PairVerdict = 'near_duplicate' | 'overlap' | 'mirror' | 'distinct';

export interface PairJudgement {
  readonly a: string;
  readonly b: string;
  readonly verdict: PairVerdict;
  readonly reason: string;
}

export const PAIR_JUDGEMENTS: readonly PairJudgement[] = Object.freeze([
  // The 24 clusters already proposed in src/v2/adaptive/items.ts, re-examined by meaning.
  { a: 'int_visual_interaction_design_2', b: 'int_visual_interaction_design_5', verdict: 'overlap', reason: 'Both are user testing, but one observes a finished app and the other tests paper prototypes.' },
  { a: 'int_cloud_infrastructure_2', b: 'int_cloud_infrastructure_6', verdict: 'near_duplicate', reason: 'Both are capacity planning (how much computing an app needs).' },
  { a: 'int_automation_reliability_2', b: 'int_automation_reliability_4', verdict: 'near_duplicate', reason: 'Both centre on monitoring a running service.' },
  { a: 'int_automation_reliability_4', b: 'int_automation_reliability_6', verdict: 'overlap', reason: 'Alerting before trouble vs. investigating after an outage: related reliability work, different steps.' },
  { a: 'int_automation_reliability_2', b: 'int_automation_reliability_6', verdict: 'overlap', reason: 'Both involve restoring a stopped service; _6 is the follow-up investigation.' },
  { a: 'int_security_defense_1', b: 'int_security_defense_3', verdict: 'near_duplicate', reason: 'Both ask about finding ways an attacker could misuse an app.' },
  { a: 'int_quality_testing_2', b: 'int_quality_testing_6', verdict: 'near_duplicate', reason: 'Both check an app against what it should do.' },
  { a: 'int_embedded_hardware_1', b: 'int_embedded_hardware_3', verdict: 'near_duplicate', reason: 'Both make a device respond to sensor readings.' },
  { a: 'int_low_level_systems_2', b: 'int_low_level_systems_4', verdict: 'overlap', reason: 'Profiling vs. optimising: two steps of performance work.' },
  { a: 'int_data_pipelines_1', b: 'int_data_pipelines_3', verdict: 'near_duplicate', reason: 'Both combine messy data from several sources into a clean form.' },
  { a: 'int_ml_modeling_1', b: 'int_ml_modeling_6', verdict: 'near_duplicate', reason: 'Both train a model from examples; _6 adds an example (weather).' },
  { a: 'int_product_strategy_1', b: 'int_product_strategy_4', verdict: 'near_duplicate', reason: 'Both decide what to build first.' },
  { a: 'int_server_apis_1', b: 'int_server_apis_3', verdict: 'near_duplicate', reason: 'Both write business rules behind an action (log-in vs. order).' },
  { a: 'thk_attention_to_detail_1', b: 'thk_attention_to_detail_4', verdict: 'near_duplicate', reason: 'Both describe noticing small errors.' },
  { a: 'thk_attention_to_detail_2', b: 'thk_attention_to_detail_5', verdict: 'near_duplicate', reason: 'Both describe re-checking one\'s own work.' },
  { a: 'thk_technical_curiosity_1', b: 'thk_technical_curiosity_3', verdict: 'near_duplicate', reason: 'Both describe interest in how technology works.' },
  { a: 'thk_collaboration_communication_1', b: 'thk_collaboration_communication_4', verdict: 'near_duplicate', reason: 'Both describe explaining one\'s thinking so others can follow.' },
  { a: 'wrk_scope_high_2', b: 'wrk_scope_low_2', verdict: 'mirror', reason: 'Exact opposites (many tools vs. one tool). Keeping them apart in a session prevents using them as an agreement-bias check; reviewer decision.' },
  { a: 'wrk_feedback_horizon_high', b: 'wrk_feedback_horizon_high_3', verdict: 'near_duplicate', reason: 'Both accept waiting a long time for results.' },
  { a: 'wrk_feedback_horizon_low', b: 'wrk_feedback_horizon_low_2', verdict: 'near_duplicate', reason: 'Both want results straight away.' },
  { a: 'wrk_role_focus_low', b: 'wrk_role_focus_low_3', verdict: 'near_duplicate', reason: 'Both prefer making things over organising or meetings.' },
  { a: 'wrk_work_rhythm_low', b: 'wrk_work_rhythm_low_2', verdict: 'near_duplicate', reason: 'Both prefer following a plan.' },
  { a: 'wrk_work_rhythm_high', b: 'wrk_work_rhythm_high_3', verdict: 'near_duplicate', reason: 'Both describe responding to urgent problems.' },
  { a: 'wrk_problem_shape_low', b: 'wrk_problem_shape_low_2', verdict: 'near_duplicate', reason: 'Both want to know the goal / expectations before starting.' },
  { a: 'lrn_rating_1', b: 'lrn_rating_5', verdict: 'overlap', reason: 'Both describe persistence; _1 is trying different ways, _5 is repeated practice.' },
  { a: 'lrn_rating_2', b: 'lrn_rating_4', verdict: 'overlap', reason: 'Attitude to mistakes vs. behaviour after a mistake; related.' },

  // Additional pairs found by reading (low word overlap, close meaning).
  { a: 'int_ai_applications_1', b: 'int_ai_applications_3', verdict: 'near_duplicate', reason: '_3 (an AI summarising feature) is a specific instance of _1 (an app feature using an AI tool).' },
  { a: 'int_mobile_apps_1', b: 'int_mobile_apps_3', verdict: 'near_duplicate', reason: 'Both use a phone hardware feature (camera/gestures vs. location).' },
  { a: 'int_low_level_systems_1', b: 'int_low_level_systems_3', verdict: 'overlap', reason: 'Both are about learning what happens inside a computer.' },
  { a: 'int_ui_frontend_1', b: 'int_ui_frontend_4', verdict: 'overlap', reason: 'Both build web pages; _4 starts from a finished drawing.' },
  { a: 'int_system_design_1', b: 'int_system_design_3', verdict: 'overlap', reason: 'Both decide how a large app is divided into connected parts.' },
  { a: 'int_quality_testing_3', b: 'int_automation_reliability_3', verdict: 'overlap', reason: 'Cross-domain: regression checking, manual vs. automated (P7 contrast).' },
  { a: 'int_visual_interaction_design_6', b: 'int_product_strategy_3', verdict: 'overlap', reason: 'Cross-domain: both interview users about their needs.' },
  { a: 'int_cloud_infrastructure_1', b: 'int_cloud_infrastructure_6', verdict: 'overlap', reason: 'Setting up vs. sizing the same online computing and storage.' },
  { a: 'int_low_level_systems_6', b: 'int_cloud_infrastructure_3', verdict: 'overlap', reason: 'Cross-domain: keeping stored data safe from loss (file system vs. replicated storage).' },
  { a: 'thk_attention_to_detail_3', b: 'thk_attention_to_detail_2', verdict: 'overlap', reason: 'Checking before sharing vs. checking before finishing.' },
  { a: 'thk_systematic_thinking_1', b: 'wrk_work_rhythm_low_2', verdict: 'overlap', reason: 'Cross-channel: planning steps vs. planning the week.' },
  { a: 'wrk_scope_low', b: 'wrk_scope_low_3', verdict: 'near_duplicate', reason: 'Both describe going deep into one area.' },
  { a: 'wrk_scope_low', b: 'wrk_scope_low_2', verdict: 'overlap', reason: 'Depth in one area vs. mastery of one tool.' },
  { a: 'wrk_feedback_horizon_high', b: 'wrk_feedback_horizon_high_2', verdict: 'near_duplicate', reason: 'Both accept long-horizon work.' },
  { a: 'wrk_feedback_horizon_low', b: 'wrk_feedback_horizon_low_3', verdict: 'overlap', reason: 'Immediate results vs. finishing within a day.' },

  // Verdicts for every pair nominated by the word-overlap screen (see screenSimilarity).
  { a: 'wrk_scope_high_2', b: 'wrk_scope_low_2', verdict: 'mirror', reason: '(also above)' },
  { a: 'int_ml_modeling_1', b: 'int_ml_modeling_3', verdict: 'distinct', reason: 'Training a model vs. choosing fair training data.' },
  { a: 'int_quality_testing_1', b: 'int_product_strategy_3', verdict: 'distinct', reason: 'Shared words ("users", "find"); testing vs. interviewing.' },
  { a: 'thk_user_empathy_5', b: 'thk_collaboration_communication_5', verdict: 'distinct', reason: 'Shared word "different"; users vs. co-workers.' },
  { a: 'thk_user_empathy_5', b: 'wrk_scope_high', verdict: 'distinct', reason: 'Word overlap only.' },
  { a: 'thk_collaboration_communication_5', b: 'wrk_scope_high', verdict: 'distinct', reason: 'Word overlap only.' },
  { a: 'wrk_work_rhythm_high_2', b: 'wrk_role_focus_low_3', verdict: 'distinct', reason: 'Shared words ("job", "day"); different facets.' },
  { a: 'int_quality_testing_1', b: 'thk_creative_thinking_2', verdict: 'distinct', reason: 'Shared word "unusual" only.' },
  { a: 'int_mobile_apps_2', b: 'int_quality_testing_5', verdict: 'distinct', reason: 'Offline behaviour design vs. defining correctness.' },
  { a: 'int_cloud_infrastructure_1', b: 'int_cloud_infrastructure_4', verdict: 'distinct', reason: 'Setting up vs. comparing costs.' },
  { a: 'int_product_strategy_1', b: 'int_system_design_3', verdict: 'distinct', reason: 'Shared verb "deciding"; features vs. architecture.' },
  { a: 'int_product_strategy_2', b: 'int_product_strategy_6', verdict: 'overlap', reason: 'Both decide what a team builds next; from user requests vs. by building agreement.' },
  { a: 'int_mobile_apps_5', b: 'int_automation_reliability_3', verdict: 'distinct', reason: 'Word overlap only ("changes", "app").' },
  { a: 'lrn_rating_1', b: 'lrn_rating_4', verdict: 'overlap', reason: 'Both respond to difficulty while learning; strategies vs. understanding errors.' },
  { a: 'int_mobile_apps_1', b: 'int_mobile_apps_5', verdict: 'distinct', reason: 'Device features vs. battery use.' },
  { a: 'int_cloud_infrastructure_1', b: 'int_automation_reliability_4', verdict: 'distinct', reason: 'Word overlap only ("online").' },
  { a: 'int_low_level_systems_1', b: 'int_low_level_systems_4', verdict: 'distinct', reason: 'Resource sharing vs. profiling.' },
  { a: 'int_low_level_systems_2', b: 'int_mobile_apps_5', verdict: 'distinct', reason: 'Program speed vs. phone battery use; different platforms and domains.' },
  { a: 'int_visual_interaction_design_4', b: 'thk_user_empathy_1', verdict: 'overlap', reason: 'Cross-channel by design: confusing forms as an activity vs. as a habit of thought.' },
  { a: 'int_data_pipelines_4', b: 'int_data_pipelines_6', verdict: 'overlap', reason: 'Organising data vs. preparing it for others.' },
  { a: 'int_ml_modeling_3', b: 'int_ml_modeling_5', verdict: 'distinct', reason: 'Fair data choice vs. data-quantity experiments.' },
  { a: 'int_ai_applications_5', b: 'int_quality_testing_6', verdict: 'distinct', reason: 'Word overlap only ("app", "should").' },
  { a: 'thk_creative_thinking_4', b: 'thk_user_empathy_5', verdict: 'distinct', reason: 'Word overlap only ("different").' },
  { a: 'lrn_rating_2', b: 'lrn_rating_3', verdict: 'distinct', reason: 'Attitude to mistakes vs. enjoying new skills.' },
] as PairJudgement[]);

/** Recorded verdicts for rating stems nominated by the conjunction screen. */
export const CONJUNCTION_VERDICTS: Readonly<Record<string, 'two_things' | 'possible' | 'single_idea'>> = Object.freeze({
  // two separable activities -> C1 defect
  int_visual_interaction_design_1: 'two_things',
  int_data_pipelines_1: 'two_things',
  int_ml_modeling_2: 'two_things',
  int_automation_reliability_2: 'two_things',
  int_product_strategy_1: 'two_things',
  int_security_defense_5: 'two_things',
  thk_collaboration_communication_3: 'two_things',
  // linked or alternative parts -> C1 concern
  int_embedded_hardware_3: 'possible',
  thk_collaboration_communication_4: 'possible',
  wrk_problem_shape_low: 'possible',
  // "and"/"or" joins examples or parts of one activity
  int_ui_frontend_1: 'single_idea', // buttons, menus and pages
  int_ui_frontend_2: 'single_idea', // types, clicks or scrolls
  int_visual_interaction_design_2: 'single_idea', // watching and noting = one usability observation
  int_mobile_apps_1: 'single_idea', // camera or touch gestures (examples)
  int_server_apis_1: 'single_idea', // signs up or logs in (examples)
  int_data_pipelines_2: 'single_idea', // moved and stored without loss
  int_ai_applications_1: 'single_idea', // chat or image tool (examples)
  int_cloud_infrastructure_1: 'single_idea', // computers and storage
  int_security_defense_2: 'single_idea', // accounts and information
  int_embedded_hardware_1: 'single_idea', // sensor or a light (examples)
  int_embedded_hardware_2: 'single_idea', // robot or lamp (examples)
  int_low_level_systems_1: 'single_idea', // memory and time
  int_system_design_1: 'single_idea', // connect and work together
  int_system_design_2: 'single_idea', // comparing leads to deciding
  int_ui_frontend_3: 'single_idea', // large and small screen
  int_visual_interaction_design_3: 'single_idea', // colours, sizes and spacing
  int_mobile_apps_4: 'single_idea', // models and screen sizes
  int_cloud_infrastructure_6: 'single_idea', // power and storage
  int_quality_testing_4: 'single_idea', // reproduce and fix = purpose of one report
  int_embedded_hardware_5: 'single_idea', // garden or room (examples)
  int_low_level_systems_6: 'single_idea', // lost or damaged
  int_product_strategy_4: 'single_idea', // include and leave out = one scoping decision
  int_product_strategy_6: 'single_idea', // designers, engineers and users
  thk_attention_to_detail_1: 'single_idea', // examples (but see C5)
  thk_user_empathy_1: 'single_idea', // app or form (examples)
  thk_technical_curiosity_1: 'single_idea',
  thk_technical_curiosity_2: 'single_idea',
  thk_analytical_thinking_3: 'single_idea',
  thk_creative_thinking_5: 'single_idea',
  thk_systematic_thinking_3: 'single_idea',
  thk_systematic_thinking_5: 'single_idea',
  thk_attention_to_detail_3: 'single_idea',
  thk_user_empathy_3: 'single_idea',
  thk_technical_curiosity_3: 'single_idea',
  thk_technical_curiosity_5: 'single_idea',
  wrk_output_visibility_high: 'single_idea', // see and use
  wrk_work_rhythm_high: 'single_idea', // surprises and urgent problems
  wrk_problem_shape_high: 'single_idea',
  wrk_role_focus_high: 'single_idea', // decide what and who = coordination
  wrk_feedback_horizon_low: 'single_idea', // minutes or hours
  wrk_output_visibility_high_3: 'single_idea', // friends or family
  wrk_work_rhythm_low_2: 'single_idea', // plan and follow the plan
  wrk_feedback_horizon_high_2: 'single_idea', // a year or more
  wrk_feedback_horizon_low_3: 'single_idea', // finish and check in a day
});

/** Recorded verdicts for jargon-screen hits, keyed `${id}:${term}`. */
export const JARGON_VERDICTS: Readonly<Record<string, 'needs_attention' | 'acceptable'>> = Object.freeze({
  'int_system_design_2:trade-off': 'needs_attention',
  'int_visual_interaction_design_5:mock-up': 'needs_attention',
  'int_automation_reliability_5:workspace': 'needs_attention',
  'int_security_defense_3:trickster': 'needs_attention',
  'thk_attention_to_detail_4:inconsistencies': 'needs_attention',
  'exp_low_level_systems:task manager': 'needs_attention',
  'int_ml_modeling_2:predictions': 'acceptable',
  'int_embedded_hardware_1:sensor': 'acceptable',
  'int_low_level_systems_1:memory': 'acceptable',
  'int_ui_frontend_4:browser': 'acceptable',
  'int_mobile_apps_4:model': 'acceptable', // "phone models": everyday sense
  'int_mobile_apps_6:app store': 'acceptable',
  'int_data_pipelines_3:spreadsheet': 'acceptable',
  'int_embedded_hardware_3:sensor': 'acceptable', // explained by "such as a thermometer"
  'exp_data_pipelines:spreadsheet': 'acceptable',
  'exp_embedded_hardware:robotics': 'acceptable',
  'exp_embedded_hardware:electronics': 'acceptable',
  'exp_security_defense:two-step': 'acceptable', // "two-step sign-in" is self-explanatory
  'cmp_web_vs_mobile:browser': 'acceptable',
  'cmp_qa_vs_devops:monitoring': 'acceptable',
  'cmp_device_vs_computer:sensor': 'acceptable',
  'cmp_learning_vs_data:predictions': 'acceptable',
  'scn_robot_team:sensor': 'acceptable',
});

/**
 * Verdicts for the smaller screens. 'finding' means a REVIEW_FINDINGS entry
 * covers the item (checked); 'acceptable' means the hit was read and needs nothing.
 */
export const OTHER_SCREEN_VERDICTS: Readonly<Record<string, 'finding' | 'acceptable'>> = Object.freeze({
  // comparisons in rating stems
  'comparative:thk_user_empathy_4': 'finding',
  'comparative:wrk_scope_high': 'finding',
  'comparative:wrk_role_focus_low': 'finding',
  'comparative:wrk_output_visibility_low_2': 'finding',
  'comparative:wrk_output_visibility_low_3': 'finding',
  'comparative:wrk_problem_shape_low_3': 'finding',
  'comparative:wrk_scope_high_2': 'finding',
  'comparative:wrk_scope_low_2': 'finding',
  'comparative:wrk_role_focus_low_3': 'finding',
  'comparative:wrk_problem_shape_high_2': 'acceptable', // "more than one good answer" is not a comparison
  // school-context terms
  'school:scn_timetable_problem': 'finding',
  'school:scn_slow_app': 'finding',
  'school:scn_poster_check': 'finding',
  'school:scn_open_or_clear': 'finding',
  'school:scn_robot_team': 'finding',
  'school:exp_ui_frontend': 'acceptable', // "in a class" fits college too
  'school:exp_mobile_apps': 'acceptable', // "in a class" fits college too
  'school:scn_learning_new_tool': 'acceptable', // "a friend or teacher" fits college too
  // option-length imbalance
  'optionLength:scn_team_role': 'finding',
  'optionLength:pick_thinking_ways': 'acceptable', // all labels are short (2-5 words); ratio reflects 2 vs 4 words
  // long stems: every "How much would you enjoy ..." stem spends 5 words on the fixed opening;
  // the remainder is one clause. Read individually; none judged hard to follow beyond the C1/C2/C4 findings.
  'longStem:int_visual_interaction_design_1': 'finding',
  'longStem:int_server_apis_1': 'acceptable',
  'longStem:int_ml_modeling_2': 'finding',
  'longStem:int_embedded_hardware_1': 'acceptable',
  'longStem:int_embedded_hardware_2': 'acceptable',
  'longStem:int_system_design_1': 'acceptable',
  'longStem:int_ui_frontend_4': 'acceptable',
  'longStem:int_server_apis_4': 'acceptable',
  'longStem:int_server_apis_5': 'acceptable',
  'longStem:int_data_pipelines_4': 'acceptable',
  'longStem:int_data_pipelines_5': 'acceptable',
  'longStem:int_data_pipelines_6': 'acceptable',
  'longStem:int_ml_modeling_4': 'acceptable',
  'longStem:int_ai_applications_5': 'acceptable',
  'longStem:int_ai_applications_6': 'acceptable',
  'longStem:int_cloud_infrastructure_3': 'acceptable',
  'longStem:int_quality_testing_4': 'acceptable',
  'longStem:int_embedded_hardware_3': 'finding',
  'longStem:int_system_design_3': 'acceptable',
  'longStem:int_system_design_6': 'acceptable',
  'longStem:thk_user_empathy_1': 'acceptable',
});

// ---------------------------------------------------------------------------
// Automated screens
// ---------------------------------------------------------------------------

/** Terms a beginner may not know. Screen only; each hit gets a recorded verdict. */
export const JARGON_TERMS: readonly string[] = Object.freeze([
  'trade-off', 'infrastructure', 'server', 'api', 'database', 'deploy', 'pipeline', 'algorithm', 'model', 'code',
  'mock-up', 'prototype', 'sensor', 'task manager', 'two-step', 'workspace', 'browser', 'app store', 'spreadsheet',
  'monitoring', 'capacity', 'robotics', 'electronics', 'memory', 'predictions', 'trickster', 'inconsistencies',
]);

const SCHOOL_TERMS: readonly string[] = Object.freeze(['school', 'teacher', 'homework', 'classmates', 'class']);
const COMPARATIVE = /\b(rather than|more than|rather)\b/i;
const STOP = new Set(('a an the and or of to in on for with that this it its is are be by as at from so can could would will i my me you your how much enjoy like ' +
  'what which when who their there they them do does did have has had into about out up more most than rather many very one two all any each every ' +
  'other others own just only before after while if then not no ever such example someone something people person').split(' '));

/** Screening limit: stems longer than this are listed for a readability look. Heuristic, not a standard. */
export const LONG_STEM_WORDS = 20;
/** Screening limit: rating pairs sharing at least this share of content words are nominated. Heuristic. */
export const OVERLAP_SCREEN = 0.25;
/** Screening limit: choice options whose length differs by this factor are nominated. Heuristic. */
export const OPTION_LENGTH_RATIO = 2;

function words(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z'\- ]/g, ' ').split(/\s+/).filter((w) => w.length > 0);
}
function contentTokens(text: string): Set<string> {
  return new Set(words(text).filter((w) => !STOP.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, '')));
}
function fullText(q: Question): string {
  const parts = [q.type === 'scenario' ? q.scenarioContext : '', q.text];
  if (q.type === 'single_select' || q.type === 'scenario' || q.type === 'multi_select') parts.push(...q.options.map((o) => o.label));
  return parts.join(' ');
}
function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export interface ScreenResults {
  readonly longStems: readonly { id: string; words: number }[];
  readonly conjunctions: readonly string[];
  readonly comparatives: readonly string[];
  readonly jargon: readonly { id: string; term: string }[];
  readonly school: readonly { id: string; term: string }[];
  readonly optionLength: readonly { id: string; ratio: number }[];
  readonly overlapPairs: readonly { a: string; b: string; share: number }[];
}

export interface PoleBalanceRow {
  readonly targetId: string;
  readonly channel: string;
  readonly ratingHigh: number;
  readonly ratingLow: number;
  readonly optionHigh: number;
  readonly optionLow: number;
}

export interface ScaleRow {
  readonly anchors: string;
  readonly evidenceTypes: readonly string[];
  readonly count: number;
}

export interface QualityAuditResult {
  readonly total: number;
  readonly uniqueIds: number;
  readonly inspectedIds: readonly string[];
  readonly byType: Readonly<Record<string, number>>;
  readonly byEvidenceType: Readonly<Record<string, number>>;
  readonly screens: ScreenResults;
  readonly scales: readonly ScaleRow[];
  readonly poleBalance: readonly PoleBalanceRow[];
  readonly findings: readonly ReviewFinding[];
  readonly flaggedIds: readonly string[];
  readonly noChangeIds: readonly string[];
  readonly nearDuplicateGroups: readonly (readonly string[])[];
  readonly pairs: readonly PairJudgement[];
  /** Problems with the audit itself: unknown IDs, unreviewed screen candidates. Must be empty. */
  readonly auditGaps: readonly string[];
}

export function runQualityAudit(configInput: unknown, bankInput: unknown): QualityAuditResult {
  const configResult = validateV2Config(configInput);
  if (!configResult.ok) throw new Error(`Invalid configuration: ${configResult.issues.map((i) => i.message).join('; ')}`);
  const bankResult = validateQuestionBank(bankInput, configResult.config);
  if (!bankResult.ok) throw new Error(`Invalid question bank:\n${formatQuestionBankIssues(bankResult.issues)}`);
  const questions = bankResult.bank.questions;
  const channelOf = new Map(configResult.config.evidenceTypes.map((e) => [e.id, e.channel] as const));
  const byId = new Map(questions.map((q) => [q.id, q] as const));
  const gaps: string[] = [];

  const count = (key: (q: Question) => string): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const q of questions) out[key(q)] = (out[key(q)] ?? 0) + 1;
    return out;
  };

  // --- screens -------------------------------------------------------------
  const longStems: { id: string; words: number }[] = [];
  const conjunctions: string[] = [];
  const comparatives: string[] = [];
  const jargon: { id: string; term: string }[] = [];
  const school: { id: string; term: string }[] = [];
  const optionLength: { id: string; ratio: number }[] = [];
  for (const q of questions) {
    const n = words(q.text).length;
    if (n > LONG_STEM_WORDS) longStems.push({ id: q.id, words: n });
    if (q.type === 'rating') {
      if (/\b(and|or)\b/i.test(q.text)) conjunctions.push(q.id);
      if (COMPARATIVE.test(q.text)) comparatives.push(q.id);
    }
    const lower = fullText(q).toLowerCase();
    for (const term of JARGON_TERMS) if (new RegExp(`\\b${term.replace(/[-]/g, '\\-')}`).test(lower)) jargon.push({ id: q.id, term });
    for (const term of SCHOOL_TERMS) if (new RegExp(`\\b${term}\\b`).test(lower)) school.push({ id: q.id, term });
    if (q.type === 'single_select' || q.type === 'scenario' || q.type === 'multi_select') {
      const lens = q.options.filter((o) => o.isNoneOption !== true).map((o) => o.label.length);
      const ratio = Math.max(...lens) / Math.min(...lens);
      if (ratio >= OPTION_LENGTH_RATIO) optionLength.push({ id: q.id, ratio: Math.round(ratio * 10) / 10 });
    }
  }
  const ratings = questions.filter((q) => q.type === 'rating');
  const overlapPairs: { a: string; b: string; share: number }[] = [];
  const tokens = ratings.map((q) => [q.id, contentTokens(q.text)] as const);
  for (const [i, [ia, ta]] of tokens.entries()) {
    for (const [ib, tb] of tokens.slice(i + 1)) {
      let shared = 0;
      for (const t of ta) if (tb.has(t)) shared++;
      const share = shared / (ta.size + tb.size - shared);
      if (share >= OVERLAP_SCREEN) overlapPairs.push({ a: ia, b: ib, share: Math.round(share * 100) / 100 });
    }
  }

  // --- every screen candidate needs a recorded verdict ----------------------
  const judged = new Map<string, PairJudgement>();
  for (const p of PAIR_JUDGEMENTS) {
    for (const id of [p.a, p.b]) if (!byId.has(id)) gaps.push(`Pair judgement names unknown ID ${id}`);
    if (!judged.has(pairKey(p.a, p.b))) judged.set(pairKey(p.a, p.b), p);
  }
  for (const p of overlapPairs) if (!judged.has(pairKey(p.a, p.b))) gaps.push(`UNREVIEWED overlap pair ${p.a} / ${p.b} (${p.share})`);
  for (const id of conjunctions) if (CONJUNCTION_VERDICTS[id] === undefined) gaps.push(`UNREVIEWED conjunction ${id}`);
  for (const id of Object.keys(CONJUNCTION_VERDICTS)) if (!conjunctions.includes(id)) gaps.push(`Conjunction verdict for non-candidate ${id}`);
  for (const h of jargon) if (JARGON_VERDICTS[`${h.id}:${h.term}`] === undefined) gaps.push(`UNREVIEWED jargon ${h.id}:${h.term}`);
  for (const f of REVIEW_FINDINGS) for (const id of f.ids) if (!byId.has(id)) gaps.push(`Finding names unknown ID ${id}`);
  const anyFinding = new Set(REVIEW_FINDINGS.flatMap((f) => f.ids));
  const otherHits = [
    ...comparatives.map((id) => `comparative:${id}`),
    ...[...new Set(school.map((s) => s.id))].map((id) => `school:${id}`),
    ...optionLength.map((s) => `optionLength:${s.id}`),
    ...longStems.map((s) => `longStem:${s.id}`),
  ];
  for (const key of otherHits) {
    const v = OTHER_SCREEN_VERDICTS[key];
    if (v === undefined) gaps.push(`UNREVIEWED screen hit ${key}`);
    else if (v === 'finding' && !anyFinding.has(key.slice(key.indexOf(':') + 1))) gaps.push(`Screen hit ${key} marked 'finding' but no finding names it`);
  }
  for (const key of Object.keys(OTHER_SCREEN_VERDICTS)) if (!otherHits.includes(key)) gaps.push(`Screen verdict for non-candidate ${key}`);
  // A conjunction judged "two_things" must have a C1 finding, and vice versa for rating items.
  const c1 = new Set(REVIEW_FINDINGS.filter((f) => f.category === 'C1').flatMap((f) => f.ids));
  for (const [id, v] of Object.entries(CONJUNCTION_VERDICTS)) {
    if (v !== 'single_idea' && !c1.has(id)) gaps.push(`Conjunction ${id} judged ${v} but has no C1 finding`);
  }
  for (const h of jargon) {
    if (JARGON_VERDICTS[`${h.id}:${h.term}`] !== 'needs_attention') continue;
    const has = REVIEW_FINDINGS.some((f) => (f.category === 'C3' || f.category === 'C4' || f.category === 'C2') && f.ids.includes(h.id));
    if (!has) gaps.push(`Jargon ${h.id}:${h.term} needs attention but has no C2/C3/C4 finding`);
  }

  // --- scales and pole balance -----------------------------------------------
  const scaleMap = new Map<string, { types: Set<string>; count: number }>();
  for (const q of questions) {
    const label = q.type === 'rating' ? q.scale.anchors.join(' / ') : q.type === 'experience' ? q.options.map((o) => o.label).join(' / ') : null;
    if (label === null) continue;
    const row = scaleMap.get(label) ?? { types: new Set<string>(), count: 0 };
    row.types.add(q.evidenceTypeId);
    row.count++;
    scaleMap.set(label, row);
  }
  const scales: ScaleRow[] = [...scaleMap.entries()].map(([anchors, r]) => ({ anchors, evidenceTypes: [...r.types].sort(), count: r.count }));

  const poles = new Map<string, { channel: string; rh: number; rl: number; oh: number; ol: number }>();
  const bump = (targetId: string, channel: string, pole: string, rating: boolean): void => {
    const row = poles.get(targetId) ?? { channel, rh: 0, rl: 0, oh: 0, ol: 0 };
    if (rating) {
      if (pole === 'high') row.rh++;
      else row.rl++;
    } else if (pole === 'high') row.oh++;
    else row.ol++;
    poles.set(targetId, row);
  };
  for (const q of questions) {
    const channel = channelOf.get(q.evidenceTypeId) ?? '?';
    if (q.type === 'rating') bump(q.measures.targetId, channel, q.measures.pole, true);
    if (q.type === 'single_select' || q.type === 'scenario' || q.type === 'multi_select') {
      for (const o of q.options) if (o.measures !== undefined) bump(o.measures.targetId, channel, o.measures.pole, false);
    }
  }
  const poleBalance: PoleBalanceRow[] = [...poles.entries()]
    .map(([targetId, r]) => ({ targetId, channel: r.channel, ratingHigh: r.rh, ratingLow: r.rl, optionHigh: r.oh, optionLow: r.ol }))
    .sort((x, y) => x.channel.localeCompare(y.channel) || x.targetId.localeCompare(y.targetId));

  // --- near-duplicate groups (connected components of near_duplicate verdicts) -
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let r = x;
    while (parent.has(r) && parent.get(r) !== r) r = parent.get(r) as string;
    return r;
  };
  for (const p of judged.values()) {
    if (p.verdict !== 'near_duplicate') continue;
    for (const id of [p.a, p.b]) if (!parent.has(id)) parent.set(id, id);
    const ra = find(p.a);
    const rb = find(p.b);
    if (ra !== rb) parent.set(rb, ra);
  }
  const groups = new Map<string, string[]>();
  for (const id of parent.keys()) {
    const r = find(id);
    groups.set(r, [...(groups.get(r) ?? []), id]);
  }
  const nearDuplicateGroups = [...groups.values()].map((g) => g.sort()).sort((x, y) => (x[0] ?? '').localeCompare(y[0] ?? ''));

  // --- flagged vs. no change ---------------------------------------------------
  const flagged = new Set(REVIEW_FINDINGS.flatMap((f) => f.ids));
  for (const g of nearDuplicateGroups) for (const id of g) flagged.add(id);
  const inspectedIds = questions.map((q) => q.id);
  const noChangeIds = inspectedIds.filter((id) => !flagged.has(id));

  return {
    total: questions.length,
    uniqueIds: new Set(inspectedIds).size,
    inspectedIds,
    byType: count((q) => q.type),
    byEvidenceType: count((q) => q.evidenceTypeId),
    screens: { longStems, conjunctions, comparatives, jargon, school, optionLength, overlapPairs },
    scales,
    poleBalance,
    findings: REVIEW_FINDINGS,
    flaggedIds: inspectedIds.filter((id) => flagged.has(id)),
    noChangeIds,
    nearDuplicateGroups,
    pairs: [...judged.values()],
    auditGaps: gaps,
  };
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

export function renderQualityAudit(r: QualityAuditResult): string {
  const out: string[] = [];
  const line = (s = ''): void => {
    out.push(s);
  };
  line('DEVTRACK V2 — QUESTION BANK QUALITY AUDIT (read-only)');
  line('Judgements are an auditor\'s draft review, not expert review. Screens only nominate candidates.');
  line();
  line(`Questions inspected: ${r.total} (unique IDs: ${r.uniqueIds})`);
  line(`By type: ${Object.entries(r.byType).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  line(`By evidence type: ${Object.entries(r.byEvidenceType).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  line();
  line('FINDINGS BY CATEGORY (questions; a question can appear in more than one category)');
  for (const cat of Object.keys(CATEGORIES) as CategoryId[]) {
    const fs = r.findings.filter((f) => f.category === cat);
    const ids = (level: FindingLevel): number => new Set(fs.filter((f) => f.level === level).flatMap((f) => f.ids)).size;
    let extra = '';
    if (cat === 'C6') extra = `  near-duplicate groups ${r.nearDuplicateGroups.length} (${r.nearDuplicateGroups.flat().length} questions)`;
    line(`  ${cat} ${CATEGORIES[cat]}: defect ${ids('defect')}, concern ${ids('concern')}, expert ${ids('expert')}${extra}`);
  }
  const levelIds = (level: FindingLevel): number => new Set(r.findings.filter((f) => f.level === level).flatMap((f) => f.ids)).size;
  line(`  Distinct questions with a confirmed defect: ${levelIds('defect')}`);
  line(`  Distinct questions with a potential concern: ${levelIds('concern')}`);
  line(`  Distinct questions needing expert judgement: ${levelIds('expert')}`);
  line(`  Distinct questions flagged for any reason (incl. near-duplicate groups): ${r.flaggedIds.length}`);
  line(`  Questions with no finding (no change needed): ${r.noChangeIds.length}`);
  line();
  line('AUTOMATED SCREENS (candidates; each has a recorded verdict)');
  line(`  Stems over ${LONG_STEM_WORDS} words: ${r.screens.longStems.map((s) => `${s.id} (${s.words})`).join(', ') || 'none'}`);
  line(`  Rating stems containing "and"/"or": ${r.screens.conjunctions.length}`);
  line(`  Rating stems with a comparison ("rather than", "more than"): ${r.screens.comparatives.join(', ') || 'none'}`);
  line(`  Jargon-list hits: ${r.screens.jargon.length}`);
  line(`  School-context terms: ${r.screens.school.map((s) => `${s.id}(${s.term})`).join(', ') || 'none'}`);
  line(`  Choice items with option-length ratio >= ${OPTION_LENGTH_RATIO}: ${r.screens.optionLength.map((s) => `${s.id} (${s.ratio})`).join(', ') || 'none'}`);
  line(`  Rating pairs with content-word overlap >= ${OVERLAP_SCREEN}: ${r.screens.overlapPairs.length}`);
  const verdictCounts: Record<string, number> = {};
  for (const p of r.pairs) verdictCounts[p.verdict] = (verdictCounts[p.verdict] ?? 0) + 1;
  line(`  Pairs judged by meaning: ${r.pairs.length} (${Object.entries(verdictCounts).map(([k, v]) => `${k} ${v}`).join(', ')})`);
  line();
  line('SCALES');
  for (const s of r.scales) line(`  [${s.count}] ${s.anchors}  — ${s.evidenceTypes.join(', ')}`);
  line();
  line('POLE BALANCE (rating items high/low; choice options high/low)');
  for (const p of r.poleBalance) line(`  ${p.channel.padEnd(10)} ${p.targetId.padEnd(28)} ratings ${p.ratingHigh}/${p.ratingLow}  options ${p.optionHigh}/${p.optionLow}`);
  line();
  line('NEAR-DUPLICATE GROUPS');
  r.nearDuplicateGroups.forEach((g, i) => line(`  G${String(i + 1).padStart(2, '0')} ${g.join(', ')}`));
  line();
  line('FLAGGED QUESTIONS');
  for (const id of r.flaggedIds) {
    const cats = r.findings.filter((f) => f.ids.includes(id)).map((f) => `${f.category}:${f.level}`);
    if (r.nearDuplicateGroups.some((g) => g.includes(id))) cats.push('C6:near-duplicate');
    line(`  ${id.padEnd(36)} ${cats.join(' ')}`);
  }
  line();
  line('NO CHANGE NEEDED');
  for (let i = 0; i < r.noChangeIds.length; i += 4) line(`  ${r.noChangeIds.slice(i, i + 4).join(', ')}`);
  line();
  line(`AUDIT INTEGRITY: ${r.auditGaps.length === 0 ? `OK — all ${r.total} inspected, every screen candidate has a recorded verdict, all finding IDs exist` : `${r.auditGaps.length} GAP(S)`}`);
  for (const g of r.auditGaps) line(`  ${g}`);
  return `${out.join('\n')}\n`;
}
