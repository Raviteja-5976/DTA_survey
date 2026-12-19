/**
 * DevTrack V2 — PROVISIONAL SAMPLE question bank (original wording).
 *
 * Written for engineering and manual testing of the terminal flow. Every
 * question has status "draft" and its rubric says it needs human review.
 * NONE has been through content review (V-01), cognitive interviews (V-02) or
 * pilot analysis (V-03); none may be presented to students as a validated
 * instrument. No question requires programming knowledge, academic marks or
 * prior experience.
 *
 * Design choices that remain open and are only placeholders here:
 * - five-point scales (rating-scale length is unresolved, DR-14);
 * - no reverse-keyed domain or construct statements (U-10 unresolved);
 *   each facet has one statement for each pole, because a facet's low pole is
 *   a substantive preference, not reverse keying (blueprint §7.2);
 * - statement counts per target (coverage counts are not set, U-03/U-04).
 *
 * The original 72 items (two statements per domain, construct and facet) are
 * unchanged. The 2026-12-19 expansion (bankExpansion.ts) adds items after
 * them; it is additive, so every original ID, version and option is kept and
 * the bank's compatibility label is unchanged. A content-release identity for
 * banks is still an open decision (research doc G-2).
 */
import { CAREER_CONFIG_SCHEMA_VERSION } from './careerConfig.ts';
import {
  EXPANSION_CHOICES,
  EXPANSION_EXPERIENCE,
  EXPANSION_INTEREST,
  EXPANSION_LEARNING,
  EXPANSION_THINKING,
  EXPANSION_WORK,
  type ChoiceRow,
} from './bankExpansion.ts';

export const SAMPLE_BANK_SCHEMA_VERSION = 'v2-sample-bank-0.1';
/** The configuration this bank was written against. */
export const SAMPLE_BANK_CONFIG_SCHEMA_VERSION = CAREER_CONFIG_SCHEMA_VERSION;

const AUTHOR = 'devtrack-v2-sample-content';
const REVIEW_NOTE = 'PROVISIONAL sample item: requires human content, language and fairness review before use with students.';

const ENJOY_SCALE = Object.freeze({
  points: 5,
  anchors: ['Not at all', 'A little', 'Somewhat', 'Quite a lot', 'Very much'],
});
const LIKE_ME_SCALE = Object.freeze({
  points: 5,
  anchors: ['Not like me at all', 'Not much like me', 'Somewhat like me', 'Quite like me', 'Very much like me'],
});

type Pole = 'high' | 'low';
type Row = Record<string, unknown>;

function meta(): Row {
  return { version: 1, status: 'draft', pool: 'core', author: AUTHOR };
}

function rating(id: string, evidenceTypeId: string, text: string, targetId: string, pole: Pole, scale: typeof ENJOY_SCALE, purpose: string): Row {
  return {
    id,
    type: 'rating',
    evidenceTypeId,
    text,
    measures: { targetId, pole },
    scale: { points: scale.points, anchors: [...scale.anchors] },
    metadata: meta(),
    rubric: { purpose: `${REVIEW_NOTE} ${purpose}` },
  };
}

