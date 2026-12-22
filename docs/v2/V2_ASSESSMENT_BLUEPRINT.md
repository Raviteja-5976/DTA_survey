# DevTrack V2 — Assessment Blueprint and Measurement Design (Task 3A)

**Status:** Draft for expert review. Design document only — no scoring, ranking, adaptive selection or runtime logic is specified here.
**Applies to:** branch `v2/development`; builds on the V2 configuration contract (`src/v2/contract/types.ts`) and question-bank contract (`src/v2/contract/questionTypes.ts`).
**Last updated:** 2026-12-18
**Revision (Task 3B audit closure, 2026-12-18):** wording corrected in §3 (acquiescence), §7.2, §7.3, §7.4, §9 (P-13, P-16), §10 (U-10, U-11) and Appendix A so the blueprint no longer treats every "low"-pole statement as reverse-keyed or recommends reverse keying while it is unresolved; §7.4 now states the interface rule for selecting "none of these" after other options, and records that Task 4 enforces exclusivity for submitted answers. No mapping, definition or unresolved decision was changed. See `docs/v2/V2_RESEARCH_AND_MEASUREMENT_DECISIONS.md`, Appendix B.
**Notes added 2026-12-19 (final career intelligence engine mission):** dated notes on U-03, U-04, U-05, S-6 and Appendix A record the 220-question sample bank, the 34/72/86-question sample forms, the opt-in experimental calculation mode and the academic-record wording flag. The blueprint itself still specifies no scoring, weights or thresholds; the experimental calculations are documented separately in `docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md` and are not part of the approved design. No mapping, definition or unresolved decision was changed.

> **Read this first.** Nothing in this document is a validated psychometric result. External frameworks cited in §9 support *general practices* (how to design, document and validate an assessment). **None of them validates DevTrack's 16 career directions, its construct mappings, or its questions.** Every career-specific mapping is a **provisional design hypothesis** that requires expert review and pilot validation. No numeric weights, coefficients, thresholds or suitability percentages are defined anywhere in this blueprint.

### Evidence classification labels used throughout

| Label | Meaning |
|---|---|
| **Research-backed** | Supported by peer-reviewed research, for the general claim stated (not for DevTrack specifically). |
| **Official-framework-backed** | Supported by a professional standard or official guideline (e.g. AERA/APA/NCME Standards, ITC/ATP Guidelines, O\*NET documentation). |
| **Empirically estimated** | Estimated from DevTrack's own data. **No V2 decision currently has this status** — no pilot data exist. |
| **Provisional design hypothesis** | A reasoned design choice without direct research support; must be reviewed by experts and tested in a pilot. |
| **Unresolved** | Not yet decided, or the supporting evidence could not be verified. |

---

## Table of contents

