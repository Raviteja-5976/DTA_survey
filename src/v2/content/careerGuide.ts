/**
 * DevTrack V2 — PROVISIONAL beginner-facing career guide content.
 *
 * Definitions come from docs/v2/V2_ASSESSMENT_BLUEPRINT.md §2; related groups
 * from §6.1; comparison pairs from §6. All are design hypotheses awaiting
 * practitioner review (U-02) and pilot separability evidence (V-08). Nothing
 * here is a weight, a threshold or a ranking.
 */

export interface CareerGuideEntry {
  readonly careerId: string;
  /** Plain-language description of typical work (not an entry requirement). */
  readonly description: string;
  /** What the direction is NOT, so that close directions are not confused. */
  readonly distinction: string;
  /** Extra notes a beginner should read, e.g. that coding is not required. */
  readonly notes: readonly string[];
  /** One small, safe, free exploration step a beginner can try. */
  readonly tryThis: string;
}

export interface RelatedCareerGroup {
  readonly groupId: string;
  readonly title: string;
  readonly careerIds: readonly string[];
  /** Why the blueprint expects these directions to be hard to separate. */
  readonly reason: string;
}

export const CAREER_GUIDE: readonly CareerGuideEntry[] = Object.freeze([
  { careerId: 'frontend-engineer', description: 'Builds the parts of websites and web apps that people see and interact with in a browser.', distinction: 'Builds interfaces; UI/UX designers design them and mobile engineers target phones.', notes: [], tryThis: 'Look at a website you use and list what happens when you click, type or scroll.' },
  { careerId: 'backend-engineer', description: 'Builds the behind-the-scenes logic, data handling and services that applications depend on.', distinction: 'Server-side logic; data engineers focus on moving and storing large amounts of data.', notes: [], tryThis: 'Think about what an app must remember about you when you sign up, and write the rules it would need.' },
  { careerId: 'full-stack-engineer', description: 'Works across both the visible interface and the behind-the-scenes parts of an application.', distinction: 'Not an average of Frontend and Backend: a preference for breadth and for working across layers.', notes: ['This direction is about liking both sides of an app and moving between them.'], tryThis: 'Pick a simple app idea and sketch both what the user sees and what the app must store.' },
  { careerId: 'ai-engineer', description: 'Builds products and features that use existing AI models: integrating, adapting and evaluating them.', distinction: 'Applies existing models; ML engineers train and evaluate models.', notes: [], tryThis: 'Try the same task with an AI tool using three different instructions and compare which works best.' },
  { careerId: 'ml-engineer', description: 'Trains, evaluates and improves models that learn patterns from data.', distinction: 'Model development and experimentation; AI engineers build products on existing models.', notes: [], tryThis: 'Read a beginner explanation of how a computer learns to tell cats from dogs from examples.' },
  { careerId: 'data-engineer', description: 'Builds reliable ways to collect, clean, move and store large amounts of data.', distinction: 'Data pipelines and reliability; ML engineers learn from the data.', notes: [], tryThis: 'Take a messy list (for example, names typed in different ways) and tidy it in a spreadsheet.' },
  { careerId: 'cloud-engineer', description: 'Sets up and manages the computing infrastructure (servers, networks, storage) that applications run on, usually through cloud providers.', distinction: 'Provisions and designs infrastructure; DevOps and platform engineers automate delivery and reliability.', notes: [], tryThis: 'Read a beginner overview of what happens when a website gets very busy and how it can grow.' },
  { careerId: 'cybersecurity', description: 'Protects systems and people from digital threats; finds and fixes weaknesses.', distinction: 'Adversarial and protective; QA checks correctness against requirements.', notes: [], tryThis: 'Review the privacy and security settings of an account you use and note what each one protects.' },
  { careerId: 'qa-testing', description: 'Designs checks that find problems before users do and confirms software works as intended.', distinction: 'Quality and correctness; cybersecurity focuses on attackers and threats.', notes: [], tryThis: 'Use an app in unusual ways (empty fields, very long text) and write down anything that goes wrong.' },
  { careerId: 'embedded-iot', description: 'Builds software that runs on physical devices (sensors, gadgets, machines) and connects them.', distinction: 'Physical devices; systems programmers write low-level software for general-purpose computers.', notes: [], tryThis: 'Watch a beginner video about how a simple sensor (for example, a temperature sensor) is read by a small board.' },
  { careerId: 'systems-programmer', description: 'Builds low-level software such as operating-system components, tools and performance-critical code.', distinction: 'Builds low-level components; systems architects design how large systems fit together.', notes: [], tryThis: 'Open your computer\'s task manager and look at how memory and processor time are shared between programs.' },
  { careerId: 'systems-architect', description: 'Designs how the parts of a large system fit together and makes trade-off decisions about structure.', distinction: 'Design and decisions across a whole system; systems programmers build individual components.', notes: ['This is usually a later-career direction: something to grow toward, not a first job.'], tryThis: 'Draw boxes and arrows showing how a food-delivery app might connect customers, restaurants and riders.' },
  { careerId: 'product-management', description: 'Decides what should be built and why, working between users, business goals and technical teams.', distinction: 'Product and people decisions; UI/UX designers decide how it looks and flows.', notes: ['Product management does not necessarily require programming.'], tryThis: 'Pick an app you use, list three improvements, and decide which one you would build first and why.' },
  { careerId: 'ui-ux-design', description: 'Designs how products look, feel and flow, based on understanding users.', distinction: 'Designs the experience; frontend engineers build it.', notes: [], tryThis: 'Sketch on paper the screens of a simple app and ask a friend to "use" your sketch.' },
  { careerId: 'devops-platform', description: 'Automates how software is built, tested, released and kept running reliably; builds internal platforms for other engineers.', distinction: 'Delivery automation and reliability; cloud engineers provision the infrastructure.', notes: [], tryThis: 'Write down every step you repeat when doing a regular task and mark which steps a computer could do for you.' },
  { careerId: 'mobile-engineering', description: 'Builds apps for phones and tablets, including touch, device features and offline use.', distinction: 'Mobile platforms; frontend engineers focus on web browsers.', notes: [], tryThis: 'Notice what your favourite phone app does when you lose internet connection, and how it tells you.' },
]);

