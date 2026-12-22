# DevTrack Career Intelligence Engine — Complete Technical Documentation

> **V1 snapshot.** Tooling details here (scripts, dependencies, lockfiles, CI) describe the repository when this was written. See the [README](../../README.md) for current commands.

This document describes the inspected implementation and configuration in this workspace. Source files and JSON data are the authority; existing project documents are references, not proof that a feature works. Validation results below are limited to commands actually run and recorded outcomes.

## Verification labels

- **Implemented / source verified**: confirmed in source or configuration.
- **Executed / verified**: observed in a command run recorded in this document.
- **Not verified**: no successful execution or runtime observation is available.
- **Documentation claim**: stated by an existing document, but not independently confirmed here.

## 1. Project overview and purpose

DevTrack is a deterministic TypeScript career-exploration assessment engine. It collects a learner's responses to everyday scenarios, chooses relevant follow-up questions, calculates dimension and career compatibility scores, estimates evidence confidence, and generates an explainable report. The output is intended to support exploration; it is not a validated career prediction or psychometric diagnosis.

The project contains three ways to inspect or use the engine:

1. A TypeScript engine API exported by [`src/index.ts`](../../src/index.ts).
2. An interactive Node.js terminal runner in [`scripts/explain-assessment.ts`](../../scripts/explain-assessment.ts).
3. React/Vite dashboard source in [`src/App.tsx`](../../src/App.tsx) and [`src/main.tsx`](../../src/main.tsx).

The engine API is not an HTTP API. The default session store is in-memory and non-durable. The dashboard source is present, but a successful Vite bundle does not prove browser runtime behavior; the browser was not verified for this audit.

## 2. Complete project structure

The following is the inspected tracked/source structure, omitting installed dependencies and generated output:

```text
.
├── .env.example
├── .gitignore
├── bun.lock
├── CHANGELOG.md
├── CONTRIBUTING.md
├── demo-interactive.ts
├── demo-run.ts
├── index.html
├── metadata.json
├── package-lock.json
├── package.json
├── README.md
├── tsconfig.json
├── vite.config.ts
├── data/
│   ├── careers.json
│   ├── careerWeights.json
│   ├── dimensions.json
│   ├── evidenceCategories.json
│   └── questions.json
├── docs/
│   ├── ALGORITHM_EXPLANATION.md
│   ├── ANNA_CALCULATION_WALKTHROUGH.md
│   ├── ANNA_DEMO_GUIDE.md
│   ├── ARCHITECTURE.md
│   ├── FINAL_QA_REPORT.md
│   ├── FINAL_RELEASE_REPORT.md
│   ├── INTEGRATION_CONTRACT.md
│   ├── PROJECT_CLEANUP_REPORT.md
│   ├── QUESTION_BANK.md
│   ├── QUESTION_REDESIGN_PROPOSAL.md
│   ├── README.md
│   ├── TERMINAL_ASSESSMENT_AUDIT.md
│   ├── THIRD_PARTY_LICENSES.md
│   └── VALIDATION_REPORT.md
├── scripts/
│   └── explain-assessment.ts
├── src/
│   ├── App.tsx
│   ├── index.css
│   ├── index.ts
│   ├── main.tsx
│   ├── config/configLoader.ts
│   ├── engine/adaptiveSelector.ts
│   ├── engine/assessmentEngine.ts
│   ├── engine/decisionTree.ts
│   ├── reporting/reportGenerator.ts
│   ├── scoring/answerScorer.ts
│   ├── scoring/careerScorer.ts
│   ├── scoring/confidenceEstimator.ts
│   ├── session/sessionStore.ts
│   └── types/contract.ts
└── tests/
    ├── adaptive.test.ts
    ├── engine.test.ts
    ├── questionBank.test.ts
    ├── scoring.test.ts
    ├── validation.test.ts
    └── fixtures/stage1Invariants.ts
```

`.git` metadata is present and `git rev-parse --show-toplevel` succeeded in this workspace. `node_modules` and generated build output are intentionally omitted from the source tree above.

## 3. Runtime, package scripts, and configuration

Observed versions in this workspace: Node.js `v24.22.1`; npm `11.19.1`. The project is an ES module package. `package.json` defines:

| Command | Script | Purpose |
|---|---|---|
| `npm.cmd run assess:terminal` | `tsx scripts/explain-assessment.ts` | Run an interactive assessment and print the student-facing report. |
| `npm.cmd run assess:terminal -- --trace` | Same runner with `--trace` | Also print engine calculation traces available to the runner. |
| `npm.cmd run lint` | `tsc --noEmit` | Type-check without emitting files. |
| `npm.cmd run typecheck` | `tsc --noEmit` | Alias for the lint/type-check command. |
| `npm.cmd test` | `vitest run` | Run the automated test suite once. |
| `npm.cmd run test:watch` | `vitest` | Run Vitest in watch mode. |
| `npm.cmd run build` | `vite build` | Generate a Vite production bundle. |
| `npm.cmd run dev` | `vite --port=3000 --host=0.0.0.0` | Start the Vite development server. |
| `npm.cmd run preview` | `vite preview` | Preview a generated Vite build. |
| `npm.cmd run clean` | `rm -rf dist server.js` | POSIX-style cleanup script; it is not PowerShell-native. |

No HTTP server is started by the engine or terminal script. `@google/genai`, `express`, and `dotenv` are declared dependencies, but no current engine or UI imports were found for these packages during source inspection. Their presence alone does not mean AI scoring or a REST API exists.

### Data/configuration files

- [`data/careers.json`](../../data/careers.json): career descriptions and metadata.
- [`data/careerWeights.json`](../../data/careerWeights.json): six positive dimension weights per career and evidence-category multiplier configuration.
- [`data/dimensions.json`](../../data/dimensions.json): dimension definitions, descriptions, signals, and affinity metadata.
- [`data/evidenceCategories.json`](../../data/evidenceCategories.json): evidence category definitions and policies.
- [`data/questions.json`](../../data/questions.json): authoritative question prompts, options, mappings, evidence contributions, and adaptive metadata.

The loader in [`src/config/configLoader.ts`](../../src/config/configLoader.ts) imports JSON using TypeScript type assertions and checks key domain invariants. Type assertions are compile-time only; they are not a complete runtime JSON-schema validator.

## 4. Career families and exact configured weights

The ten exact career IDs and display names are configured in `data/careers.json`. The full records below are generated from that source so descriptions and metadata are not paraphrased.

Career records include `riasecThemes` metadata, but the scoring and report code does not calculate RIASEC scores or use those theme labels in rankings.

<details>
<summary>AI and Machine Learning (<code>ai-ml</code>)</summary>

```json
{
  "id": "ai-ml",
  "name": "AI and Machine Learning",
  "shortTagline": "Teaching computers to recognize patterns, learn from examples, and make smart predictions.",
  "overview": "People in AI and Machine Learning design systems that can spot faces in photos, translate languages, recommend music, or predict medical risks by learning from large collections of examples instead of following rigid step-by-step rules.",
  "realWorldExamples": [
    "Voice assistants that understand spoken questions",
    "Spam filters that automatically separate junk email from important messages",
    "Medical imaging tools that highlight suspicious spots on X-rays",
    "Streaming apps that suggest movies based on what you enjoy"
  ],
  "typicalActivities": [
    "Testing how well a computer model learns from real-world examples",
    "Spotting unfair bias or weird mistakes in automated predictions",
    "Asking 'why did the system guess that?' and refining the approach",
    "Experimenting with new ways to turn messy text, sound, or images into useful signals"
  ],
  "beginnerEntryHint": "You do not need advanced calculus on day one. Curiosity about how machines 'learn' and patience for testing ideas step by step is where beginners start.",
  "keyDimensions": [
    "analytical_thinking",
    "quantitative_and_pattern",
    "technical_curiosity",
    "problem_solving"
  ],
  "secondaryDimensions": [
    "logical_thinking",
    "creative_expression"
  ],
  "riasecThemes": [
    "Investigative",
    "Artistic"
  ]
}
```

</details>

<details>
<summary>Blockchain and Web3 (<code>blockchain-web3</code>)</summary>

```json
{
  "id": "blockchain-web3",
  "name": "Blockchain and Web3",
  "shortTagline": "Building shared digital rulebooks where people can verify records and value without a central boss.",
  "overview": "Blockchain and Web3 specialists create tamper-resistant digital ledgers and automated agreements that let strangers verify ownership, trace supply chains, or exchange digital value transparently without relying on a single company to hold the master record.",
  "realWorldExamples": [
    "Tracking coffee beans or medicines from farm to store so nobody can fake the history",
    "Digital agreements that automatically release payment when delivery is verified",
    "Tamper-proof digital certificates for university diplomas or event tickets",
    "Community voting systems where every vote can be publicly audited"
  ],
  "typicalActivities": [
    "Thinking through strict 'if-then' rules where mistakes cannot easily be undone",
    "Checking how a system might be tricked or gamed by dishonest participants",
    "Designing fair incentives so groups cooperate without a central referee",
    "Balancing transparency with user privacy"
  ],
  "beginnerEntryHint": "Beginners who enjoy puzzles about fairness, rulebooks, trust, and 'how could someone cheat this game?' often thrive here long before writing smart contracts.",
  "keyDimensions": [
    "security_and_risk_mindset",
    "logical_thinking",
    "attention_to_detail",
    "systems_and_infrastructure"
  ],
  "secondaryDimensions": [
    "quantitative_and_pattern",
    "technical_curiosity"
  ],
  "riasecThemes": [
    "Investigative",
    "Conventional",
    "Enterprising"
  ]
}
```

</details>

<details>
<summary>Software Development (<code>software-development</code>)</summary>

```json
{
  "id": "software-development",
  "name": "Software Development",
  "shortTagline": "Turning everyday ideas into reliable apps, websites, and tools that people actually use.",
  "overview": "Software Developers build the digital tools that power schools, hospitals, shops, and daily life. They break big ideas into clear building blocks, connect features together, and fix bugs until everything works smoothly for real users.",
  "realWorldExamples": [
    "An online appointment booking system for a local clinic",
    "A school homework portal where teachers share assignments and feedback",
    "An inventory and billing tool for a neighborhood bakery",
    "A collaboration app that lets teammates organize tasks together"
  ],
  "typicalActivities": [
    "Breaking a big goal into smaller, manageable steps",
    "Tracing why something broke and testing a clean fix",
    "Connecting user-facing screens with behind-the-scenes logic and data",
    "Collaborating with designers and users to improve features over time"
  ],
  "beginnerEntryHint": "Anyone who enjoys building things from scratch, organizing step-by-step instructions, or fixing broken workflows can start learning software development.",
  "keyDimensions": [
    "problem_solving",
    "logical_thinking",
    "interactive_experience_focus",
    "attention_to_detail"
  ],
  "secondaryDimensions": [
    "design_thinking",
    "creative_expression"
  ],
  "riasecThemes": [
    "Investigative",
    "Realistic",
    "Conventional"
  ]
}
```

</details>

<details>
<summary>Data Science and Analytics (<code>data-science-analytics</code>)</summary>

```json
{
  "id": "data-science-analytics",
  "name": "Data Science and Analytics",
  "shortTagline": "Finding clear stories, hidden trends, and smart answers inside messy real-world information.",
  "overview": "Data Scientists and Analysts help organizations make smarter decisions by collecting scattered numbers and records, cleaning up errors, spotting meaningful trends, and explaining what the evidence actually says in plain language.",
  "realWorldExamples": [
    "Helping a city figure out which bus routes are overcrowded at 8 AM",
    "Showing an online store why customers abandon their carts on Tuesdays",
    "Helping sports coaches analyze player stamina and match strategies",
    "Tracking seasonal electricity demand so power grids stay stable"
  ],
  "typicalActivities": [
    "Comparing numbers and charts to test whether a hunch is really true",
    "Spotting missing, duplicate, or misleading information before drawing conclusions",
    "Turning complicated findings into simple visual charts for decision-makers",
    "Asking sharp 'why did this change?' questions"
  ],
  "beginnerEntryHint": "If you enjoy comparing stats, spotting inconsistencies in claims, or turning messy spreadsheets into clear answers, you already think like a data analyst.",
  "keyDimensions": [
    "analytical_thinking",
    "quantitative_and_pattern",
    "attention_to_detail",
    "problem_solving"
  ],
  "secondaryDimensions": [
    "technical_curiosity",
    "design_thinking"
  ],
  "riasecThemes": [
    "Investigative",
    "Conventional"
  ]
}
```

</details>

<details>
<summary>Cybersecurity (<code>cybersecurity</code>)</summary>

```json
{
  "id": "cybersecurity",
  "name": "Cybersecurity",
  "shortTagline": "Protecting people, digital systems, and private information from accidents, scams, and attackers.",
  "overview": "Cybersecurity professionals act as digital detectives and guardians. They look for weak spots before criminals find them, investigate suspicious behavior, and design practical safeguards so hospitals, banks, and everyday users stay safe online.",
  "realWorldExamples": [
    "Stopping fake phishing emails from tricking employees into sharing passwords",
    "Testing a company website to find unlocked digital doors before launch",
    "Investigating how an unauthorized person accessed a network and locking it down",
    "Designing safer login checks that protect accounts without annoying users"
  ],
  "typicalActivities": [
    "Thinking like both a defender and a curious rule-breaker to spot hidden loopholes",
    "Noticing tiny clues in logs or unusual behavior that seem slightly 'off'",
    "Staying calm under pressure when an urgent incident needs quick containment",
    "Teaching everyday people safer digital habits"
  ],
  "beginnerEntryHint": "You do not need to be a hacker in movies to enter cybersecurity. Careful observation, skepticism toward suspicious claims, and strong attention to detail matter most.",
  "keyDimensions": [
    "security_and_risk_mindset",
    "attention_to_detail",
    "analytical_thinking",
    "technical_curiosity"
  ],
  "secondaryDimensions": [
    "problem_solving",
    "systems_and_infrastructure"
  ],
  "riasecThemes": [
    "Investigative",
    "Realistic",
    "Conventional"
  ]
}
```

</details>

<details>
<summary>Cloud and DevOps (<code>cloud-devops</code>)</summary>

```json
{
  "id": "cloud-devops",
  "name": "Cloud and DevOps",
  "shortTagline": "Keeping apps online, fast, automated, and reliable for millions of people at once.",
  "overview": "Cloud and DevOps engineers run the invisible digital highways behind modern apps. They automate repetitive setup work, prepare backup systems so services do not crash during traffic spikes, and help software teams release updates safely.",
  "realWorldExamples": [
    "Making sure a ticket website does not crash when 100,000 fans log in at noon",
    "Automating safety checks so faulty updates are stopped before reaching users",
    "Setting up global servers so videos load smoothly anywhere in the world",
    "Creating instant backup plans if one data center loses power"
  ],
  "typicalActivities": [
    "Automating boring, repetitive manual tasks so teams make fewer mistakes",
    "Monitoring health dashboards and tracing bottlenecks across connected services",
    "Planning 'what if part A fails?' backup strategies",
    "Organizing smooth workflows between builders and live operations"
  ],
  "beginnerEntryHint": "People who love organizing workflows, automating chores, and making sure systems run smoothly behind the scenes often find Cloud and DevOps deeply satisfying.",
  "keyDimensions": [
    "systems_and_infrastructure",
    "problem_solving",
    "logical_thinking",
    "attention_to_detail"
  ],
  "secondaryDimensions": [
    "security_and_risk_mindset",
    "technical_curiosity"
  ],
  "riasecThemes": [
    "Realistic",
    "Conventional",
    "Investigative"
  ]
}
```

</details>

<details>
<summary>UI/UX and Product Design (<code>ui-ux-product-design</code>)</summary>

```json
{
  "id": "ui-ux-product-design",
  "name": "UI/UX and Product Design",
  "shortTagline": "Designing digital products that feel clear, welcoming, accessible, and effortless to use.",
  "overview": "UI/UX and Product Designers focus on the human side of technology. Before anyone writes code, they talk to real users, figure out where people get confused or frustrated, sketch clear screens and flows, and craft interfaces that feel natural and enjoyable.",
  "realWorldExamples": [
    "Redesigning a confusing government form so elderly citizens can finish it in 3 minutes",
    "Creating the layout, buttons, colors, and navigation flow of a fitness app",
    "Testing prototype screens with beginners to see which labels confuse them",
    "Making an app readable and usable for people with low vision or color blindness"
  ],
  "typicalActivities": [
    "Observing how people actually interact with an app or everyday machine",
    "Simplifying cluttered steps into clean, obvious visual layouts",
    "Sketching screen flows and testing prototypes with real feedback",
    "Balancing visual beauty with clarity, empathy, and accessibility"
  ],
  "beginnerEntryHint": "You can begin practicing UX thinking today simply by noticing what frustrates you about everyday apps, ticket kiosks, or websites and sketching clearer alternatives.",
  "keyDimensions": [
    "design_thinking",
    "creative_expression",
    "interactive_experience_focus",
    "attention_to_detail"
  ],
  "secondaryDimensions": [
    "problem_solving",
    "analytical_thinking"
  ],
  "riasecThemes": [
    "Artistic",
    "Social",
    "Investigative"
  ]
}
```

</details>

<details>
<summary>Robotics and IoT (<code>robotics-iot</code>)</summary>

```json
{
  "id": "robotics-iot",
  "name": "Robotics and IoT",
  "shortTagline": "Connecting smart sensors, motors, and software with machines in the physical world.",
  "overview": "Robotics and Internet of Things (IoT) engineers bring software out into the real world. They combine physical parts, sensors, wireless chips, and control logic to build machines that sense temperature, move carefully, water crops, or assist people in homes and factories.",
  "realWorldExamples": [
    "Smart greenhouse sensors that measure soil moisture and trigger watering automatically",
    "Warehouse robots that navigate aisles safely without bumping into workers",
    "Wearable health bands that detect falls and alert family members",
    "Home thermostats that learn daily routines to save electricity"
  ],
  "typicalActivities": [
    "Working with physical gadgets, sensors, wiring, and real-world measurements",
    "Debugging why something works on a desk but behaves differently outdoors",
    "Thinking in 3D space about movement, timing, battery life, and safety",
    "Iterating with hands-on prototypes you can touch and test"
  ],
  "beginnerEntryHint": "If you enjoy taking apart gadgets, building physical models, or wondering how automatic doors and drones sense the room around them, this path fits naturally.",
  "keyDimensions": [
    "physical_and_spatial",
    "technical_curiosity",
    "problem_solving",
    "systems_and_infrastructure"
  ],
  "secondaryDimensions": [
    "logical_thinking",
    "creative_expression"
  ],
  "riasecThemes": [
    "Realistic",
    "Investigative"
  ]
}
```

</details>

<details>
<summary>Systems Engineering and OS Development (<code>systems-os-engineering</code>)</summary>

```json
{
  "id": "systems-os-engineering",
  "name": "Systems Engineering and OS Development",
  "shortTagline": "Building the core foundations—operating systems, memory, and ultra-fast engines—that all other software runs on.",
  "overview": "Systems and OS Engineers work close to the metal of the computer. They build operating systems, file storage engines, network cores, and high-speed tools that manage memory, processor time, and hardware safely so every other app can run reliably.",
  "realWorldExamples": [
    "Operating system kernels like Linux, Windows, or macOS managing CPU and memory",
    "Fast database storage engines that save millions of records without corrupting data",
    "Browser engines that render pages quickly without freezing your laptop",
    "Software running inside car dashboards, routers, or medical devices"
  ],
  "typicalActivities": [
    "Understanding deeply how computers store data, share memory, and juggle tasks",
    "Chasing down rare, subtle bugs that only happen under heavy stress",
    "Squeezing out wasted time or memory so systems run fast and predictably",
    "Reading specs carefully and designing rock-solid foundational building blocks"
  ],
  "beginnerEntryHint": "Curious learners who always ask 'wait, how does the computer actually do that underneath?' grow into great systems engineers over time.",
  "keyDimensions": [
    "technical_curiosity",
    "systems_and_infrastructure",
    "logical_thinking",
    "attention_to_detail"
  ],
  "secondaryDimensions": [
    "problem_solving",
    "security_and_risk_mindset"
  ],
  "riasecThemes": [
    "Investigative",
    "Realistic"
  ]
}
```

</details>

<details>
<summary>Mobile and Game Development (<code>mobile-game-development</code>)</summary>

```json
{
  "id": "mobile-game-development",
  "name": "Mobile and Game Development",
  "shortTagline": "Crafting interactive mobile apps and playable worlds that respond immediately to touch, motion, and play.",
  "overview": "Mobile and Game Developers build experiences people carry in their pockets or play on screens. They blend logic, animation, sound, smooth touch controls, and creative storytelling so every tap, swipe, or character movement feels responsive and fun.",
  "realWorldExamples": [
    "A pocket language-learning mobile app with streaks, audio, and offline lessons",
    "An indie 2D or 3D puzzle game with physics, levels, and playful sound effects",
    "A camera or music-making phone app that reacts smoothly in real time",
    "Multiplayer party games that keep players synchronized on different phones"
  ],
  "typicalActivities": [
    "Turning creative worlds, rules, or daily utilities into responsive interactive screens",
    "Testing how buttons, animations, timing, and controls 'feel' in a person's hands",
    "Balancing creative visuals and storytelling with smooth technical performance",
    "Iterating quickly based on playtesting and user reactions"
  ],
  "beginnerEntryHint": "Many beginners start here by imagining a tiny phone app for daily life or inventing rules for a simple board or video game.",
  "keyDimensions": [
    "interactive_experience_focus",
    "creative_expression",
    "problem_solving",
    "design_thinking"
  ],
  "secondaryDimensions": [
    "physical_and_spatial",
    "logical_thinking"
  ],
  "riasecThemes": [
    "Artistic",
    "Investigative",
    "Realistic"
  ]
}
```

</details>

### Weight interpretation

Each career has six positive dimension weights whose configured values sum to `1.00`. [`WeightedCareerScorer.scoreCareers`](../../src/scoring/careerScorer.ts) normalizes these positive weights at runtime before multiplying them by the learner's dimension scores. The detailed table below is the configured raw weight set; compatibility outputs use the runtime-normalized weights and four-decimal intermediate rounding.

`evidenceCategoryMultipliers` is also present in each profile, with `existing_knowledge: 0.0`. The current career scorer does **not** multiply compatibility by those category multipliers. The configuration loader enforces that the existing-knowledge multiplier is zero; final suitability isolation is implemented by excluding existing-knowledge answers from suitability dimension totals and confidence inputs.

