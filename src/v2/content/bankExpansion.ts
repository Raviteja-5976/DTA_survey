/**
 * DevTrack V2 — PROVISIONAL sample bank expansion (original wording, 2026-12-19).
 *
 * Plain data merged into the sample bank by sampleQuestionBank.ts. The same
 * status applies as to the original 72 items: every question is a draft
 * written for engineering and manual testing, with no content review (V-01),
 * cognitive interviews (V-02) or pilot statistics (V-03). Nothing here was
 * copied or adapted from a published instrument.
 *
 * Writing rules followed (checked automatically where possible, see
 * src/v2/analysis/bankCoverage.ts): beginner wording; no programming
 * knowledge, experience or academic record assumed; one activity or idea per
 * statement; no negated statement stems; no "right" answer in any choice.
 *
 * The 180–320 bank-size range is a product-development target set by the
 * project owner, not a research finding (blueprint U-03, DR-18).
 */

type Pole = 'high' | 'low';

/** Interest statements ("How much would you enjoy …?"), appended after the original two per domain. */
export const EXPANSION_INTEREST: ReadonlyArray<readonly [string, string]> = [
  ['ui_frontend', 'How much would you enjoy making a web page look right on both a large screen and a small one?'],
  ['ui_frontend', 'How much would you enjoy turning a drawing of a web page into a real page that works in a browser?'],
  ['ui_frontend', 'How much would you enjoy making a website easier to use for someone who cannot use a mouse?'],
  ['ui_frontend', 'How much would you enjoy fixing a web page where a menu does not open the way people expect?'],
  ['visual_interaction_design', 'How much would you enjoy choosing the colours, text sizes and spacing that make an app pleasant to look at?'],
  ['visual_interaction_design', 'How much would you enjoy redesigning a confusing form so that people can fill it in without help?'],
  ['visual_interaction_design', 'How much would you enjoy making simple paper mock-ups of an app to test ideas with people?'],
  ['visual_interaction_design', 'How much would you enjoy asking people about their daily habits to understand what they need from an app?'],
  ['mobile_apps', 'How much would you enjoy making a phone app use the phone\'s location, for example to show nearby places?'],
  ['mobile_apps', 'How much would you enjoy making an app work smoothly on many different phone models and screen sizes?'],
  ['mobile_apps', 'How much would you enjoy changing a phone app so that it uses less battery while it runs?'],
  ['mobile_apps', 'How much would you enjoy getting a phone app ready to be published in an app store?'],
  ['server_apis', 'How much would you enjoy writing the rules that check whether an online order is allowed to go through?'],
  ['server_apis', 'How much would you enjoy making sure that two people booking the same seat at once do not cause a mistake?'],
  ['server_apis', 'How much would you enjoy building the hidden part of an app that sends a message to the right person when something happens?'],
  ['server_apis', 'How much would you enjoy designing how a shopping app keeps track of each person\'s basket behind the scenes?'],
  ['data_pipelines', 'How much would you enjoy combining information from several spreadsheets into one tidy, trustworthy table?'],
  ['data_pipelines', 'How much would you enjoy deciding how a large collection of information should be organised so it is easy to find later?'],
  ['data_pipelines', 'How much would you enjoy tracing a wrong number in a report back through the information to where it came from?'],
  ['data_pipelines', 'How much would you enjoy preparing a large collection of information so that other people can use it in their own work?'],
  ['ml_modeling', 'How much would you enjoy choosing which examples to show a computer so that it learns fairly?'],
  ['ml_modeling', 'How much would you enjoy finding out why a computer that learned from examples keeps making the same kind of mistake?'],
  ['ml_modeling', 'How much would you enjoy running experiments to see whether more examples help a computer learn better?'],
  ['ml_modeling', 'How much would you enjoy teaching a computer to predict something, such as tomorrow\'s weather, from past records?'],
  ['ai_applications', 'How much would you enjoy adding a feature to an app that summarises long text using an existing AI tool?'],
  ['ai_applications', 'How much would you enjoy checking whether an AI tool\'s answers are accurate before they are shown to users?'],
  ['ai_applications', 'How much would you enjoy setting the limits on what an AI chat assistant in an app should say to users?'],
  ['ai_applications', 'How much would you enjoy connecting an AI tool to a club\'s own documents so it can answer questions about them?'],
  ['cloud_infrastructure', 'How much would you enjoy choosing where an app\'s information is stored online so it stays safe if one computer fails?'],
  ['cloud_infrastructure', 'How much would you enjoy comparing the costs of different ways to run a website online?'],
  ['cloud_infrastructure', 'How much would you enjoy making a website load quickly for visitors in many different countries?'],
  ['cloud_infrastructure', 'How much would you enjoy deciding how much online computer power and storage a new app needs?'],
  ['automation_reliability', 'How much would you enjoy setting up checks that run automatically every time someone changes an app?'],
  ['automation_reliability', 'How much would you enjoy setting up alerts that warn a team before an online service runs into trouble?'],
  ['automation_reliability', 'How much would you enjoy writing instructions that let a computer prepare a new workspace the same way every time?'],
  ['automation_reliability', 'How much would you enjoy investigating why an online service stopped, so that the same problem does not happen again?'],
  ['security_defense', 'How much would you enjoy imagining how a trickster might misuse an app, so the app can be made safer?'],
  ['security_defense', 'How much would you enjoy teaching people how to spot fake messages that try to steal their passwords?'],
  ['security_defense', 'How much would you enjoy checking who is allowed to see private information in an app, and closing any gaps?'],
  ['security_defense', 'How much would you enjoy following clues to work out how an attacker got into a computer system?'],
  ['quality_testing', 'How much would you enjoy checking that an app still works after someone changes it?'],
  ['quality_testing', 'How much would you enjoy describing a problem so clearly that someone else can make it happen again and fix it?'],
  ['quality_testing', 'How much would you enjoy deciding what "working correctly" should mean for an app before it is built?'],
  ['quality_testing', 'How much would you enjoy comparing what an app actually does with what its instructions say it should do?'],
  ['embedded_hardware', 'How much would you enjoy reading measurements from a sensor, such as a thermometer, and using them in a small program?'],
  ['embedded_hardware', 'How much would you enjoy making a gadget run for a long time on a small battery?'],
  ['embedded_hardware', 'How much would you enjoy building a device that sends information about a garden or a room to a phone?'],
  ['embedded_hardware', 'How much would you enjoy finding out why a small electronic gadget behaves differently from what you expected?'],
  ['low_level_systems', 'How much would you enjoy learning what happens inside a computer from the moment you press the power button?'],
  ['low_level_systems', 'How much would you enjoy finding out exactly where a slow program spends its time?'],
  ['low_level_systems', 'How much would you enjoy building a tool that other programmers use to create their own programs?'],
  ['low_level_systems', 'How much would you enjoy working out how a computer stores files so that they are not lost or damaged?'],
  ['system_design', 'How much would you enjoy deciding how a big app should be split into smaller parts that different teams can build?'],
  ['system_design', 'How much would you enjoy planning how a large system should keep working when one of its parts breaks?'],
  ['system_design', 'How much would you enjoy explaining to a team why a large system should be organised in a certain way?'],
  ['system_design', 'How much would you enjoy setting rules that all the teams building one large system follow so the parts fit together?'],
  ['product_strategy', 'How much would you enjoy talking with users to find out which problem bothers them most?'],
  ['product_strategy', 'How much would you enjoy deciding what the first, simple version of a new app should include and leave out?'],
  ['product_strategy', 'How much would you enjoy checking whether a new feature actually helped the people it was built for?'],
  ['product_strategy', 'How much would you enjoy helping designers, engineers and users agree on what to build next?'],
];