/** Interest statements: "How much would you enjoy …?" One domain per statement. */
const INTEREST: ReadonlyArray<readonly [string, string]> = [
  ['ui_frontend', 'How much would you enjoy building the buttons, menus and pages that people click on a website?'],
  ['ui_frontend', 'How much would you enjoy changing how a web page reacts when someone types, clicks or scrolls?'],
  ['visual_interaction_design', 'How much would you enjoy sketching how the screens of an app should look and the order people move through them?'],
  ['visual_interaction_design', 'How much would you enjoy watching someone try an app and noting where they get confused?'],
  ['mobile_apps', 'How much would you enjoy making an app for a phone that uses things like the camera or touch gestures?'],
  ['mobile_apps', 'How much would you enjoy working out how a phone app should behave when there is no internet connection?'],
  ['server_apis', 'How much would you enjoy creating the hidden rules that decide what happens when someone signs up or logs in to an app?'],
  ['server_apis', 'How much would you enjoy connecting two different apps so they can share information with each other?'],
  ['data_pipelines', 'How much would you enjoy collecting messy information from many places and cleaning it so it can be used?'],
  ['data_pipelines', 'How much would you enjoy making sure large amounts of information are moved and stored without anything getting lost?'],
  ['ml_modeling', 'How much would you enjoy teaching a computer to recognise patterns by showing it many examples?'],
  ['ml_modeling', 'How much would you enjoy testing how often a computer\'s predictions turn out to be right, and trying to improve them?'],
  ['ai_applications', 'How much would you enjoy building a helpful app feature that uses an existing AI chat or image tool?'],
  ['ai_applications', 'How much would you enjoy trying different instructions on an AI tool to find which gives the most useful answers?'],
  ['cloud_infrastructure', 'How much would you enjoy setting up the online computers and storage that a website needs to run?'],
  ['cloud_infrastructure', 'How much would you enjoy planning how a website could cope with many more visitors on a busy day?'],
  ['automation_reliability', 'How much would you enjoy making a repeated computer task run automatically so nobody has to do it by hand?'],
  ['automation_reliability', 'How much would you enjoy keeping watch over a running online service and getting it working again when it stops?'],
  ['security_defense', 'How much would you enjoy looking for weak spots that someone could use to break into an app?'],
  ['security_defense', 'How much would you enjoy working out how to protect people\'s accounts and information from online attacks?'],
  ['quality_testing', 'How much would you enjoy trying an app in unusual ways to find problems before its users do?'],
  ['quality_testing', 'How much would you enjoy writing a list of checks that confirm an app does what it promises?'],
  ['embedded_hardware', 'How much would you enjoy making a small device, like a sensor or a light, respond to the world around it?'],
  ['embedded_hardware', 'How much would you enjoy getting software to control a physical gadget, such as a small robot or a smart lamp?'],
  ['low_level_systems', 'How much would you enjoy finding out how a computer shares its memory and time between many programs at once?'],
  ['low_level_systems', 'How much would you enjoy making a program run faster by changing how it uses the computer underneath?'],
  ['system_design', 'How much would you enjoy drawing a plan of how all the parts of a large app connect and work together?'],
  ['system_design', 'How much would you enjoy comparing two ways of building a big system and deciding which trade-offs are better?'],
  ['product_strategy', 'How much would you enjoy deciding which new feature an app should build first, and explaining why?'],
  ['product_strategy', 'How much would you enjoy turning what users ask for into a plan for what a team builds next?'],
];

/** Thinking-preference statements: "How much is this like you?" One construct per statement. */
const THINKING: ReadonlyArray<readonly [string, string]> = [
  ['analytical_thinking', 'When something goes wrong, I like to find out what caused it before trying to fix it.'],
  ['analytical_thinking', 'I enjoy comparing pieces of information to spot a pattern that explains what is happening.'],
  ['creative_thinking', 'I like coming up with several different ideas before choosing one.'],
  ['creative_thinking', 'I enjoy finding an unusual way to do something that is usually done the same way.'],
  ['logical_thinking', 'I like explanations that go step by step, where each step follows from the one before.'],
  ['logical_thinking', 'I enjoy working out what must be true when I am given a few clear rules.'],
  ['systematic_thinking', 'Before starting a big task, I like to plan the steps in order.'],
  ['systematic_thinking', 'I like turning something I do often into a routine that I can repeat the same way each time.'],
  ['attention_to_detail', 'I tend to notice small mistakes, like a wrong date or a missing word, that other people miss.'],
  ['attention_to_detail', 'I like going over my work one more time before I call it finished.'],
  ['user_empathy', 'When I use an app or fill in a form, I often think about how confusing it might be for someone else.'],
  ['user_empathy', 'Before I make something for another person, I like to imagine what they will need from it.'],
  ['technical_curiosity', 'I often wonder how the apps and devices I use actually work inside.'],
  ['technical_curiosity', 'When a gadget or app stops working, I am curious to find out why.'],
  ['collaboration_communication', 'I enjoy explaining an idea so that someone new to it can understand.'],
  ['collaboration_communication', 'I like working on a task together with other people.'],
];