/** Blueprint §6.1 candidate related groups. */
export const RELATED_CAREER_GROUPS: readonly RelatedCareerGroup[] = Object.freeze([
  { groupId: 'frontend-mobile', title: 'Frontend and Mobile', careerIds: ['frontend-engineer', 'mobile-engineering'], reason: 'The provisional mapping gives them the same main thinking preferences and the same work-preference profile; mainly web versus mobile interest separates them.' },
  { groupId: 'web-stack', title: 'Frontend, Full Stack and Backend', careerIds: ['frontend-engineer', 'full-stack-engineer', 'backend-engineer'], reason: 'Full Stack is a pattern (interest in both the visible and behind-the-scenes parts, plus a preference for breadth), not a separate interest area.' },
  { groupId: 'cloud-devops', title: 'Cloud and DevOps / Platform', careerIds: ['cloud-engineer', 'devops-platform'], reason: 'They share a main thinking preference and their interest areas overlap heavily.' },
  { groupId: 'data-qa-devops', title: 'Data Engineering, QA / Testing and DevOps / Platform', careerIds: ['data-engineer', 'qa-testing', 'devops-platform'], reason: 'The provisional mapping gives them identical main thinking preferences, so only interests and work preferences separate them.' },
]);

/** Blueprint §6 focus pairs that are not already a related group. */
export const COMPARISON_PAIRS: readonly (readonly [string, string])[] = Object.freeze([
  ['ai-engineer', 'ml-engineer'],
  ['systems-programmer', 'systems-architect'],
  ['frontend-engineer', 'ui-ux-design'],
  ['ui-ux-design', 'product-management'],
  ['cybersecurity', 'qa-testing'],
  ['embedded-iot', 'systems-programmer'],
] as const);