/** Thinking-preference statements ("How much is this like you?"), appended after the original two per construct. */
export const EXPANSION_THINKING: ReadonlyArray<readonly [string, string]> = [
  ['analytical_thinking', 'I like looking at results or numbers to understand why something happened.'],
  ['analytical_thinking', 'When I read a claim, I like checking whether the evidence really supports it.'],
  ['analytical_thinking', 'I enjoy breaking a big problem into smaller pieces to see which piece causes trouble.'],
  ['creative_thinking', 'I like imagining things that do not exist yet.'],
  ['creative_thinking', 'When a plan fails, I enjoy thinking of a completely different approach.'],
  ['creative_thinking', 'I like making things that show my own style or ideas.'],
  ['logical_thinking', 'I enjoy puzzles where every clue has to fit with every other clue.'],
  ['logical_thinking', 'I like spotting when an argument jumps to a conclusion that was never shown.'],
  ['logical_thinking', 'I prefer decisions that follow clear rules that everyone can check.'],
  ['systematic_thinking', 'I like keeping my files, notes or belongings organised so I can find them quickly.'],
  ['systematic_thinking', 'I like to see how all the steps of a process connect before changing one of them.'],
  ['systematic_thinking', 'I enjoy creating checklists that I or others can follow.'],
  ['attention_to_detail', 'I like checking that numbers or names are exactly right before sharing them.'],
  ['attention_to_detail', 'Small inconsistencies, like two spellings of the same name, catch my eye.'],
  ['attention_to_detail', 'I enjoy proofreading something until I am sure it is correct.'],
  ['user_empathy', 'I notice when someone around me is struggling to use a device or a website.'],
  ['user_empathy', 'I like asking people how something feels to use rather than guessing.'],
  ['user_empathy', 'I think about how something I make would work for someone very different from me.'],
  ['technical_curiosity', 'I enjoy reading or watching explanations of how technology works.'],
  ['technical_curiosity', 'When I hear about a new kind of technology, I want to try it out myself.'],
  ['technical_curiosity', 'I like taking things apart, on screen or in real life, to see how they are put together.'],
  ['collaboration_communication', 'I like sharing my ideas in a group and hearing what others think of them.'],
  ['collaboration_communication', 'I enjoy writing or presenting so that other people can follow my thinking.'],
  ['collaboration_communication', 'I like working with people whose skills are different from mine.'],
];