/** Work-preference statements, one for each pole of each facet. */
const WORK: ReadonlyArray<readonly [string, Pole, string]> = [
  ['output_visibility', 'high', 'I would like work where people can directly see and use what I made.'],
  ['output_visibility', 'low', 'I would be happy working on hidden parts that make things run, even if nobody sees them.'],
  ['work_rhythm', 'high', 'I would enjoy days where I respond quickly to surprises and urgent problems.'],
  ['work_rhythm', 'low', 'I would prefer days that follow a plan, where I know what I will work on.'],
  ['problem_shape', 'high', 'I would enjoy problems where nobody knows the answer yet and I have to explore.'],
  ['problem_shape', 'low', 'I would prefer tasks with a clear goal and a clear way to know when they are done.'],
  ['scope', 'high', 'I would like to work on many different parts of a project rather than just one.'],
  ['scope', 'low', 'I would like to become the go-to person for one specific area by going deep into it.'],
  ['role_focus', 'high', 'I would like to spend much of my time helping a group decide what to do and who does what.'],
  ['role_focus', 'low', 'I would like to spend most of my time making things myself rather than organising others.'],
  ['feedback_horizon', 'high', 'I would be happy working on something for months before finding out whether it worked.'],
  ['feedback_horizon', 'low', 'I like seeing the result of my work straight away, within minutes or hours.'],
];

const EXPERIENCE: ReadonlyArray<readonly [string, string, string]> = [
  ['exp_ui_frontend', 'ui_frontend', 'Have you ever made or changed a web page, for example in a class, a tutorial or just for fun?'],
  ['exp_visual_interaction_design', 'visual_interaction_design', 'Have you ever designed a poster, a slide layout or an app screen for other people to use?'],
  ['exp_data_pipelines', 'data_pipelines', 'Have you ever organised information in a spreadsheet, for example sorting or tidying a list?'],
  ['exp_embedded_hardware', 'embedded_hardware', 'Have you ever built a simple electronics or robotics project, such as a kit?'],
  ['exp_product_strategy', 'product_strategy', 'Have you ever planned a group project or event and decided what should be done first?'],
];

function experienceQuestion(id: string, subjectDomainId: string, text: string): Row {
  return {
    id,
    type: 'experience',
    evidenceTypeId: 'experience',
    subjectDomainId,
    text,
    options: [
      { id: 'not_tried_yet', label: 'Not tried yet', experienceLevel: 'not_tried_yet' },
      { id: 'tried_once', label: 'Tried once', experienceLevel: 'tried_once' },
      { id: 'tried_a_few_times', label: 'Tried a few times', experienceLevel: 'tried_a_few_times' },
      { id: 'do_regularly', label: 'Do it regularly', experienceLevel: 'do_regularly' },
    ],
    metadata: meta(),
    rubric: { purpose: `${REVIEW_NOTE} Records what the student has already tried. Descriptive only; never used for career fit or question selection.` },
  };
}

function option(id: string, label: string, targetId: string, pole: Pole, rationale: string): Row {
  return { id, label, rationale, measures: { targetId, pole } };
}

const NONE_OPTION = Object.freeze({ id: 'none', label: 'None of these', rationale: 'Lets the student say no listed option fits.', isNoneOption: true });