| Career ID | Configured dimension weights | Evidence-category multipliers |
|---|---|---|
| `ai-ml` | `technical_curiosity`: 0.22<br>`quantitative_and_pattern`: 0.21<br>`analytical_thinking`: 0.20<br>`problem_solving`: 0.17<br>`creative_expression`: 0.11<br>`logical_thinking`: 0.09 | `interest`: 1.0<br>`existing_knowledge`: 0.0<br>`reasoning`: 1.0<br>`motivation`: 1.0<br>`aspiration`: 1.0 |
| `blockchain-web3` | `security_and_risk_mindset`: 0.23<br>`logical_thinking`: 0.21<br>`attention_to_detail`: 0.19<br>`systems_and_infrastructure`: 0.17<br>`quantitative_and_pattern`: 0.11<br>`technical_curiosity`: 0.09 | `interest`: 1.0<br>`existing_knowledge`: 0.0<br>`reasoning`: 1.0<br>`motivation`: 1.0<br>`aspiration`: 1.0 |
| `software-development` | `problem_solving`: 0.23<br>`logical_thinking`: 0.21<br>`interactive_experience_focus`: 0.19<br>`attention_to_detail`: 0.17<br>`design_thinking`: 0.11<br>`creative_expression`: 0.09 | `interest`: 1.0<br>`existing_knowledge`: 0.0<br>`reasoning`: 1.0<br>`motivation`: 1.0<br>`aspiration`: 1.0 |
| `data-science-analytics` | `analytical_thinking`: 0.24<br>`quantitative_and_pattern`: 0.23<br>`attention_to_detail`: 0.19<br>`problem_solving`: 0.14<br>`design_thinking`: 0.11<br>`technical_curiosity`: 0.09 | `interest`: 1.0<br>`existing_knowledge`: 0.0<br>`reasoning`: 1.0<br>`motivation`: 1.0<br>`aspiration`: 1.0 |
| `cybersecurity` | `security_and_risk_mindset`: 0.25<br>`attention_to_detail`: 0.21<br>`analytical_thinking`: 0.19<br>`technical_curiosity`: 0.15<br>`problem_solving`: 0.11<br>`systems_and_infrastructure`: 0.09 | `interest`: 1.0<br>`existing_knowledge`: 0.0<br>`reasoning`: 1.0<br>`motivation`: 1.0<br>`aspiration`: 1.0 |
| `cloud-devops` | `systems_and_infrastructure`: 0.25<br>`problem_solving`: 0.20<br>`logical_thinking`: 0.18<br>`attention_to_detail`: 0.17<br>`security_and_risk_mindset`: 0.11<br>`technical_curiosity`: 0.09 | `interest`: 1.0<br>`existing_knowledge`: 0.0<br>`reasoning`: 1.0<br>`motivation`: 1.0<br>`aspiration`: 1.0 |
| `ui-ux-product-design` | `design_thinking`: 0.26<br>`creative_expression`: 0.22<br>`interactive_experience_focus`: 0.19<br>`attention_to_detail`: 0.13<br>`problem_solving`: 0.11<br>`analytical_thinking`: 0.09 | `interest`: 1.0<br>`existing_knowledge`: 0.0<br>`reasoning`: 1.0<br>`motivation`: 1.0<br>`aspiration`: 1.0 |
| `robotics-iot` | `physical_and_spatial`: 0.27<br>`technical_curiosity`: 0.20<br>`problem_solving`: 0.18<br>`systems_and_infrastructure`: 0.15<br>`logical_thinking`: 0.11<br>`creative_expression`: 0.09 | `interest`: 1.0<br>`existing_knowledge`: 0.0<br>`reasoning`: 1.0<br>`motivation`: 1.0<br>`aspiration`: 1.0 |
| `systems-os-engineering` | `technical_curiosity`: 0.23<br>`systems_and_infrastructure`: 0.22<br>`logical_thinking`: 0.19<br>`attention_to_detail`: 0.16<br>`problem_solving`: 0.11<br>`security_and_risk_mindset`: 0.09 | `interest`: 1.0<br>`existing_knowledge`: 0.0<br>`reasoning`: 1.0<br>`motivation`: 1.0<br>`aspiration`: 1.0 |
| `mobile-game-development` | `interactive_experience_focus`: 0.24<br>`creative_expression`: 0.22<br>`problem_solving`: 0.18<br>`design_thinking`: 0.16<br>`physical_and_spatial`: 0.11<br>`logical_thinking`: 0.09 | `interest`: 1.0<br>`existing_knowledge`: 0.0<br>`reasoning`: 1.0<br>`motivation`: 1.0<br>`aspiration`: 1.0 |

## 5. Dimensions

There are 12 configured scoring dimensions. Their exact IDs, names, descriptions, purposes, observable signals, related evidence categories, and primary career affinities are included from [`data/dimensions.json`](../../data/dimensions.json).

<details>
<summary>Logical Thinking (<code>logical_thinking</code>)</summary>

```json
{
  "id": "logical_thinking",
  "name": "Logical Thinking",
  "description": "Comfort following step-by-step rules, cause-and-effect sequences, and structured 'if-this-then-that' reasoning.",
  "whyNeeded": "Separates structured rule-based engineering tracks (Software Development, Blockchain, Systems/OS) from purely open-ended visual exploration.",
  "observableSignals": [
    "Enjoys breaking instructions into a clear sequence of steps",
    "Likes puzzles where clues lead to one consistent conclusion",
    "Notices contradictions in rules or policies"
  ],
  "relatedEvidenceCategories": [
    "reasoning",
    "interest"
  ],
  "primaryCareerAffinities": [
    "software-development",
    "blockchain-web3",
    "systems-os-engineering"
  ]
}
```

</details>

<details>
<summary>Analytical Thinking (<code>analytical_thinking</code>)</summary>

```json
{
  "id": "analytical_thinking",
  "name": "Analytical Thinking",
  "description": "Breaking unfamiliar problems or messy information into smaller pieces to spot causes, patterns, or anomalies.",
  "whyNeeded": "Core differentiator for investigative fields like Data Science, AI & Machine Learning, and Cybersecurity incident investigation.",
  "observableSignals": [
    "Likes comparing competing explanations against real evidence",
    "Asks 'what caused this to happen?' before jumping to a fix",
    "Enjoys investigating clues to explain a surprising outcome"
  ],
  "relatedEvidenceCategories": [
    "reasoning",
    "interest",
    "existing_knowledge"
  ],
  "primaryCareerAffinities": [
    "data-science-analytics",
    "ai-ml",
    "cybersecurity"
  ]
}
```

</details>

<details>
<summary>Creative Expression (<code>creative_expression</code>)</summary>

```json
{
  "id": "creative_expression",
  "name": "Creative Expression",
  "description": "Generating original visuals, interactive stories, playful concepts, or fresh ways to communicate ideas.",
  "whyNeeded": "Essential to avoid forcing artistic or product-minded beginners into purely backend infrastructure tracks; distinguishes UI/UX and Mobile/Game Development.",
  "observableSignals": [
    "Enjoys imagining new themes, stories, layouts, or visual styles",
    "Prefers open-ended prompts with multiple expressive possibilities",
    "Gets excited about making tools look and feel memorable"
  ],
  "relatedEvidenceCategories": [
    "interest",
    "aspiration",
    "motivation"
  ],
  "primaryCareerAffinities": [
    "ui-ux-product-design",
    "mobile-game-development"
  ]
}
```

</details>

<details>
<summary>Design Thinking and Human Empathy (<code>design_thinking</code>)</summary>

```json
{
  "id": "design_thinking",
  "name": "Design Thinking and Human Empathy",
  "description": "Noticing how everyday people experience a product, where they get confused, and how to simplify things for real human needs.",
  "whyNeeded": "Distinguishes human-centered product creators (UI/UX, Mobile/Game, Software Dev) from hardware- or infrastructure-focused tracks.",
  "observableSignals": [
    "Notices confusing signs, forms, or apps in daily life and thinks how to simplify them",
    "Cares deeply about whether non-technical people feel comfortable using a tool",
    "Prefers testing ideas with real people early"
  ],
  "relatedEvidenceCategories": [
    "interest",
    "reasoning",
    "aspiration"
  ],
  "primaryCareerAffinities": [
    "ui-ux-product-design",
    "mobile-game-development",
    "software-development"
  ]
}
```

</details>

<details>
<summary>Attention to Detail and Precision (<code>attention_to_detail</code>)</summary>

```json
{
  "id": "attention_to_detail",
  "name": "Attention to Detail and Precision",
  "description": "Carefully checking edge cases, spotting tiny inconsistencies, and ensuring accuracy before calling something finished.",
  "whyNeeded": "Critical separator for high-rigor tracks such as Cybersecurity, Blockchain smart-rule verification, Systems/OS, and Data cleaning.",
  "observableSignals": [
    "Spots typos, missing steps, or small discrepancies others skim past",
    "Checks edge cases ('what if someone enters zero or leaves this blank?')",
    "Takes pride in clean, accurate, double-checked work"
  ],
  "relatedEvidenceCategories": [
    "reasoning",
    "existing_knowledge",
    "motivation"
  ],
  "primaryCareerAffinities": [
    "cybersecurity",
    "blockchain-web3",
    "systems-os-engineering",
    "data-science-analytics"
  ]
}
```

</details>

<details>
<summary>Structured Problem-Solving (<code>problem_solving</code>)</summary>

```json
{
  "id": "problem_solving",
  "name": "Structured Problem-Solving",
  "description": "Persistence in diagnosing why something is stuck or broken, testing small hypotheses, and iterating until it works.",
  "whyNeeded": "Captures practical troubleshooting stamina across Software Development, Cloud/DevOps, Robotics, and Mobile/Game Development.",
  "observableSignals": [
    "Stays calm and tries different angles when a puzzle or device refuses to cooperate",
    "Enjoys troubleshooting everyday tech or workflow snags for friends",
    "Learns by experimenting, observing what changed, and adjusting"
  ],
  "relatedEvidenceCategories": [
    "reasoning",
    "motivation"
  ],
  "primaryCareerAffinities": [
    "software-development",
    "cloud-devops",
    "robotics-iot",
    "mobile-game-development"
  ]
}
```

</details>

<details>
<summary>Technical Curiosity (<code>technical_curiosity</code>)</summary>

```json
{
  "id": "technical_curiosity",
  "name": "Technical Curiosity",
  "description": "Intrinsic desire to peek under the hood and learn how everyday apps, machines, intelligence, or networks actually work.",
  "whyNeeded": "Measures curiosity independent of prior coding knowledge—identifying beginners drawn to deep technical domains like Systems/OS, AI/ML, Robotics, and Cybersecurity.",
  "observableSignals": [
    "Wonders how autocomplete, GPS, or operating systems work behind the screen",
    "Enjoys reading or watching explanations of how complex things are built",
    "Feels energized rather than intimidated by unfamiliar inner mechanics"
  ],
  "relatedEvidenceCategories": [
    "interest",
    "motivation",
    "aspiration"
  ],
  "primaryCareerAffinities": [
    "systems-os-engineering",
    "ai-ml",
    "robotics-iot",
    "cybersecurity"
  ]
}
```

</details>

<details>
<summary>Systems and Operational Thinking (<code>systems_and_infrastructure</code>)</summary>

```json
{
  "id": "systems_and_infrastructure",
  "name": "Systems and Operational Thinking",
  "description": "Thinking about how multiple moving parts, servers, rules, or devices connect, scale, automate, and stay reliable under load.",
  "whyNeeded": "Specifically differentiates Cloud & DevOps, Systems/OS, and Blockchain network architecture from single-app or screen-level design.",
  "observableSignals": [
    "Enjoys organizing smooth workflows, checklists, or automated routines",
    "Thinks about backups, traffic spikes, and single points of failure",
    "Likes seeing the 'big picture' of how many parts coordinate together"
  ],
  "relatedEvidenceCategories": [
    "reasoning",
    "interest",
    "aspiration"
  ],
  "primaryCareerAffinities": [
    "cloud-devops",
    "systems-os-engineering",
    "blockchain-web3",
    "robotics-iot"
  ]
}
```

</details>

<details>
<summary>Pattern and Quantitative Comfort (<code>quantitative_and_pattern</code>)</summary>

```json
{
  "id": "quantitative_and_pattern",
  "name": "Pattern and Quantitative Comfort",
  "description": "Comfort interpreting numbers, likelihoods, comparisons, and measurable trends in everyday situations.",
  "whyNeeded": "Helps separate Data Science and AI/ML (and incentive modeling in Blockchain) from non-quantitative tracks without requiring advanced math knowledge.",
  "observableSignals": [
    "Uses averages, percentages, or comparisons naturally to make everyday decisions",
    "Enjoys spotting numeric trends in sports, budgets, or survey polls",
    "Feels comfortable reasoning about uncertainty and probability"
  ],
  "relatedEvidenceCategories": [
    "reasoning",
    "existing_knowledge",
    "interest"
  ],
  "primaryCareerAffinities": [
    "data-science-analytics",
    "ai-ml",
    "blockchain-web3"
  ]
}
```

</details>

<details>
<summary>Physical and Spatial Interaction (<code>physical_and_spatial</code>)</summary>

```json
{
  "id": "physical_and_spatial",
  "name": "Physical and Spatial Interaction",
  "description": "Interest in tangible objects, sensors, electronics, 3D space, movement, and how software interacts with the physical world.",
  "whyNeeded": "Crucial for cleanly identifying Robotics & IoT learners (and secondary 3D/physics Game Dev learners) who would feel trapped in purely abstract screen work.",
  "observableSignals": [
    "Prefers hands-on gadgets, hardware kits, or machines over purely virtual spreadsheets",
    "Thinks comfortably about physical space, motion, sensors, and environment",
    "Gets excited when code makes something light up, measure, or move"
  ],
  "relatedEvidenceCategories": [
    "interest",
    "aspiration"
  ],
  "primaryCareerAffinities": [
    "robotics-iot",
    "mobile-game-development"
  ]
}
```

</details>

<details>
<summary>Risk, Trust, and Safety Awareness (<code>security_and_risk_mindset</code>)</summary>

```json
{
  "id": "security_and_risk_mindset",
  "name": "Risk, Trust, and Safety Awareness",
  "description": "Questioning assumptions, spotting potential misuse or loopholes, and caring about digital safety, verification, and trust.",
  "whyNeeded": "Primary differentiator for Cybersecurity and Blockchain/Web3, where adversarial thinking and zero-trust verification are central.",
  "observableSignals": [
    "Quickly spots scams, sketchy links, or loopholes in rules",
    "Asks 'how could someone abuse or break this?' when reviewing a plan",
    "Cares about privacy, tamper-proof records, and protecting vulnerable users"
  ],
  "relatedEvidenceCategories": [
    "reasoning",
    "interest",
    "aspiration"
  ],
  "primaryCareerAffinities": [
    "cybersecurity",
    "blockchain-web3"
  ]
}
```

</details>

<details>
<summary>Interactive and Everyday Product Focus (<code>interactive_experience_focus</code>)</summary>

```json
{
  "id": "interactive_experience_focus",
  "name": "Interactive and Everyday Product Focus",
  "description": "Excitement about building apps, games, and tactile interfaces that people touch, play, or rely on in everyday moments.",
  "whyNeeded": "Separates user-facing builders (Mobile & Game Dev, UI/UX, Software Dev) from behind-the-scenes infrastructure or data roles.",
  "observableSignals": [
    "Enjoys imagining apps or games people open on their phones daily",
    "Cares about smooth feedback, responsiveness, and playful or handy interactions",
    "Measures success by seeing friends or customers happily using what was built"
  ],
  "relatedEvidenceCategories": [
    "interest",
    "motivation",
    "aspiration"
  ],
  "primaryCareerAffinities": [
    "mobile-game-development",
    "ui-ux-product-design",
    "software-development"
  ]
}
```

</details>

The configuration states a weighted-ratio normalization scale from 0 to 1 and explicitly says the constructs are not clinically or psychometrically validated. A dimension score is a response-signal measure, not a diagnosis.

## 6. Evidence categories

The five categories are distinct from the twelve dimensions. Exact definitions and policy text are included from [`data/evidenceCategories.json`](../../data/evidenceCategories.json).

<details>
<summary>Interest (<code>interest</code>)</summary>

```json
{
  "id": "interest",
  "name": "Interest",
  "definition": "What activities, problems, and digital creations the learner genuinely enjoys or feels drawn to explore.",
  "whatItMeasures": "Intrinsic curiosity and enjoyment across everyday scenarios without requiring any technical vocabulary.",
  "scoringPolicy": "Contributes directly to dimension and career suitability scoring.",
  "beginnerFairnessRule": "Zero coding experience can achieve full 1.0 interest signals.",
  "contributesDirectlyToSuitability": true
}
```

</details>

<details>
<summary>Existing Knowledge (<code>existing_knowledge</code>)</summary>

```json
{
  "id": "existing_knowledge",
  "name": "Existing Knowledge",
  "definition": "What concepts, tools, or mental models the learner already happens to recognize today.",
  "whatItMeasures": "Current starting point and familiarity—used to calibrate adaptive follow-up depth and readiness context notes.",
  "scoringPolicy": "Tracked separately in the evidence profile. Never used to automatically rank an experienced coder higher in suitability than an enthusiastic beginner.",
  "beginnerFairnessRule": "Low existing knowledge is treated as normal starting context, never as a suitability penalty.",
  "contributesDirectlyToSuitability": false
}
```

</details>

<details>
<summary>Reasoning (<code>reasoning</code>)</summary>

```json
{
  "id": "reasoning",
  "name": "Reasoning",
  "definition": "How the learner naturally approaches unfamiliar puzzles, trade-offs, troubleshooting, and ambiguity.",
  "whatItMeasures": "Problem-solving habits such as step-by-step deduction, anomaly spotting, empathy-first framing, or adversarial questioning.",
  "scoringPolicy": "Contributes directly to cognitive/behavioral dimension scores and career compatibility.",
  "beginnerFairnessRule": "All reasoning items use everyday real-life scenarios with no code syntax or prior CS knowledge.",
  "contributesDirectlyToSuitability": true
}
```

</details>

<details>
<summary>Motivation (<code>motivation</code>)</summary>

```json
{
  "id": "motivation",
  "name": "Motivation",
  "definition": "What keeps the learner energized, persistent, and eager to keep learning when a task gets challenging.",
  "whatItMeasures": "Learning drivers such as visible impact on users, solving hard mysteries, creative ownership, or building reliable systems.",
  "scoringPolicy": "Contributes to career compatibility alignment and explains why certain environments sustain the learner.",
  "beginnerFairnessRule": "Measures personal learning fuel rather than past achievements or grades.",
  "contributesDirectlyToSuitability": true
}
```

</details>

<details>
<summary>Aspiration (<code>aspiration</code>)</summary>

```json
{
  "id": "aspiration",
  "name": "Aspiration",
  "definition": "What kind of problems, products, or impact the learner hopes to build or contribute to in the future.",
  "whatItMeasures": "Longer-term direction and identity goals (e.g., protecting people, designing welcoming products, building smart machines).",
  "scoringPolicy": "Contributes to career compatibility and frames future-oriented explanations in the final report.",
  "beginnerFairnessRule": "Focuses on future goals anyone can imagine, independent of current skill level.",
  "contributesDirectlyToSuitability": true
}
```

</details>

In the final answer scorer, `existing_knowledge` is tracked in category summaries, but it does not contribute to suitability dimension scores, career compatibility, or confidence. The adaptive selector also uses aggregate category counts when considering candidates that target `existing_knowledge`; the selected knowledge option value itself is not used as a suitability score.

## 7. Complete question bank

The authoritative bank is `data/questions.json`. It currently declares version `1.0.0`, status `ready`, 30 distinct question IDs, 14 common questions, 16 adaptive alternatives, six adaptive questions per assessment, 20 total answers, and four options per question. Question IDs are `Q_C01`–`Q_C14` and `Q_A01`–`Q_A16`; each option uses the actual ID `A`, `B`, `C`, or `D`.

Each expandable entry below includes the complete source JSON for one question, including prompt, scenario context, primary and secondary evidence categories, target lists, every option label and option ID, all dimension signals, career-affinity hints, evidence contributions, scoring rationale, branch tags, and adaptive metadata when configured. This is a source-data appendix, not a second question implementation.

<details>
<summary>Q_C01 ? common; interest</summary>