/**
 * Work-preference statements: two more for each pole of each facet. A facet's
 * low pole is a substantive preference, not reverse keying (blueprint §7.2).
 */
export const EXPANSION_WORK: ReadonlyArray<readonly [string, Pole, string]> = [
  ['output_visibility', 'high', 'I would enjoy seeing people react to something I built.'],
  ['output_visibility', 'high', 'I would like to be able to show friends or family the things I work on.'],
  ['output_visibility', 'low', 'I would enjoy improving the inner workings of a system more than its appearance.'],
  ['output_visibility', 'low', 'I would rather solve a tricky hidden problem than make something that looks impressive.'],
  ['work_rhythm', 'high', 'I would enjoy a job where each day brings something unexpected.'],
  ['work_rhythm', 'high', 'I would like being the person who is called when something urgent breaks.'],
  ['work_rhythm', 'low', 'I would like to plan my week and then follow that plan.'],
  ['work_rhythm', 'low', 'I work best when I can focus on one task for a long time without interruptions.'],
  ['problem_shape', 'high', 'I would enjoy working on questions that might have more than one good answer.'],
  ['problem_shape', 'high', 'I like starting a project before every detail is known.'],
  ['problem_shape', 'low', 'I like knowing exactly what is expected of me before I start.'],
  ['problem_shape', 'low', 'I would enjoy improving something that already exists more than inventing something new.'],
  ['scope', 'high', 'I would enjoy learning a little about many different tools rather than mastering one.'],
  ['scope', 'high', 'I would like a role where I help with whatever part of a project needs me most.'],
  ['scope', 'low', 'I would rather master one tool completely than know a little about many.'],
  ['scope', 'low', 'I like to keep working on the same kind of problem until I know it inside out.'],
  ['role_focus', 'high', 'I would enjoy making the final decision when a team has to choose between options.'],
  ['role_focus', 'high', 'I would like to spend time talking with different people to keep a project moving.'],
  ['role_focus', 'low', 'I feel most satisfied when I have built something myself.'],
  ['role_focus', 'low', 'I would like a job where most of my day is spent creating things rather than in meetings.'],
  ['feedback_horizon', 'high', 'I would enjoy working towards a big goal that will take a year or more to reach.'],
  ['feedback_horizon', 'high', 'I would be patient with a project whose results only show up much later.'],
  ['feedback_horizon', 'low', 'I like getting quick feedback so I know straight away whether I am on the right track.'],
  ['feedback_horizon', 'low', 'I would enjoy tasks that I can finish and check within a single day.'],
];

/** Learning-willingness statements (report only; never career fit). */
export const EXPANSION_LEARNING: readonly string[] = [
  'I enjoy learning skills that are completely new to me.',
  'When I get something wrong while learning, I try to understand why.',
  'I am willing to keep practising something until it becomes easier.',
];