1. [Purpose and intended population](#1-purpose-and-intended-population)
2. [Career-direction definitions](#2-career-direction-definitions)
3. [Construct dictionary](#3-construct-dictionary)
4. [Evidence-channel definitions](#4-evidence-channel-definitions)
5. [Career-to-construct mapping](#5-career-to-construct-mapping)
6. [Career differentiation matrix](#6-career-differentiation-matrix)
7. [Question-format specifications](#7-question-format-specifications)
8. [Beginner-fairness safeguards](#8-beginner-fairness-safeguards)
9. [Research provenance register](#9-research-provenance-register)
10. [Unresolved decisions and validation requirements](#10-unresolved-decisions-and-validation-requirements)

---

## 1. Purpose and intended population

### 1.1 Intended use

DevTrack V2 is a **career-exploration aid**. It helps learners notice which technology career directions match their stated interests, thinking preferences and work preferences, and explains why. It is intended to start conversations and guide exploration (e.g. "try a beginner project in these two directions").

**Intended interpretation:** "Based on your answers, these directions appear to match your stated interests and preferences more closely than others, for the following reasons."

**Not intended uses** (must be stated in every student-facing report):

- Not a prediction of job success, salary, or hiring outcome.
- Not a test of ability, intelligence, aptitude or programming skill.
- Not an admission, selection, placement or eligibility decision.
- Not a psychometrically validated instrument (no validity or reliability evidence exists yet — see §10).

*Classification:* Intended-use framing is **Official-framework-backed** in principle (Standards require that intended interpretations and uses be stated and supported — §9, P-01, P-04). The specific wording is a **Provisional design hypothesis**.

### 1.2 Intended population

| Attribute | Assumption | Status |
|---|---|---|
| Learners | People exploring technology careers, including complete beginners with no programming experience | Stakeholder requirement |
| Prior knowledge | **None assumed.** No question may require programming knowledge to answer. | Stakeholder requirement; enforced partly by Task 2 schema (§8) |
| Academic record | Not collected and never used (no marks, CGPA or qualifications) | Stakeholder requirement |
| Age / reading level | **Unresolved.** Target reading level must be set before question writing. | Unresolved |
| Language and culture | **Unresolved.** Initial English version; localisation and cultural review not yet planned. | Unresolved |
| Delivery | Terminal application initially; technology-based delivery | Project decision |

### 1.3 What V2 measures (summary)

| Layer | Content | Role |
|---|---|---|
| **16 career directions** | §2 | What results are about |
| **9 constructs** | §3 — 8 are candidate career-fit constructs; learning willingness is report-only | *How the learner prefers to think and work* |
| **15 interest domains** | §5.1 — areas of technology activity | *What the learner likes doing* |
| **6 work-preference facets** | §5.1 — bipolar work-environment preferences | *What working conditions the learner prefers* |
| **5 evidence channels** | §4 | *Where* each piece of evidence comes from |

Domains and facets are configuration entities already supported by the V2 contract (`domains`, `facets`). They exist because nine generic constructs alone cannot distinguish 16 careers (e.g. Frontend vs Mobile share most thinking preferences) — see §6.

---

## 2. Career-direction definitions

All definitions below are **provisional design hypotheses** written for beginner understanding. They describe typical work, not entry requirements. They do not imply that a career requires one fixed personality or thinking style: people with very different profiles succeed in every direction.

| # | Career direction | Proposed config ID | Beginner-facing definition (draft) | Key distinction to preserve |
|---|---|---|---|---|
| 1 | Frontend Engineer | `frontend-engineer` | Builds the parts of websites and web apps that people see and interact with in a browser. | Builds interfaces (vs UI/UX, who designs them; vs Mobile, who targets phones). |
| 2 | Backend Engineer | `backend-engineer` | Builds the behind-the-scenes logic, data handling and services that applications depend on. | Server-side logic (vs Data Engineer: moving and storing large data). |
| 3 | Full Stack Engineer | `full-stack-engineer` | Works across both the visible interface and the behind-the-scenes parts of an application. | **Not an average of Frontend and Backend:** a preference for breadth and working across layers (§6). |
| 4 | AI Engineer | `ai-engineer` | Builds products and features that use existing AI models — integrating, adapting and evaluating them. | Applies existing models (vs ML Engineer, who trains and evaluates models). |
| 5 | ML Engineer | `ml-engineer` | Trains, evaluates and improves models that learn patterns from data. | Model development and experimentation (vs AI Engineer). |
| 6 | Data Engineer | `data-engineer` | Builds reliable ways to collect, clean, move and store large amounts of data. | Data pipelines and reliability (vs ML: learning *from* data). |
| 7 | Cloud Engineer | `cloud-engineer` | Sets up and manages the computing infrastructure (servers, networks, storage) that applications run on, usually through cloud providers. | Provisioning and designing infrastructure (vs DevOps/Platform: automating delivery and reliability). |
| 8 | Cybersecurity | `cybersecurity` | Protects systems and people from digital threats; finds and fixes weaknesses. | Adversarial, protective mindset (vs QA: checking correctness against requirements). |
| 9 | QA/Testing | `qa-testing` | Designs checks that find problems before users do and confirms software works as intended. | Quality and correctness (vs Cybersecurity). |
| 10 | Embedded or IoT | `embedded-iot` | Builds software that runs on physical devices — sensors, gadgets, machines — and connects them. | Physical devices (vs Systems Programmer: low-level software on general-purpose computers). |
| 11 | System Programming / Systems Programmer | `systems-programmer` | Builds low-level software such as operating-system components, tools and performance-critical code. | **Builds** low-level components (vs Systems Architect, who **designs** how large systems fit together). |
| 12 | System Architecture / Systems Architect | `systems-architect` | Designs how the parts of a large system fit together and makes trade-off decisions about structure. | Design and decision-making across a system (vs Systems Programmer). Typically a later-career direction — present as "a direction to grow toward". |
| 13 | Product Management | `product-management` | Decides what should be built and why, working between users, business goals and technical teams. | **Not necessarily programming-focused.** Product and people decisions (vs UI/UX: how it looks and flows). |
| 14 | UI/UX Design | `ui-ux-design` | Designs how products look, feel and flow, based on understanding users. | Designs (vs Frontend, who builds). |
| 15 | DevOps / Platform Engineering | `devops-platform` | Automates how software is built, tested, released and kept running reliably; builds internal platforms for other engineers. | Delivery automation and reliability (vs Cloud Engineer). |
| 16 | Mobile Engineering | `mobile-engineering` | Builds apps for phones and tablets, including touch, device features and offline use. | Mobile platforms (vs Frontend). |

**Open review point:** whether these definitions match current industry usage in DevTrack's target region must be confirmed by practitioners (§10, U-02). O\*NET occupational descriptions may inform that review, but DevTrack's 16 directions do not correspond one-to-one with O\*NET occupations, and no such correspondence is claimed.

---

## 3. Construct dictionary

**Constructs are distinct from evidence channels.** A construct is a characteristic of how a person prefers to think or work. A channel is the *kind* of evidence (§4). In the V2 contract, the eight career-fit constructs are measured only through the *thinking-preferences* channel; learning willingness is measured only through the *learning-willingness* channel.

All definitions below are **provisional design hypotheses**. They are self-reported *preferences and tendencies*, not tested abilities.

Cross-cutting limitations (apply to every construct):

- **Self-report:** answers reflect how people see themselves, not demonstrated performance.
- **Social desirability:** some options may sound "better" (e.g. "I check my work carefully"). Wording must keep options equally acceptable.
- **Acquiescence:** some people agree with most statements. Balanced keying — including some reverse-keyed statements, where agreeing indicates *less* of a construct (recorded in the question bank as that construct's `low` pole) — has been *suggested* as one option, but it is **not guaranteed to remove acquiescence**, and reverse-worded or negated statements can themselves introduce comprehension and wording effects (e.g. misreading a negation, or reverse-keyed items behaving differently from regular items). Whether and how to use them remains **unresolved** pending a verified source, cognitive interviews and pilot analysis (§9, P-16; §10, U-10).
- **Reference-group effects:** a beginner may rate themselves relative to peers, not to professionals.
- **Forced choice:** when a scenario forces one option and responses are scored conventionally (each choice adds to one construct), choosing one option makes the others look lower. Such scores can be *ipsative*: they describe a person's relative preferences but are not directly comparable between people (§9, P-09). This is a property of **conventional scoring of fully ipsative designs**, not of every forced-choice format: specialised models such as Thurstonian IRT can recover normative information when the questionnaire is designed for them and the model is calibrated on response data (§9, P-10). DevTrack has neither a suitable design nor calibration data, so it treats forced-choice responses as descriptive (§4.1 rule 3).
- **No reliability or validity evidence yet** (§10).

### 3.1 Analytical thinking (`analytical_thinking`)

| Field | Definition |
|---|---|
| Operational definition | Preference for breaking information or problems into parts to find patterns, causes or explanations. |
| Includes | Looking for why something happened; comparing evidence; noticing patterns in information. |
| Does not include | Mathematical skill, IQ, or speed; rule-based deduction (→ logical); organising work (→ systematic). |
| Observable evidence | Endorses statements about investigating causes; in scenarios, chooses "find out what caused it" over other approaches. |
| Suitable formats | `rating` (primary career-fit evidence); `scenario` (descriptive only). |
| Overlap risk | High with **logical** and **systematic** thinking; statements must name the distinguishing feature (evidence/patterns vs rules vs order). |
| Measurement risks | Easily confused with "being good at maths"; desirability bias. |

### 3.2 Creative thinking (`creative_thinking`)

| Field | Definition |
|---|---|
| Operational definition | Preference for generating new ideas, alternatives or original approaches. |
| Includes | Brainstorming options; imagining new products or designs; trying unusual approaches. |
| Does not include | Artistic or drawing skill; visual design specifically (that is an interest domain). |
| Observable evidence | Endorses statements about coming up with many ideas; chooses "try a new approach" options. |
| Suitable formats | `rating` (career-fit); `scenario` (descriptive). |
| Overlap risk | With **technical curiosity** (exploring) and the visual-design interest domain. |
| Measurement risks | Strong desirability ("everyone wants to be creative"); cultural differences in self-description. |

### 3.3 Logical thinking (`logical_thinking`)

| Field | Definition |
|---|---|
| Operational definition | Preference for step-by-step reasoning from rules to consistent conclusions. |
| Includes | Following if-then rules; checking that steps are consistent; working out what must follow. |
| Does not include | Pattern-finding from evidence (→ analytical); planning and ordering work (→ systematic); formal logic or programming knowledge. |
| Observable evidence | Endorses statements about enjoying puzzles with clear rules; prefers explanations that follow step by step. |
| Suitable formats | `rating` (career-fit); `scenario` (descriptive). |
| Overlap risk | High with **analytical** and **systematic**. |
| Measurement risks | Items can slip into testing reasoning ability — must ask about *preference*, never set a puzzle to solve. |

### 3.4 Systematic thinking (`systematic_thinking`)

| Field | Definition |
|---|---|
| Operational definition | Preference for organising work into ordered, repeatable structures and seeing how parts connect into a whole. |
| Includes | Making plans and checklists; repeatable processes; thinking about how parts affect each other. |
| Does not include | Deduction (→ logical); noticing small errors (→ attention to detail). |
| Observable evidence | Endorses statements about planning before starting, building repeatable routines. |
| Suitable formats | `rating` (career-fit); `scenario` (descriptive). |
| Overlap risk | With **attention to detail** and **logical thinking**. The V1 "systems and infrastructure" dimension mixed this with an interest area; V2 keeps them separate (infrastructure is an interest domain). |
| Measurement risks | Confusion with conscientiousness/tidiness generally. |

### 3.5 Attention to detail (`attention_to_detail`)

| Field | Definition |
|---|---|
| Operational definition | Preference for precision: noticing small errors, inconsistencies or missing pieces and checking work. |
| Includes | Double-checking; spotting typos or small mismatches; caring about exactness. |
| Does not include | Planning (→ systematic); perfectionism as distress. |
| Observable evidence | Endorses statements about checking and noticing small differences. |
| Suitable formats | `rating` (career-fit); `scenario` (descriptive). |
| Overlap risk | With **systematic thinking**. |
| Measurement risks | Very high desirability; self-report may not match actual accuracy. |

### 3.6 User empathy (`user_empathy`)

| Field | Definition |
|---|---|
| Operational definition | Preference for considering how other people experience a product or situation, and what they need. |
| Includes | Noticing when something is confusing for others; wanting to make things easier for users. |
| Does not include | Working well in a team (→ collaboration); general kindness or social skill. |
| Observable evidence | Endorses statements about imagining how a user feels; chooses "ask the people who use it" options. |
| Suitable formats | `rating` (career-fit); `scenario` (descriptive). |
| Overlap risk | With **collaboration and communication**. |
| Measurement risks | High desirability; possible group differences in self-description (see §9, P-08 on interest-related sex differences — empathy items must be checked the same way). |

### 3.7 Technical curiosity (`technical_curiosity`)

| Field | Definition |
|---|---|
| Operational definition | Desire to understand how technology works inside. |
| Includes | Wondering how apps, devices or networks work; taking things apart to understand them. |
| Does not include | Existing technical knowledge or experience (→ experience channel); interest in a *specific* area (→ interest domains); willingness to persist when learning is hard (→ learning willingness). |
| Observable evidence | Endorses statements about wanting to know how things work underneath. |
| Suitable formats | `rating` (career-fit); `scenario` (descriptive). |
| Overlap risk | With interest domains and **learning willingness**. |
| Measurement risks | **Beginner-fairness risk:** items must not reward people who already know technical terms. Plain-language wording required. |

### 3.8 Collaboration and communication (`collaboration_communication`)

| Field | Definition |
|---|---|
| Operational definition | Preference for working with others and explaining ideas so others understand. |
| Includes | Discussing ideas; explaining to non-experts; coordinating with others. |
| Does not include | Understanding users' needs (→ user empathy); preferring a coordinating *role* (→ work-preference facet F5). |
| Observable evidence | Endorses statements about enjoying explaining and working in groups. |
| Suitable formats | `rating` (career-fit); `scenario` (descriptive). |
| Overlap risk | With **user empathy** and facet **F5 role focus**. Kept separate by definition: construct = disposition; facet = preferred share of work time. |
| Measurement risks | Introversion/extraversion confound; cultural norms around self-promotion. |

### 3.9 Learning willingness (`learning_willingness`) — **report only**

| Field | Definition |
|---|---|
| Operational definition | Willingness to keep learning unfamiliar material and to persist when learning becomes difficult. |
| Includes | Trying again after confusion; seeking help or resources; seeing mistakes as part of learning. |
| Does not include | Current knowledge; curiosity about how things work (→ technical curiosity). |
| Observable evidence | Endorses statements about persisting; in learning scenarios, chooses "try another way to learn it" over "give up". |
| Suitable formats | `rating`, `scenario` — both through the learning-willingness channel only. |
| Overlap risk | With **technical curiosity**. |
| Measurement risks | Very high desirability; could easily be misread as a judgement of the learner. |
| **Role** | **Reported separately as a learning profile. Never a career-fit weight.** Every career needs continued learning, so it does not distinguish careers; using it would also disadvantage learners who rate themselves modestly. |
| Enforcement | **Already enforced** by Task 1 (`REPORTED_ONLY_CONSTRUCT_WEIGHTED`) and Task 2 (`REPORTED_ONLY_TARGET_MISUSED`). |

---

## 4. Evidence-channel definitions

Each evidence type routes to exactly one channel in the V2 contract. The channel decides which targets a question may measure (enforced by the Task 2 validator).

| Blueprint channel | Contract channel | Measures | Target set | Contribution | Allowed question types (Task 2) |
|---|---|---|---|---|---|
| **Interest** | `domain` | What activities the learner would *like* doing | 15 interest domains | **Candidate career-fit evidence** | rating, single_select, multi_select, scenario |
| **Thinking preferences** | `construct` | How the learner prefers to think and approach problems | 8 constructs (not learning willingness) | **Candidate career-fit evidence** | rating, single_select, multi_select, scenario |
| **Work preferences** | `facet` | Preferred working conditions | 6 bipolar facets | **Candidate career-fit evidence** | rating, single_select, multi_select, scenario |
| **Learning willingness** | `learning` | Willingness to persist with new learning | `learning_willingness` only | **Report only — never career fit** | rating, single_select, multi_select, scenario |
| **Experience** | `experience` | What the learner has already tried | One experience question per domain (display context) | **Report only — never career fit, never selection** | experience |

### 4.1 How each channel contributes (design rules)

1. **Interest is not ability.** Interest evidence shows what a learner says they would enjoy. Research links interests to performance and persistence only modestly (§9, P-07); reports must never present interest as proof of ability. *(Research-backed principle; wording is a design hypothesis.)*
2. **One response feeds exactly one channel.** No response may count in two channels. *(Provisional design hypothesis; enforced structurally by Task 1/2 routing.)*
3. **Career-fit evidence should come from independent ratings.** When forced-choice responses (single-select, scenario) are scored conventionally, the resulting scores can be ipsative and are suited to within-person description rather than comparison between people (§9, P-09). Specialised models such as Thurstonian IRT can recover normative information from forced-choice data, but only with an appropriate questionnaire design and calibration on real responses (§9, P-10). DevTrack has no such calibrated model and no pilot data, so the planned rule is a **conservative design choice**: interest-domain and construct fit use `rating` responses only; scenarios, comparisons and multi-select are **descriptive**. This choice could be revisited if a forced-choice design is later calibrated and validated (§10, U-13). *(Research-informed rationale; the rule itself is a provisional design decision **not yet enforced in code** — the Task 2 schema permits other types on ranked channels, so the future scoring task must enforce it. See §10, U-07.)*
4. **Experience never affects career fit or question selection.** *(Stakeholder requirement; partially enforced: experience questions cannot measure ranked targets in Task 2. Selection independence must be enforced when selection is built.)*
5. **Learning willingness never affects career fit or question selection.** *(Stakeholder requirement; career-fit exclusion enforced in Task 1/2.)*

---

## 5. Career-to-construct mapping

> **Everything in this section is a provisional design hypothesis.** No research source supports these specific mappings. They are starting points for expert review (§10, U-01) and must be tested against pilot data before any result is shown to students as more than illustrative.

### 5.1 Supporting taxonomies (provisional)

**Interest domains (15)** — measured only by the interest channel.

| ID (draft) | Plain-language description |
|---|---|
| D1 `ui_frontend` | Building screens people use in a web browser |
| D2 `visual_interaction_design` | Designing how a product looks and flows; studying users |
| D3 `mobile_apps` | Apps on phones: touch, device features, offline use |
| D4 `server_apis` | Behind-the-scenes logic, accounts, rules and connections between services |
| D5 `data_pipelines` | Moving, cleaning and storing large amounts of data reliably |
| D6 `ml_modeling` | Training and evaluating models that learn from data |
| D7 `ai_applications` | Building products on existing AI models: integrating and evaluating them |
| D8 `cloud_infrastructure` | Setting up servers, networks and capacity in the cloud |
| D9 `automation_reliability` | Automating releases, monitoring, keeping systems running |
| D10 `security_defense` | Protecting systems; finding and fixing weaknesses |
| D11 `quality_testing` | Designing checks; finding problems before users do |
| D12 `embedded_hardware` | Devices, sensors and the physical world |
| D13 `low_level_systems` | Operating systems, memory, raw performance |
| D14 `system_design` | How large systems fit together; trade-offs at scale |
| D15 `product_strategy` | Deciding what to build and why; priorities |

**Work-preference facets (6)** — measured only by the work-preference channel. Each is a preference *between two poles*, not a scale of "more is better".

| ID (draft) | Low pole ↔ High pole |
|---|---|
| F1 `output_visibility` | Behind the scenes ↔ visible, user-facing results |
| F2 `work_rhythm` | Planned and steady ↔ reactive, incident-driven |
| F3 `problem_shape` | Well-defined tasks ↔ open-ended exploration |
| F4 `scope` | Deep specialisation ↔ broad across many parts |
| F5 `role_focus` | Hands-on building ↔ coordinating and deciding |
| F6 `feedback_horizon` | Immediate visible feedback ↔ long-horizon outcomes |

### 5.2 Mapping notation

The V2 contract uses **categorical** relevance only — no numbers:

- **P (primary hypothesis):** expected to help distinguish this career from others.
- **S (secondary hypothesis):** expected to be relevant but less distinctive.
- **Unlisted ≠ irrelevant.** Collaboration, curiosity and attention matter in every technology career. Tiers mark *candidate differentiating evidence*, not job requirements.
- **Facet targets L / M / H** describe the *typical* working conditions of the direction, not what a person must prefer.

How tiers will be converted to scoring (if at all) is **not decided here** (§10, U-05). Earlier planning placeholders (e.g. P = 3, S = 1; L/M/H = 0.2/0.5/0.8) are **not adopted** by this blueprint.

### 5.3 Consolidated candidate mapping

Construct codes: AN analytical, CR creative, LO logical, SY systematic, AD attention to detail, UE user empathy, TC technical curiosity, CC collaboration & communication. Learning willingness (LW) is reported for every learner and mapped to no career.

| Career | Interest domains P / S | Constructs P / S | Facets F1–F6 | Experience | LW |
|---|---|---|---|---|---|
| Frontend Engineer | D1 / D2, D4 | UE, AD / CR, LO | H M M M L L | reported only | reported only |
| Backend Engineer | D4 / D5, D14 | LO, SY / AD, AN | L M M M L M | reported only | reported only |
| Full Stack Engineer | D1 + D4 / D5 | LO, UE / TC, SY | M M M **H** L L | reported only | reported only |
| AI Engineer | D7 / D4, D6, D15 | CR, TC / LO, UE | M M H M L L | reported only | reported only |
| ML Engineer | D6 / D5, D7 | AN, LO / TC, AD | L L H **L** L **H** | reported only | reported only |
| Data Engineer | D5 / D4, D8 | SY, AD / AN, LO | L M L L L M | reported only | reported only |
| Cloud Engineer | D8 / D9, D10 | SY, TC / AD, LO | L M L H L M | reported only | reported only |
| Cybersecurity | D10 / D13, D8 | AN, AD / TC, LO | L **H** H M L M | reported only | reported only |
| QA/Testing | D11 / D1, D9 | AD, SY / UE, AN | M L L H L L | reported only | reported only |
| Embedded or IoT | D12 / D13 | TC, LO / AD, SY | M M M M L L | reported only | reported only |
| Systems Programmer | D13 / D12, D14 | LO, AD / TC, AN | L L M **L** L H | reported only | reported only |
| Systems Architect | D14 / D8, D4, D10 | SY, AN / CC, LO | L L M **H** **H** H | reported only | reported only |
| Product Management | D15 / D2 | UE, CC / AN, CR | H M H H **H** M | reported only | reported only |
| UI/UX Design | D2 / D15, D1 | UE, CR / CC, AN | H L H M M L | reported only | reported only |
| DevOps / Platform | D9 / D8, D11 | SY, AD / CC, TC | L **H** L H L M | reported only | reported only |
| Mobile Engineering | D3 / D1, D4 | UE, AD / CR, TC | H M M M L L | reported only | reported only |

Bold facet values mark the facet expected to distinguish a career from its closest alternative (§6).

**Contract check (2026-12-18):** this table was converted in memory into a V2 configuration and passed `validateV2Config` from Task 1 (≥1 P domain, ≥1 P construct, complete facet targets, learning willingness never weighted). The same check found:

- all 16 careers have **distinct interest-domain profiles**;
- **identical facet rows:** Frontend Engineer = Mobile Engineering;
- **identical primary-construct sets:** Frontend = Mobile (UE, AD); **Data Engineer = QA/Testing = DevOps/Platform (SY, AD)**.

These overlaps are intentional consequences of the hypotheses, not errors, but they mean those careers can only be separated by interest-domain evidence and (except FE/Mobile) facets.

### 5.4 Per-career rationale (provisional)

For each career: why the listed constructs may matter, what could distinguish it, and which distinctions need dedicated questions.

**Frontend Engineer.** UE: interfaces are used directly by people. AD: small visual or behavioural inconsistencies are visible to users. CR/LO: designing interactions and implementing their behaviour. *Distinguishing evidence:* interest in D1 above D3 (Mobile) and above D2 (designing rather than building). *Needs dedicated questions:* FE vs Mobile (D1 vs D3 contrast); FE vs UI/UX (build vs design); FE vs Full Stack (breadth, F4).

**Backend Engineer.** LO/SY: rules and structured services. AD/AN: correctness and diagnosing failures. *Distinguishing evidence:* D4 interest with low F1 (behind the scenes). *Dedicated questions:* BE vs Data Engineer (D4 vs D5); BE vs Systems Architect (building vs deciding, F5).

**Full Stack Engineer.** Not an average of FE and BE. The hypothesis is a **pattern**: balanced interest in both D1 and D4 *plus* a preference for breadth (F4 high). *Shared constructs:* LO with Backend, UE with Frontend. *Dedicated questions:* breadth-vs-depth facet items; D1 vs D4 balance. *Known limitation:* an undecided learner and a breadth-seeking learner can produce the same pattern; results should present FE/FS/BE as a related group when evidence does not separate them (§6).

**AI Engineer.** CR/TC: inventing product uses of existing models; curiosity about how they behave. LO/UE: integrating models into products that people use. *Distinguishing evidence:* D7 over D6; immediate feedback (F6 low). *Dedicated questions:* AI vs ML contrast (apply existing models vs train/evaluate models).

**ML Engineer.** AN/LO: experiments, evaluation and reasoning about results. TC/AD: understanding model behaviour; careful evaluation. *Distinguishing evidence:* D6 over D7 and D5; depth (F4 low); long-horizon outcomes (F6 high). *Dedicated questions:* AI vs ML; ML vs Data Engineer.

**Data Engineer.** SY/AD: reliable, repeatable data flows; data quality. AN/LO: diagnosing pipeline issues. *Distinguishing evidence:* D5 over D4 and D6; well-defined tasks (F3 low). *Dedicated questions:* DE vs Backend; DE vs ML; DE vs DevOps (constructs overlap — rely on domain and facets).

**Cloud Engineer.** SY/TC: structured infrastructure; curiosity about how systems run. *Distinguishing evidence:* D8 over D9; less reactive rhythm than DevOps (F2). *Dedicated questions:* Cloud vs DevOps/Platform — **heavy expected overlap**; present as a related group when not separated.

**Cybersecurity.** AN/AD: investigating and noticing anomalies. TC/LO: understanding how systems can fail. *Distinguishing evidence:* D10; reactive rhythm (F2 high); open-ended problems (F3 high). *Dedicated questions:* Security vs QA (adversarial protection vs correctness checking).

**QA/Testing.** AD/SY: careful, repeatable checking. UE/AN: thinking like a user; diagnosing failures. *Distinguishing evidence:* D11; well-defined tasks (F3 low); planned rhythm (F2 low). Its primary constructs (SY, AD) are the same as Data Engineer and DevOps, so separation from those relies on interest and facets. *Dedicated questions:* QA vs Security; QA vs DevOps (testing vs delivery pipelines); QA vs Data Engineer.

**Embedded or IoT.** TC/LO: how devices work; precise control logic. *Distinguishing evidence:* D12 over D13; tangible output (F1 medium). *Dedicated questions:* Embedded vs Systems Programmer (physical devices vs general low-level software).

**Systems Programmer.** LO/AD: precise low-level correctness. TC/AN: understanding internals; performance diagnosis. *Distinguishing evidence:* D13; depth (F4 low); long-horizon work (F6 high). *Dedicated questions:* SysProg vs Embedded; **SysProg vs Systems Architect (building components vs designing whole systems)**.

**Systems Architect.** SY/AN: structure and trade-off analysis. CC/LO: explaining decisions; reasoning about consequences. *Distinguishing evidence:* D14; breadth and deciding (F4, F5 high). *Dedicated questions:* Architect vs Backend; Architect vs PM (technical vs product decisions). *Framing:* a direction to grow toward; beginner answers indicate interest only.

**Product Management.** UE/CC: understanding users and communicating across teams. AN/CR: weighing evidence and generating options. **Not programming-focused** — no construct or domain implies coding. *Distinguishing evidence:* D15; deciding role (F5 high). *Dedicated questions:* PM vs UI/UX; PM vs Architect.

**UI/UX Design.** UE/CR: understanding people and creating designs. CC/AN: presenting and evaluating design choices. *Distinguishing evidence:* D2 over D1 and D15. *Dedicated questions:* UI/UX vs Frontend (design vs build); UI/UX vs PM.

**DevOps / Platform Engineering.** SY/AD: automated, repeatable delivery; reliability. CC/TC: supporting other engineers; understanding systems. *Distinguishing evidence:* D9 over D8; reactive rhythm (F2 high). *Dedicated questions:* DevOps vs Cloud; DevOps vs QA.

**Mobile Engineering.** UE/AD: hands-on user interaction; polish. CR/TC: device features and creative interaction. *Distinguishing evidence:* D3 over D1. *Dedicated questions:* Mobile vs Frontend — in the current candidate mapping their **primary constructs and all six facet targets are identical**, so the proposed distinction rests **entirely on interest in mobile versus web activities** (D3 vs D1). If pilot evidence shows these cannot be separated reliably, they should be reported as a related career group (§6.1).

### 5.5 Shared constructs

| Construct | Careers with P or S tier (candidate) | Implication |
|---|---|---|
| AN analytical | BE, ML, DE, Sec, QA, SysProg, Arch, PM, UX | Broadly shared — weak differentiator alone |
| CR creative | FE, AI, PM, UX, Mobile | Distinguishes product-facing directions |
| LO logical | FE, BE, FS, AI, ML, DE, Cloud, Sec, Emb, SysProg, Arch | Very broadly shared — weak differentiator alone |
| SY systematic | BE, FS, DE, Cloud, QA, Emb, Arch, DevOps | Infrastructure and process directions |
| AD attention to detail | FE, BE, ML, DE, Cloud, Sec, QA, Emb, SysProg, DevOps, Mobile | Very broadly shared |
| UE user empathy | FE, FS, AI, QA, PM, UX, Mobile | Distinguishes user-facing directions |
| TC technical curiosity | FS, AI, ML, Cloud, Sec, Emb, SysProg, DevOps, Mobile | Broadly shared |
| CC collaboration & communication | Arch, PM, UX, DevOps | Tier marks distinctiveness only — collaboration matters in all careers |
| LW learning willingness | **none (report only)** | — |

**Implication:** constructs alone cannot separate most careers; interest domains carry most of the differentiating evidence. This is a design hypothesis to test in the pilot.

---

## 6. Career differentiation matrix

For each important pair: which evidence is expected to separate them, and whether dedicated questions are needed. "Not separated" means the candidate mapping gives the same or nearly the same profile on that channel.

| Pair | Interest (domains) | Thinking (constructs) | Work (facets) | Dedicated questions needed | Expected separability |
|---|---|---|---|---|---|
| **AI vs ML Engineer** | D7 vs D6 | CR, TC vs AN, LO | F4 M vs L; F6 L vs H | Yes — apply vs train/evaluate models | Moderate (hypothesis) |
| **Cloud vs DevOps/Platform** | D8 vs D9 | SY, TC vs SY, AD | F2 M vs H | Yes — provision infrastructure vs automate delivery | **Low — report as related group if unresolved** |
| **Systems Programmer vs Systems Architect** | D13 vs D14 | LO, AD vs SY, AN | F4 L vs H; F5 L vs H | Yes — build components vs design systems | Moderate |
| **Full Stack vs Frontend vs Backend** | D1+D4 vs D1 vs D4 (a pattern, not a unique domain) | LO, UE vs UE, AD vs LO, SY | F4 H vs M vs M | Yes — breadth items; D1/D4 balance | **Low–moderate — report as related group when evidence is close** |
| **Frontend vs Mobile** | D1 vs D3 — the **only** proposed distinction | **Not separated (identical P: UE, AD; S differ only LO vs TC)** | **Not separated (identical rows)** | Yes — web vs mobile activity contrast | **Low — interest only; report as related group if unresolved (§6.1)** |
| Frontend vs UI/UX | D1 vs D2 | UE, AD vs UE, CR | F5 L vs M | Yes — build vs design | Moderate |
| UI/UX vs Product Management | D2 vs D15 | UE, CR vs UE, CC | F5 M vs H | Yes — how it looks/flows vs what and why | Moderate |
| Product Management vs Systems Architect | D15 vs D14 | UE, CC vs SY, AN | F1 H vs L | Yes — product vs technical decisions | Moderate–high |
| Backend vs Data Engineer | D4 vs D5 | LO, SY vs SY, AD | Small differences | Yes | Moderate |
| ML vs Data Engineer | D6 vs D5 | AN, LO vs SY, AD | F3 H vs L | Yes | Moderate |
| Data Engineer vs DevOps | D5 vs D9 | **Not separated (same P: SY, AD)** | F2 M vs H; F4 L vs H | Yes | Relies on interest and facets |
| QA/Testing vs DevOps | D11 vs D9 | **Not separated (same P: SY, AD)** | F2 L vs H; F1 M vs L | Yes — verify software vs automate delivery | Relies on interest and facets |
| QA/Testing vs Data Engineer | D11 vs D5 | **Not separated (same P: SY, AD)** | F1 M vs L; F4 H vs L | Yes | Relies on interest and facets |
| Cybersecurity vs QA | D10 vs D11 | AN, AD vs AD, SY | F2 H vs L; F3 H vs L | Yes — protect vs verify | Moderate–high |
| Embedded vs Systems Programmer | D12 vs D13 | TC, LO vs LO, AD | F1 M vs L; F6 L vs H | Yes — devices vs general low-level | Moderate |
| Backend vs Systems Architect | D4 vs D14 | LO, SY vs SY, AN | F4, F5 | Yes — build vs decide | Moderate |

"Expected separability" is a qualitative design judgement only. Actual separability can only be estimated from pilot data (§10, V-08).

### 6.1 Related career groups

Some directions may not be separable with the available evidence. Rather than forcing an artificial distinction, the blueprint proposes reporting them as **related career groups** when evidence does not separate them, with a plain explanation of what does and does not differ.

| Candidate group | Why it may be needed | What would justify keeping them separate |
|---|---|---|
| Frontend / Mobile | Identical primary constructs and facet targets; distinction relies only on web vs mobile interest | Pilot evidence that learners' web and mobile interest responses differ consistently enough to separate the two |
| Frontend / Full Stack / Backend | Full Stack is a pattern (balanced D1 + D4 interest plus breadth), not a unique domain | Pilot evidence that breadth preference and D1/D4 balance separate the three |
| Cloud / DevOps-Platform | Shared primary construct (SY); heavily overlapping interest areas | Pilot evidence that D8 vs D9 interest and work-rhythm preference separate them |
| Data Engineer / QA-Testing / DevOps-Platform | Identical primary constructs (SY, AD) | Separation through interest domains and facets in pilot data |

The rule for deciding when evidence is "insufficient" is **not defined here** — it requires pilot data and must not be an invented threshold (§10, U-12).

---

## 7. Question-format specifications

Uses only the five Task 2 question types: `rating`, `single_select`, `multi_select`, `scenario`, `experience`. This section specifies **objectives and formats**, not questions.

### 7.1 Four purposes

| Purpose | Channels | Formats | Used for career fit? |
|---|---|---|---|
| **A. Career-fit evidence** | Interest, thinking preferences, work preferences | `rating` | **Candidate** — subject to validation |
| **B. Descriptive insight** | Interest, thinking preferences, work preferences | `scenario`, `single_select` (pairwise comparisons), `multi_select` | **No** — shown as examples and context |
| **C. Experience exploration** | Experience | `experience` (must include "Not tried yet") | **No** — starting-point context only |
| **D. Learning-willingness report** | Learning willingness | `rating`, `scenario` | **No** — separate learning profile |

### 7.2 Specification by channel

| Channel | Objective | Format and structure | Writing rules |
|---|---|---|---|
| Interest | Estimate how much the learner would like activities in each domain | `rating`: one plain-language activity statement per item; one domain per statement; agreement scale | Describe the *activity*, not the job title; no jargon; no knowledge needed to judge liking it |
| Interest (descriptive) | Show the learner's choice between close directions | `single_select` with two options, each measuring a different domain (comparison); `multi_select` with a "none of these" option | Options equally attractive; never mark a correct option (blocked by Task 2) |
| Thinking preferences | Estimate preference for each construct | `rating`: one construct per statement. Whether to include reverse-keyed statements (agreeing indicates *less* of the construct; recorded as pole `low`) is **unresolved** (§10, U-10); if any are written, Task 2 requires a `rubric.keyingRationale` | Ask about *preference*, never set a problem to solve |
| Thinking (descriptive) | Illustrate how the learner approaches a situation | `scenario`: everyday context; each option measures a different construct | Options must not include a "best" answer; avoid technical settings beginners cannot picture |
| Work preferences | Locate the learner between the poles of each facet | `rating` measuring the low or high pole; `scenario` contrasting two poles of one facet. A statement for a facet's low pole is **not** reverse keying — both poles are substantive preferences — so no keying rationale is required | Both poles described as acceptable |
| Learning willingness | Describe persistence with new learning | `rating`; `scenario` with options at high and low poles | Non-judgemental wording; report as a profile, never as a grade |
| Experience | Record what the learner has already tried | `experience` per domain with categorical levels including `not_tried_yet` | "Not tried yet" is the first, neutral option; no scores (blocked by Task 2) |

### 7.3 Construct-specific format guidance

| Construct | Career-fit format | Descriptive format | Special caution |
|---|---|---|---|
| Analytical | rating | scenario | Avoid maths framing |
| Creative | rating | scenario | Avoid "artistic" framing |
| Logical | rating | scenario | Never include a puzzle to solve |
| Systematic | rating | scenario | Separate from tidiness |
| Attention to detail | rating | scenario | Very high desirability risk; whether reverse-keyed statements should be used to address it is unresolved (§10, U-10) |
| User empathy | rating | scenario | Check for group differences in pilot |
| Technical curiosity | rating | scenario | No technical vocabulary |
| Collaboration & communication | rating | scenario | Separate from extraversion |
| Learning willingness | rating (report) | scenario (report) | Never career fit |

### 7.4 Multi-select "none of these" behaviour (response rule enforced; interface rule pending)

For every `multi_select` question that includes a "none of these" option:

1. Selecting **"none of these" must be mutually exclusive** with every other option: it cannot be submitted together with any other selection.
2. Selecting **any other option must clear "none of these"** if it was selected.
3. Selecting **"none of these" must clear every other selection** made earlier. *(Added at the Task 3B audit closure: the interface behaviour in this direction was previously implied by rule 1 but not stated.)*

This is a **response-validation and user-interface requirement**. The Task 2 schema and validator check only the *question definition* (at most one none option, identified by `isNoneOption: true`, which must not measure anything; and the `maxSelections` limit). Since Task 4, the response validator (`src/v2/config/responseValidator.ts`) enforces rule 1 for every submitted answer: a response that selects "none of these" together with another option is rejected, never repaired. Rules 2 and 3 (automatically clearing a conflicting selection) remain requirements for the future terminal interface (§10, U-11). The validator cannot implement them: it judges a submitted answer and never rewrites it.

### 7.5 Coverage requirements (qualitative)

- Every domain, ranked construct and facet must be measurable by **more than one independent statement**, so no conclusion rests on a single answer.
- Every pair in §6 marked "dedicated questions needed" must have comparison or scenario content written for it.
- Exact counts per target, per channel and per assessment are **not set here** — see §10, U-03 and U-04.

---

## 8. Beginner-fairness safeguards

| # | Safeguard | Basis | Enforcement status |
|---|---|---|---|
| S-1 | No question may require programming knowledge to answer (except experience questions, which ask what was tried, with "Not tried yet" available) | Stakeholder requirement; fairness principle (§9, P-02) | **Partly enforced:** Task 2 blocks correct answers and scoring fields; jargon/knowledge content needs review workflow and future bank lint |
| S-2 | "Not tried yet" is a valid, neutral experience response | Stakeholder requirement | **Enforced:** Task 2 requires a `not_tried_yet` option and blocks scores on experience options |
| S-3 | Experience never contributes to career fit | Stakeholder requirement | **Enforced structurally:** experience questions cannot measure ranked targets (Task 2). Scoring must also exclude it (future) |
| S-4 | Experience and learning willingness never influence which questions are asked | Design hypothesis (prevents indirect influence) | **Not yet enforceable** — no selection logic exists; must be tested when built |
| S-5 | Learning willingness is reported separately and never weights careers | Stakeholder requirement | **Enforced** in Task 1 and Task 2 |
| S-6 | Academic marks, CGPA and qualifications are never collected or used | Stakeholder requirement | **Not yet enforced automatically**; requires review checklist and future bank lint. *2026-12-19:* the bank coverage analysis flags academic-record words in question text (`src/v2/analysis/bankCoverage.ts`); this is a screening aid, not enforcement |
| S-7 | Interest is reported as interest, not ability | Research-backed principle (§9, P-07) | Report-wording requirement (future) |
| S-8 | No answer is "right" in opinion questions | Stakeholder requirement | **Enforced:** Task 2 blocks correct-answer fields and requires alternative targets in choice questions |
| S-9 | Plain language at a defined reading level | Fairness/accessibility principle (§9, P-02, P-11) | **Unresolved:** reading level not yet set |
| S-10 | Group-difference monitoring (e.g. by gender) of items and results | Research-backed risk (§9, P-08); fairness standard (P-02) | **Requires pilot data** |
| S-11 | Every report states limitations and non-intended uses | Official-framework-backed (P-01, P-04) | Future report task |
| S-12 | No career is ever removed from consideration based on early answers | Design hypothesis | Future selection task |

---

## 9. Research provenance register

**Verification note (2026-12-18).** Bibliographic details below were checked against publisher, PubMed, O\*NET Center, AERA/APA/NCME or ITC/ATP pages during this task. **Page-level and section-level citations inside the full documents were not extracted** (PDF text extraction was not available in this environment). Where a section is named, it is the chapter or report title only. Anything not confirmed is marked "not verified".

**No source below validates DevTrack's 16 careers, its mappings or its questions.**

| ID | Decision or claim | Source | Year | URL / DOI | Location | What it actually supports | Limitations for DevTrack | Classification |
|---|---|---|---|---|---|---|---|---|
| P-01 | Intended interpretations and uses must be stated, and validity evidence must be gathered for those interpretations | AERA, APA & NCME, *Standards for Educational and Psychological Testing* | 2014 | https://www.testingstandards.net/open-access-files.html | Part I, Ch. 1 "Validity" (chapter-level; specific standard numbers not verified) | Validity concerns interpretations and uses, supported by accumulated evidence | General framework; says nothing about DevTrack's content | Official-framework-backed |
| P-02 | Fairness must be considered for all test takers; avoid construct-irrelevant barriers (e.g. requiring knowledge not part of what is measured) | Same as P-01 | 2014 | As P-01 | Part I, "Fairness in Testing" chapter (chapter-level) | Fairness as a foundational concern alongside validity and reliability | Does not specify DevTrack's safeguards; those are design choices | Official-framework-backed (principle); safeguards are provisional design hypotheses |
| P-03 | Reliability/precision of reported scores must be evaluated | Same as P-01 | 2014 | As P-01 | Part I, "Reliability/Precision and Errors of Measurement" chapter (chapter-level) | Need for precision evidence for reported scores | DevTrack has **no** reliability evidence yet | Official-framework-backed (requirement); DevTrack status **Unresolved** |
| P-04 | Specify purpose, population, constructs and test specifications before writing items | Same as P-01 | 2014 | As P-01 | Part II "Operations", "Test Design and Development" chapter (chapter-level) | This blueprint's role as a design specification | Chapter-level only; no specific standard quoted | Official-framework-backed |
| P-05 | Interest inventories are suited to educational planning, career exploration and guidance | Rounds, J., Hoff, K., & Lewis, P. (Eds.), *O\*NET Interest Profiler Manual*, U.S. Dept. of Labor, ETA | 2021 (March) | https://www.onetcenter.org/reports/IP_Manual.html (PDF: https://www.onetcenter.org/dl_files/IP_Manual.pdf) | Report landing page statement: "designed for use in educational planning, career exploration, and career guidance" | Exploration framing of DevTrack (§1.1) | Describes O\*NET's RIASEC instrument, not DevTrack; O\*NET items must not be copied | Official-framework-backed (for framing only) |
| P-06 | Short interest scales can be built through iterative item selection with expert judges, then evaluated for reliability and validity | Rounds, J., Su, R., Lewis, P., & Rivkin, D., *O\*NET Interest Profiler Short Form Psychometric Characteristics: Summary* | 2010 (Feb.) | https://www.onetcenter.org/reports/IPSF_Psychometric.html (PDF: https://www.onetcenter.org/dl_files/IPSF_Psychometric.pdf) | Summary page (method details in full PDF — not verified) | General approach: expert review + empirical item evaluation (§10 validation plan) | Applies to RIASEC scales, not DevTrack constructs | Official-framework-backed (method precedent) |
| P-07 | Interests relate to performance and persistence, but only modestly; congruence measures relate more strongly than interest scores alone | Nye, C. D., Su, R., Rounds, J., & Drasgow, F., "Vocational Interests and Performance: A Quantitative Summary of Over 60 Years of Research," *Perspectives on Psychological Science*, 7(4), 384–403 | 2012 | https://doi.org/10.1177/1745691612449021 | Abstract-level findings (as reported by publisher/repository summaries) | Interest is meaningful evidence but **not proof of ability** (S-7) | Meta-analysis of general populations; not technology-career-specific | Research-backed |
| P-08 | Large average sex differences exist in vocational interests (notably a things–people dimension), so interest-based results can reproduce group patterns | Su, R., Rounds, J., & Armstrong, P. I., "Men and things, women and people: A meta-analysis of sex differences in interests," *Psychological Bulletin*, 135(6), 859–884 | 2009 | https://doi.org/10.1037/a0017364 (PubMed 19883140) | Abstract | Need for group-difference monitoring and careful wording (S-10) | Inventory-based, mostly Western samples; does not show DevTrack items are biased | Research-backed (risk) |
| P-09 | Forced-choice formats differ: Hicks distinguishes normative, ipsative and quasi-ipsative (forced-choice normative) measures. Fully ipsative scores (e.g. from conventional scoring where each person's totals are constrained) support within-person comparison rather than comparison between people | Hicks, L. E., "Some properties of ipsative, normative, and forced-choice normative measures," *Psychological Bulletin*, 74, 167–184 | 1970 | DOI not verified | Citation and this characterisation verified via secondary sources only | Caution about conventionally scored forced-choice data; rationale for the conservative choice in §4.1 rule 3 | Not read in full in this task; does **not** show that every forced-choice format is limited to within-person comparison | Research-backed (citation verified secondarily) |
| P-10 | Conventionally scored forced-choice questionnaires produce ipsative data that distort scale relationships; a Thurstonian IRT model can recover normative information from suitably designed forced-choice questionnaires | Brown, A., & Maydeu-Olivares, A., "Item Response Modeling of Forced-Choice Questionnaires," *Educational and Psychological Measurement*, 71(3), 460–502 | 2011 | https://doi.org/10.1177/0013164410375112 | Abstract | Forced-choice data are not inherently unusable for between-person comparison; DevTrack's descriptive-only treatment is a conservative choice given no calibrated model | Requires an appropriate design and calibration on response data, neither of which DevTrack has | Research-backed |
| P-11 | Technology-based assessment should address design, accessibility, fairness, privacy, security and technical quality | ITC & ATP, *Guidelines for Technology-Based Assessment*, Version 1.1 | 2025 (July) | https://www.testpublishers.org/assets/TBA%20Guidelines%20ver%201.1%20July%202025.pdf (as linked by a secondary source; original 2022 edition also exists) | Document-level only; sections not verified | General good practice for DevTrack's digital delivery | Non-binding, advisory; section content not checked in this task | Official-framework-backed (general) |
| P-12 | Validity is a property of score interpretations, examined through several aspects of evidence | Messick, S., "Validity of Psychological Assessment…," *American Psychologist*, 50(9), 741–749 | 1995 | DOI not verified | Bibliographic record | Framing of §10 validation plan | Conceptual paper | Research-backed (conceptual) |
| P-13 | Adaptive item selection can incorporate content-balancing constraints | Kingsbury, G. G., & Zara, A. R., "Procedures for Selecting Items for Computerized Adaptive Tests," *Applied Measurement in Education*, 2(4), 359–375 | 1989 | https://doi.org/10.1207/s15324818ame0204_6 — journal, volume, issue, pages and DOI confirmed against the Crossref record (2026-12-18) | Abstract (via ERIC-derived record) | Future selection constraints (not designed here) | IRT-based CAT context; DevTrack has no calibrated items | Research-backed (bibliographic details verified; full text not read) |
| P-14 | 16 career directions, their definitions, domains, facets and P/S/L/M/H mappings | None | — | — | — | — | No source supports these specific mappings | **Provisional design hypothesis** |
| P-15 | Learning willingness, experience and academic records excluded from career fit | Stakeholder policy; consistent with fairness principle (P-02) | — | — | — | Policy choice | Not a research finding | **Provisional design hypothesis** (policy) |
| P-16 | Include some reverse-keyed statements (for a domain or construct: statements measuring its `low` pole) as one possible way to reduce or detect agreement bias | Commonly recommended survey practice | — | **Citation not verified in this task** | — | — | Not guaranteed to remove acquiescence; reverse-worded statements can introduce comprehension and wording effects. Needs a verified source, cognitive interviews and pilot analysis | **Unresolved** (citation and evidence pending) |
| P-17 | Bank of about 250–450 items, about 50 administered per learner | Planning assumption | — | — | — | — | No evidence yet (§10) | **Unresolved** |

---

## 10. Unresolved decisions and validation requirements

### 10.1 Unresolved decisions

| ID | Decision | Why unresolved | Needed to resolve |
|---|---|---|---|
| U-01 | Career mappings (§5) | No research support | Named expert reviewers; structured review (e.g. independent ratings by several practitioners, then discussion); record agreement and changes |
| U-02 | Career definitions (§2) and domain/facet lists (§5.1) | Practitioner input not yet collected | Practitioner review for DevTrack's target region |
| U-03 | Bank size (planning: ~250–450) | No item statistics. *2026-12-19:* the sample bank has 220 draft questions (research doc §20.5), an engineering product target, not a justified size | See §10.3 |
| U-04 | Administered length (planning: ~50) and any core/adaptive split | No burden or precision data. *2026-12-19:* the sample forms have 34, 72 and 86 questions (engineering choices for testing, not recommended lengths) | See §10.3 |
| U-05 | Whether and how P/S tiers and L/M/H targets become numbers | Any numbers would be invented now. *2026-12-19:* an opt-in experimental calculation mode uses tiers only to group inputs and counts every input equally; M targets are left out. This does not resolve U-05 (research doc §20.5; `docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md`, CD-3) | Pilot data and expert judgement; document as configuration with provenance |
| U-06 | Reading level, language, cultural review | Population not fully defined | Stakeholder decision |
| U-07 | Ratings-only rule for career-fit evidence | Design decision; not enforced in Task 2 schema. **Enforced in Task 6 evidence processing** (2026-12-18, `src/v2/evidence/evidenceProfile.ts`) | Keep enforced in any future scoring; revisit only with a calibrated forced-choice design (U-13) |
| U-08 | Review workflow (who reviews, how many) | Reviewers not named | Stakeholder decision |
| U-09 | Report wording for uncertainty and limitations | Not designed yet | Report design task |
| U-10 | Whether and how to use reverse-keyed statements (P-16): ratings where agreeing indicates *less* of a domain or construct. A facet statement keyed to the facet's low pole is not reverse keying and is not affected by this decision | Citation not verified; may not remove acquiescence and may add comprehension/wording effects | Verified methodological source; cognitive interviews with beginners (V-02); pilot comparison of regular and reverse-keyed statements (V-03, V-04) |
| U-11 | Enforcement of multi-select "none of these" exclusivity (§7.4) | **Resolved in engineering:** Task 4 rejects submitted answers that combine "none of these" with another option; rules 2 and 3 (automatic clearing) are implemented in `src/v2/session/multiSelect.ts` and used by the terminal journey (2026-12-18) | Usability check with students (Stage B/C) |
| U-12 | When to report careers as a related group instead of separately (§6.1) | Any numeric rule now would be an invented threshold. A provisional categorical engineering rule (explore together unless every distinguishing answer points one way) is in the prototype; see research doc §20.4, ER-5 | Pilot data on separability (V-08) and an agreed, documented rule |
| U-13 | Whether forced-choice responses could ever contribute to career fit (§4.1 rule 3) | Would need a suitable questionnaire design and a calibrated model such as Thurstonian IRT (P-10) | Specialist psychometric design, calibration data and validation; until then forced-choice stays descriptive |

Earlier planning discussions produced numerical placeholders (e.g. a 50-screen session, 103 statements, a 299-item bank, tier and facet number mappings). **This blueprint does not adopt them.** They remain planning arithmetic only until supported by the evidence below.

### 10.2 Validation requirements (before results are presented as more than illustrative)

| ID | Evidence needed | Purpose | Source of principle |
|---|---|---|---|
| V-01 | Expert content review of every question against its rubric and construct definition | Content evidence | P-01, P-04, P-06 |
| V-02 | Cognitive interviews / think-alouds with beginners | Check that wording is understood as intended and needs no technical knowledge | P-02 |
| V-03 | Pilot item statistics: response distributions, unused options, item–construct relationships | Identify weak or confusing items | P-06 |
| V-04 | Internal-structure evidence: do statements for the same construct/domain hang together, and are constructs distinguishable? | Supports construct definitions (§3) | P-01, P-03 |
| V-05 | Reliability/precision of every reported score (e.g. internal consistency, test–retest stability) | Required before reporting scores as meaningful | P-03 |
| V-06 | Group-difference analysis (e.g. by gender, prior experience, language background) for items and results | Fairness | P-02, P-08 |
| V-07 | Relations to other variables (e.g. agreement with an established interest inventory; later, learner satisfaction or persistence) | External validity evidence | P-01, P-07, P-12 |
| V-08 | Separability of close career pairs (§6) in real data | Confirms whether distinctions are measurable | P-14 |
| V-09 | Consequences review: how learners interpret and act on reports | Use-related validity evidence | P-12 |

### 10.3 Evidence needed to set bank size and assessment length

Bank size and length **cannot be justified yet**. The following evidence would allow a defensible decision:

1. **Coverage requirements** — after expert review fixes the final domains, constructs and facets, the minimum number of independent statements per target needed for content coverage.
2. **Item quality yield** — the proportion of drafted items that survive review and pilot analysis (to size the drafting effort).
3. **Precision vs length** — how the precision of each reported score changes as statements are added (from pilot data; e.g. reliability by number of items).
4. **Learner burden** — completion time, drop-out rate and reported fatigue at different lengths, measured in the pilot.
5. **Exposure and reuse** — for any adaptive design, how often each item would be seen; requires a selection design and simulation (not in this task).
6. **Ranking stability** — how much career ordering changes when individual answers change, as a descriptive diagnostic (not reliability).
7. **Purpose-based sufficiency** — exploration guidance needs less precision than high-stakes decisions; the acceptable level must be agreed explicitly.

Until then, the 250–450 bank and ~50 administered questions remain **planning assumptions** (P-17).

---

## Appendix A — Relationship to the V2 contracts

| Blueprint element | V2 contract | Status |
|---|---|---|
| Five evidence channels | `SCORING_CHANNELS` = domain, construct, facet, learning, experience | Consistent (naming differs: Interest = `domain`, Thinking preferences = `construct`, Work preferences = `facet`) |
| Nine constructs | `constructs` collection (config-driven) | Consistent |
| Learning willingness report-only | `reportedConstructId` on the learning evidence type; Task 1/2 validators block misuse | Consistent and enforced |
| P/S tiers, L/M/H facet targets | `domainTiers`, `constructTiers`, `facetTargets` | Consistent; values are provisional hypotheses |
| Five question types | `QUESTION_TYPES` | Consistent |
| Experience with "Not tried yet" | `EXPERIENCE_LEVELS`; `MISSING_NOT_TRIED_YET` rule | Consistent and enforced |
| Ratings-only career-fit evidence | Not represented in the schema; enforced in Task 6 evidence processing | **Closed in engineering** (U-07) |
| Academic-marks exclusion | Not represented in the schema | **Gap** — requires review checklist / future bank lint (S-6). *2026-12-19:* partly automated as a wording flag in the bank coverage analysis; the schema gap remains |
| Multi-select "none of these" exclusivity | Schema validates question definitions only (≤1 none option, no measurement on it); the Task 4 response validator rejects submitted answers that combine the none option with another option | **Closed in engineering** — automatic clearing implemented for the terminal (§7.4, U-11) |
| Reverse-keyed ratings | `rubric.keyingRationale` required for domain/construct ratings at the `low` pole; optional for facet ratings | Consistent since the Task 3B audit closure (§7.2, U-10) |