```json
{
  "id": "Q_C01",
  "stage": "common",
  "orderIndex": 1,
  "evidenceCategory": "interest",
  "secondaryEvidenceCategories": [
    "motivation"
  ],
  "prompt": "Your neighborhood is holding a community open day with several activity stations. Which role would you most enjoy taking on?",
  "scenarioContext": "Imagine picking a hands-on role purely for enjoyment, with no prior technical background needed.",
  "targetDimensions": [
    "design_thinking",
    "creative_expression",
    "physical_and_spatial",
    "analytical_thinking",
    "quantitative_and_pattern",
    "security_and_risk_mindset",
    "systems_and_infrastructure"
  ],
  "targetCareers": [
    "ui-ux-product-design",
    "mobile-game-development",
    "robotics-iot",
    "data-science-analytics",
    "cybersecurity",
    "cloud-devops",
    "blockchain-web3"
  ],
  "options": [
    {
      "id": "A",
      "label": "Make clear signs, a simple map, and an easy welcome area so visitors can find their way.",
      "dimensionSignals": {
        "design_thinking": 0.9,
        "creative_expression": 0.75,
        "interactive_experience_focus": 0.65
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.9,
        "mobile-game-development": 0.55,
        "software-development": 0.4
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.35
      },
      "scoringRationale": "Strong human-centered visual flow preference pointing toward UI/UX design and interactive consumer experiences.",
      "branchTags": [
        "interest_human_design"
      ]
    },
    {
      "id": "B",
      "label": "Set up lights and a visitor counter that respond when people enter.",
      "dimensionSignals": {
        "physical_and_spatial": 0.95,
        "technical_curiosity": 0.75,
        "problem_solving": 0.6
      },
      "careerAffinityHints": {
        "robotics-iot": 0.95,
        "systems-os-engineering": 0.45
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Direct physical-world sensor and hardware interaction signals Robotics and IoT curiosity.",
      "branchTags": [
        "interest_physical_hardware"
      ]
    },
    {
      "id": "C",
      "label": "Notice which activities draw the most visitors and when the space is busiest.",
      "dimensionSignals": {
        "analytical_thinking": 0.85,
        "quantitative_and_pattern": 0.9,
        "attention_to_detail": 0.55
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.9,
        "ai-ml": 0.55
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Measuring visitor trends and patterns aligns with Data Science and analytical roles.",
      "branchTags": [
        "interest_data_patterns"
      ]
    },
    {
      "id": "D",
      "label": "Help keep tickets, equipment, and backup plans organized so the event runs reliably.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.85,
        "systems_and_infrastructure": 0.8,
        "attention_to_detail": 0.7
      },
      "careerAffinityHints": {
        "cybersecurity": 0.8,
        "cloud-devops": 0.75,
        "blockchain-web3": 0.6
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Combining anti-tamper verification with operational backup planning signals Cybersecurity, Cloud/DevOps, and Blockchain.",
      "branchTags": [
        "interest_trust_infra"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C02 ? common; interest</summary>

```json
{
  "id": "Q_C02",
  "stage": "common",
  "orderIndex": 2,
  "evidenceCategory": "interest",
  "secondaryEvidenceCategories": [
    "aspiration"
  ],
  "prompt": "You have time to watch one short story about a project that helps people. Which one would you choose?",
  "scenarioContext": "Pick the topic you would genuinely choose to watch out of personal interest.",
  "targetDimensions": [
    "technical_curiosity",
    "analytical_thinking",
    "quantitative_and_pattern",
    "security_and_risk_mindset",
    "creative_expression",
    "interactive_experience_focus",
    "systems_and_infrastructure"
  ],
  "targetCareers": [
    "ai-ml",
    "data-science-analytics",
    "cybersecurity",
    "blockchain-web3",
    "mobile-game-development",
    "ui-ux-product-design",
    "cloud-devops",
    "systems-os-engineering"
  ],
  "options": [
    {
      "id": "A",
      "label": "A team helps a computer recognize and translate endangered languages by studying many recorded examples.",
      "dimensionSignals": {
        "technical_curiosity": 0.85,
        "analytical_thinking": 0.8,
        "quantitative_and_pattern": 0.75
      },
      "careerAffinityHints": {
        "ai-ml": 0.95,
        "data-science-analytics": 0.6
      },
      "evidenceContributions": {
        "interest": 0.9,
        "aspiration": 0.35
      },
      "scoringRationale": "Learning from examples and pattern recognition in speech/language strongly signals AI and Machine Learning.",
      "branchTags": [
        "interest_ai_learning"
      ]
    },
    {
      "id": "B",
      "label": "Investigators trace an online scam and help a hospital protect its computer systems.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.95,
        "analytical_thinking": 0.8,
        "attention_to_detail": 0.7
      },
      "careerAffinityHints": {
        "cybersecurity": 0.95,
        "blockchain-web3": 0.45
      },
      "evidenceContributions": {
        "interest": 0.9,
        "aspiration": 0.4
      },
      "scoringRationale": "Digital detective work protecting critical institutions points directly to Cybersecurity.",
      "branchTags": [
        "interest_security_detective"
      ]
    },
    {
      "id": "C",
      "label": "Two friends turn notebook sketches into a puzzle game people can play on their phones.",
      "dimensionSignals": {
        "creative_expression": 0.9,
        "interactive_experience_focus": 0.9,
        "design_thinking": 0.65
      },
      "careerAffinityHints": {
        "mobile-game-development": 0.95,
        "ui-ux-product-design": 0.65,
        "software-development": 0.45
      },
      "evidenceContributions": {
        "interest": 0.9,
        "aspiration": 0.4
      },
      "scoringRationale": "Enthusiasm for creative storytelling and handheld play aligns with Mobile and Game Development.",
      "branchTags": [
        "interest_games_interactive"
      ]
    },
    {
      "id": "D",
      "label": "A team keeps live sports video running smoothly for viewers around the world.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.95,
        "problem_solving": 0.7,
        "logical_thinking": 0.65
      },
      "careerAffinityHints": {
        "cloud-devops": 0.9,
        "systems-os-engineering": 0.75
      },
      "evidenceContributions": {
        "interest": 0.9,
        "aspiration": 0.35
      },
      "scoringRationale": "High-scale reliability and infrastructure performance points strongly to Cloud/DevOps and Systems Engineering.",
      "branchTags": [
        "interest_scale_reliability"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C03 ? common; interest</summary>

```json
{
  "id": "Q_C03",
  "stage": "common",
  "orderIndex": 3,
  "evidenceCategory": "interest",
  "secondaryEvidenceCategories": [
    "reasoning"
  ],
  "prompt": "A neighborhood bakery asks for ideas to make its daily work better. Which project would you be most curious to explore?",
  "scenarioContext": "Every role helps the bakery succeed in a different way.",
  "targetDimensions": [
    "interactive_experience_focus",
    "quantitative_and_pattern",
    "physical_and_spatial",
    "logical_thinking",
    "security_and_risk_mindset"
  ],
  "targetCareers": [
    "software-development",
    "mobile-game-development",
    "data-science-analytics",
    "ai-ml",
    "robotics-iot",
    "cloud-devops",
    "blockchain-web3"
  ],
  "options": [
    {
      "id": "A",
      "label": "Plan an order-ahead service and a rewards card that regular customers would enjoy using.",
      "dimensionSignals": {
        "interactive_experience_focus": 0.85,
        "design_thinking": 0.7,
        "problem_solving": 0.65
      },
      "careerAffinityHints": {
        "software-development": 0.85,
        "mobile-game-development": 0.75,
        "ui-ux-product-design": 0.65
      },
      "evidenceContributions": {
        "interest": 0.9,
        "reasoning": 0.25
      },
      "scoringRationale": "User-facing everyday app utility favors Software Development, Mobile, and UI/UX.",
      "branchTags": [
        "interest_everyday_apps"
      ]
    },
    {
      "id": "B",
      "label": "Compare sales over time to see which items sell out on busy or rainy days.",
      "dimensionSignals": {
        "quantitative_and_pattern": 0.9,
        "analytical_thinking": 0.85,
        "attention_to_detail": 0.6
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.9,
        "ai-ml": 0.7
      },
      "evidenceContributions": {
        "interest": 0.9,
        "reasoning": 0.3
      },
      "scoringRationale": "Demand forecasting from historical receipts fits Data Science and AI/ML.",
      "branchTags": [
        "interest_forecasting"
      ]
    },
    {
      "id": "C",
      "label": "Place simple temperature monitors near ovens and fridges to give an early warning if conditions change.",
      "dimensionSignals": {
        "physical_and_spatial": 0.9,
        "systems_and_infrastructure": 0.75,
        "problem_solving": 0.65
      },
      "careerAffinityHints": {
        "robotics-iot": 0.95,
        "cloud-devops": 0.5
      },
      "evidenceContributions": {
        "interest": 0.9,
        "reasoning": 0.3
      },
      "scoringRationale": "Physical environment monitoring and automated alerts directly match Robotics and IoT.",
      "branchTags": [
        "interest_smart_sensors"
      ]
    },
    {
      "id": "D",
      "label": "Create a shared record that lets the bakery and its farms check where ingredients came from.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.8,
        "logical_thinking": 0.8,
        "attention_to_detail": 0.7
      },
      "careerAffinityHints": {
        "blockchain-web3": 0.95,
        "cybersecurity": 0.45,
        "software-development": 0.35
      },
      "evidenceContributions": {
        "interest": 0.9,
        "reasoning": 0.3
      },
      "scoringRationale": "Supply-chain provenance and tamper-proof shared records clearly align with Blockchain and Web3.",
      "branchTags": [
        "interest_shared_ledger"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C04 ? common; interest</summary>

```json
{
  "id": "Q_C04",
  "stage": "common",
  "orderIndex": 4,
  "evidenceCategory": "interest",
  "secondaryEvidenceCategories": [
    "motivation"
  ],
  "prompt": "Which everyday mystery would you be most likely to explore in a video or conversation?",
  "scenarioContext": "Think about the question that would make you look up an explainer video.",
  "targetDimensions": [
    "technical_curiosity",
    "systems_and_infrastructure",
    "quantitative_and_pattern",
    "security_and_risk_mindset",
    "physical_and_spatial"
  ],
  "targetCareers": [
    "systems-os-engineering",
    "cloud-devops",
    "ai-ml",
    "data-science-analytics",
    "blockchain-web3",
    "cybersecurity",
    "robotics-iot"
  ],
  "options": [
    {
      "id": "A",
      "label": "How a laptop keeps many open apps working without slowing to a stop.",
      "dimensionSignals": {
        "technical_curiosity": 0.9,
        "systems_and_infrastructure": 0.85,
        "logical_thinking": 0.75
      },
      "careerAffinityHints": {
        "systems-os-engineering": 0.95,
        "cloud-devops": 0.65
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.35
      },
      "scoringRationale": "Curiosity about multitasking, memory, and core computer mechanics indicates Systems/OS Engineering.",
      "branchTags": [
        "curiosity_os_internals"
      ]
    },
    {
      "id": "B",
      "label": "How a photo app can find the same pet in pictures taken in different places.",
      "dimensionSignals": {
        "technical_curiosity": 0.85,
        "quantitative_and_pattern": 0.8,
        "analytical_thinking": 0.75
      },
      "careerAffinityHints": {
        "ai-ml": 0.95,
        "data-science-analytics": 0.55
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.35
      },
      "scoringRationale": "Wondering how software learns visual and text patterns signals AI and Machine Learning.",
      "branchTags": [
        "curiosity_ai_patterns"
      ]
    },
    {
      "id": "C",
      "label": "How a group of computers can keep a shared record that no one person can quietly change.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.85,
        "logical_thinking": 0.85,
        "technical_curiosity": 0.75
      },
      "careerAffinityHints": {
        "blockchain-web3": 0.95,
        "cybersecurity": 0.55
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.35
      },
      "scoringRationale": "Decentralized consensus and trust without a central authority maps directly to Blockchain and Web3.",
      "branchTags": [
        "curiosity_decentralized_trust"
      ]
    },
    {
      "id": "D",
      "label": "How a delivery robot notices obstacles and stays balanced on uneven ground.",
      "dimensionSignals": {
        "physical_and_spatial": 0.95,
        "technical_curiosity": 0.85,
        "problem_solving": 0.65
      },
      "careerAffinityHints": {
        "robotics-iot": 0.95,
        "ai-ml": 0.45,
        "systems-os-engineering": 0.4
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.35
      },
      "scoringRationale": "Spatial sensing and physical movement control directly reflect Robotics and IoT.",
      "branchTags": [
        "curiosity_robotics_motion"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C05 ? common; reasoning</summary>

```json
{
  "id": "Q_C05",
  "stage": "common",
  "orderIndex": 5,
  "evidenceCategory": "reasoning",
  "secondaryEvidenceCategories": [
    "interest"
  ],
  "prompt": "At a busy station, several people have trouble buying tickets from a self-service screen. What would you be most interested in checking first?",
  "scenarioContext": "There is no coding here—only how you naturally diagnose an everyday breakdown.",
  "targetDimensions": [
    "design_thinking",
    "systems_and_infrastructure",
    "logical_thinking",
    "attention_to_detail",
    "physical_and_spatial",
    "problem_solving"
  ],
  "targetCareers": [
    "ui-ux-product-design",
    "cloud-devops",
    "software-development",
    "cybersecurity",
    "robotics-iot",
    "systems-os-engineering"
  ],
  "options": [
    {
      "id": "A",
      "label": "Watch people use the screen to see which label or step is confusing.",
      "dimensionSignals": {
        "design_thinking": 0.95,
        "interactive_experience_focus": 0.75,
        "analytical_thinking": 0.5
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.95,
        "mobile-game-development": 0.45
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.3
      },
      "scoringRationale": "Observing user friction first is classic human-centered UI/UX reasoning.",
      "branchTags": [
        "reason_observe_users"
      ]
    },
    {
      "id": "B",
      "label": "Check whether the problem happens mainly when the station is busiest and many machines are in use.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.9,
        "analytical_thinking": 0.75,
        "problem_solving": 0.7
      },
      "careerAffinityHints": {
        "cloud-devops": 0.9,
        "systems-os-engineering": 0.65
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.25
      },
      "scoringRationale": "Diagnosing load bottlenecks across networked machines aligns with Cloud/DevOps and Systems.",
      "branchTags": [
        "reason_network_load"
      ]
    },
    {
      "id": "C",
      "label": "Try a few unusual sequences, such as going back twice, to find where the instructions stop making sense.",
      "dimensionSignals": {
        "logical_thinking": 0.85,
        "attention_to_detail": 0.85,
        "problem_solving": 0.8
      },
      "careerAffinityHints": {
        "software-development": 0.85,
        "cybersecurity": 0.65,
        "blockchain-web3": 0.45
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.25
      },
      "scoringRationale": "Systematic edge-case reproduction is core to Software Development and security testing.",
      "branchTags": [
        "reason_edge_cases"
      ]
    },
    {
      "id": "D",
      "label": "Check whether the screen, card reader, or ticket printer is physically stuck or misaligned.",
      "dimensionSignals": {
        "physical_and_spatial": 0.9,
        "problem_solving": 0.8,
        "attention_to_detail": 0.65
      },
      "careerAffinityHints": {
        "robotics-iot": 0.85,
        "systems-os-engineering": 0.65
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.25
      },
      "scoringRationale": "Inspecting physical sensors and hardware interfaces indicates Robotics/IoT and low-level Systems thinking.",
      "branchTags": [
        "reason_hardware_check"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C06 ? common; reasoning</summary>

```json
{
  "id": "Q_C06",
  "stage": "common",
  "orderIndex": 6,
  "evidenceCategory": "reasoning",
  "secondaryEvidenceCategories": [
    "existing_knowledge"
  ],
  "prompt": "A popular post says that “80% of people prefer Drink X,” based on a quick online poll. What would you wonder about first?",
  "scenarioContext": "How do you naturally evaluate bold digital claims?",
  "targetDimensions": [
    "analytical_thinking",
    "quantitative_and_pattern",
    "security_and_risk_mindset",
    "design_thinking",
    "systems_and_infrastructure"
  ],
  "targetCareers": [
    "data-science-analytics",
    "ai-ml",
    "cybersecurity",
    "blockchain-web3",
    "ui-ux-product-design",
    "cloud-devops"
  ],
  "options": [
    {
      "id": "A",
      "label": "How many people answered, who they were, and whether the post left out important results.",
      "dimensionSignals": {
        "analytical_thinking": 0.9,
        "quantitative_and_pattern": 0.9,
        "attention_to_detail": 0.7
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.95,
        "ai-ml": 0.65
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "existing_knowledge": 0.25
      },
      "scoringRationale": "Questioning sample size and statistical bias is the hallmark of Data Science and AI evaluation.",
      "branchTags": [
        "reason_sample_bias"
      ]
    },
    {
      "id": "B",
      "label": "Whether some people or automated accounts could have voted more than once.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.95,
        "attention_to_detail": 0.75,
        "logical_thinking": 0.65
      },
      "careerAffinityHints": {
        "cybersecurity": 0.9,
        "blockchain-web3": 0.8
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "existing_knowledge": 0.2
      },
      "scoringRationale": "Checking for Sybil/bot manipulation and vote integrity aligns with Cybersecurity and Blockchain.",
      "branchTags": [
        "reason_manipulation_check"
      ]
    },
    {
      "id": "C",
      "label": "Whether the poll's wording or layout pushed people toward one answer.",
      "dimensionSignals": {
        "design_thinking": 0.9,
        "interactive_experience_focus": 0.7,
        "analytical_thinking": 0.6
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.9,
        "software-development": 0.45
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "existing_knowledge": 0.2
      },
      "scoringRationale": "Spotting misleading interface framing and dark patterns signals UI/UX Product Design.",
      "branchTags": [
        "reason_ui_framing"
      ]
    },
    {
      "id": "D",
      "label": "Whether the poll could keep working and count responses when many people took part at once.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.85,
        "technical_curiosity": 0.8,
        "problem_solving": 0.65
      },
      "careerAffinityHints": {
        "cloud-devops": 0.85,
        "systems-os-engineering": 0.7,
        "software-development": 0.5
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "existing_knowledge": 0.2
      },
      "scoringRationale": "Thinking about concurrency and spike handling aligns with Cloud/DevOps and Systems Engineering.",
      "branchTags": [
        "reason_concurrency"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C07 ? common; reasoning</summary>

```json
{
  "id": "Q_C07",
  "stage": "common",
  "orderIndex": 7,
  "evidenceCategory": "reasoning",
  "secondaryEvidenceCategories": [
    "interest"
  ],
  "prompt": "You and a few friends are making a new board game. Which part would you most enjoy helping with?",
  "scenarioContext": "Notice which type of thinking feels most natural to you.",
  "targetDimensions": [
    "security_and_risk_mindset",
    "quantitative_and_pattern",
    "creative_expression",
    "logical_thinking",
    "design_thinking",
    "problem_solving"
  ],
  "targetCareers": [
    "blockchain-web3",
    "cybersecurity",
    "data-science-analytics",
    "mobile-game-development",
    "ui-ux-product-design",
    "software-development"
  ],
  "options": [
    {
      "id": "A",
      "label": "Look for a rule combination that could let someone take an unfair shortcut.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.9,
        "logical_thinking": 0.8,
        "attention_to_detail": 0.75
      },
      "careerAffinityHints": {
        "blockchain-web3": 0.85,
        "cybersecurity": 0.85
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.3
      },
      "scoringRationale": "Adversarial rule-auditing and incentive fairness fit Blockchain rule design and Cybersecurity.",
      "branchTags": [
        "reason_rule_loopholes"
      ]
    },
    {
      "id": "B",
      "label": "Adjust the chances and point values so the game feels fair and stays interesting.",
      "dimensionSignals": {
        "quantitative_and_pattern": 0.9,
        "analytical_thinking": 0.8,
        "logical_thinking": 0.7
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.75,
        "ai-ml": 0.65,
        "mobile-game-development": 0.65
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.3
      },
      "scoringRationale": "Probability balancing blends quantitative modeling with game systems tuning.",
      "branchTags": [
        "reason_probability_balance"
      ]
    },
    {
      "id": "C",
      "label": "Create the setting, characters, and surprises that make the game memorable.",
      "dimensionSignals": {
        "creative_expression": 0.95,
        "interactive_experience_focus": 0.85,
        "design_thinking": 0.7
      },
      "careerAffinityHints": {
        "mobile-game-development": 0.95,
        "ui-ux-product-design": 0.75
      },
      "evidenceContributions": {
        "reasoning": 0.85,
        "interest": 0.4
      },
      "scoringRationale": "World-building and interactive delight map directly to Mobile/Game Development and UI/UX.",
      "branchTags": [
        "reason_creative_world"
      ]
    },
    {
      "id": "D",
      "label": "Put the rules in a clear order so a new player can start without confusion.",
      "dimensionSignals": {
        "logical_thinking": 0.85,
        "problem_solving": 0.75,
        "design_thinking": 0.75
      },
      "careerAffinityHints": {
        "software-development": 0.85,
        "ui-ux-product-design": 0.65,
        "systems-os-engineering": 0.4
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.25
      },
      "scoringRationale": "Translating messy ideas into clean sequential logic is core to Software Development and UX clarity.",
      "branchTags": [
        "reason_clear_steps"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C08 ? common; reasoning</summary>

```json
{
  "id": "Q_C08",
  "stage": "common",
  "orderIndex": 8,
  "evidenceCategory": "reasoning",
  "secondaryEvidenceCategories": [
    "motivation"
  ],
  "prompt": "A community workshop has shared tools and supplies that are often hard to find, delaying projects. Which improvement would you most want to organize?",
  "scenarioContext": "Pick the approach that feels most natural to how you bring order to chaos.",
  "targetDimensions": [
    "systems_and_infrastructure",
    "attention_to_detail",
    "physical_and_spatial",
    "design_thinking",
    "analytical_thinking",
    "security_and_risk_mindset"
  ],
  "targetCareers": [
    "cloud-devops",
    "systems-os-engineering",
    "robotics-iot",
    "ui-ux-product-design",
    "data-science-analytics",
    "cybersecurity",
    "blockchain-web3"
  ],
  "options": [
    {
      "id": "A",
      "label": "Set up a clear sign-out routine and labeled places so tools are easy to return.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.9,
        "attention_to_detail": 0.8,
        "logical_thinking": 0.75
      },
      "careerAffinityHints": {
        "cloud-devops": 0.9,
        "systems-os-engineering": 0.75
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "motivation": 0.25
      },
      "scoringRationale": "Standardizing repeatable workflows and clean resource state aligns with Cloud/DevOps and Systems.",
      "branchTags": [
        "reason_repeatable_workflow"
      ]
    },
    {
      "id": "B",
      "label": "Arrange work areas around how people move and make beginner instructions easy to see.",
      "dimensionSignals": {
        "design_thinking": 0.85,
        "physical_and_spatial": 0.85,
        "interactive_experience_focus": 0.55
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.8,
        "robotics-iot": 0.7
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "motivation": 0.25
      },
      "scoringRationale": "Ergonomic spatial layout centered on human movement connects UI/UX thinking with physical Robotics spaces.",
      "branchTags": [
        "reason_ergonomic_space"
      ]
    },
    {
      "id": "C",
      "label": "Keep a simple record of which tools break or are often needed so the group can plan purchases.",
      "dimensionSignals": {
        "analytical_thinking": 0.85,
        "quantitative_and_pattern": 0.8,
        "problem_solving": 0.7
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.9,
        "software-development": 0.5
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "motivation": 0.25
      },
      "scoringRationale": "Evidence-driven resource allocation based on usage metrics aligns with Data Science and Analytics.",
      "branchTags": [
        "reason_usage_metrics"
      ]
    },
    {
      "id": "D",
      "label": "Create a check-in record and safety routine for equipment that needs extra care.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.9,
        "attention_to_detail": 0.8,
        "systems_and_infrastructure": 0.6
      },
      "careerAffinityHints": {
        "cybersecurity": 0.9,
        "blockchain-web3": 0.65
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "motivation": 0.25
      },
      "scoringRationale": "Access control, accountability logs, and asset protection signal Cybersecurity and verifiable ledgers.",
      "branchTags": [
        "reason_access_accountability"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C09 ? common; motivation</summary>

```json
{
  "id": "Q_C09",
  "stage": "common",
  "orderIndex": 9,
  "evidenceCategory": "motivation",
  "secondaryEvidenceCategories": [
    "aspiration"
  ],
  "prompt": "Think of a project or task that felt rewarding to finish. Which outcome would give you the greatest sense of satisfaction?",
  "scenarioContext": "Focus on what feels rewarding to you emotionally.",
  "targetDimensions": [
    "design_thinking",
    "interactive_experience_focus",
    "analytical_thinking",
    "attention_to_detail",
    "physical_and_spatial",
    "systems_and_infrastructure",
    "logical_thinking",
    "quantitative_and_pattern"
  ],
  "targetCareers": [
    "ui-ux-product-design",
    "mobile-game-development",
    "software-development",
    "cybersecurity",
    "data-science-analytics",
    "systems-os-engineering",
    "robotics-iot",
    "cloud-devops",
    "ai-ml",
    "blockchain-web3"
  ],
  "options": [
    {
      "id": "A",
      "label": "Seeing someone use something you helped create and find it clear and enjoyable.",
      "dimensionSignals": {
        "design_thinking": 0.85,
        "interactive_experience_focus": 0.9,
        "creative_expression": 0.75
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.85,
        "mobile-game-development": 0.85,
        "software-development": 0.65
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "aspiration": 0.35
      },
      "scoringRationale": "Direct human delight and smooth interaction motivate UI/UX, Game, and app builders.",
      "branchTags": [
        "motiv_user_delight"
      ]
    },
    {
      "id": "B",
      "label": "Finding a small clue that explains why a process is not working as expected.",
      "dimensionSignals": {
        "analytical_thinking": 0.85,
        "attention_to_detail": 0.9,
        "problem_solving": 0.8
      },
      "careerAffinityHints": {
        "cybersecurity": 0.85,
        "data-science-analytics": 0.75,
        "systems-os-engineering": 0.7
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "aspiration": 0.3
      },
      "scoringRationale": "Deep investigative satisfaction maps to Cybersecurity, Data Analytics, and Systems debugging.",
      "branchTags": [
        "motiv_mystery_clue"
      ]
    },
    {
      "id": "C",
      "label": "Watching a device or routine work reliably without someone having to manage every step.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.85,
        "physical_and_spatial": 0.8,
        "technical_curiosity": 0.75
      },
      "careerAffinityHints": {
        "robotics-iot": 0.85,
        "cloud-devops": 0.85
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "aspiration": 0.35
      },
      "scoringRationale": "Autonomous reliability in physical or operational systems motivates Robotics/IoT and Cloud/DevOps.",
      "branchTags": [
        "motiv_autonomous_run"
      ]
    },
    {
      "id": "D",
      "label": "Discovering a pattern or simple rule that makes a complicated situation easier to understand.",
      "dimensionSignals": {
        "logical_thinking": 0.85,
        "quantitative_and_pattern": 0.8,
        "technical_curiosity": 0.8
      },
      "careerAffinityHints": {
        "ai-ml": 0.85,
        "blockchain-web3": 0.7,
        "data-science-analytics": 0.7
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "aspiration": 0.3
      },
      "scoringRationale": "Conceptual clarity and pattern discovery motivate AI/ML, Blockchain protocols, and Data Science.",
      "branchTags": [
        "motiv_pattern_clarity"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C10 ? common; motivation</summary>

```json
{
  "id": "Q_C10",
  "stage": "common",
  "orderIndex": 10,
  "evidenceCategory": "motivation",
  "secondaryEvidenceCategories": [
    "reasoning"
  ],
  "prompt": "When learning something new becomes challenging, what would most encourage you to keep going?",
  "scenarioContext": "Everyone hits tricky moments when learning—what helps you push through?",
  "targetDimensions": [
    "security_and_risk_mindset",
    "interactive_experience_focus",
    "technical_curiosity",
    "analytical_thinking",
    "problem_solving"
  ],
  "targetCareers": [
    "cybersecurity",
    "blockchain-web3",
    "mobile-game-development",
    "ui-ux-product-design",
    "software-development",
    "systems-os-engineering",
    "robotics-iot",
    "ai-ml",
    "data-science-analytics",
    "cloud-devops"
  ],
  "options": [
    {
      "id": "A",
      "label": "Knowing the work could help protect people's privacy and keep their information safe.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.95,
        "attention_to_detail": 0.7,
        "problem_solving": 0.6
      },
      "careerAffinityHints": {
        "cybersecurity": 0.95,
        "blockchain-web3": 0.75
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "reasoning": 0.2
      },
      "scoringRationale": "Protective, high-integrity purpose sustains persistence in Cybersecurity and Blockchain.",
      "branchTags": [
        "motiv_protect_trust"
      ]
    },
    {
      "id": "B",
      "label": "Seeing and trying small improvements to an app, game, or other experience as you learn.",
      "dimensionSignals": {
        "interactive_experience_focus": 0.9,
        "creative_expression": 0.8,
        "design_thinking": 0.7
      },
      "careerAffinityHints": {
        "mobile-game-development": 0.9,
        "ui-ux-product-design": 0.85,
        "software-development": 0.7
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "reasoning": 0.2
      },
      "scoringRationale": "Immediate visual/tactile feedback loops sustain learners in UI/UX, Games, and App Development.",
      "branchTags": [
        "motiv_visual_feedback"
      ]
    },
    {
      "id": "C",
      "label": "Gradually understanding how the parts of a device or service work together.",
      "dimensionSignals": {
        "technical_curiosity": 0.95,
        "logical_thinking": 0.8,
        "systems_and_infrastructure": 0.75
      },
      "careerAffinityHints": {
        "systems-os-engineering": 0.95,
        "robotics-iot": 0.7,
        "ai-ml": 0.65
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "reasoning": 0.25
      },
      "scoringRationale": "Deep first-principles curiosity drives Systems/OS Engineering, Robotics, and AI foundations.",
      "branchTags": [
        "motiv_deep_understanding"
      ]
    },
    {
      "id": "D",
      "label": "Treating each setback as a small experiment: change one thing, observe what happens, and learn from it.",
      "dimensionSignals": {
        "analytical_thinking": 0.85,
        "problem_solving": 0.9,
        "quantitative_and_pattern": 0.7
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.85,
        "cloud-devops": 0.75,
        "ai-ml": 0.75
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "reasoning": 0.3
      },
      "scoringRationale": "Hypothesis-driven iteration fuels Data Science, AI experimentation, and Cloud troubleshooting.",
      "branchTags": [
        "motiv_experiment_loop"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C11 ? common; aspiration</summary>

```json
{
  "id": "Q_C11",
  "stage": "common",
  "orderIndex": 11,
  "evidenceCategory": "aspiration",
  "secondaryEvidenceCategories": [
    "interest"
  ],
  "prompt": "Imagine a project you helped with is featured in a community news story. Which result would make you proudest?",
  "scenarioContext": "Think about the kind of real-world impact you would love to have.",
  "targetDimensions": [
    "physical_and_spatial",
    "design_thinking",
    "security_and_risk_mindset",
    "systems_and_infrastructure",
    "technical_curiosity"
  ],
  "targetCareers": [
    "robotics-iot",
    "data-science-analytics",
    "ui-ux-product-design",
    "software-development",
    "mobile-game-development",
    "blockchain-web3",
    "cybersecurity",
    "systems-os-engineering",
    "cloud-devops",
    "ai-ml"
  ],
  "options": [
    {
      "id": "A",
      "label": "“Small farm sensors notice when soil is dry and turn on watering, helping growers use water carefully.”",
      "dimensionSignals": {
        "physical_and_spatial": 0.95,
        "systems_and_infrastructure": 0.75,
        "problem_solving": 0.7
      },
      "careerAffinityHints": {
        "robotics-iot": 0.95,
        "data-science-analytics": 0.55
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "interest": 0.3
      },
      "scoringRationale": "Aspiring to build physical sensor impact in the real world points straight to Robotics and IoT.",
      "branchTags": [
        "aspire_physical_impact"
      ]
    },
    {
      "id": "B",
      "label": "“A welcoming app helps people build a healthy habit at their own pace.”",
      "dimensionSignals": {
        "design_thinking": 0.9,
        "interactive_experience_focus": 0.9,
        "creative_expression": 0.65
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.85,
        "software-development": 0.8,
        "mobile-game-development": 0.75
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "interest": 0.3
      },
      "scoringRationale": "Human-friendly everyday tools align with UI/UX, Software Development, and Mobile apps.",
      "branchTags": [
        "aspire_human_tools"
      ]
    },
    {
      "id": "C",
      "label": "“A shared record helps a community check that important documents have not been changed.”",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.95,
        "logical_thinking": 0.8,
        "attention_to_detail": 0.75
      },
      "careerAffinityHints": {
        "blockchain-web3": 0.9,
        "cybersecurity": 0.85
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "interest": 0.3
      },
      "scoringRationale": "Public verification integrity and anti-fraud goals strongly support Blockchain/Web3 and Cybersecurity.",
      "branchTags": [
        "aspire_digital_trust"
      ]
    },
    {
      "id": "D",
      "label": "“A service that keeps learning tools quick and reliable on affordable devices reaches more people.”",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.9,
        "technical_curiosity": 0.85,
        "analytical_thinking": 0.75
      },
      "careerAffinityHints": {
        "systems-os-engineering": 0.95,
        "cloud-devops": 0.75,
        "ai-ml": 0.55
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "interest": 0.3
      },
      "scoringRationale": "Optimizing foundational speed and efficiency for millions points to Systems/OS and Cloud infrastructure.",
      "branchTags": [
        "aspire_core_speed"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C12 ? common; aspiration</summary>

```json
{
  "id": "Q_C12",
  "stage": "common",
  "orderIndex": 12,
  "evidenceCategory": "aspiration",
  "secondaryEvidenceCategories": [
    "motivation"
  ],
  "prompt": "A small team is planning a new digital product. Which kind of contribution would you most enjoy growing into?",
  "scenarioContext": "Pick the teammate role you would grow into most happily.",
  "targetDimensions": [
    "analytical_thinking",
    "quantitative_and_pattern",
    "creative_expression",
    "design_thinking",
    "systems_and_infrastructure",
    "security_and_risk_mindset",
    "physical_and_spatial"
  ],
  "targetCareers": [
    "ai-ml",
    "data-science-analytics",
    "ui-ux-product-design",
    "mobile-game-development",
    "cloud-devops",
    "systems-os-engineering",
    "software-development",
    "cybersecurity",
    "robotics-iot",
    "blockchain-web3"
  ],
  "options": [
    {
      "id": "A",
      "label": "Find patterns in information and use them to make helpful suggestions.",
      "dimensionSignals": {
        "analytical_thinking": 0.9,
        "quantitative_and_pattern": 0.9,
        "technical_curiosity": 0.75
      },
      "careerAffinityHints": {
        "ai-ml": 0.9,
        "data-science-analytics": 0.9
      },
      "evidenceContributions": {
        "aspiration": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Exploratory data and prediction role aligns cleanly with AI/ML and Data Science.",
      "branchTags": [
        "aspire_role_intelligence"
      ]
    },
    {
      "id": "B",
      "label": "Shape clear, welcoming screens and interactions for the people using the product.",
      "dimensionSignals": {
        "creative_expression": 0.9,
        "design_thinking": 0.9,
        "interactive_experience_focus": 0.9
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.9,
        "mobile-game-development": 0.9
      },
      "evidenceContributions": {
        "aspiration": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Crafting tactile, visual, and human-centered interaction maps to UI/UX and Mobile/Game Dev.",
      "branchTags": [
        "aspire_role_experience"
      ]
    },
    {
      "id": "C",
      "label": "Connect different parts of a service so it works smoothly as more people use it.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.9,
        "logical_thinking": 0.85,
        "problem_solving": 0.8
      },
      "careerAffinityHints": {
        "cloud-devops": 0.85,
        "systems-os-engineering": 0.85,
        "software-development": 0.75
      },
      "evidenceContributions": {
        "aspiration": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Architectural reliability and core software assembly point to Cloud/DevOps, Systems, and Software Dev.",
      "branchTags": [
        "aspire_role_backbone"
      ]
    },
    {
      "id": "D",
      "label": "Help keep people's information safe or create useful devices that respond to what is happening around them.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.85,
        "physical_and_spatial": 0.8,
        "attention_to_detail": 0.75
      },
      "careerAffinityHints": {
        "cybersecurity": 0.8,
        "robotics-iot": 0.8,
        "blockchain-web3": 0.7
      },
      "evidenceContributions": {
        "aspiration": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Safeguarding trust and real-world physical interfaces aligns with Cybersecurity, Robotics/IoT, and Blockchain.",
      "branchTags": [
        "aspire_role_guardian_hardware"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C13 ? common; existing_knowledge</summary>

```json
{
  "id": "Q_C13",
  "stage": "common",
  "orderIndex": 13,
  "evidenceCategory": "existing_knowledge",
  "prompt": "Starting-point check: Which of these everyday experiences, if any, have you come across before? Choosing “none yet” is equally welcome.",
  "scenarioContext": "This only helps understand what you have seen before—never having explored any of these does not count against any career.",
  "targetDimensions": [
    "design_thinking",
    "quantitative_and_pattern",
    "security_and_risk_mindset",
    "technical_curiosity"
  ],
  "targetCareers": [
    "ui-ux-product-design",
    "mobile-game-development",
    "data-science-analytics",
    "ai-ml",
    "cybersecurity",
    "blockchain-web3",
    "software-development",
    "cloud-devops",
    "robotics-iot",
    "systems-os-engineering"
  ],
  "options": [
    {
      "id": "A",
      "label": "Sketching a screen layout, choosing colors, or noticing why a menu is easy or frustrating to use.",
      "dimensionSignals": {
        "design_thinking": 0.55,
        "creative_expression": 0.5,
        "interactive_experience_focus": 0.45
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.5,
        "mobile-game-development": 0.4
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Records prior everyday visual/UX familiarity without inflating suitability over beginners.",
      "branchTags": [
        "know_ux_familiar"
      ]
    },
    {
      "id": "B",
      "label": "Looking at numbers in a table or chart and noticing that an average can hide differences.",
      "dimensionSignals": {
        "quantitative_and_pattern": 0.55,
        "analytical_thinking": 0.5,
        "attention_to_detail": 0.4
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.5,
        "ai-ml": 0.4
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Records baseline numeric/spreadsheet familiarity as readiness context only.",
      "branchTags": [
        "know_data_familiar"
      ]
    },
    {
      "id": "C",
      "label": "Using a second sign-in step, noticing a suspicious link, or hearing about records that several people can check.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.55,
        "attention_to_detail": 0.45,
        "logical_thinking": 0.4
      },
      "careerAffinityHints": {
        "cybersecurity": 0.5,
        "blockchain-web3": 0.45
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Records baseline digital safety and verification awareness as readiness context only.",
      "branchTags": [
        "know_trust_familiar"
      ]
    },
    {
      "id": "D",
      "label": "None of these are familiar yet; I am beginning from a fresh starting point.",
      "dimensionSignals": {
        "technical_curiosity": 0.4
      },
      "careerAffinityHints": {},
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Zero-penalty beginner baseline option confirming clean starting-point status without disadvantaging any career.",
      "branchTags": [
        "know_fresh_beginner"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_C14 ? common; existing_knowledge</summary>

```json
{
  "id": "Q_C14",
  "stage": "common",
  "orderIndex": 14,
  "evidenceCategory": "existing_knowledge",
  "prompt": "Another starting-point check: Have you ever tried or observed any of these activities, even casually? “Not yet” is a complete answer.",
  "scenarioContext": "Again, choosing 'none yet' is completely normal and keeps every career open.",
  "targetDimensions": [
    "physical_and_spatial",
    "logical_thinking",
    "systems_and_infrastructure",
    "technical_curiosity"
  ],
  "targetCareers": [
    "robotics-iot",
    "systems-os-engineering",
    "software-development",
    "cloud-devops",
    "mobile-game-development",
    "ai-ml",
    "data-science-analytics",
    "cybersecurity",
    "blockchain-web3",
    "ui-ux-product-design"
  ],
  "options": [
    {
      "id": "A",
      "label": "Putting together a small kit, handling simple electronics, or using a home sensor.",
      "dimensionSignals": {
        "physical_and_spatial": 0.55,
        "technical_curiosity": 0.5,
        "problem_solving": 0.45
      },
      "careerAffinityHints": {
        "robotics-iot": 0.55,
        "systems-os-engineering": 0.35
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Records hands-on gadget familiarity as readiness context without gating non-tinkerers.",
      "branchTags": [
        "know_hardware_familiar"
      ]
    },
    {
      "id": "B",
      "label": "Setting a phone shortcut for a repeated task, making a spreadsheet update automatically, or writing a reusable rule for a game level.",
      "dimensionSignals": {
        "logical_thinking": 0.55,
        "systems_and_infrastructure": 0.45,
        "problem_solving": 0.45
      },
      "careerAffinityHints": {
        "software-development": 0.45,
        "cloud-devops": 0.45,
        "mobile-game-development": 0.4
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Records casual rule/automation familiarity as starting readiness context.",
      "branchTags": [
        "know_automation_familiar"
      ]
    },
    {
      "id": "C",
      "label": "Trying a chat or image-making tool and noticing how changing the example changes its response.",
      "dimensionSignals": {
        "technical_curiosity": 0.5,
        "analytical_thinking": 0.45,
        "quantitative_and_pattern": 0.4
      },
      "careerAffinityHints": {
        "ai-ml": 0.5,
        "data-science-analytics": 0.35
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Records casual AI tool familiarity as readiness context only.",
      "branchTags": [
        "know_ai_tools_familiar"
      ]
    },
    {
      "id": "D",
      "label": "None of these yet; I would be exploring from the beginning.",
      "dimensionSignals": {
        "technical_curiosity": 0.4
      },
      "careerAffinityHints": {},
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Zero-penalty fresh beginner option ensuring existing_knowledge remains strictly non-punitive.",
      "branchTags": [
        "know_zero_tinkering"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A01 ? adaptive; reasoning</summary>

```json
{
  "id": "Q_A01",
  "stage": "adaptive",
  "evidenceCategory": "reasoning",
  "secondaryEvidenceCategories": [
    "interest"
  ],
  "prompt": "A delivery service wants to reduce late packages. Which part of improving its service would you most enjoy working on?",
  "scenarioContext": "Notice whether you prefer training future predictions or proving past root causes.",
  "targetDimensions": [
    "quantitative_and_pattern",
    "analytical_thinking",
    "systems_and_infrastructure",
    "design_thinking"
  ],
  "targetCareers": [
    "ai-ml",
    "data-science-analytics",
    "cloud-devops",
    "software-development",
    "ui-ux-product-design"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "ai-ml",
        "data-science-analytics"
      ],
      [
        "software-development",
        "cloud-devops"
      ]
    ],
    "clarifiesDimensions": [
      "quantitative_and_pattern",
      "analytical_thinking",
      "systems_and_infrastructure"
    ],
    "clarifiesEvidenceCategories": [
      "reasoning",
      "interest"
    ],
    "clarificationFocus": "Separates predictive model-building (AI/ML) from diagnostic historical analysis (Data Science) and operational routing."
  },
  "options": [
    {
      "id": "A",
      "label": "Use past routes and weather to predict delays with machine learning (software that learns patterns from examples).",
      "dimensionSignals": {
        "quantitative_and_pattern": 0.85,
        "technical_curiosity": 0.8,
        "analytical_thinking": 0.75
      },
      "careerAffinityHints": {
        "ai-ml": 0.95,
        "data-science-analytics": 0.45
      },
      "evidenceContributions": {
        "reasoning": 0.85,
        "interest": 0.4
      },
      "scoringRationale": "Automated prediction from historical examples clearly favors AI/ML over descriptive reporting.",
      "branchTags": [
        "adapt_ai_prediction"
      ]
    },
    {
      "id": "B",
      "label": "Compare delivery records by time and location to see when delays happen most.",
      "dimensionSignals": {
        "analytical_thinking": 0.95,
        "attention_to_detail": 0.8,
        "quantitative_and_pattern": 0.8
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.95,
        "ai-ml": 0.4
      },
      "evidenceContributions": {
        "reasoning": 0.85,
        "interest": 0.4
      },
      "scoringRationale": "Root-cause historical explanation for human decision-makers aligns strongly with Data Science and Analytics.",
      "branchTags": [
        "adapt_data_diagnosis"
      ]
    },
    {
      "id": "C",
      "label": "Keep the live dispatch service and its cloud infrastructure (online computers and services that help run it) dependable.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.85,
        "problem_solving": 0.8,
        "logical_thinking": 0.75
      },
      "careerAffinityHints": {
        "cloud-devops": 0.8,
        "software-development": 0.8
      },
      "evidenceContributions": {
        "reasoning": 0.85,
        "interest": 0.35
      },
      "scoringRationale": "Real-time delivery pipeline reliability separates operational builders from data explorers.",
      "branchTags": [
        "adapt_live_pipeline"
      ]
    },
    {
      "id": "D",
      "label": "Make route alerts clear enough for a driver to understand quickly and safely.",
      "dimensionSignals": {
        "design_thinking": 0.95,
        "interactive_experience_focus": 0.8,
        "creative_expression": 0.6
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.9,
        "mobile-game-development": 0.45
      },
      "evidenceContributions": {
        "reasoning": 0.85,
        "interest": 0.35
      },
      "scoringRationale": "Safety-critical interface clarity favors UI/UX and Product Design.",
      "branchTags": [
        "adapt_driver_ux"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A02 ? adaptive; interest</summary>

```json
{
  "id": "Q_A02",
  "stage": "adaptive",
  "evidenceCategory": "interest",
  "secondaryEvidenceCategories": [
    "aspiration"
  ],
  "prompt": "A service people use every day has visible features and less-visible parts that keep it working. Which area would you be most curious to explore?",
  "scenarioContext": "Think about whether you prefer user-facing features or foundational mechanics underneath.",
  "targetDimensions": [
    "interactive_experience_focus",
    "technical_curiosity",
    "systems_and_infrastructure",
    "physical_and_spatial",
    "logical_thinking"
  ],
  "targetCareers": [
    "software-development",
    "systems-os-engineering",
    "cloud-devops",
    "robotics-iot"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "software-development",
        "systems-os-engineering"
      ],
      [
        "systems-os-engineering",
        "cloud-devops"
      ]
    ],
    "clarifiesDimensions": [
      "interactive_experience_focus",
      "technical_curiosity",
      "systems_and_infrastructure"
    ],
    "clarifiesEvidenceCategories": [
      "interest",
      "aspiration"
    ],
    "clarificationFocus": "Distinguishes everyday application features (Software Dev) from OS/memory internals (Systems Engineering) and fleet automation (Cloud/DevOps)."
  },
  "options": [
    {
      "id": "A",
      "label": "Create useful app features and decide what information one app should request from another service through an API (a way for one app to ask another service for information).",
      "dimensionSignals": {
        "interactive_experience_focus": 0.85,
        "problem_solving": 0.8,
        "design_thinking": 0.7
      },
      "careerAffinityHints": {
        "software-development": 0.95,
        "mobile-game-development": 0.55
      },
      "evidenceContributions": {
        "interest": 0.9,
        "aspiration": 0.35
      },
      "scoringRationale": "User-facing product features directly distinguish Software Development from low-level Systems work.",
      "branchTags": [
        "adapt_app_layer"
      ]
    },
    {
      "id": "B",
      "label": "Explore the operating system (the basic software that manages a computer's memory, files, and open apps).",
      "dimensionSignals": {
        "technical_curiosity": 0.95,
        "systems_and_infrastructure": 0.85,
        "logical_thinking": 0.85,
        "attention_to_detail": 0.75
      },
      "careerAffinityHints": {
        "systems-os-engineering": 0.95,
        "software-development": 0.35
      },
      "evidenceContributions": {
        "interest": 0.9,
        "aspiration": 0.4
      },
      "scoringRationale": "Processor scheduling, memory safety, and core storage define Systems and OS Engineering.",
      "branchTags": [
        "adapt_os_kernel_layer"
      ]
    },
    {
      "id": "C",
      "label": "Automate safe updates across cloud computers so people can keep using the service.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.95,
        "problem_solving": 0.75,
        "attention_to_detail": 0.7
      },
      "careerAffinityHints": {
        "cloud-devops": 0.95,
        "systems-os-engineering": 0.5
      },
      "evidenceContributions": {
        "interest": 0.9,
        "aspiration": 0.35
      },
      "scoringRationale": "Zero-downtime deployment orchestration cleanly separates Cloud/DevOps from single-machine OS internals.",
      "branchTags": [
        "adapt_cloud_rollout"
      ]
    },
    {
      "id": "D",
      "label": "Coordinate a robot's motors and sensors so it responds to the space around it.",
      "dimensionSignals": {
        "physical_and_spatial": 0.95,
        "technical_curiosity": 0.8,
        "logical_thinking": 0.7
      },
      "careerAffinityHints": {
        "robotics-iot": 0.95,
        "systems-os-engineering": 0.5
      },
      "evidenceContributions": {
        "interest": 0.9,
        "aspiration": 0.35
      },
      "scoringRationale": "Real-time physical actuation and sensor timing separate Robotics/IoT from pure software layers.",
      "branchTags": [
        "adapt_embedded_motion"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A03 ? adaptive; reasoning</summary>

```json
{
  "id": "Q_A03",
  "stage": "adaptive",
  "evidenceCategory": "reasoning",
  "secondaryEvidenceCategories": [
    "motivation"
  ],
  "prompt": "An online exam service becomes slow and some students cannot sign in shortly before a deadline. Which possibility would you want to investigate first?",
  "scenarioContext": "Notice whether your mind assumes an attack, an overload, a core bug, or a data anomaly.",
  "targetDimensions": [
    "security_and_risk_mindset",
    "systems_and_infrastructure",
    "attention_to_detail",
    "analytical_thinking"
  ],
  "targetCareers": [
    "cybersecurity",
    "cloud-devops",
    "systems-os-engineering",
    "data-science-analytics"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "cybersecurity",
        "cloud-devops"
      ],
      [
        "cloud-devops",
        "systems-os-engineering"
      ]
    ],
    "clarifiesDimensions": [
      "security_and_risk_mindset",
      "systems_and_infrastructure",
      "attention_to_detail"
    ],
    "clarifiesEvidenceCategories": [
      "reasoning",
      "motivation"
    ],
    "clarificationFocus": "Differentiates adversarial threat investigation (Cybersecurity) from traffic/capacity resilience (Cloud/DevOps)."
  },
  "options": [
    {
      "id": "A",
      "label": "Someone may be trying to overwhelm the sign-in page or use stolen passwords.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.95,
        "analytical_thinking": 0.8,
        "attention_to_detail": 0.75
      },
      "careerAffinityHints": {
        "cybersecurity": 0.95,
        "cloud-devops": 0.4
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Suspicious intent and intrusion triage clearly identify Cybersecurity mindset.",
      "branchTags": [
        "adapt_triage_security"
      ]
    },
    {
      "id": "B",
      "label": "The service may need more capacity, or its cloud infrastructure (online computers and services that help run it) may need to direct students to backups.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.95,
        "problem_solving": 0.85,
        "logical_thinking": 0.7
      },
      "careerAffinityHints": {
        "cloud-devops": 0.95,
        "cybersecurity": 0.35
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Failover routing and autoscaling triage clearly separate Cloud/DevOps from Cybersecurity.",
      "branchTags": [
        "adapt_triage_cloud"
      ]
    },
    {
      "id": "C",
      "label": "An error in the program's instructions may be slowing requests; debugging means tracing a problem to its cause.",
      "dimensionSignals": {
        "attention_to_detail": 0.85,
        "technical_curiosity": 0.85,
        "systems_and_infrastructure": 0.75
      },
      "careerAffinityHints": {
        "systems-os-engineering": 0.95,
        "software-development": 0.55
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Low-level resource contention and memory lock investigation signals Systems/OS Engineering.",
      "branchTags": [
        "adapt_triage_systems"
      ]
    },
    {
      "id": "D",
      "label": "Compare the current usage chart with earlier exam periods to see when and where the increase began.",
      "dimensionSignals": {
        "analytical_thinking": 0.9,
        "quantitative_and_pattern": 0.85,
        "attention_to_detail": 0.7
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.9,
        "cloud-devops": 0.5
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "motivation": 0.25
      },
      "scoringRationale": "Baseline comparison and metric slicing point to Data Science and Analytics.",
      "branchTags": [
        "adapt_triage_metrics"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A04 ? adaptive; interest</summary>

```json
{
  "id": "Q_A04",
  "stage": "adaptive",
  "evidenceCategory": "interest",
  "secondaryEvidenceCategories": [
    "motivation"
  ],
  "prompt": "A team is creating a language-learning app. Which part of shaping the experience would you most enjoy?",
  "scenarioContext": "Both choices make products people love, in very different ways.",
  "targetDimensions": [
    "design_thinking",
    "creative_expression",
    "interactive_experience_focus",
    "problem_solving",
    "quantitative_and_pattern"
  ],
  "targetCareers": [
    "ui-ux-product-design",
    "mobile-game-development",
    "software-development",
    "ai-ml"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "ui-ux-product-design",
        "mobile-game-development"
      ],
      [
        "ui-ux-product-design",
        "software-development"
      ]
    ],
    "clarifiesDimensions": [
      "design_thinking",
      "creative_expression",
      "interactive_experience_focus"
    ],
    "clarifiesEvidenceCategories": [
      "interest",
      "motivation"
    ],
    "clarificationFocus": "Separates accessibility/clarity research (UI/UX) from playful motion, audio, and game feel (Mobile & Game Dev)."
  },
  "options": [
    {
      "id": "A",
      "label": "Talk with learners and improve the UI/UX (how people experience an app's screens and interactions) so lessons feel clear and welcoming.",
      "dimensionSignals": {
        "design_thinking": 0.95,
        "attention_to_detail": 0.75,
        "analytical_thinking": 0.6
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.95,
        "mobile-game-development": 0.35
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.35
      },
      "scoringRationale": "User research, accessibility, and friction removal distinguish UI/UX Product Design from game creation.",
      "branchTags": [
        "adapt_ux_accessibility"
      ]
    },
    {
      "id": "B",
      "label": "Create playful controls, characters, sounds, and rewards that make practice enjoyable.",
      "dimensionSignals": {
        "interactive_experience_focus": 0.95,
        "creative_expression": 0.95,
        "physical_and_spatial": 0.5
      },
      "careerAffinityHints": {
        "mobile-game-development": 0.95,
        "ui-ux-product-design": 0.5
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.35
      },
      "scoringRationale": "Kinetic game feel, audio feedback, and playful mechanics favor Mobile and Game Development.",
      "branchTags": [
        "adapt_game_feel"
      ]
    },
    {
      "id": "C",
      "label": "Build app features that keep accounts and lesson progress in sync when someone changes devices.",
      "dimensionSignals": {
        "problem_solving": 0.85,
        "logical_thinking": 0.85,
        "systems_and_infrastructure": 0.6
      },
      "careerAffinityHints": {
        "software-development": 0.95,
        "mobile-game-development": 0.45
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Cross-device state synchronization and functional app plumbing favor Software Development.",
      "branchTags": [
        "adapt_app_plumbing"
      ]
    },
    {
      "id": "D",
      "label": "Explore whether a learning system could notice which words are difficult and adjust practice over time.",
      "dimensionSignals": {
        "quantitative_and_pattern": 0.85,
        "analytical_thinking": 0.85,
        "technical_curiosity": 0.75
      },
      "careerAffinityHints": {
        "ai-ml": 0.9,
        "data-science-analytics": 0.65
      },
      "evidenceContributions": {
        "interest": 0.9,
        "motivation": 0.3
      },
      "scoringRationale": "Personalized adaptive learning models map cleanly to AI/ML and Data Science.",
      "branchTags": [
        "adapt_ai_personalization"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A05 ? adaptive; reasoning</summary>

```json
{
  "id": "Q_A05",
  "stage": "adaptive",
  "evidenceCategory": "reasoning",
  "secondaryEvidenceCategories": [
    "interest"
  ],
  "prompt": "A greenhouse uses IoT (Internet of Things) devices—sensors and small units that share information and control watering. The watering no longer starts at its scheduled time. Which part would you be most interested in checking?",
  "scenarioContext": "Separate physical-world sensing from embedded chip internals and network links.",
  "targetDimensions": [
    "physical_and_spatial",
    "technical_curiosity",
    "systems_and_infrastructure",
    "security_and_risk_mindset",
    "problem_solving"
  ],
  "targetCareers": [
    "robotics-iot",
    "systems-os-engineering",
    "cloud-devops",
    "cybersecurity"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "robotics-iot",
        "systems-os-engineering"
      ],
      [
        "robotics-iot",
        "cloud-devops"
      ]
    ],
    "clarifiesDimensions": [
      "physical_and_spatial",
      "technical_curiosity",
      "systems_and_infrastructure"
    ],
    "clarifiesEvidenceCategories": [
      "reasoning",
      "interest"
    ],
    "clarificationFocus": "Distinguishes real-world physical hardware/environment debugging (Robotics/IoT) from chip memory/timing (Systems/OS) and remote connectivity (Cloud/DevOps)."
  },
  "options": [
    {
      "id": "A",
      "label": "Check whether the soil sensor is in the right place and whether the water valve can move freely.",
      "dimensionSignals": {
        "physical_and_spatial": 0.95,
        "problem_solving": 0.85,
        "attention_to_detail": 0.65
      },
      "careerAffinityHints": {
        "robotics-iot": 0.95,
        "systems-os-engineering": 0.35
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.3
      },
      "scoringRationale": "Physical environment, sensor calibration, and mechanical actuator checks strongly distinguish Robotics and IoT.",
      "branchTags": [
        "adapt_iot_physical"
      ]
    },
    {
      "id": "B",
      "label": "Explore whether the small unit that controls watering missed a timer or got stuck.",
      "dimensionSignals": {
        "technical_curiosity": 0.9,
        "logical_thinking": 0.85,
        "attention_to_detail": 0.8
      },
      "careerAffinityHints": {
        "systems-os-engineering": 0.95,
        "robotics-iot": 0.55
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.3
      },
      "scoringRationale": "Inspecting memory exhaustion, sleep states, and hardware timers points toward Systems/OS Engineering.",
      "branchTags": [
        "adapt_systems_chip_state"
      ]
    },
    {
      "id": "C",
      "label": "Check whether a lost connection stopped a remote screen from sending the watering instruction.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.9,
        "problem_solving": 0.8,
        "logical_thinking": 0.65
      },
      "careerAffinityHints": {
        "cloud-devops": 0.9,
        "robotics-iot": 0.5
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.3
      },
      "scoringRationale": "Tracing distributed cloud-to-device message delivery favors Cloud and DevOps.",
      "branchTags": [
        "adapt_cloud_connectivity"
      ]
    },
    {
      "id": "D",
      "label": "Consider whether an unsafe password could let someone send unwanted instructions to the device.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.95,
        "attention_to_detail": 0.75,
        "analytical_thinking": 0.7
      },
      "careerAffinityHints": {
        "cybersecurity": 0.95,
        "robotics-iot": 0.4
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "interest": 0.25
      },
      "scoringRationale": "Checking device authentication and unauthorized local interference points to Cybersecurity.",
      "branchTags": [
        "adapt_iot_security"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A06 ? adaptive; reasoning</summary>

```json
{
  "id": "Q_A06",
  "stage": "adaptive",
  "evidenceCategory": "reasoning",
  "secondaryEvidenceCategories": [
    "aspiration"
  ],
  "prompt": "A neighborhood club wants a shared online account for trip savings. Which approach would you feel most comfortable helping to shape?",
  "scenarioContext": "Compare rigid, trustless shared rules against flexible, human-managed software.",
  "targetDimensions": [
    "logical_thinking",
    "security_and_risk_mindset",
    "problem_solving",
    "design_thinking",
    "attention_to_detail"
  ],
  "targetCareers": [
    "blockchain-web3",
    "software-development",
    "cybersecurity",
    "ui-ux-product-design"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "blockchain-web3",
        "software-development"
      ],
      [
        "blockchain-web3",
        "ui-ux-product-design"
      ]
    ],
    "clarifiesDimensions": [
      "logical_thinking",
      "security_and_risk_mindset",
      "design_thinking"
    ],
    "clarifiesEvidenceCategories": [
      "reasoning",
      "aspiration"
    ],
    "clarificationFocus": "Distinguishes immutable decentralized rulebooks (Blockchain/Web3) from adaptable human-administered apps (Software Dev)."
  },
  "options": [
    {
      "id": "A",
      "label": "Keep a shared record that makes changes visible to the group, so no one person can quietly alter the balance.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.9,
        "logical_thinking": 0.9,
        "attention_to_detail": 0.8
      },
      "careerAffinityHints": {
        "blockchain-web3": 0.95,
        "software-development": 0.35
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "aspiration": 0.35
      },
      "scoringRationale": "Zero-admin-override immutable rules directly differentiate Blockchain/Web3 from standard software apps.",
      "branchTags": [
        "adapt_web3_immutable"
      ]
    },
    {
      "id": "B",
      "label": "Use a straightforward app with trusted organizers who can correct a mistake or help a member regain access.",
      "dimensionSignals": {
        "problem_solving": 0.85,
        "design_thinking": 0.75,
        "logical_thinking": 0.75
      },
      "careerAffinityHints": {
        "software-development": 0.95,
        "blockchain-web3": 0.2
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "aspiration": 0.35
      },
      "scoringRationale": "Pragmatic, human-recoverable workflows align cleanly with general Software Development.",
      "branchTags": [
        "adapt_standard_app"
      ]
    },
    {
      "id": "C",
      "label": "Look for ways someone might trick the group, access an account, or misuse the withdrawal process; encryption is a way to make private information unreadable to others.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.95,
        "analytical_thinking": 0.8,
        "attention_to_detail": 0.8
      },
      "careerAffinityHints": {
        "cybersecurity": 0.95,
        "blockchain-web3": 0.6
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "aspiration": 0.3
      },
      "scoringRationale": "Fraud and social-engineering threat modeling signals Cybersecurity.",
      "branchTags": [
        "adapt_fraud_audit"
      ]
    },
    {
      "id": "D",
      "label": "Make each confirmation screen and warning easy to understand before someone moves money.",
      "dimensionSignals": {
        "design_thinking": 0.95,
        "interactive_experience_focus": 0.8,
        "attention_to_detail": 0.7
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.95,
        "software-development": 0.5
      },
      "evidenceContributions": {
        "reasoning": 0.9,
        "aspiration": 0.3
      },
      "scoringRationale": "Error prevention through clear interface design favors UI/UX and Product Design.",
      "branchTags": [
        "adapt_safe_ux"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A07 ? adaptive; aspiration</summary>

```json
{
  "id": "Q_A07",
  "stage": "adaptive",
  "evidenceCategory": "aspiration",
  "secondaryEvidenceCategories": [
    "interest"
  ],
  "prompt": "Imagine working on digital trust and safety. Which kind of challenge would you be most interested in exploring?",
  "scenarioContext": "Separate decentralized verification protocols from active cyber defense and core system hardening.",
  "targetDimensions": [
    "security_and_risk_mindset",
    "logical_thinking",
    "analytical_thinking",
    "systems_and_infrastructure",
    "quantitative_and_pattern"
  ],
  "targetCareers": [
    "blockchain-web3",
    "cybersecurity",
    "systems-os-engineering",
    "data-science-analytics"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "blockchain-web3",
        "cybersecurity"
      ],
      [
        "cybersecurity",
        "systems-os-engineering"
      ]
    ],
    "clarifiesDimensions": [
      "security_and_risk_mindset",
      "logical_thinking",
      "systems_and_infrastructure"
    ],
    "clarifiesEvidenceCategories": [
      "aspiration",
      "interest"
    ],
    "clarificationFocus": "Resolves overlap between Blockchain/Web3 and Cybersecurity when a learner scores high on security_and_risk_mindset."
  },
  "options": [
    {
      "id": "A",
      "label": "Design a shared ledger (a record book several people can check) so people can verify information without relying on one organization alone.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.85,
        "logical_thinking": 0.9,
        "quantitative_and_pattern": 0.7
      },
      "careerAffinityHints": {
        "blockchain-web3": 0.95,
        "cybersecurity": 0.35
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "interest": 0.35
      },
      "scoringRationale": "Aspiring to build trustless decentralized protocols strongly selects Blockchain/Web3 over reactive defense.",
      "branchTags": [
        "adapt_aspire_web3"
      ]
    },
    {
      "id": "B",
      "label": "Find ways to protect people and organizations from scam messages that try to get them to reveal account details.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.95,
        "analytical_thinking": 0.85,
        "technical_curiosity": 0.75
      },
      "careerAffinityHints": {
        "cybersecurity": 0.95,
        "blockchain-web3": 0.3
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "interest": 0.35
      },
      "scoringRationale": "Active defense, threat hunting, and vulnerability testing clearly identify Cybersecurity.",
      "branchTags": [
        "adapt_aspire_cyber"
      ]
    },
    {
      "id": "C",
      "label": "Improve the underlying software so certain types of errors or crashes are less likely.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.9,
        "attention_to_detail": 0.85,
        "technical_curiosity": 0.85
      },
      "careerAffinityHints": {
        "systems-os-engineering": 0.95,
        "cybersecurity": 0.55
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "interest": 0.35
      },
      "scoringRationale": "Memory isolation and kernel hardening separate Systems/OS Engineering from general cyber defense.",
      "branchTags": [
        "adapt_aspire_hardening"
      ]
    },
    {
      "id": "D",
      "label": "Study large collections of account or payment records to notice patterns that could signal fraud.",
      "dimensionSignals": {
        "quantitative_and_pattern": 0.9,
        "analytical_thinking": 0.9,
        "attention_to_detail": 0.75
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.9,
        "ai-ml": 0.65,
        "cybersecurity": 0.55
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "interest": 0.3
      },
      "scoringRationale": "Statistical anomaly and fraud detection aligns with Data Science and applied ML.",
      "branchTags": [
        "adapt_aspire_fraud_data"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A08 ? adaptive; motivation</summary>

```json
{
  "id": "Q_A08",
  "stage": "adaptive",
  "evidenceCategory": "motivation",
  "secondaryEvidenceCategories": [
    "interest"
  ],
  "prompt": "You have a free afternoon for a small project chosen just for your own enjoyment. Which activity would you be most likely to spend time on?",
  "scenarioContext": "Helps clarify what intrinsically energizes you when nobody is grading you.",
  "targetDimensions": [
    "creative_expression",
    "analytical_thinking",
    "systems_and_infrastructure",
    "physical_and_spatial"
  ],
  "targetCareers": [
    "mobile-game-development",
    "ui-ux-product-design",
    "data-science-analytics",
    "ai-ml",
    "cloud-devops",
    "systems-os-engineering",
    "robotics-iot"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "ui-ux-product-design",
        "data-science-analytics"
      ],
      [
        "cloud-devops",
        "robotics-iot"
      ]
    ],
    "clarifiesDimensions": [
      "creative_expression",
      "analytical_thinking",
      "systems_and_infrastructure",
      "physical_and_spatial"
    ],
    "clarifiesEvidenceCategories": [
      "motivation",
      "interest"
    ],
    "clarificationFocus": "Broad motivational separator across creative/interactive, analytical/data, operational/automated, and physical/hardware domains."
  },
  "options": [
    {
      "id": "A",
      "label": "Sketch a playful mobile game or redraw a confusing screen so it is easier to follow.",
      "dimensionSignals": {
        "creative_expression": 0.95,
        "interactive_experience_focus": 0.9,
        "design_thinking": 0.8
      },
      "careerAffinityHints": {
        "mobile-game-development": 0.9,
        "ui-ux-product-design": 0.9
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "interest": 0.4
      },
      "scoringRationale": "Self-directed visual and playable creation signals strong creative/interactive motivation.",
      "branchTags": [
        "adapt_motiv_creative"
      ]
    },
    {
      "id": "B",
      "label": "Explore a public collection of music, travel, or sports information and look for an interesting pattern.",
      "dimensionSignals": {
        "analytical_thinking": 0.9,
        "quantitative_and_pattern": 0.9,
        "technical_curiosity": 0.7
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.95,
        "ai-ml": 0.7
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "interest": 0.4
      },
      "scoringRationale": "Curiosity-driven dataset exploration cleanly indicates Data Science and AI/ML.",
      "branchTags": [
        "adapt_motiv_data"
      ]
    },
    {
      "id": "C",
      "label": "Set up automation (a routine that repeats steps for you) to organize files or keep a home computer tidy.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.95,
        "logical_thinking": 0.75,
        "problem_solving": 0.75
      },
      "careerAffinityHints": {
        "cloud-devops": 0.9,
        "systems-os-engineering": 0.85
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "interest": 0.4
      },
      "scoringRationale": "Personal automation and system tuning align with Cloud/DevOps and Systems Engineering.",
      "branchTags": [
        "adapt_motiv_systems"
      ]
    },
    {
      "id": "D",
      "label": "Try a small sensor or motor kit and see how it responds to light, sound, or movement.",
      "dimensionSignals": {
        "physical_and_spatial": 0.95,
        "technical_curiosity": 0.85,
        "creative_expression": 0.55
      },
      "careerAffinityHints": {
        "robotics-iot": 0.95,
        "mobile-game-development": 0.35
      },
      "evidenceContributions": {
        "motivation": 0.9,
        "interest": 0.4
      },
      "scoringRationale": "Hands-on physical electronics experimentation clearly signals Robotics and IoT.",
      "branchTags": [
        "adapt_motiv_hardware"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A09 ? adaptive; interest</summary>

```json
{
  "id": "Q_A09",
  "stage": "adaptive",
  "evidenceCategory": "interest",
  "secondaryEvidenceCategories": [
    "reasoning"
  ],
  "prompt": "People use numbers in different kinds of technology work. Which activity sounds most interesting to you, including the option to focus less on numbers?",
  "scenarioContext": "Helps separate quantitative AI/Data/Web3 niches from qualitative product and software work.",
  "targetDimensions": [
    "quantitative_and_pattern",
    "analytical_thinking",
    "logical_thinking",
    "design_thinking",
    "creative_expression"
  ],
  "targetCareers": [
    "data-science-analytics",
    "ai-ml",
    "blockchain-web3",
    "ui-ux-product-design",
    "software-development"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "data-science-analytics",
        "ai-ml"
      ],
      [
        "ai-ml",
        "blockchain-web3"
      ]
    ],
    "clarifiesDimensions": [
      "quantitative_and_pattern",
      "analytical_thinking",
      "design_thinking"
    ],
    "clarifiesEvidenceCategories": [
      "interest",
      "reasoning"
    ],
    "clarificationFocus": "Clarifies quantitative_and_pattern preference across statistical storytelling, neural/pattern tuning, and game-theory incentives."
  },
  "options": [
    {
      "id": "A",
      "label": "Use SQL (a language for finding information) to look up entries in a database (an organized collection), then compare the results in charts.",
      "dimensionSignals": {
        "quantitative_and_pattern": 0.9,
        "analytical_thinking": 0.9,
        "attention_to_detail": 0.7
      },
      "careerAffinityHints": {
        "data-science-analytics": 0.95,
        "ai-ml": 0.45
      },
      "evidenceContributions": {
        "interest": 0.85,
        "reasoning": 0.4
      },
      "scoringRationale": "Descriptive and comparative statistics for real-world decisions points to Data Science and Analytics.",
      "branchTags": [
        "adapt_quant_stats"
      ]
    },
    {
      "id": "B",
      "label": "Explore machine learning (software that learns patterns from examples) through handwriting recognition or predictions.",
      "dimensionSignals": {
        "quantitative_and_pattern": 0.9,
        "technical_curiosity": 0.85,
        "analytical_thinking": 0.75
      },
      "careerAffinityHints": {
        "ai-ml": 0.95,
        "data-science-analytics": 0.55
      },
      "evidenceContributions": {
        "interest": 0.85,
        "reasoning": 0.4
      },
      "scoringRationale": "Iterative parameter learning and pattern optimization strongly distinguish AI/ML.",
      "branchTags": [
        "adapt_quant_ml"
      ]
    },
    {
      "id": "C",
      "label": "Think about how shared online communities can make rules that encourage fair participation.",
      "dimensionSignals": {
        "quantitative_and_pattern": 0.8,
        "security_and_risk_mindset": 0.85,
        "logical_thinking": 0.85
      },
      "careerAffinityHints": {
        "blockchain-web3": 0.95,
        "cybersecurity": 0.45
      },
      "evidenceContributions": {
        "interest": 0.85,
        "reasoning": 0.4
      },
      "scoringRationale": "Mechanism design and incentive math distinguish Blockchain/Web3 from standard ML or BI.",
      "branchTags": [
        "adapt_quant_incentives"
      ]
    },
    {
      "id": "D",
      "label": "Focus on conversations, clear design, or useful everyday features rather than number-heavy work.",
      "dimensionSignals": {
        "design_thinking": 0.85,
        "creative_expression": 0.75,
        "interactive_experience_focus": 0.75
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.9,
        "software-development": 0.7,
        "mobile-game-development": 0.65
      },
      "evidenceContributions": {
        "interest": 0.85,
        "reasoning": 0.3
      },
      "scoringRationale": "Clarifies preference away from math-heavy roles toward UI/UX, consumer apps, and product building.",
      "branchTags": [
        "adapt_non_quant_pref"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A10 ? adaptive; aspiration</summary>

```json
{
  "id": "Q_A10",
  "stage": "adaptive",
  "evidenceCategory": "aspiration",
  "secondaryEvidenceCategories": [
    "motivation"
  ],
  "prompt": "At a community exhibit, visitors stop to try a project you helped create. What would you most like them to experience?",
  "scenarioContext": "Visualize the tangible outcome you feel proudest showing to friends and family.",
  "targetDimensions": [
    "physical_and_spatial",
    "interactive_experience_focus",
    "security_and_risk_mindset",
    "systems_and_infrastructure"
  ],
  "targetCareers": [
    "robotics-iot",
    "mobile-game-development",
    "ui-ux-product-design",
    "cybersecurity",
    "blockchain-web3",
    "systems-os-engineering",
    "cloud-devops"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "robotics-iot",
        "mobile-game-development"
      ],
      [
        "systems-os-engineering",
        "cybersecurity"
      ]
    ],
    "clarifiesDimensions": [
      "physical_and_spatial",
      "interactive_experience_focus",
      "security_and_risk_mindset",
      "systems_and_infrastructure"
    ],
    "clarifiesEvidenceCategories": [
      "aspiration",
      "motivation"
    ],
    "clarificationFocus": "Clarifies physical-world hardware vs. screen playability vs. trust verification vs. invisible infrastructure aspirations."
  },
  "options": [
    {
      "id": "A",
      "label": "A small robot or connected sensor that responds to movement in the room.",
      "dimensionSignals": {
        "physical_and_spatial": 0.95,
        "technical_curiosity": 0.8,
        "creative_expression": 0.6
      },
      "careerAffinityHints": {
        "robotics-iot": 0.95,
        "mobile-game-development": 0.35
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "motivation": 0.3
      },
      "scoringRationale": "Tangible robotic interaction in physical space cleanly signals Robotics and IoT.",
      "branchTags": [
        "adapt_exhibit_robot"
      ]
    },
    {
      "id": "B",
      "label": "A game or app with controls that feel smooth and welcoming to different people.",
      "dimensionSignals": {
        "interactive_experience_focus": 0.95,
        "design_thinking": 0.85,
        "creative_expression": 0.85
      },
      "careerAffinityHints": {
        "mobile-game-development": 0.9,
        "ui-ux-product-design": 0.9
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "motivation": 0.3
      },
      "scoringRationale": "Immediate screen interactivity and universal usability favor Mobile/Game Dev and UI/UX.",
      "branchTags": [
        "adapt_exhibit_interactive"
      ]
    },
    {
      "id": "C",
      "label": "A simple challenge that shows how a security check can spot a suspicious or altered record.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.95,
        "attention_to_detail": 0.75,
        "logical_thinking": 0.7
      },
      "careerAffinityHints": {
        "cybersecurity": 0.9,
        "blockchain-web3": 0.85
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "motivation": 0.3
      },
      "scoringRationale": "Interactive trust and verification showcases map to Cybersecurity and Blockchain/Web3.",
      "branchTags": [
        "adapt_exhibit_trust"
      ]
    },
    {
      "id": "D",
      "label": "A live display that shows how cloud infrastructure (online computers and services that run apps) helps important services stay responsive.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.95,
        "technical_curiosity": 0.85,
        "analytical_thinking": 0.65
      },
      "careerAffinityHints": {
        "cloud-devops": 0.9,
        "systems-os-engineering": 0.9
      },
      "evidenceContributions": {
        "aspiration": 0.95,
        "motivation": 0.3
      },
      "scoringRationale": "Fascination with live infrastructure performance favors Cloud/DevOps and Systems/OS Engineering.",
      "branchTags": [
        "adapt_exhibit_infra"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A11 ? adaptive; reasoning</summary>

```json
{
  "id": "Q_A11",
  "stage": "adaptive",
  "evidenceCategory": "reasoning",
  "secondaryEvidenceCategories": [
    "existing_knowledge"
  ],
  "prompt": "A friend is preparing to launch a food-delivery app and asks you to review it. What would you be most likely to notice first?",
  "scenarioContext": "All four catches prevent real problems—notice which type jumps out at you immediately.",
  "targetDimensions": [
    "attention_to_detail",
    "design_thinking",
    "systems_and_infrastructure",
    "logical_thinking"
  ],
  "targetCareers": [
    "cybersecurity",
    "blockchain-web3",
    "ui-ux-product-design",
    "cloud-devops",
    "software-development"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "software-development",
        "ui-ux-product-design"
      ],
      [
        "cybersecurity",
        "cloud-devops"
      ]
    ],
    "clarifiesDimensions": [
      "attention_to_detail",
      "design_thinking",
      "systems_and_infrastructure",
      "logical_thinking"
    ],
    "clarifiesEvidenceCategories": [
      "reasoning"
    ],
    "clarificationFocus": "Pinpoints whether attention_to_detail skews toward abuse/edge cases, user clarity, operational failover, or step ordering."
  },
  "options": [
    {
      "id": "A",
      "label": "What happens if someone taps “Pay” twice, enters an unusual amount, or leaves out a delivery detail? This kind of investigation is often called debugging.",
      "dimensionSignals": {
        "attention_to_detail": 0.95,
        "security_and_risk_mindset": 0.8,
        "logical_thinking": 0.75
      },
      "careerAffinityHints": {
        "cybersecurity": 0.85,
        "blockchain-web3": 0.75,
        "software-development": 0.65
      },
      "evidenceContributions": {
        "reasoning": 0.95
      },
      "scoringRationale": "Input abuse and boundary-value skepticism point to Cybersecurity, smart-rule verification, and rigorous QA.",
      "branchTags": [
        "adapt_catch_abuse"
      ]
    },
    {
      "id": "B",
      "label": "Whether important allergy information is easy to find on the checkout screen.",
      "dimensionSignals": {
        "design_thinking": 0.95,
        "attention_to_detail": 0.75,
        "interactive_experience_focus": 0.75
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.95,
        "mobile-game-development": 0.45
      },
      "evidenceContributions": {
        "reasoning": 0.95
      },
      "scoringRationale": "Spotting real-user cognitive friction under hurry directly signals UI/UX Product Design.",
      "branchTags": [
        "adapt_catch_ux"
      ]
    },
    {
      "id": "C",
      "label": "What the service will do if the restaurant's connection drops during a busy period.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.95,
        "problem_solving": 0.8,
        "security_and_risk_mindset": 0.55
      },
      "careerAffinityHints": {
        "cloud-devops": 0.95,
        "systems-os-engineering": 0.6
      },
      "evidenceContributions": {
        "reasoning": 0.95
      },
      "scoringRationale": "Resilience under network failure and peak traffic directly signals Cloud and DevOps.",
      "branchTags": [
        "adapt_catch_resilience"
      ]
    },
    {
      "id": "D",
      "label": "Whether the steps make sense—for example, confirming that food is available before charging the customer.",
      "dimensionSignals": {
        "logical_thinking": 0.95,
        "problem_solving": 0.8,
        "attention_to_detail": 0.75
      },
      "careerAffinityHints": {
        "software-development": 0.9,
        "blockchain-web3": 0.55
      },
      "evidenceContributions": {
        "reasoning": 0.95
      },
      "scoringRationale": "Process sequence logic and state ordering align strongly with Software Development.",
      "branchTags": [
        "adapt_catch_sequence"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A12 ? adaptive; motivation</summary>

```json
{
  "id": "Q_A12",
  "stage": "adaptive",
  "evidenceCategory": "motivation",
  "secondaryEvidenceCategories": [
    "aspiration"
  ],
  "prompt": "Imagine looking back after two years of learning and projects. Which kind of progress would feel most rewarding?",
  "scenarioContext": "Helps clarify long-term intrinsic motivation when multiple career scores are close.",
  "targetDimensions": [
    "technical_curiosity",
    "interactive_experience_focus",
    "quantitative_and_pattern",
    "security_and_risk_mindset"
  ],
  "targetCareers": [
    "systems-os-engineering",
    "software-development",
    "mobile-game-development",
    "ai-ml",
    "data-science-analytics",
    "cybersecurity",
    "cloud-devops"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "systems-os-engineering",
        "software-development"
      ],
      [
        "ai-ml",
        "cybersecurity"
      ]
    ],
    "clarifiesDimensions": [
      "technical_curiosity",
      "interactive_experience_focus",
      "quantitative_and_pattern",
      "security_and_risk_mindset"
    ],
    "clarifiesEvidenceCategories": [
      "motivation",
      "aspiration"
    ],
    "clarificationFocus": "Clarifies deep technical mastery vs. user adoption vs. analytical discovery vs. reliability/defense motivation."
  },
  "options": [
    {
      "id": "A",
      "label": "Understanding how a feature connects from a screen down to the computer parts that help it run.",
      "dimensionSignals": {
        "technical_curiosity": 0.95,
        "systems_and_infrastructure": 0.85,
        "logical_thinking": 0.75
      },
      "careerAffinityHints": {
        "systems-os-engineering": 0.95,
        "robotics-iot": 0.6
      },
      "evidenceContributions": {
        "motivation": 0.95,
        "aspiration": 0.35
      },
      "scoringRationale": "Full-stack hardware-to-software mental clarity motivates Systems/OS and embedded learners.",
      "branchTags": [
        "adapt_milestone_deep"
      ]
    },
    {
      "id": "B",
      "label": "Seeing many people use an app or game you helped bring to life.",
      "dimensionSignals": {
        "interactive_experience_focus": 0.95,
        "creative_expression": 0.8,
        "design_thinking": 0.75
      },
      "careerAffinityHints": {
        "mobile-game-development": 0.9,
        "software-development": 0.85,
        "ui-ux-product-design": 0.7
      },
      "evidenceContributions": {
        "motivation": 0.95,
        "aspiration": 0.35
      },
      "scoringRationale": "Visible product adoption and user engagement motivate Mobile/Game and Software builders.",
      "branchTags": [
        "adapt_milestone_users"
      ]
    },
    {
      "id": "C",
      "label": "Finding a useful pattern or creating a machine-learning model (software that learns patterns from examples) to help people make sense of information.",
      "dimensionSignals": {
        "quantitative_and_pattern": 0.9,
        "analytical_thinking": 0.9,
        "technical_curiosity": 0.7
      },
      "careerAffinityHints": {
        "ai-ml": 0.9,
        "data-science-analytics": 0.9
      },
      "evidenceContributions": {
        "motivation": 0.95,
        "aspiration": 0.35
      },
      "scoringRationale": "Insight discovery and predictive impact motivate AI/ML and Data Science learners.",
      "branchTags": [
        "adapt_milestone_insight"
      ]
    },
    {
      "id": "D",
      "label": "Helping keep an important service dependable and protected during a busy or difficult moment.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.85,
        "systems_and_infrastructure": 0.85,
        "problem_solving": 0.8
      },
      "careerAffinityHints": {
        "cybersecurity": 0.85,
        "cloud-devops": 0.85
      },
      "evidenceContributions": {
        "motivation": 0.95,
        "aspiration": 0.35
      },
      "scoringRationale": "Calm operational defense under pressure aligns with Cybersecurity and Cloud/DevOps.",
      "branchTags": [
        "adapt_milestone_defense"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A13 ? adaptive; existing_knowledge</summary>

```json
{
  "id": "Q_A13",
  "stage": "adaptive",
  "evidenceCategory": "existing_knowledge",
  "prompt": "Optional familiarity check: Before today, had you come across any of these ideas? “All new to me” is just as useful an answer.",
  "scenarioContext": "Used strictly to calibrate beginner-friendly starting notes, never to lower career suitability.",
  "targetDimensions": [
    "systems_and_infrastructure",
    "security_and_risk_mindset",
    "physical_and_spatial",
    "technical_curiosity"
  ],
  "targetCareers": [
    "cloud-devops",
    "systems-os-engineering",
    "cybersecurity",
    "blockchain-web3",
    "robotics-iot"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "cloud-devops",
        "cybersecurity"
      ],
      [
        "robotics-iot",
        "systems-os-engineering"
      ]
    ],
    "clarifiesDimensions": [
      "systems_and_infrastructure",
      "security_and_risk_mindset",
      "physical_and_spatial"
    ],
    "clarifiesEvidenceCategories": [
      "existing_knowledge"
    ],
    "clarificationFocus": "Collects missing existing_knowledge context for infrastructure, security, and hardware domains without penalizing novices."
  },
  "options": [
    {
      "id": "A",
      "label": "Hearing that large websites use backup computers, or that a computer can slow down when it is handling many tasks.",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.55,
        "technical_curiosity": 0.45
      },
      "careerAffinityHints": {
        "cloud-devops": 0.5,
        "systems-os-engineering": 0.5
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Documents baseline infrastructure mental model familiarity for readiness notes.",
      "branchTags": [
        "adapt_know_infra"
      ]
    },
    {
      "id": "B",
      "label": "Hearing that a way of scrambling information can keep messages private, or that a shared record can show when a change was made.",
      "dimensionSignals": {
        "security_and_risk_mindset": 0.55,
        "attention_to_detail": 0.4
      },
      "careerAffinityHints": {
        "cybersecurity": 0.5,
        "blockchain-web3": 0.5
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Documents baseline trust/encryption familiarity for readiness notes.",
      "branchTags": [
        "adapt_know_trust"
      ]
    },
    {
      "id": "C",
      "label": "Seeing how a sensor can turn a change in temperature or movement into a signal for a device.",
      "dimensionSignals": {
        "physical_and_spatial": 0.55,
        "technical_curiosity": 0.45
      },
      "careerAffinityHints": {
        "robotics-iot": 0.55
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Documents baseline physical sensor familiarity for readiness notes.",
      "branchTags": [
        "adapt_know_sensors"
      ]
    },
    {
      "id": "D",
      "label": "These ideas are new to me, and I would like to explore them from the beginning.",
      "dimensionSignals": {
        "technical_curiosity": 0.4
      },
      "careerAffinityHints": {},
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Non-penalizing fresh-beginner option confirming starting readiness baseline.",
      "branchTags": [
        "adapt_know_none_infra"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A14 ? adaptive; existing_knowledge</summary>

```json
{
  "id": "Q_A14",
  "stage": "adaptive",
  "evidenceCategory": "existing_knowledge",
  "prompt": "Another optional familiarity check: Have you noticed or tried any of these everyday digital experiences? It is also fine if they are all new.",
  "scenarioContext": "All options—including starting completely fresh—keep every career direction wide open.",
  "targetDimensions": [
    "analytical_thinking",
    "design_thinking",
    "logical_thinking",
    "technical_curiosity"
  ],
  "targetCareers": [
    "ai-ml",
    "data-science-analytics",
    "ui-ux-product-design",
    "mobile-game-development",
    "software-development"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "ai-ml",
        "ui-ux-product-design"
      ],
      [
        "software-development",
        "data-science-analytics"
      ]
    ],
    "clarifiesDimensions": [
      "analytical_thinking",
      "design_thinking",
      "logical_thinking"
    ],
    "clarifiesEvidenceCategories": [
      "existing_knowledge"
    ],
    "clarificationFocus": "Collects missing existing_knowledge context for AI/data, product design, and general software without penalizing zero-code learners."
  },
  "options": [
    {
      "id": "A",
      "label": "Noticing that a chart can make a pattern easier to see, or that a tool that creates text or images can respond differently to different examples.",
      "dimensionSignals": {
        "analytical_thinking": 0.5,
        "quantitative_and_pattern": 0.45
      },
      "careerAffinityHints": {
        "ai-ml": 0.5,
        "data-science-analytics": 0.5
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Documents casual AI/chart literacy as starting readiness context.",
      "branchTags": [
        "adapt_know_ai_data"
      ]
    },
    {
      "id": "B",
      "label": "Noticing how spacing, color, or button placement can make an app feel easier or harder to use.",
      "dimensionSignals": {
        "design_thinking": 0.55,
        "interactive_experience_focus": 0.45
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.5,
        "mobile-game-development": 0.45
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Documents casual interface and game-feel awareness as starting readiness context.",
      "branchTags": [
        "adapt_know_design"
      ]
    },
    {
      "id": "C",
      "label": "Trying a simple way to break a task into smaller steps that can be reused or changed.",
      "dimensionSignals": {
        "logical_thinking": 0.55,
        "problem_solving": 0.45
      },
      "careerAffinityHints": {
        "software-development": 0.55
      },
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Documents basic modular step-by-step awareness as starting readiness context.",
      "branchTags": [
        "adapt_know_modular"
      ]
    },
    {
      "id": "D",
      "label": "None of these yet; I am exploring with fresh eyes.",
      "dimensionSignals": {
        "technical_curiosity": 0.4
      },
      "careerAffinityHints": {},
      "evidenceContributions": {
        "existing_knowledge": 0.9
      },
      "scoringRationale": "Non-penalizing fresh-beginner option ensuring equal opportunity across all tracks.",
      "branchTags": [
        "adapt_know_none_product"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A15 ? adaptive; aspiration</summary>

```json
{
  "id": "Q_A15",
  "stage": "adaptive",
  "evidenceCategory": "aspiration",
  "secondaryEvidenceCategories": [
    "interest"
  ],
  "prompt": "You can spend a month learning alongside one technology team. Which team's day-to-day work would you most like to observe?",
  "scenarioContext": "Picture the atmosphere, teammates, and tools around you each morning.",
  "targetDimensions": [
    "interactive_experience_focus",
    "systems_and_infrastructure",
    "physical_and_spatial",
    "analytical_thinking"
  ],
  "targetCareers": [
    "software-development",
    "ui-ux-product-design",
    "cloud-devops",
    "systems-os-engineering",
    "robotics-iot",
    "ai-ml",
    "data-science-analytics"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "software-development",
        "cloud-devops"
      ],
      [
        "robotics-iot",
        "ai-ml"
      ]
    ],
    "clarifiesDimensions": [
      "interactive_experience_focus",
      "systems_and_infrastructure",
      "physical_and_spatial",
      "analytical_thinking"
    ],
    "clarifiesEvidenceCategories": [
      "aspiration",
      "interest"
    ],
    "clarificationFocus": "Clarifies preferred day-to-day work environment across product shipping, live ops, hardware lab, and investigation lab."
  },
  "options": [
    {
      "id": "A",
      "label": "A product team deciding what app features would help people and improving them with user feedback.",
      "dimensionSignals": {
        "interactive_experience_focus": 0.9,
        "design_thinking": 0.8,
        "problem_solving": 0.75
      },
      "careerAffinityHints": {
        "software-development": 0.9,
        "ui-ux-product-design": 0.8
      },
      "evidenceContributions": {
        "aspiration": 0.9,
        "interest": 0.4
      },
      "scoringRationale": "Rapid user-facing feature shipping points toward Software Development and UI/UX.",
      "branchTags": [
        "adapt_env_product"
      ]
    },
    {
      "id": "B",
      "label": "A cloud operations team (the people who help online services run reliably) using automation (repeatable steps for routine checks).",
      "dimensionSignals": {
        "systems_and_infrastructure": 0.95,
        "technical_curiosity": 0.8,
        "attention_to_detail": 0.75
      },
      "careerAffinityHints": {
        "cloud-devops": 0.95,
        "systems-os-engineering": 0.85
      },
      "evidenceContributions": {
        "aspiration": 0.9,
        "interest": 0.4
      },
      "scoringRationale": "Operational command dashboards and core tuning separate Cloud/DevOps and Systems from app shipping.",
      "branchTags": [
        "adapt_env_ops"
      ]
    },
    {
      "id": "C",
      "label": "A hands-on group building and testing devices that use sensors to respond to the physical world.",
      "dimensionSignals": {
        "physical_and_spatial": 0.95,
        "technical_curiosity": 0.85,
        "problem_solving": 0.75
      },
      "careerAffinityHints": {
        "robotics-iot": 0.95,
        "systems-os-engineering": 0.45
      },
      "evidenceContributions": {
        "aspiration": 0.9,
        "interest": 0.4
      },
      "scoringRationale": "Tangible workbench prototyping strongly differentiates Robotics and IoT.",
      "branchTags": [
        "adapt_env_hardware"
      ]
    },
    {
      "id": "D",
      "label": "A research team exploring information collected from real situations and discussing what its patterns can—and cannot—show.",
      "dimensionSignals": {
        "analytical_thinking": 0.95,
        "quantitative_and_pattern": 0.9,
        "technical_curiosity": 0.75
      },
      "careerAffinityHints": {
        "ai-ml": 0.9,
        "data-science-analytics": 0.9
      },
      "evidenceContributions": {
        "aspiration": 0.9,
        "interest": 0.4
      },
      "scoringRationale": "Empirical experimentation and evidence debate favor AI/ML and Data Science.",
      "branchTags": [
        "adapt_env_research"
      ]
    }
  ]
}
```

</details>

<details>
<summary>Q_A16 ? adaptive; motivation</summary>

```json
{
  "id": "Q_A16",
  "stage": "adaptive",
  "evidenceCategory": "motivation",
  "secondaryEvidenceCategories": [
    "reasoning"
  ],
  "prompt": "A team project hits an unexpected problem shortly before a showcase. Which contribution would you most enjoy making?",
  "scenarioContext": "Final clarification of problem-solving energy under realistic teamwork pressure.",
  "targetDimensions": [
    "problem_solving",
    "attention_to_detail",
    "creative_expression",
    "physical_and_spatial",
    "logical_thinking"
  ],
  "targetCareers": [
    "cybersecurity",
    "systems-os-engineering",
    "ui-ux-product-design",
    "mobile-game-development",
    "robotics-iot",
    "cloud-devops",
    "blockchain-web3",
    "software-development"
  ],
  "adaptiveMetadata": {
    "distinguishesCareerPairs": [
      [
        "cybersecurity",
        "ui-ux-product-design"
      ],
      [
        "robotics-iot",
        "blockchain-web3"
      ]
    ],
    "clarifiesDimensions": [
      "problem_solving",
      "attention_to_detail",
      "creative_expression",
      "physical_and_spatial",
      "logical_thinking"
    ],
    "clarifiesEvidenceCategories": [
      "motivation",
      "reasoning"
    ],
    "clarificationFocus": "Resolves problem_solving style: forensic trace vs. experience rework vs. physical/ops improvisation vs. clean rule rewrite."
  },
  "options": [
    {
      "id": "A",
      "label": "Carefully trace what happened to find the small issue or missed detail; this kind of problem-finding is often called debugging.",
      "dimensionSignals": {
        "attention_to_detail": 0.95,
        "security_and_risk_mindset": 0.85,
        "analytical_thinking": 0.8
      },
      "careerAffinityHints": {
        "cybersecurity": 0.9,
        "systems-os-engineering": 0.85
      },
      "evidenceContributions": {
        "motivation": 0.85,
        "reasoning": 0.45
      },
      "scoringRationale": "Forensic deep-dive troubleshooting aligns with Cybersecurity and Systems/OS Engineering.",
      "branchTags": [
        "adapt_fix_forensic"
      ]
    },
    {
      "id": "B",
      "label": "Simplify the screen or presentation so visitors can still understand and enjoy the project.",
      "dimensionSignals": {
        "creative_expression": 0.9,
        "design_thinking": 0.9,
        "interactive_experience_focus": 0.8
      },
      "careerAffinityHints": {
        "ui-ux-product-design": 0.9,
        "mobile-game-development": 0.85
      },
      "evidenceContributions": {
        "motivation": 0.85,
        "reasoning": 0.45
      },
      "scoringRationale": "Experience-first adaptation under pressure fits UI/UX and Mobile/Game Development.",
      "branchTags": [
        "adapt_fix_experience"
      ]
    },
    {
      "id": "C",
      "label": "Try practical equipment connections or a backup setup so the demonstration can continue.",
      "dimensionSignals": {
        "physical_and_spatial": 0.85,
        "systems_and_infrastructure": 0.85,
        "problem_solving": 0.9
      },
      "careerAffinityHints": {
        "robotics-iot": 0.9,
        "cloud-devops": 0.8
      },
      "evidenceContributions": {
        "motivation": 0.85,
        "reasoning": 0.45
      },
      "scoringRationale": "Resilient physical and operational fallback planning maps to Robotics/IoT and Cloud/DevOps.",
      "branchTags": [
        "adapt_fix_resilient"
      ]
    },
    {
      "id": "D",
      "label": "Review the steps and revise a confusing rule so the same problem is less likely next time.",
      "dimensionSignals": {
        "logical_thinking": 0.95,
        "problem_solving": 0.85,
        "attention_to_detail": 0.75
      },
      "careerAffinityHints": {
        "blockchain-web3": 0.85,
        "software-development": 0.85
      },
      "evidenceContributions": {
        "motivation": 0.85,
        "reasoning": 0.45
      },
      "scoringRationale": "Clean structural rule refactoring aligns with Blockchain rule design and Software Development.",
      "branchTags": [
        "adapt_fix_rules"
      ]
    }
  ]
}
```

</details>

### Question mapping note

`targetDimensions` is not an exhaustive list of every dimension an option can signal. A source-data check found option-level `dimensionSignals` outside the question's `targetDimensions` for all 30 questions. The answer scorer processes the actual option-level signal maps; adaptive selection reads the adaptive metadata (with its documented fallbacks). Consumers should not treat `targetDimensions` as a whitelist or use it to reconstruct scoring.

## 8. Exact 20-question flow

1. `createAssessmentEngine()` loads the configured question and career data and constructs the scorer, selector, report generator, and session store.
2. `startAssessment()` creates a fresh session and returns the first common question (`Q_C01`).
3. Fourteen common questions are served in configured order; answers do not branch or skip common questions.
4. On accepting the 14th common answer, the engine analyzes common evidence and asks the adaptive selector for a six-question batch from the 16 alternatives.
5. Six distinct selected adaptive questions are served in selector order.
6. After 20 accepted answers, the session is `ready_to_complete`; no next question is returned.
7. `completeAssessment()` scores the actual stored answers, generates and stores the report, and marks the session completed.
8. `getReport()` retrieves the stored report for a completed session.

Starting a new session creates a new session ID and fresh answer state. The default `InMemorySessionStore` does not persist data across process restarts. Completed sessions are retained in that process until removed by the store lifecycle; a frontend should use the new session ID rather than reuse an earlier one.

## 9. Integration architecture and TypeScript contract

The public factory and contracts are in [`src/index.ts`](../../src/index.ts) and [`src/types/contract.ts`](../../src/types/contract.ts). The lifecycle is implemented by `DevTrackAssessmentEngine` in [`src/engine/assessmentEngine.ts`](../../src/engine/assessmentEngine.ts). Its public operations are:

| Method | Input purpose | Result purpose |
|---|---|---|
| `startAssessment(request?)` | Optional learner reference | Fresh session ID, status, timestamp, total question count, sanitized first question. |
| `getNextQuestion({ sessionId })` | Active session | Current pending question, status, and progress. |
| `submitAnswer({ sessionId, questionId, selectedOptionId })` | One answer using the current question and option ID | Acceptance status, progress, and next question. |
| `getProgress({ sessionId })` | Active session | Common/adaptive/total counts, percent, and evidence counts. |
| `completeAssessment({ sessionId })` | A session with exactly 20 accepted answers | Completed status and generated report. |
| `getReport({ sessionId })` | Completed session | Stored report. |

All methods return `Promise<EngineResult<T>>`:

```ts
{ ok: true, data: T }
{ ok: false, error: { code: EngineErrorCode, message: string, details?: Record<string, unknown> } }
```

A consumer must check `ok` before reading `data`. A public question is sanitized; internal scoring maps and rationales are not part of `PublicQuestionPayload`. Errors include missing sessions, invalid session state, invalid question/option, duplicate answers, incomplete completion, invalid configuration, and the reserved legacy `STAGE_NOT_IMPLEMENTED` code.

| Error code | Typical trigger |
|---|---|
| `SESSION_NOT_FOUND` | Unknown, deleted, or no-longer-persisted session ID. |
| `INVALID_SESSION_STATE` | The session is not accepting an answer, a store version conflicts, or persistence fails. |
| `INVALID_QUESTION_ID` | Submitted question is not the active assigned question. |
| `INVALID_OPTION_ID` | Option ID is not one of `A`, `B`, `C`, or `D`. |
| `DUPLICATE_ANSWER` | The question was already answered in that session. |
| `ASSESSMENT_INCOMPLETE` | Completion or report retrieval is requested before all 20 answers/completion. |
| `CONFIG_INVALID` | Required question/configuration invariant is missing or invalid. |
| `STAGE_NOT_IMPLEMENTED` | Reserved legacy error code; not part of the current normal flow. |

The session store uses version checks and the engine serializes operations per session. This protects concurrent operations within this in-memory engine instance; it is not distributed locking or durable multi-process storage. `getAdaptiveSelectionExplanations()` and `engine.deps` are implementation/diagnostic access, not part of the stable public consumer interface. The local dashboard and trace runner currently use internal dependencies for detailed calculations.

`completeAssessment()` requires the session to have all 14 common and six adaptive answers. Repeating completion for a completed session returns the stored report rather than recomputing it; `getReport()` is for completed sessions. The default store keeps session state only in process memory.

```ts
import { createAssessmentEngine } from './src/index.ts';

const engine = createAssessmentEngine();
const started = await engine.startAssessment();
if (!started.ok) throw new Error(started.error.message);

let current = started.data.firstQuestion;
// Render current.prompt and current.options from the returned payload.
const submitted = await engine.submitAnswer({
  sessionId: started.data.sessionId,
  questionId: current.questionId,
  selectedOptionId: current.options[0].id,
});
if (!submitted.ok) throw new Error(submitted.error.message);

// Continue with the engine-provided nextQuestion until 20 accepted answers.
// Then call completeAssessment({ sessionId }); retrieve later with getReport().
```

This abbreviated example shows contract shape, not a safe production loop or a claim that the engine is browser-compatible. Exact DTO definitions and failure semantics are in [`docs/v1/INTEGRATION_CONTRACT.md`](./INTEGRATION_CONTRACT.md).

## 10. Algorithms and calculations

All values described here are deterministic for the same configuration and accepted answers. No model training, randomized sampling, clustering, RIASEC calculation, or LLM scoring is present.

### 10.1 Common-question order and evidence analysis

`DeterministicDecisionTree.getNextCommonQuestion()` in [`src/engine/decisionTree.ts`](../../src/engine/decisionTree.ts) sorts common questions by `orderIndex`, then ID, and returns the first unanswered/unasked question. The current assessment flow does not use conditional rules to skip or branch the common questions.

After common answers, `analyzeCommonEvidence()` derives:

- Counts by primary evidence category.
- Common-phase evidence strengths. This distinct exploratory aggregation adds the primary contribution (defaulting to `0.8` when missing) and positive secondary contributions, then divides by the primary-category count. It is not clamped and may exceed `1`.
- Dimension observation counts, positive-signal counts, and tentative ratios, excluding `existing_knowledge` from suitability analysis.
- Under-explored evidence categories/dimensions.
- Exploratory career affinities and close career pairs from `careerAffinityHints`.
- All ten career IDs as eligible careers.

These are inputs to adaptive selection. They are not final career compatibility scores.

For common evidence, a category is marked under-explored below its configured observation target: interest `4`, reasoning `4`, motivation `3`, aspiration `3`, existing knowledge `2`. A dimension is marked under-explored when it has fewer than `3` observations or when its tentative normalized signal is between `0.35` and `0.65`, inclusive.

The decision tree ranks exploratory affinities to inspect career pairs. It calls a pair competitive when the first affinity is at least `0.35 × maxAffinity` and the second is at least `0.25 × maxAffinity`; it calls them close when their absolute difference is at most `max(0.75, 0.35 × maxAffinity)`. `maxAffinity` is at least `0.001`. These heuristics only guide follow-up questions.

### 10.2 Deterministic adaptive selection

`DeterministicAdaptiveSelector.selectAdaptiveBatch()` in [`src/engine/adaptiveSelector.ts`](../../src/engine/adaptiveSelector.ts) greedily selects six unique unasked alternatives. For each candidate, the priority is:

```text
priority = round6(
  0.38 × dimensionGapScore
  + 0.30 × evidenceGapScore
  + 0.32 × careerDistinctionScore
)
```

The parts are calculated from the candidate's adaptive metadata and current analysis:

- **Dimension gap:** averages urgency for dimensions the question clarifies. A dimension's urgency is `(1 / (1 + observationCount)) × (1.35 if under-explored, otherwise 0.7)`.
- **Evidence gap:** favors under-covered primary/secondary categories. Existing-knowledge candidates receive a category-gap score based on the number of primary-category observations (1.25 when none, 0.7 below two, otherwise 0.08); this does not score a learner's knowledge answer as suitability.
- **Evidence gap details:** for interest/reasoning the target is `5`; for motivation/aspiration it is `4`. At zero primary observations the base is `1.25`; below target it is `0.9 / (1 + 0.45 × count)`; at/above target it is `0.25 / (1 + 0.5 × count)`. Each distinct secondary category with fewer than `3` observations adds `0.12`.
- **Career distinction:** for a pair, `pairProminence = (affinity1 + affinity2) / (2 × maxCareerAffinity)`. If prominence is positive, `closenessFactor = max(0.25, 1 - abs(affinity1 - affinity2) / maxCareerAffinity)`; otherwise it is `0`. The base pair value is `max(0.75, pairProminence)` for an explicitly close pair, otherwise `pairProminence × closenessFactor`. Repeated questions for an already-covered pair multiply its value by `0.35 ^ alreadyCovered`; the candidate uses the maximum value across its pairs.
- Highest priority wins. Ties within `1e-9` are resolved by ascending question ID. After a selection, simulated dimension/category/pair coverage is updated before choosing the next item.

The selector does not choose answers or score the student's selected option for an adaptive question. It selects the question IDs. Same common answers and same bank produce the same six IDs.

### 10.3 Answer-level scoring and dimension normalization

`DeterministicAnswerScorer.scoreAnswers()` in [`src/scoring/answerScorer.ts`](../../src/scoring/answerScorer.ts) resolves each stored answer against the configured question and selected option. It produces answer trace rows, evidence summaries, dimension details, and category-specific dimension scores. The engine validates answer IDs and order before this defensive scorer runs.

For each suitability dimension:

```text
rawEarned = sum(selected option's signal for each applicable answered question)
rawPossible = sum(max signal available among that question's four options)
normalizedScore = round4(clamp01(rawEarned / rawPossible))
```

If `rawPossible` is zero, the normalized score is `0`. Existing-knowledge answers are excluded from suitability dimension totals. A zero selected signal on an answered question is still an observation when that question has a positive maximum signal.

Observation classification in the current scorer:

- `not_observed`: no applicable answered suitability question.
- `observed_low_alignment`: observed but no positive selected signal, or normalized score is below `0.25`.
- `observed_positive_alignment`: observed with positive signal and normalized score at least `0.25`.

The reported `probedQuestionCount` is necessary context: a zero score by itself cannot distinguish unobserved from repeatedly observed low alignment.

### 10.4 Evidence-category summaries

The answer scorer calculates each category's primary signal strength as:

```text
round4(clamp01(sum(primary evidence contribution for category answers)
               / primary answer count))
```

A missing primary evidence contribution is treated as `0` in this final summary. Category-specific dimension scores use the same normalized earned/possible ratio, grouped by the question's primary evidence category. The category-specific output has no separate observation count, so a displayed zero alone does not establish a negative preference.

Secondary contributions are used in common-phase exploratory analysis but are not added into the final primary-category signal-strength average. Existing knowledge is reported separately and is excluded from suitability and confidence.

### 10.5 Weighted career compatibility

`WeightedCareerScorer.scoreCareers()` in [`src/scoring/careerScorer.ts`](../../src/scoring/careerScorer.ts) evaluates every configured career. For each career:

```text
normalizedWeight[d] = positiveRawWeight[d] / sum(positiveRawWeights)
contribution[d] = round4(studentDimensionScore[d] × normalizedWeight[d])
compatibilityScore = round4(clamp01(sum(contribution[d])))
compatibilityPercentage = Math.round(compatibilityScore × 100)
```

The engine returns every career; it does not remove a career because its dimension evidence is unobserved. Career-affinity hints do not enter this final sum. They support common-phase analysis and adaptive question selection only.

The report also contains a separate category-support breakdown for each career:

```text
evidenceSupport[category] =
  round4(clamp01(Σ(categorySpecificDimensionScore[d] × normalizedWeight[d])))
```

This diagnostic breakdown is calculated independently for each evidence category. It is not multiplied into or added to the overall compatibility score; the existing-knowledge support value is contextual only.

For the actual all-option-1 run later in this document, the leading result's actual contribution equation was:

```text
design_thinking              0.3858 × 0.26 = 0.1003
creative_expression          0.3096 × 0.22 = 0.0681
interactive_experience_focus 0.3022 × 0.19 = 0.0574
attention_to_detail          0.3217 × 0.13 = 0.0418
analytical_thinking          0.2957 × 0.09 = 0.0266
problem_solving              0.1639 × 0.11 = 0.0180
sum = 0.3122 => Math.round(0.3122 × 100) = 31/100
```

The component products above are rounded to four decimals by the scorer before summing. Therefore, redoing the equation with unrounded source ratios can produce a slightly different last decimal.

An actual answer-level trace from the same run illustrates the inputs: for `Q_C01`, option `A` was selected. The scorer returned `design_thinking: 0.9000` (question maximum `0.9000`), `creative_expression: 0.7500` (maximum `0.7500`), and `interactive_experience_focus: 0.6500` (maximum `0.6500`). Other dimensions with signals in the question were observed with selected raw signal `0.0000`, including `analytical_thinking` (maximum `0.8500`) and `attention_to_detail` (maximum `0.7000`). The option's configured evidence contributions were `interest=0.9000` and `motivation=0.3500`; only the primary `interest` contribution enters the final primary-category signal-strength average. These are source-trace values, not assumed A/B/C/D scoring rules.

### 10.6 Career confidence and evidence sufficiency

`EvidenceConfidenceEstimator.estimateCareerConfidence()` in [`src/scoring/confidenceEstimator.ts`](../../src/scoring/confidenceEstimator.ts) estimates evidence coverage and consistency. It is a heuristic index, not the probability that a career is a good fit.

Observed-question coverage for each weighted dimension is bucketed as follows:

| Comparable observed question count | Coverage |
|---:|---:|
| 0 | 0.00 |
| 1–2 | 0.18 |
| 3–4 | 0.36 |
| 5–7 | 0.54 |
| 8–10 | 0.72 |
| 11–13 | 0.86 |
| 14+ | 1.00 |

```text
dimensionCoverageRatio =
  Σ(normalized career dimension weight × coverage(observed question count))
volumeRatio = clamp01(applicableWeightSum / 12)
categoryReach = observedSuitabilityEvidenceCategories / 4
evidenceDepthRatio = clamp01(0.65 × volumeRatio + 0.35 × categoryReach)
baseCoverage = 0.55 × dimensionCoverageRatio + 0.45 × evidenceDepthRatio
```

Only suitability answers with applicable normalized career weight at least `0.25` count toward volume and category reach. The current implementation computes consistency only when there are at least three suitability answers, enough measurable weighted dimensions (`min(3, expected weighted dimensions)`), and at least `0.60` of the career's normalized weight is measurable.

For each measurable weighted dimension, the estimator examines selected-signal/max-signal ratios across comparable probes:

```text
dispersionConsistency = clamp01(1 - populationStdDev(ratios) × 1.85)
zeroAlignmentGuard =
  0.50 + 0.50 × clamp01(meanRatio / 0.20), when meanRatio < 0.20
  1.00, otherwise
dimensionConsistency = dispersionConsistency × zeroAlignmentGuard
consistencyScore = normalized-weighted average of measurable dimension consistency
```

```text
confidenceScore =
  round4(clamp01(baseCoverage × (0.28 + 0.72 × consistencyScore))),
    when consistency is measured
  round4(min(0.42, baseCoverage × 0.70)),
    when consistency is insufficient
```

Labels are `high` at `0.72+`, `moderate` at `0.45+`, and `low` below `0.45`. Evidence labels map to `Broader evidence`, `Moderate evidence`, and `Limited evidence`. The public report exposes selected final components, but not every internal intermediate (for example volume ratio, evidence-depth ratio, base coverage, or each dimension's consistency details); the terminal and dashboard correctly label such absent values instead of reconstructing them.

`estimateOverallConfidence()` combines the top three ranked career confidence scores. If any top-three career has insufficient consistency, the aggregate is capped at `0.42`. Ranking clarity is independent of evidence confidence:

```text
rankingClarity =
  0.45 × clamp01((top1Score - top2Score) / 0.10)
  + 0.55 × clamp01((top1Score - top4Score) / 0.22)
```

The ranking-clarity value describes score separation; it does not change compatibility or evidence confidence.

### 10.7 Ranking, ties, missing dimensions, and provisional status

The career scorer sorts by unrounded-internal compatibility score descending and resolves equal-score ties by ascending `careerId`. All ten careers remain present. Missing dimensions contribute the scorer's zero score to the weighted sum; they are not automatically described as negative interest. Their observation status remains `not_observed`, and confidence/provisional reasoning reflects incomplete evidence.

A career is provisional when weighted dimensions are unobserved or comparable consistency evidence is insufficient, as defined in the confidence estimator. Provisional status is metadata; it does not change numerical scores or ranking order. Close ranking clarity is also separate from confidence.

### 10.8 Explainable report generation

`ExplainableReportGenerator.generateReport()` in [`src/reporting/reportGenerator.ts`](../../src/reporting/reportGenerator.ts) assembles the top-three directions and all ten career results, confidence labels, evidence summaries, dimension profile, exploration notes, provisional reasons, plain-language explanations, starting-point context, and methodology disclaimer. Explanations use actual score contributions and evidence support; they do not train a model or claim validated prediction accuracy.

For each career, the scorer's explanation names up to three positive weighted dimension contributions in descending contribution order. It also names up to two strongest suitability evidence categories whose support is at least `0.35`. If no positive dimension contribution exists, it uses a neutral fallback explanation; provisional careers receive an explicit limitation sentence. The report generator adds further-exploration notes for close top matches, provisional results, not-observed dimensions, limited observations, low alignment, and sparse evidence categories where applicable.

## 11. Terminal execution and observed calculation example

### Commands

From the project root in Windows PowerShell:

```powershell
npm.cmd install
npm.cmd run assess:terminal
```

The runner asks one question at a time, renders all four option labels from the configured question bank, accepts `1`, `2`, `3`, or `4`, rejects invalid input, and submits the actual configured option ID to the engine. Progress is shown for each of the 20 prompts. After completion it prints the actual report. For engine trace output:

```powershell
npm.cmd run assess:terminal -- --trace
```

The trace calls the actual decision-tree analysis, answer scorer, career scorer, confidence estimator, and report generator outputs. If a value is not part of the public output or source trace, it is marked unavailable rather than fabricated.

### One executed example: all option 1

The following was captured from an actual execution in this workspace by piping twenty valid `1` inputs to `npm.cmd run assess:terminal -- --trace`. It is a reproducible synthetic input pattern, **not** a learner result or a fixed sample embedded in the runner.

- Process exit: `0`.
- Questions answered: `20` (`14` common + `6` adaptive).
- Adaptive question IDs, in selection order: `Q_A08`, `Q_A12`, `Q_A04`, `Q_A10`, `Q_A01`, `Q_A07` (six unique IDs).
- All ten career families were returned.
- All ranking rows below are from the actual completed report.

The actual common-phase inputs and selected-question priorities for this run were:

| Selection order | Question ID | Engine priority | Evidence gaps addressed | Dimensions clarified |
|---:|---|---:|---|---|
| 1 | `Q_A08` | 0.471747 | motivation | creative expression, analytical thinking, systems/infrastructure, physical/spatial |
| 2 | `Q_A12` | 0.427922 | motivation, aspiration | technical curiosity, interactive experience |
| 3 | `Q_A04` | 0.417863 | interest | design thinking, interactive experience |
| 4 | `Q_A10` | 0.408573 | aspiration | interactive experience |
| 5 | `Q_A01` | 0.379171 | reasoning | quantitative/pattern, analytical, systems/infrastructure |
| 6 | `Q_A07` | 0.375014 | aspiration | security/risk, logical thinking, systems/infrastructure |

Common-phase primary evidence counts were interest `4`, existing knowledge `2`, reasoning `4`, motivation `2`, aspiration `2`; motivation and aspiration were therefore under-explored. The engine's separate common-analysis strengths were interest `1.1250`, existing knowledge `1.0250`, reasoning `1.0125`, motivation `1.5250`, and aspiration `1.2750`. These common-analysis values can exceed `1` because they include positive secondary contributions and are not clamped; they are not final category signal strengths.

For the same run, the final answer-scorer category signal strengths were:

| Evidence category | Answers | Final signal strength |
|---|---:|---:|
| Interest | 5 | 0.9000 |
| Existing knowledge | 2 | 0.9000 |
| Reasoning | 5 | 0.8900 |
| Motivation | 4 | 0.9125 |
| Aspiration | 4 | 0.9375 |

The selector's component subscores (`dimensionGapScore`, `evidenceGapScore`, and `careerDistinctionScore`) are not included in its returned explanation object and are therefore unavailable as observed output. The priority values above are the actual engine-returned values; component values are not reverse-engineered here.

| Rank | Career | Compatibility (0–1) | Rounded score / 100 | Status |
|---:|---|---:|---:|---|
| 1 | UI/UX and Product Design | 0.3122 | 31 | comparable |
| 2 | Data Science and Analytics | 0.3102 | 31 | comparable |
| 3 | AI and Machine Learning | 0.3101 | 31 | comparable |
| 4 | Systems Engineering and OS Development | 0.2964 | 30 | comparable |
| 5 | Blockchain and Web3 | 0.2896 | 29 | comparable |
| 6 | Cybersecurity | 0.2850 | 28 | comparable |
| 7 | Software Development | 0.2820 | 28 | comparable |
| 8 | Mobile and Game Development | 0.2803 | 28 | comparable |
| 9 | Robotics and IoT | 0.2648 | 26 | comparable |
| 10 | Cloud and DevOps | 0.2626 | 26 | comparable |

Dimension values from the same run:

| Dimension ID | Raw earned / possible | Normalized score | Observed questions | Status |
|---|---:|---:|---:|---|
| `logical_thinking` | 3.9500 / 13.4000 | 0.2948 | 17 | observed_positive_alignment |
| `analytical_thinking` | 4.4500 / 15.0500 | 0.2957 | 18 | observed_positive_alignment |
| `creative_expression` | 3.0500 / 9.8500 | 0.3096 | 12 | observed_positive_alignment |
| `design_thinking` | 5.1500 / 13.3500 | 0.3858 | 16 | observed_positive_alignment |
| `attention_to_detail` | 3.7000 / 11.5000 | 0.3217 | 15 | observed_positive_alignment |
| `problem_solving` | 1.9500 / 11.9000 | 0.1639 | 16 | observed_low_alignment |
| `technical_curiosity` | 5.0500 / 11.7000 | 0.4316 | 14 | observed_positive_alignment |
| `systems_and_infrastructure` | 3.3500 / 14.5000 | 0.2310 | 17 | observed_low_alignment |
| `quantitative_and_pattern` | 4.1000 / 12.7500 | 0.3216 | 15 | observed_positive_alignment |
| `physical_and_spatial` | 1.9000 / 9.5000 | 0.2000 | 11 | observed_low_alignment |
| `security_and_risk_mindset` | 2.7000 / 11.7000 | 0.2308 | 13 | observed_low_alignment |
| `interactive_experience_focus` | 4.0500 / 13.4000 | 0.3022 | 16 | observed_positive_alignment |

Actual confidence output from that run:

- UI/UX and Product Design confidence index: `0.3942` (low / Limited evidence).
- Its dimension coverage ratio: `0.9692`; weighted dimensions observed: `6/6`; consistency: measured, `0.1680`.
- Overall confidence index: `0.4070` (low / Limited evidence).
- Overall consistency: measured, `0.1812`.
- Ranking clarity: `0.0485`, a distinct score-separation indicator.

`Q_A08` etc. are the selected alternatives, while the actual option submitted for each was option `A`. This example does not imply these values apply to other answer patterns.

## 12. Automated tests and their purpose

The inspected test suite contains 51 named cases in five Vitest files. The list below records each test's actual title; titles describe the assertion scope and are not separate claims about unexecuted behavior.

### [`tests/questionBank.test.ts`](../../tests/questionBank.test.ts) — 6 tests

- `marks questions.json as ready and matches exact quotas (14 common + 16 adaptive = 30)`
- `has unique question IDs, unique prompts, and 4 unique balanced options per question`
- `uses only valid dimension IDs, career IDs, and evidence category IDs with scores in [0, 1]`
- `covers all 5 evidence categories in both common questions and the full bank`
- `provides meaningful coverage for all 12 dimensions and all 10 career families without AI/Software dominance`
- `equips every adaptive question with valid adaptiveMetadata for Stage 2B selector use`

### [`tests/adaptive.test.ts`](../../tests/adaptive.test.ts) — 9 tests

- `requires all 14 common questions in deterministic order without skipping`
- `blocks adaptive selection before all 14 common questions are answered`
- `selects exactly 6 unique questions from the 16-item adaptive bank with explanations`
- `is 100% deterministic: identical answers always yield identical adaptive selections`
- `produces different adaptive selections for meaningfully different common answer profiles`
- `prioritizes under-explored dimensions and missing evidence categories`
- `keeps all 10 career families eligible and ensures existing_knowledge does not penalize beginners`
- `counts three zero-signal suitability answers as three observations and keeps positive affinity counts separate`
- `does not repeatedly prioritize an already-observed zero-signal dimension over truly unobserved dimensions while preserving deterministic 6-question selection`

### [`tests/engine.test.ts`](../../tests/engine.test.ts) — 12 tests

- `loads all ten career families from JSON configuration`
- `loads all twelve configurable dimensions with a non-validated disclaimer`
- `keeps the five evidence categories separate and prevents existing_knowledge from driving suitability`
- `starts a session with Q_C01 and strips internal scoring fields from PublicQuestionPayload`
- `enforces all 14 common questions in sequence before selecting 6 adaptive questions (20 total)`
- `rejects duplicate answers, unassigned/out-of-order questions, invalid options, and incomplete completions`
- `serializes three concurrent submissions for the same question so only one succeeds and two fail deterministically`
- `prevents concurrent submissions for different questions from overwriting each other and detects stale shared-store versions`
- `serializes simultaneous completeAssessment calls so the report is generated once and never overwritten`
- `enforces store-level version validation, stale-write rejection, and non-recreation after delete`
- `converts unexpected SessionStore exceptions into structured EngineResult failures and always releases the session mutex`
- `produces provisional rankings in a full 20-question real-engine run when a weighted dimension is unobserved`

### [`tests/scoring.test.ts`](../../tests/scoring.test.ts) — 6 tests

- `scores answers into [0, 1] normalized dimensions with full traceability and no duplicate counting`
- `handles missing or empty evidence safely without NaN or Infinity`
- `guarantees beginner fairness: existing_knowledge answers never alter career compatibility or rankings`
- `prevents double-counting by ignoring careerAffinityHints during Stage 3 career scoring`
- `keeps confidence separate from compatibility magnitude and strictly in [0, 1]`
- `evaluates four distinct fictional learner profiles end-to-end with explainable reports`

### [`tests/validation.test.ts`](../../tests/validation.test.ts) — 18 tests

- `isolates existing_knowledge completely when no suitability questions are answered`
- `guarantees full end-to-end beginner fairness: identical 20-question suitability answers yield identical rankings regardless of prior knowledge`
- `produces identical adaptive questions, priority scores, and explanations across repeated runs and fallback analysis`
- `clamps out-of-range/NaN signals to [0, 1] and handles unobserved dimensions safely`
- `ranks all 10 careers and breaks non-zero exact ties deterministically by careerId ascending`
- `reports insufficient repeated evidence honestly rather than inventing a consistency value`
- `measures within-dimension consistency (not cross-category spread) and separates compatibility from evidence sufficiency`
- `distinguishes random, flat/ambiguous, and clearer consistent profiles while avoiding 96-99% inflation and completion bonuses`
- `makes uncertainty visible when top career rankings are close without altering compatibility scores`
- `maintains exact mathematical traceability from answers -> dimensions -> career weights -> report explanations`
- `enforces duplicate answer and incomplete session protection at 14/20, 19/20, ready_to_complete, and completed states`
- `distinguishes repeatedly observed low-alignment dimensions (rawSignal=0) from unobserved dimensions across scoring, confidence, and reporting`
- `enforces 2-answer insufficiency, >= 3 comparable observations + >= 60% weight threshold, and zero-alignment consistency attenuation`
- `keeps overall evidence sufficiency strictly independent of career ranking gaps while preserving close-ranking warnings`
- `applies identical threshold rules consistently across all 10 careers and isolates existing_knowledge completely from confidence`
- `distinguishes not observed (0), observed with limited evidence (1-2), and observed with low alignment (>=3) in generated reports`
- `keeps compatibility, evidence coverage, and not_observed status distinct while preserving existing_knowledge isolation and the 14+6=20 flow`
- `classifies comparable vs provisional careers without altering numerical ranking order, career eligibility, or knowledge isolation`

`tests/fixtures/stage1Invariants.ts` contains shared fixtures/helpers used by the tests. Passing test results are reported separately below; test names alone are not evidence of a current pass.

## 13. Validation results and evidence boundaries

The following commands were run for this documentation task in the current workspace:

| Check | Result | Observed outcome |
|---|---|---|
| `npm.cmd run assess:terminal -- --trace` with 20 inputs of `1` | **Passed** | Exit code 0; 20 answers; six unique selected adaptive IDs; ten career results and trace values printed. |
| `npm.cmd run lint` | **Passed** | `tsc --noEmit` exited with code 0. |
| `npm.cmd test` | **Passed** | 5 test files passed; 51 tests passed. Vite printed a `__dirname` native config-loader warning. |
| `npm.cmd run build` | **Passed with warnings** | Vite generated `dist/index.html`, JS, and CSS. It warned that `node:crypto` was externalized for browser compatibility and printed the `__dirname` config-loader warning. |
| Browser end-to-end run | **Not verified** | No browser execution was performed for this documentation task. |
| Vite development-server behavior | **Not verified** | The dev server was not started for this documentation task. |

A successful static bundle is not browser verification. The build warning means `node:crypto`, imported by the assessment engine, was externalized for browser compatibility. Whether the dashboard can execute correctly in a real browser remains unverified.

## 14. Known limitations and technical debt

### Implemented

- Deterministic assessment lifecycle with a fixed 14 common + 6 adaptive answer quota.
- Deterministic adaptive selection, explainable dimension/career scoring, confidence heuristics, report generation, and per-session concurrency controls.
- Ten eligible career results and explicit observation/provisional status.
- Terminal runner with optional source-backed trace.
- React/Vite dashboard source containing eight expandable calculation sections.

### Partially implemented or integration-limited

- **Dashboard/backend boundary:** the app creates the engine locally and reads internal `engine.deps` for detailed calculation panels. Those diagnostic internals are not a stable public frontend contract. The dashboard is not a frontend connected to a network backend.
- **Persistence and deployment:** the default store is in-memory and process-local. Durable storage, authentication, API transport, cross-process locking, deployment, and recovery are not implemented.
- **Runtime validation:** imported JSON is asserted to TypeScript types and checked for key invariants, not validated against a complete runtime schema.
- **Browser compatibility:** Vite production build output is recorded, but `node:crypto` is externalized; no browser runtime or end-to-end UI test has been verified.
- **PowerShell cleanup:** the `clean` script uses `rm -rf`, which is not the native PowerShell cleanup command.
- **Dependencies:** `@google/genai`, `express`, and `dotenv` are declared but no source usage was found in the inspected project code. They should not be removed without checking project intent.
- **License declaration:** no root `LICENSE` file is present in the inspected project tree. [`docs/THIRD_PARTY_LICENSES.md`](../THIRD_PARTY_LICENSES.md) is a separate document and does not itself establish a project license.
- **Temporary demo files:** `demo-run.ts` submits string IDs `A/B/C/D` by cast, while configured IDs are accepted by the current contract; it is a separate earlier demo and is not the package-script terminal runner. `demo-interactive.ts` uses the real engine but is also not the package-script entry point.

### Not implemented

- No trained machine-learning model, clustering algorithm, RIASEC scoring, or LLM-based career scoring.
- No HTTP/REST API or remote frontend/backend session protocol.
- No empirical calibration or validation establishing predictive accuracy.
- No browser acceptance test or deployment readiness evidence.

## 15. README and documentation inconsistencies

These conflicts are recorded rather than silently reconciled; source code and the latest executed result should take precedence.

| Location | Inconsistency | Source-based interpretation |
|---|---|---|
| Root `README.md`, §20 vs §21 | §20 says the app has not passed a successful production build, while §21 says the latest local production build passed. | Later validation records say `vite build` passed with a `node:crypto` warning; browser behavior remains unverified. |
| [`docs/v1/ARCHITECTURE.md`](./ARCHITECTURE.md) opening and design principle 1 | The opening says Vite/Rolldown is blocked; principle 1 claims prior familiarity never affects adaptive selection. | Later validation records a successful build. Source excludes knowledge answer values from suitability/confidence, but the selector uses aggregate evidence-category counts for candidate scoring; the broad phrase about all adaptive selection is imprecise. |
| [`docs/archive/FINAL_QA_REPORT.md`](../archive/FINAL_QA_REPORT.md) and [`docs/archive/PROJECT_CLEANUP_REPORT.md`](../archive/PROJECT_CLEANUP_REPORT.md) | These report zero tests/build due to Windows Application Control; later [`docs/archive/VALIDATION_REPORT.md`](../archive/VALIDATION_REPORT.md) and [`docs/archive/FINAL_RELEASE_REPORT.md`](../archive/FINAL_RELEASE_REPORT.md) report successful tests/build. | The former are earlier historical validation snapshots, not the latest verification state. No security bypass is documented or used. |
| [`docs/archive/PROJECT_CLEANUP_REPORT.md`](../archive/PROJECT_CLEANUP_REPORT.md) | It says the workspace is not a Git repository. | `git rev-parse --show-toplevel` succeeded in this workspace. |
| [`docs/archive/QUESTION_REDESIGN_PROPOSAL.md`](../archive/QUESTION_REDESIGN_PROPOSAL.md) | Its status says approved wording is in use, but the body continues to describe an approved wording pass as future work. | The proposal is marked historical and `data/questions.json` is the live source; the approval-status language in the proposal is internally inconsistent. |
| [`src/types/contract.ts`](../../src/types/contract.ts), `QuestionOption.careerAffinityHints` comment | The comment describes hints as direct compatibility contributions used alongside dimensions. | `WeightedCareerScorer.scoreCareers()` does not add these hints to final compatibility; they support common analysis/adaptive exploration only. |
| [`data/careerWeights.json`](../../data/careerWeights.json) and `careerScorer.ts` | Profiles define evidence multipliers, including zero for existing knowledge. | The current career compatibility calculation is based on normalized dimension weights; the scorer does not apply the category multipliers. |

## 16. Integration and production-readiness assessment

**Integration contract: usable for a TypeScript caller in the current process.** A consumer can create an engine, start a session, submit only the engine-provided active question and a configured option ID, follow returned questions, complete after all 20 answers, and retrieve the report. The `EngineResult` envelope and incomplete/duplicate/out-of-order failures are explicit in source and documented in [`docs/v1/INTEGRATION_CONTRACT.md`](./INTEGRATION_CONTRACT.md).

**Not production-ready as a deployed frontend/backend system based on current evidence.** The repository has no REST server, durable store, authentication, or browser-verified engine bundle. The dashboard has source integration with the engine, but no browser end-to-end verification is documented. The `node:crypto` externalization warning is a specific open browser-compatibility concern. A successful build alone does not resolve it.

For a frontend integrator:

1. Use `createAssessmentEngine()` only in a supported TypeScript/Node runtime unless browser compatibility is separately verified.
2. Keep the engine instance/session ID; start a new session for each new assessment.
3. Render the sanitized prompt and returned option IDs/labels; do not infer IDs or scoring.
4. Submit answers only for the current question and handle `EngineResult` failures.
5. Continue using engine-returned questions through exactly 20 accepted answers.
6. Call completion only when the engine reports all answers accepted; retrieve reports through `getReport`.
7. Display provisional status, confidence labels, unobserved dimensions, and the methodology disclaimer without presenting scores as probabilities.
8. For deployment, provide a backend adapter and durable session store, then validate concurrency, browser/transport behavior, and error mapping in the target environment.

## 17. Source coverage checklist

The following requested implementation areas were inspected for this document:

- [x] Root structure inventoried; `README.md`, `package.json`, and the relevant TypeScript/Vite configuration were inspected. `package-lock.json`, `bun.lock`, `.env.example`, `metadata.json`, `CONTRIBUTING.md`, and `CHANGELOG.md` were listed in the tree but were not audited line by line for this document.
- [x] Career data and weights: `data/careers.json`, `data/careerWeights.json`.
- [x] Question data, including all 30 full question records and option mappings: `data/questions.json`.
- [x] Dimension and evidence definitions: `data/dimensions.json`, `data/evidenceCategories.json`.
- [x] Public types and factory: `src/types/contract.ts`, `src/index.ts`.
- [x] Engine lifecycle, decision-tree analysis, adaptive selection, and configuration loading: `src/engine/assessmentEngine.ts`, `src/engine/decisionTree.ts`, `src/engine/adaptiveSelector.ts`, `src/config/configLoader.ts`.
- [x] Answer, career, and confidence scoring: `src/scoring/answerScorer.ts`, `src/scoring/careerScorer.ts`, `src/scoring/confidenceEstimator.ts`.
- [x] Report generation and session store: `src/reporting/reportGenerator.ts`, `src/session/sessionStore.ts`.
- [x] Terminal runner and older root demos: `scripts/explain-assessment.ts`, `demo-interactive.ts`, `demo-run.ts`.
- [x] Frontend entry, dashboard, and styles: `src/main.tsx`, `src/App.tsx`, `src/index.css`.
- [x] Test files and shared fixture: all five `tests/*.test.ts` files and `tests/fixtures/stage1Invariants.ts`.
- [x] Existing documentation inventoried and searched for claims and inconsistencies; relevant sections of the algorithm, architecture, integration, question-bank, terminal, validation, release, cleanup, and historical proposal documents were read.
- [x] Git worktree metadata check: `git rev-parse --show-toplevel`.

### Important implementation references

- Factory and exports: [`src/index.ts`](../../src/index.ts) — `createAssessmentEngine()`.
- Session lifecycle: [`src/engine/assessmentEngine.ts`](../../src/engine/assessmentEngine.ts) — `startAssessment`, `submitAnswer`, `completeAssessment`, `getReport`.
- Common analysis: [`src/engine/decisionTree.ts`](../../src/engine/decisionTree.ts) — `getNextCommonQuestion`, `analyzeCommonEvidence`.
- Adaptive selection: [`src/engine/adaptiveSelector.ts`](../../src/engine/adaptiveSelector.ts) — `selectAdaptiveBatch`.
- Answer/dimension/evidence scoring: [`src/scoring/answerScorer.ts`](../../src/scoring/answerScorer.ts) — `scoreAnswers`.
- Career compatibility: [`src/scoring/careerScorer.ts`](../../src/scoring/careerScorer.ts) — `scoreCareers`.
- Confidence: [`src/scoring/confidenceEstimator.ts`](../../src/scoring/confidenceEstimator.ts) — `estimateCareerConfidence`, `estimateOverallConfidence`.
- Report assembly: [`src/reporting/reportGenerator.ts`](../../src/reporting/reportGenerator.ts) — `generateReport`.
- Terminal execution: [`scripts/explain-assessment.ts`](../../scripts/explain-assessment.ts) — interactive loop and optional `--trace`.