const DESCRIPTIVE: readonly Row[] = [
  {
    id: 'cmp_ai_vs_ml',
    type: 'single_select',
    evidenceTypeId: 'interest',
    text: 'Which of these sounds more interesting to you?',
    options: [
      option('use_ai_tool', 'Using an existing AI tool to build a helpful feature in an app', 'ai_applications', 'high', 'Applying existing AI models (AI Engineer focus).'),
      option('train_model', 'Teaching a computer to spot patterns by training it on many examples', 'ml_modeling', 'high', 'Training models from data (ML Engineer focus).'),
      { ...NONE_OPTION },
    ],
    metadata: meta(),
    rubric: { purpose: `${REVIEW_NOTE} Descriptive comparison for the AI/ML pair (blueprint §6). Not career-fit evidence (U-07).` },
  },
  {
    id: 'cmp_cloud_vs_devops',
    type: 'single_select',
    evidenceTypeId: 'interest',
    text: 'Which of these sounds more interesting to you?',
    options: [
      option('set_up_infrastructure', 'Setting up the online computers and networks that an app runs on', 'cloud_infrastructure', 'high', 'Provisioning infrastructure (Cloud focus).'),
      option('automate_releases', 'Making the steps of releasing an app update happen automatically and reliably', 'automation_reliability', 'high', 'Automating delivery (DevOps/Platform focus).'),
      { ...NONE_OPTION },
    ],
    metadata: meta(),
    rubric: { purpose: `${REVIEW_NOTE} Descriptive comparison for the Cloud/DevOps pair (blueprint §6). Not career-fit evidence (U-07).` },
  },
  {
    id: 'cmp_web_vs_mobile',
    type: 'single_select',
    evidenceTypeId: 'interest',
    text: 'Which of these would you rather make?',
    options: [
      option('website', 'A website that people open in a browser', 'ui_frontend', 'high', 'Web interfaces (Frontend focus).'),
      option('phone_app', 'An app that people install on their phone', 'mobile_apps', 'high', 'Mobile apps (Mobile focus).'),
      { ...NONE_OPTION },
    ],
    metadata: meta(),
    rubric: { purpose: `${REVIEW_NOTE} Descriptive comparison for the Frontend/Mobile pair (blueprint §6). Not career-fit evidence (U-07).` },
  },
  {
    id: 'pick_activities',
    type: 'multi_select',
    evidenceTypeId: 'interest',
    text: 'Which of these would you like to try? Choose up to three, or "None of these".',
    maxSelections: 3,
    options: [
      option('design_screens', 'Designing the screens of an app', 'visual_interaction_design', 'high', 'Design interest.'),
      option('tidy_data', 'Tidying up a large, messy set of information', 'data_pipelines', 'high', 'Data interest.'),
      option('protect_accounts', 'Protecting accounts from attackers', 'security_defense', 'high', 'Security interest.'),
      option('find_bugs', 'Finding problems in an app before it is released', 'quality_testing', 'high', 'Testing interest.'),
      option('build_gadget', 'Making a small gadget react to light or movement', 'embedded_hardware', 'high', 'Device interest.'),
      option('choose_features', 'Deciding which features an app should have', 'product_strategy', 'high', 'Product interest.'),
      { ...NONE_OPTION },
    ],
    metadata: meta(),
    rubric: { purpose: `${REVIEW_NOTE} Descriptive interest overview. Not career-fit evidence (U-07).` },
  },
  {
    id: 'scn_timetable_problem',
    type: 'scenario',
    evidenceTypeId: 'thinking_preference',
    scenarioContext: 'The day before a school event, the shared online timetable suddenly shows the wrong times.',
    text: 'What would you most want to do first? There is no right answer.',
    options: [
      option('find_cause', 'Find out what changed to cause the problem', 'analytical_thinking', 'high', 'Investigating causes.'),
      option('ask_people', 'Ask the people using the timetable what they need to know right now', 'user_empathy', 'high', 'Considering others\' needs.'),
      option('make_plan', 'Make a step-by-step plan for fixing it and checking it', 'systematic_thinking', 'high', 'Ordering the work.'),
      option('new_idea', 'Think of a quick new way to share the right times', 'creative_thinking', 'high', 'Generating alternatives.'),
    ],
    metadata: meta(),
    rubric: { purpose: `${REVIEW_NOTE} Descriptive thinking-preference scenario; options are equally acceptable. Not career-fit evidence (U-07).` },
  },
  {
    id: 'scn_project_role',
    type: 'scenario',
    evidenceTypeId: 'work_preference',
    scenarioContext: 'Your team is making a website for a local club, and everyone can choose their job.',
    text: 'Which job would you pick? There is no right answer.',
    options: [
      option('every_part', 'Work a little on every part, so all the pieces fit together', 'scope', 'high', 'Breadth across parts.'),
      option('one_part', 'Take one part and make it really excellent', 'scope', 'low', 'Depth in one area.'),
    ],
    metadata: meta(),
    rubric: { purpose: `${REVIEW_NOTE} Descriptive work-preference scenario for the scope facet. Not career-fit evidence (U-07).` },
  },
  {
    id: 'scn_learning_stuck',
    type: 'scenario',
    evidenceTypeId: 'learning_willingness_report',
    scenarioContext: 'You are following an online video to learn something new, and halfway through you get stuck.',
    text: 'What would you most likely do? There is no right answer.',
    options: [
      option('try_another_way', 'Look for another explanation or ask someone, then try again', 'learning_willingness', 'high', 'Persisting with another approach.'),
      option('come_back_later', 'Take a break and come back to it another day', 'learning_willingness', 'high', 'Persisting after a pause.'),
      option('move_on', 'Move on to learning something else instead', 'learning_willingness', 'low', 'Not persisting with this topic.'),
    ],
    metadata: meta(),
    rubric: { purpose: `${REVIEW_NOTE} Learning-willingness scenario. Reported separately; never career fit.` },
  },
];