/** Experience questions for the ten domains the original bank did not ask about. Descriptive only. */
export const EXPANSION_EXPERIENCE: ReadonlyArray<readonly [string, string, string]> = [
  ['exp_mobile_apps', 'mobile_apps', 'Have you ever tried a tool for making your own phone app, for example in a class or a tutorial?'],
  ['exp_server_apis', 'server_apis', 'Have you ever set up an online form or survey that collects answers from other people?'],
  ['exp_ml_modeling', 'ml_modeling', 'Have you ever tried a beginner activity where a computer learns from examples, such as sorting pictures?'],
  ['exp_ai_applications', 'ai_applications', 'Have you ever used an AI chat or image tool to help with a project?'],
  ['exp_cloud_infrastructure', 'cloud_infrastructure', 'Have you ever shared files with other people using an online storage service?'],
  ['exp_automation_reliability', 'automation_reliability', 'Have you ever set something up to happen automatically, such as a scheduled reminder?'],
  ['exp_security_defense', 'security_defense', 'Have you ever changed the security settings of an account, such as turning on two-step sign-in?'],
  ['exp_quality_testing', 'quality_testing', 'Have you ever reported a problem you found in an app or a game?'],
  ['exp_low_level_systems', 'low_level_systems', 'Have you ever looked at your computer\'s task manager or settings to see what is running?'],
  ['exp_system_design', 'system_design', 'Have you ever drawn a diagram showing how the parts of something connect, such as the steps of a process?'],
];

/** One option: id, label, measured target, pole, rationale. */
export type OptionRow = readonly [string, string, string, Pole, string];

export interface ChoiceRow {
  readonly id: string;
  readonly type: 'single_select' | 'scenario' | 'multi_select';
  readonly evidenceTypeId: 'interest' | 'thinking_preference' | 'work_preference' | 'learning_willingness_report';
  readonly scenarioContext?: string;
  readonly text: string;
  readonly maxSelections?: number;
  readonly options: readonly OptionRow[];
  /** Whether a "None of these" option is offered. */
  readonly none: boolean;
  readonly purpose: string;
}

const NOT_FIT = 'Not career-fit evidence (U-07).';