/**
 * IDs are stable so forms and tests can refer to them. Work statements: the
 * first statement for a pole keeps the original ID; later ones get "_2", "_3".
 */
export const sampleQuestionId = {
  interest: (domainId: string, n: number): string => `int_${domainId}_${n}`,
  thinking: (constructId: string, n: number): string => `thk_${constructId}_${n}`,
  work: (facetId: string, pole: Pole, n = 1): string => (n === 1 ? `wrk_${facetId}_${pole}` : `wrk_${facetId}_${pole}_${n}`),
  learning: (n: number): string => `lrn_rating_${n}`,
};

/** Numbers rows per key (1, 2, 3 …) in order, so appended rows never change earlier IDs. */
function numbered<T extends readonly unknown[]>(rows: readonly T[], key: (row: T) => string): Array<[T, number]> {
  const seen = new Map<string, number>();
  return rows.map((row) => {
    const n = (seen.get(key(row)) ?? 0) + 1;
    seen.set(key(row), n);
    return [row, n];
  });
}

function choiceQuestion(row: ChoiceRow): Row {
  return {
    id: row.id,
    type: row.type,
    evidenceTypeId: row.evidenceTypeId,
    ...(row.scenarioContext !== undefined ? { scenarioContext: row.scenarioContext } : {}),
    text: row.text,
    ...(row.maxSelections !== undefined ? { maxSelections: row.maxSelections } : {}),
    options: [
      ...row.options.map(([id, label, targetId, pole, rationale]) => option(id, label, targetId, pole, rationale)),
      ...(row.none ? [{ ...NONE_OPTION }] : []),
    ],
    metadata: meta(),
    rubric: { purpose: `${REVIEW_NOTE} ${row.purpose}` },
  };
}

const LEARNING_PURPOSE = 'Learning willingness; reported separately, never career fit.';
const LEARNING: readonly string[] = [
  'When something new is hard to understand, I keep trying different ways to learn it.',
  'I see mistakes as a normal part of learning something new.',
  ...EXPANSION_LEARNING,
];

/** A fresh, unvalidated copy of the sample bank. */
export function createSampleQuestionBank(): Record<string, unknown> {
  const questions: Row[] = [
    ...numbered([...INTEREST, ...EXPANSION_INTEREST], (row) => row[0]).map(([[domainId, text], n]) =>
      rating(sampleQuestionId.interest(domainId, n), 'interest', text, domainId, 'high', ENJOY_SCALE, `Interest in ${domainId}.`)),
    ...numbered([...THINKING, ...EXPANSION_THINKING], (row) => row[0]).map(([[constructId, text], n]) =>
      rating(sampleQuestionId.thinking(constructId, n), 'thinking_preference', text, constructId, 'high', LIKE_ME_SCALE, `Thinking preference: ${constructId}.`)),
    ...numbered([...WORK, ...EXPANSION_WORK], (row) => `${row[0]}:${row[1]}`).map(([[facetId, pole, text], n]) =>
      rating(sampleQuestionId.work(facetId, pole, n), 'work_preference', text, facetId, pole, LIKE_ME_SCALE, `Work preference: ${facetId}, ${pole} pole.`)),
    ...LEARNING.map((text, i) =>
      rating(sampleQuestionId.learning(i + 1), 'learning_willingness_report', text, 'learning_willingness', 'high', LIKE_ME_SCALE, LEARNING_PURPOSE)),
    ...[...EXPERIENCE, ...EXPANSION_EXPERIENCE].map(([id, domainId, text]) => experienceQuestion(id, domainId, text)),
    ...DESCRIPTIVE.map((row) => structuredClone(row)),
    ...EXPANSION_CHOICES.map(choiceQuestion),
  ];
  return { schemaVersion: SAMPLE_BANK_SCHEMA_VERSION, questions };
}