/** Descriptive comparisons, scenarios and multi-selects. None of them is career-fit evidence. */
export const EXPANSION_CHOICES: readonly ChoiceRow[] = [
  {
    id: 'cmp_sysprog_vs_sysarch', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'Which of these would you rather spend an afternoon on?',
    options: [
      ['tune_one_part', 'Making one part of a program run as fast as possible', 'low_level_systems', 'high', 'Low-level performance work (Systems Programmer focus).'],
      ['plan_whole_system', 'Planning how many programs should connect into one large system', 'system_design', 'high', 'Whole-system design (Systems Architect focus).'],
    ],
    purpose: `Descriptive comparison for the Systems Programmer / Systems Architect pair (blueprint §6). ${NOT_FIT}`,
  },
  {
    id: 'cmp_qa_vs_devops', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'Which of these sounds more interesting to you?',
    options: [
      ['design_checks', 'Designing checks that show whether an app does what it should', 'quality_testing', 'high', 'Quality checking (QA focus).'],
      ['automate_running', 'Making an app\'s updates and monitoring run automatically', 'automation_reliability', 'high', 'Automation and reliability (DevOps/Platform focus).'],
    ],
    purpose: `Descriptive comparison for the QA / DevOps pair (blueprint §6, data-qa-devops group). ${NOT_FIT}`,
  },
  {
    id: 'cmp_build_vs_design', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'Which of these would you rather do?',
    options: [
      ['build_screen', 'Build a working web page from a finished design', 'ui_frontend', 'high', 'Building interfaces (Frontend focus).'],
      ['design_screen', 'Design how the page should look and flow before it is built', 'visual_interaction_design', 'high', 'Designing the experience (UI/UX focus).'],
    ],
    purpose: `Descriptive comparison for the Frontend / UI/UX pair (blueprint §6). ${NOT_FIT}`,
  },
  {
    id: 'cmp_design_vs_product', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'Which of these sounds more interesting to you?',
    options: [
      ['shape_experience', 'Deciding how an app should look and feel to use', 'visual_interaction_design', 'high', 'Experience design (UI/UX focus).'],
      ['choose_direction', 'Deciding which problems an app should solve and in what order', 'product_strategy', 'high', 'Product direction (Product Management focus).'],
    ],
    purpose: `Descriptive comparison for the UI/UX / Product Management pair (blueprint §6). ${NOT_FIT}`,
  },
  {
    id: 'cmp_security_vs_testing', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'Which of these sounds more interesting to you?',
    options: [
      ['stop_attackers', 'Finding ways a dishonest person could break into an app', 'security_defense', 'high', 'Adversarial thinking (Cybersecurity focus).'],
      ['confirm_correct', 'Checking that an app gives the right results for honest users', 'quality_testing', 'high', 'Correctness checking (QA focus).'],
    ],
    purpose: `Descriptive comparison for the Cybersecurity / QA pair (blueprint §6). ${NOT_FIT}`,
  },
  {
    id: 'cmp_logic_vs_data', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'Which of these would you rather work on?',
    options: [
      ['app_rules', 'The rules that decide what an app does when someone uses it', 'server_apis', 'high', 'Application logic (Backend focus).'],
      ['move_information', 'Moving large amounts of information safely from one place to another', 'data_pipelines', 'high', 'Data movement (Data Engineer focus).'],
    ],
    purpose: `Descriptive comparison for the Backend / Data Engineer distinction (blueprint §6). ${NOT_FIT}`,
  },
  {
    id: 'cmp_device_vs_computer', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'Which of these sounds more interesting to you?',
    options: [
      ['physical_device', 'Making a physical gadget, like a sensor or a small robot, do something useful', 'embedded_hardware', 'high', 'Physical devices (Embedded/IoT focus).'],
      ['computer_inside', 'Understanding and improving how a computer runs many programs at once', 'low_level_systems', 'high', 'General-purpose low-level software (Systems Programmer focus).'],
    ],
    purpose: `Descriptive comparison for the Embedded / Systems Programmer pair (blueprint §6). ${NOT_FIT}`,
  },
  {
    id: 'cmp_learning_vs_data', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'Which of these would you rather do?',
    options: [
      ['teach_computer', 'Teach a computer to make predictions from examples', 'ml_modeling', 'high', 'Model training (ML Engineer focus).'],
      ['prepare_information', 'Make sure the examples are complete, tidy and delivered on time', 'data_pipelines', 'high', 'Data preparation (Data Engineer focus).'],
    ],
    purpose: `Descriptive comparison for the ML Engineer / Data Engineer distinction (blueprint §6). ${NOT_FIT}`,
  },
  {
    id: 'cmp_capacity_vs_protection', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'Which of these sounds more interesting to you?',
    options: [
      ['enough_capacity', 'Making sure an online service has enough computers to handle its visitors', 'cloud_infrastructure', 'high', 'Capacity and infrastructure (Cloud focus).'],
      ['keep_out_intruders', 'Making sure only the right people can get into an online service', 'security_defense', 'high', 'Protection (Cybersecurity focus).'],
    ],
    purpose: `Descriptive comparison between cloud infrastructure and security interests. ${NOT_FIT}`,
  },
  {
    id: 'cmp_app_layer', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'Which part of a new app would you most like to work on?',
    options: [
      ['visible_part', 'The part people see and click on', 'ui_frontend', 'high', 'Visible layer (Frontend focus).'],
      ['hidden_part', 'The hidden part that stores information and applies the rules', 'server_apis', 'high', 'Behind-the-scenes layer (Backend focus).'],
    ],
    purpose: `Descriptive comparison for the Frontend / Full Stack / Backend group (blueprint §6.1). ${NOT_FIT}`,
  },
  {
    id: 'cmp_ai_use_vs_decide', type: 'single_select', evidenceTypeId: 'interest', none: true,
    text: 'An app is getting a new AI feature. Which job would you rather have?',
    options: [
      ['make_ai_work', 'Getting the AI tool to work well inside the app', 'ai_applications', 'high', 'AI integration (AI Engineer focus).'],
      ['decide_ai_use', 'Deciding whether users really need the feature and what it should do', 'product_strategy', 'high', 'Product decision (Product Management focus).'],
    ],
    purpose: `Descriptive comparison between AI application and product interests (AI Engineer lists product strategy as secondary). ${NOT_FIT}`,
  },
  {
    id: 'scn_slow_app', type: 'scenario', evidenceTypeId: 'thinking_preference', none: false,
    scenarioContext: 'A homework-sharing app that your class uses has become very slow.',
    text: 'What would you most want to do first? There is no right answer.',
    options: [
      ['measure_first', 'Look at when it is slow and find out what is causing it', 'analytical_thinking', 'high', 'Investigating causes.'],
      ['check_in_order', 'Go through each step of using the app, one by one, in order', 'systematic_thinking', 'high', 'Ordered checking.'],
      ['ask_classmates', 'Ask classmates which parts of the app matter most to them', 'user_empathy', 'high', 'Considering users\' needs.'],
      ['imagine_redesign', 'Imagine a different way the app could work that avoids the problem', 'creative_thinking', 'high', 'Generating alternatives.'],
    ],
    purpose: `Descriptive thinking-preference scenario; options are equally acceptable. ${NOT_FIT}`,
  },
  {
    id: 'scn_group_disagree', type: 'scenario', evidenceTypeId: 'thinking_preference', none: false,
    scenarioContext: 'Your project group cannot agree on how to present your work.',
    text: 'What would you most likely do? There is no right answer.',
    options: [
      ['help_agree', 'Help everyone say what they want and find a plan the group accepts', 'collaboration_communication', 'high', 'Working with others.'],
      ['reason_it_out', 'List the facts and work out which option follows from them', 'logical_thinking', 'high', 'Step-by-step reasoning.'],
      ['think_of_audience', 'Think about which option the audience would find easiest to follow', 'user_empathy', 'high', 'Considering the audience.'],
      ['suggest_new_option', 'Suggest a new option that combines the best ideas', 'creative_thinking', 'high', 'Generating alternatives.'],
    ],
    purpose: `Descriptive thinking-preference scenario; options are equally acceptable. ${NOT_FIT}`,
  },
  {
    id: 'scn_new_gadget', type: 'scenario', evidenceTypeId: 'thinking_preference', none: false,
    scenarioContext: 'You have just been given a gadget you have never seen before.',
    text: 'What would you most likely do first? There is no right answer.',
    options: [
      ['explore_inside', 'Try to find out how it works inside', 'technical_curiosity', 'high', 'Curiosity about how technology works.'],
      ['read_carefully', 'Read the instructions carefully so nothing is missed', 'attention_to_detail', 'high', 'Precision.'],
      ['set_up_steps', 'Set it up step by step in a sensible order', 'systematic_thinking', 'high', 'Ordered approach.'],
      ['show_friend', 'Show it to a friend and work it out together', 'collaboration_communication', 'high', 'Working with others.'],
    ],
    purpose: `Descriptive thinking-preference scenario; options are equally acceptable. ${NOT_FIT}`,
  },
  {
    id: 'scn_poster_check', type: 'scenario', evidenceTypeId: 'thinking_preference', none: false,
    scenarioContext: 'You are helping finish a poster for a school event that will be printed tomorrow.',
    text: 'Which part would you most like to do? There is no right answer.',
    options: [
      ['check_every_detail', 'Check every date, time and name for mistakes', 'attention_to_detail', 'high', 'Precision.'],
      ['make_it_stand_out', 'Come up with an eye-catching idea for the design', 'creative_thinking', 'high', 'Generating ideas.'],
      ['find_patterns', 'Look at last year\'s posters to see which ones worked best', 'analytical_thinking', 'high', 'Looking for patterns in evidence.'],
    ],
    purpose: `Descriptive thinking-preference scenario; options are equally acceptable. ${NOT_FIT}`,
  },
  {
    id: 'scn_launch_day', type: 'scenario', evidenceTypeId: 'work_preference', none: false,
    scenarioContext: 'A club\'s new website goes live tomorrow, and you can choose your role for the day.',
    text: 'Which role would you choose? There is no right answer.',
    options: [
      ['on_call', 'Stay ready to fix any surprise problem the moment it appears', 'work_rhythm', 'high', 'Reactive rhythm.'],
      ['follow_checklist', 'Work through a prepared checklist at a steady pace', 'work_rhythm', 'low', 'Planned rhythm.'],
    ],
    purpose: `Descriptive work-preference scenario for the work-rhythm facet. ${NOT_FIT}`,
  },
  {
    id: 'scn_visible_or_hidden', type: 'scenario', evidenceTypeId: 'work_preference', none: false,
    scenarioContext: 'Your team is building an app for booking sports courts.',
    text: 'Which task would you pick? There is no right answer.',
    options: [
      ['booking_screen', 'Make the booking screen that every user sees', 'output_visibility', 'high', 'Visible results.'],
      ['saving_bookings', 'Make sure every booking is saved correctly behind the scenes', 'output_visibility', 'low', 'Behind-the-scenes work.'],
    ],
    purpose: `Descriptive work-preference scenario for the output-visibility facet. ${NOT_FIT}`,
  },
  {
    id: 'scn_open_or_clear', type: 'scenario', evidenceTypeId: 'work_preference', none: false,
    scenarioContext: 'A teacher offers you two possible projects.',
    text: 'Which project would you choose? There is no right answer.',
    options: [
      ['open_question', 'Explore an open question where nobody knows what you will find', 'problem_shape', 'high', 'Open-ended exploration.'],
      ['clear_brief', 'Complete a project with a clear goal and a clear finish line', 'problem_shape', 'low', 'Well-defined task.'],
    ],
    purpose: `Descriptive work-preference scenario for the problem-shape facet. ${NOT_FIT}`,
  },
  {
    id: 'scn_team_role', type: 'scenario', evidenceTypeId: 'work_preference', none: false,
    scenarioContext: 'Your group is making a short video for a competition.',
    text: 'Which job would you take? There is no right answer.',
    options: [
      ['coordinate_group', 'Organise the group, decide who does what and keep everyone on track', 'role_focus', 'high', 'Coordinating and deciding.'],
      ['make_the_video', 'Film and edit the video yourself', 'role_focus', 'low', 'Hands-on building.'],
    ],
    purpose: `Descriptive work-preference scenario for the role-focus facet. ${NOT_FIT}`,
  },
  {
    id: 'scn_long_or_quick', type: 'scenario', evidenceTypeId: 'work_preference', none: false,
    scenarioContext: 'You can join one of two volunteer projects.',
    text: 'Which would you join? There is no right answer.',
    options: [
      ['long_project', 'A project that takes a whole year before you know whether it worked', 'feedback_horizon', 'high', 'Long-term outcomes.'],
      ['quick_projects', 'A series of small projects where you see the result each week', 'feedback_horizon', 'low', 'Immediate feedback.'],
    ],
    purpose: `Descriptive work-preference scenario for the feedback-horizon facet. ${NOT_FIT}`,
  },
  {
    id: 'scn_club_app_first', type: 'scenario', evidenceTypeId: 'interest', none: false,
    scenarioContext: 'A local sports club wants its own app and asks you to help.',
    text: 'Which part would you most like to start with? There is no right answer.',
    options: [
      ['draw_screens', 'Drawing what the screens should look like', 'visual_interaction_design', 'high', 'Design interest.'],
      ['pick_features', 'Deciding which features the club needs most', 'product_strategy', 'high', 'Product interest.'],
      ['member_rules', 'Creating the rules for members signing up and booking', 'server_apis', 'high', 'Application-logic interest.'],
      ['where_it_runs', 'Setting up the online computers the app will run on', 'cloud_infrastructure', 'high', 'Infrastructure interest.'],
    ],
    purpose: `Descriptive interest scenario. ${NOT_FIT}`,
  },
  {
    id: 'scn_robot_team', type: 'scenario', evidenceTypeId: 'interest', none: false,
    scenarioContext: 'Your school is building a small robot for a competition.',
    text: 'Which job would you most like? There is no right answer.',
    options: [
      ['wire_sensors', 'Connecting the sensors and motors so the robot can move', 'embedded_hardware', 'high', 'Device interest.'],
      ['fast_control', 'Making the robot\'s control program react faster', 'low_level_systems', 'high', 'Low-level performance interest.'],
      ['test_robot', 'Testing the robot in many situations to find what goes wrong', 'quality_testing', 'high', 'Testing interest.'],
      ['plan_robot', 'Planning how all the robot\'s parts should work together', 'system_design', 'high', 'Whole-system design interest.'],
    ],
    purpose: `Descriptive interest scenario. ${NOT_FIT}`,
  },
  {
    id: 'scn_learning_new_tool', type: 'scenario', evidenceTypeId: 'learning_willingness_report', none: false,
    scenarioContext: 'You start learning a new computer tool, and the first lesson is harder than you expected.',
    text: 'What would you most likely do? There is no right answer.',
    options: [
      ['keep_practising', 'Keep practising a little each day until it feels easier', 'learning_willingness', 'high', 'Persisting with practice.'],
      ['ask_for_help', 'Ask a friend or teacher to explain the hard part', 'learning_willingness', 'high', 'Persisting with help.'],
      ['stop_learning', 'Stop and choose a different tool to learn', 'learning_willingness', 'low', 'Not persisting with this tool.'],
    ],
    purpose: 'Learning-willingness scenario. Reported separately; never career fit.',
  },
  {
    id: 'scn_learning_feedback', type: 'scenario', evidenceTypeId: 'learning_willingness_report', none: false,
    scenarioContext: 'You hand in a practice task and it comes back with many corrections.',
    text: 'What would you most likely do? There is no right answer.',
    options: [
      ['use_corrections', 'Go through the corrections and try the task again', 'learning_willingness', 'high', 'Using feedback to keep learning.'],
      ['try_later', 'Put it aside and try again another day', 'learning_willingness', 'high', 'Persisting after a pause.'],
      ['leave_it', 'Leave the task and move on to something else', 'learning_willingness', 'low', 'Not persisting with this task.'],
    ],
    purpose: 'Learning-willingness scenario. Reported separately; never career fit.',
  },
  {
    id: 'pick_behind_scenes', type: 'multi_select', evidenceTypeId: 'interest', none: true, maxSelections: 2,
    text: 'Which of these behind-the-scenes jobs would you like to try? Choose up to two, or "None of these".',
    options: [
      ['app_logic', 'Writing the rules an app follows when people use it', 'server_apis', 'high', 'Application-logic interest.'],
      ['online_computers', 'Setting up the online computers an app runs on', 'cloud_infrastructure', 'high', 'Infrastructure interest.'],
      ['automate_tasks', 'Making repeated tasks run automatically', 'automation_reliability', 'high', 'Automation interest.'],
      ['computer_inside', 'Making a computer program run faster', 'low_level_systems', 'high', 'Low-level interest.'],
      ['big_plan', 'Planning how a large system fits together', 'system_design', 'high', 'System-design interest.'],
    ],
    purpose: `Descriptive interest overview for behind-the-scenes domains. ${NOT_FIT}`,
  },
  {
    id: 'pick_ai_and_data', type: 'multi_select', evidenceTypeId: 'interest', none: true, maxSelections: 2,
    text: 'Which of these would you like to try? Choose up to two, or "None of these".',
    options: [
      ['use_ai_feature', 'Adding an AI tool to an app so it can answer questions', 'ai_applications', 'high', 'AI-application interest.'],
      ['train_predictor', 'Teaching a computer to predict something from examples', 'ml_modeling', 'high', 'Model-training interest.'],
      ['clean_information', 'Cleaning and organising a large collection of information', 'data_pipelines', 'high', 'Data interest.'],
      ['phone_feature', 'Adding a new feature to a phone app', 'mobile_apps', 'high', 'Mobile interest.'],
    ],
    purpose: `Descriptive interest overview across AI, ML, data and mobile domains. ${NOT_FIT}`,
  },
  {
    id: 'pick_thinking_ways', type: 'multi_select', evidenceTypeId: 'thinking_preference', none: true, maxSelections: 3,
    text: 'Which of these describe how you like to tackle a problem? Choose up to three, or "None of these".',
    options: [
      ['find_causes', 'Finding the cause', 'analytical_thinking', 'high', 'Analytical preference.'],
      ['new_ideas', 'Coming up with new ideas', 'creative_thinking', 'high', 'Creative preference.'],
      ['step_by_step', 'Reasoning step by step', 'logical_thinking', 'high', 'Logical preference.'],
      ['make_a_plan', 'Making an ordered plan', 'systematic_thinking', 'high', 'Systematic preference.'],
      ['check_details', 'Checking the details', 'attention_to_detail', 'high', 'Detail preference.'],
      ['think_of_people', 'Thinking about the people affected', 'user_empathy', 'high', 'Empathy preference.'],
      ['how_it_works', 'Finding out how things work', 'technical_curiosity', 'high', 'Curiosity preference.'],
      ['talk_it_through', 'Talking it through with others', 'collaboration_communication', 'high', 'Collaboration preference.'],
    ],
    purpose: `Descriptive thinking-preference overview. ${NOT_FIT}`,
  },
];
