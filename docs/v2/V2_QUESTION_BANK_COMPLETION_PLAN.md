# DevTrack V2: question bank completion plan and DRAFT expansion catalogue

**For:** Anna (decisions), content reviewers (later round) and the developer who will import approved items
**Date:** 2026-12-19, baseline `b87669a`

> **Every proposed question in this document is DRAFT — NOT REVIEWED.**
> - The proposals are **not** in the question bank and are **not** counted as authored questions.
> - None has been seen by an expert or a student.
> - Proposed IDs use the prefix `prop_` so they can never be mistaken for bank IDs.
> - Where a proposal depends on an undecided rule, the dependency is stated and alternatives are offered. No undecided option has been silently chosen.

---

## 1. Verified starting point

Re-measured with `node src/v2/cli/masterBank.ts` and `node src/v2/cli/questionQualityAudit.ts`.

| Measure | Count |
|---|---|
| Authored questions in the bank | 220 |
| Structurally valid | 220 |
| Placed in an R2.1 slot | 186 |
| Authored but unplaced | 34 |
| Expert-reviewed / pilot-tested | 0 / 0 |
| R2.1 slots still empty | **134** (157 if every pool needs distinct similarity groups) |
| **Draft proposals in this document** | **117** (not in the bank) |
| Slots deliberately left without a proposal | 17 interest reserve slots, because their purpose is undecided (#2) |

## 2. Status of the 220 existing questions

These categories come from the developer audit (`docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`). They are **not** expert verdicts. A question can be in more than one category.

| Category | Count | Which questions | What happens next |
|---|---|---|---|
| **Usable as currently written** (no developer finding, not in a near-duplicate group) | 90: 83 placed and 7 unplaced | Listed in the quality audit §7 | Expert review like every other item |
| **Need revision** (confirmed defect or potential concern) | 81 | 13 with a confirmed defect; 68 with a concern only | Revise after Anna approves editing; the scale decision (#6) comes first |
| **Need expert judgement** | 29 | Quality audit §6 | Into the expert review packet (P2) |
| **Need relocation** (authored but unplaced) | 34 | 14 `cmp_*`, 16 `scn_*`, 4 `pick_*` | See §2.1 |
| **Redundant** (beyond the first item of each near-duplicate group) | 23 | Quality audit §4, groups G01–G22 | Reviewers confirm the groups; then either keep one per group per pool or assign distinct similarity groups |
| **Depend on an unresolved decision** | All 81 non-interest ratings (#6), 19 descriptive "interest" items (RD-9, RD-11), all interest items (#10 profiles) | — | Wait for decisions |

### 2.1 Relocation options for the 34 unplaced questions (RD-11, RD-9)

| Items | Option 1 | Option 2 | Option 3 |
|---|---|---|---|
| 6 `cmp_*` items covering designated pairs: `cmp_ai_vs_ml` (P1), `cmp_cloud_vs_devops` (P2), `cmp_sysprog_vs_sysarch` (P3), `cmp_web_vs_mobile` (P4), `cmp_qa_vs_devops` (P7), `cmp_app_layer` (P5 / P6) | Revise each into a contrastive scenario, adding a situation and a "both" option. It would then fill a contrastive slot instead of one of the drafts in §4 | Keep as descriptive comparisons outside the 320 | Retire |
| 8 other `cmp_*` items: not designated pairs | Keep as descriptive comparisons | Retire | — |
| 16 `scn_*` items: thinking, work-style, learning and interest scenarios | Keep as descriptive scenarios outside the 320 (R2.1 has no slot) | Use as the source for cognitive-interview prompts | Retire |
| 4 `pick_*` items | Keep as a descriptive overview | Retire | (They are **not** experience checklists: they ask about interest, not experience) |

**Every option above needs Anna's decision (RD-11).** No item has been moved.

## 3. Decisions that block final wording

| Decision | Affects | What happens without it |
|---|---|---|
| #2 / #14: allocation and the meaning of "320 approved" | All pool sizes; the 17 reserve slots | Drafts below assume the R2.1 allocation of 12 per area, 6 per construct and so on. The reserve slots are not drafted |
| #6: scales | Thinking, work-style and learning items | The drafts use the current scales, with alternatives noted |
| #3: scenario-framed ratings | 1 item per area | Each area has one scenario-framed draft marked "depends on #3"; plain alternatives can replace it |
| #10 / RD-5: career profiles | Career relevance of every interest item | The relevance shown here is the current provisional profile |
| #11, #16, RD-9, #9 / RD-3: contrastive pairs, format and use | All 16 contrastive drafts | Drafts follow the current pair list; three format alternatives are given |
| #13: experience checklist type | 2 checklist drafts | The response contract cannot store a checklist yet |
| RD-12: IDs and versions | All | `prop_` IDs are temporary; final IDs are assigned on import |

---

## 4. Draft catalogue: 16 career-comparison (contrastive) scenarios — PRIORITY

**Why first.** Related careers that share interest areas (for example Frontend, Backend and Full Stack) cannot be told apart today. The synthetic comparison (`docs/v2/V2_ADAPTIVE_DESIGN_COMPARISON.md` §2.5) shows a student interested in both front and back end is shown all three directions.

**Common fields for all 16**

| Field | Value |
|---|---|
| Channel | Contrastive scenario (single choice). **Use is undecided** (#16, RD-3 / #9): (a) tie-break note only, never changing a band; (b) evidence for the two careers' contrast areas; (c) descriptive only |
| Format alternatives (RD-9) | **F1:** two options + "Both appeal to me equally" + "Neither appeals to me". **F2:** two options + "Neither". **F3:** two options only (forced choice) |
| Interpretation | Choosing option A or B indicates a *relative* preference within the pair. It says nothing about the absolute level of interest. "Both" or "Neither" is never a negative |
| Status | **DRAFT — NOT REVIEWED** |
| Dependencies | #11 (pairs), #16 (enabled), RD-9 (format), #9 / RD-3 (scoring use), #10 (profiles). Expert attestation is required that each scenario separates its pair (roadmap §4) |

**Every option should name an activity**, not a job title, and both options in a scenario should be equally attractive and of similar length.

| Proposed ID | Pair | Situation | Option A (measures) | Option B (measures) | Possible ambiguity |
|---|---|---|---|---|---|
| `prop_csc_p1_a` | P1 AI Engineer vs ML Engineer | A college wants a tool that sorts incoming student emails by topic. | Connect an existing AI service and set it up so it sorts the emails well (`ai_applications`) | Train a new model on thousands of past emails and measure how accurate it is (`ml_modeling`) | "Model" and "AI service" may be unfamiliar; may need one-line explanations |
| `prop_csc_p1_b` | P1 | A team is building a feature that spots plant diseases in photos. | Try several existing image tools and build the feature around the best one (`ai_applications`) | Train and improve a model on the team's own collection of plant photos (`ml_modeling`) | Close to `cmp_ai_vs_ml`; keep only one if reviewers judge them duplicates |
| `prop_csc_p2_a` | P2 Cloud vs DevOps | A new student app is about to go live. | Set up the online computers, storage and network it will run on (`cloud_infrastructure`) | Set up the automatic steps that test and release every update (`automation_reliability`) | Beginners may not see the difference without examples |
| `prop_csc_p2_b` | P2 | The club website went down last weekend. | Change where and how it runs online so one failure cannot take it down (`cloud_infrastructure`) | Add alerts and write the steps the team follows when it fails (`automation_reliability`) | Both options are "reliability"; experts must confirm the split |
| `prop_csc_p3_a` | P3 Systems Programmer vs Systems Architect | A video-streaming service has become slow. | Find the part of a program that wastes time and rewrite it to run faster (`low_level_systems`) | Redraw how the service's parts connect so the work is shared out better (`system_design`) | — |
| `prop_csc_p3_b` | P3 | A company is building a new messaging system. | Write the core code that moves each message as efficiently as possible (`low_level_systems`) | Plan the overall structure: which parts exist and how they talk to each other (`system_design`) | "Core code" may sound advanced |
| `prop_csc_p4_a` | P4 Frontend vs Mobile | Your college wants students to check their timetable easily. | Build a web page that shows the timetable clearly on any screen (`ui_frontend`) | Build a phone app that sends a reminder before each class (`mobile_apps`) | Option B adds a feature (reminders), which may attract choices for that feature alone |
| `prop_csc_p4_b` | P4 | A café wants customers to order online. | Build the ordering page customers open from a link (`ui_frontend`) | Build a phone app that uses the phone's location to find the nearest café (`mobile_apps`) | As above; balance the attractiveness of the options |
| `prop_csc_p5_a` | P5 Frontend vs Full Stack (contrast area: `server_apis`) | You are building a sign-up page for a club event. | Focus on making the page look and work great for visitors (`ui_frontend`-only side) | Build the page **and** the hidden part that saves sign-ups and sends confirmations (adds `server_apis`) | Option B also signals breadth (the `scope` facet), so preference for breadth and interest in the back end are confounded. Experts must decide |
| `prop_csc_p5_b` | P5 | A team needs a new feature on its website. | Take on the screens people see and perfect them | Take on the feature from end to end: screens, stored information and rules | Same confound as above |
| `prop_csc_p6_a` | P6 Backend vs Full Stack (contrast area: `ui_frontend`) | A shop's app needs a new discount feature. | Write the rules and stored information that make discounts work correctly (`server_apis`-only side) | Build the discount feature from end to end, including the screens customers see (adds `ui_frontend`) | Same breadth confound |
| `prop_csc_p6_b` | P6 | You join a team building a booking app. | Specialise in the behind-the-scenes logic and stored information | Work on both the behind-the-scenes logic and the screens | Same breadth confound; also close to `wrk_scope_*` |
| `prop_csc_p7_a` | P7 QA vs DevOps | An app's updates keep breaking things for users. | Design careful tests that catch problems before an update is released (`quality_testing`) | Automate the release so updates go out safely and can be undone quickly (`automation_reliability`) | Known overlap (P7); experts to confirm |
| `prop_csc_p7_b` | P7 | A team is preparing for a big launch. | Explore the app in unusual ways to find hidden problems (`quality_testing`) | Set up monitoring so the team knows at once if anything goes wrong after launch (`automation_reliability`) | — |
| `prop_csc_p8_a` | P8 Product Management vs implementation (**BLOCKED**) | A team is creating a new app for college students. | Decide what the app should do first, and why (`product_strategy`) | Build a working part of the app yourself (**no single area**; see note) | **BLOCKED — HUMAN INPUT REQUIRED.** P8 contrasts Product with 13 different careers. A generic "build it yourself" option measures the `role_focus` facet, not an interest area. Alternatives: (i) per-career scenarios, 26 items, beyond 16 slots; (ii) a generic version mapped to `role_focus` (descriptive only); (iii) the build option mapped at run time to the core area of the competing career, which needs a new rule. Experts and Anna must choose |
| `prop_csc_p8_b` | P8 (**BLOCKED**) | Users say a new feature is confusing. | Talk to users and decide whether to change, keep or remove the feature (`product_strategy`) | Change the feature yourself so it works better (see P8 note) | As above |

---

## 5. Draft catalogue: 90 interest ratings (6 per area)

**Common fields for all 90**

| Field | Value |
|---|---|
| Channel | Interest: career evidence (the only input to career groups) |
| Format | Rating, "How much would you enjoy …?", on the existing scale "Not at all / A little / Somewhat / Quite a lot / Very much", plus "Not tried yet" (RD-7) |
| Interpretation | As for existing interest ratings: categories 4–5 = High, 3 = Middle, 1–2 = Low for the area (D1, provisional) |
| Career relevance | Each area's core and supporting careers, from the current provisional profiles (#10) |
| Status | **DRAFT — NOT REVIEWED** |
| Dependencies | #2 (12 items per area), #10 / RD-5 (profiles), #3 (for each item marked "scenario"), RD-12 (IDs), expert review |
| Writing rules applied | One activity per item; no ability claims; no jargon without an example; college or club settings rather than school; sub-activities not already covered by the 6 existing items in the area |

**Columns:** each row gives the proposed ID suffix, the wording, the sub-activity it adds (the rationale), and any possible ambiguity or overlap with existing items. The full ID is `prop_int_<area>_<n>`, with n from 7 to 12.

### 5.1 `ui_frontend`: Building web pages and apps
*Core for:* Frontend Engineer, Full Stack Engineer. *Supporting for:* QA / Testing, UI/UX Design, Mobile Engineering.

| n | Wording | Adds (rationale) | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy keeping the information on a web page up to date while someone is looking at it, like live match scores? | Live data on the page | — |
| 8 | How much would you enjoy adding small movements, like a menu sliding open, that make a web page feel smooth? | Interaction polish | May attract design-minded students (`visual_interaction_design`) |
| 9 | How much would you enjoy building a sign-up form that tells people clearly when they have typed something wrong? | Form behaviour | Overlaps `int_visual_interaction_design_4` (form redesign): implementation vs design |
| 10 | How much would you enjoy building a set of reusable page pieces, like cards and buttons, that others can use on many pages? | Component building | "Reusable" may need an example |
| 11 | How much would you enjoy adding a dark-colour option to a website and making sure every page still looks right? | Theming | Contains "and"; the parts are linked (add, then check). Reviewers to confirm |
| 12 | **Scenario (#3):** Your college club wants a page where members can filter events by date and type. How much would you enjoy building the part of the page that does the filtering? | Scenario-framed | Depends on #3 |

### 5.2 `visual_interaction_design`: Designing how products look and flow
*Core for:* UI/UX Design. *Supporting for:* Frontend Engineer, Product Management.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy choosing icons and pictures that make an app's buttons easy to understand without words? | Visual communication | — |
| 8 | How much would you enjoy planning the steps someone takes to book something in an app so it needs as few taps as possible? | Flow design | Close to `int_visual_interaction_design_1` (order of screens), which has a C1 defect; one may replace the other |
| 9 | How much would you enjoy writing the short messages and button labels in an app so people always know what will happen next? | Interface writing | — |
| 10 | How much would you enjoy creating a simple style guide that keeps every screen of an app looking consistent? | Design systems | "Style guide" may need an example |
| 11 | How much would you enjoy designing an app so that people who find small text or some colours hard to see can still use it easily? | Accessible design | Overlaps `int_ui_frontend_5` (accessibility; implementation side) |
| 12 | **Scenario (#3):** A local charity's donation page looks old and confusing. How much would you enjoy designing a fresh look for it? | Scenario-framed | Depends on #3 |

### 5.3 `mobile_apps`: Phone and tablet apps
*Core for:* Mobile Engineering. *Supporting for:* none in the current profiles.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy making a phone app send a reminder, like a message before a class starts? | Notifications | — |
| 8 | How much would you enjoy making a phone app feel quick when people move between its screens? | Mobile performance | Close to `int_mobile_apps_5` (battery): both are efficiency |
| 9 | How much would you enjoy building one app that works on both Android phones and iPhones? | Cross-platform | Brand names: check fairness and regional relevance |
| 10 | How much would you enjoy updating a phone app so it keeps working after the phone's system gets a new version? | Maintenance | — |
| 11 | How much would you enjoy making a phone app remember a person's settings and notes so they are still there next time? | Local storage | — |
| 12 | **Scenario (#3):** Your college wants a phone app that shows the bus timetable. How much would you enjoy building it so students can check it quickly while walking? | Scenario-framed | Depends on #3 |

### 5.4 `server_apis`: Behind-the-scenes app logic
*Core for:* Backend Engineer, Full Stack Engineer. *Supporting for:* Frontend, AI Engineer, Data Engineer, Systems Architect, Mobile Engineering.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy deciding what information an app should send back when another app asks it a question? | Interface design between services | Abstract; may need an example |
| 8 | How much would you enjoy writing the rules that work out the price of an order, including discounts and delivery? | Business calculations | Close to `int_server_apis_3` (order rules) |
| 9 | How much would you enjoy fixing a problem where an app shows someone old information after they have saved a change? | Data consistency | — |
| 10 | How much would you enjoy building the part of an app that lets people search through thousands of items? | Search | Could also suit data careers |
| 11 | How much would you enjoy keeping a record of every change to an important booking, showing who changed it and when? | Audit trails | Could suit security; reviewers to place |
| 12 | **Scenario (#3):** A college library app lets students reserve books. How much would you enjoy writing the rules for how long a book can be reserved and what happens when it is late? | Scenario-framed | Depends on #3 |

### 5.5 `data_pipelines`: Moving and organising data
*Core for:* Data Engineer. *Supporting for:* Backend, Full Stack, ML Engineer.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy setting up a process that collects new information every night and adds it to a shared table? | Scheduled loading | Close to automation interest |
| 8 | How much would you enjoy setting up daily automatic checks that new information is complete and makes sense? | Data quality checks | Close to `quality_testing` |
| 9 | How much would you enjoy turning information that arrives in different forms, such as dates written in different ways, into one standard form? | Standardising | — |
| 10 | How much would you enjoy making a slow report run faster by changing how its information is stored? | Storage performance | — |
| 11 | How much would you enjoy removing personal details from a large set of records so it can be shared safely? | Anonymising | Overlaps security and privacy |
| 12 | **Scenario (#3):** A weather station sends new readings every minute. How much would you enjoy making sure every reading is stored safely and in order, even when the connection drops? | Scenario-framed (streaming) | Depends on #3; close to `int_data_pipelines_2` |

### 5.6 `ml_modeling`: Teaching computers from examples
*Core for:* ML Engineer. *Supporting for:* AI Engineer.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy labelling thousands of example pictures so that a computer can learn from them? | Labelling data | Repetitive by nature; may be rated low for that reason alone |
| 8 | How much would you enjoy finding out which pieces of information a computer relied on most when it made a prediction? | Explaining models | — |
| 9 | How much would you enjoy teaching a computer to sort similar things into groups, such as songs that sound alike, without telling it the groups? | Grouping without labels | Long; consider shortening |
| 10 | How much would you enjoy teaching a computer to recognise spoken words or other sounds? | Audio | — |
| 11 | How much would you enjoy noticing when a computer's predictions get worse over time and teaching it again with newer examples? | Model upkeep | Contains "and"; the steps are linked. Reviewers to confirm |
| 12 | **Scenario (#3):** A music club wants to suggest songs members might like. How much would you enjoy teaching a computer to make these suggestions from what members have played before? | Scenario-framed | Depends on #3 |

### 5.7 `ai_applications`: Building with existing AI tools
*Core for:* AI Engineer. *Supporting for:* ML Engineer.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy building a helper that uses an existing AI tool to fill in a form from a short description someone types? | AI automation of tasks | — |
| 8 | How much would you enjoy comparing several AI tools to choose the best one for a particular app? | Tool selection | — |
| 9 | How much would you enjoy making an AI feature in an app show where its answer came from? | Traceable answers | — |
| 10 | How much would you enjoy turning an AI tool's free-text answers into neat, organised information that an app can use? | Structured output | "Free-text" may need explaining |
| 11 | How much would you enjoy using an AI tool to describe pictures for people who cannot see them? | Accessibility use | — |
| 12 | **Scenario (#3):** A language club wants a practice partner for conversations. How much would you enjoy building one with an existing AI chat tool? | Scenario-framed | Depends on #3; stem close to `int_ai_applications_1` (the situation is what differs) |

### 5.8 `cloud_infrastructure`: Online computers and networks
*Core for:* Cloud Engineer. *Supporting for:* Data Engineer, Cybersecurity, Systems Architect, DevOps.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy setting up a private online network so that only an organisation's own computers can talk to each other? | Networking | Close to security |
| 8 | How much would you enjoy moving a website from a computer in an office to an online service? | Migration | — |
| 9 | How much would you enjoy giving each team member exactly the online access they need, and no more? | Access management | Overlaps `security_defense`; experts to place |
| 10 | How much would you enjoy setting up the web address and the secure connection (the padlock in the browser) for a new website? | Domains and certificates | — |
| 11 | How much would you enjoy running a separate test copy of a website online so changes can be tried safely? | Environments | Overlaps `int_automation_reliability_5` |
| 12 | **Scenario (#3):** Your college is moving all its course files online. How much would you enjoy choosing and setting up the online services that will store and share them? | Scenario-framed | Depends on #3; close to `int_cloud_infrastructure_1` |

**Note:** the cloud area has fewer distinct beginner-level sub-activities. Reviewers may find two or more of these too close to existing items. This area is a candidate for a smaller pool (#2).

### 5.9 `automation_reliability`: Automating work and keeping systems running
*Core for:* DevOps / Platform. *Supporting for:* Cloud Engineer, QA / Testing.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy setting up a process that releases a new version of an app automatically once it passes its checks? | Automated release | Close to `int_automation_reliability_3` |
| 8 | How much would you enjoy planning how to undo a new app version quickly if it causes problems? | Rollback | — |
| 9 | How much would you enjoy writing a short guide that tells a team exactly what to do when a service stops? | Runbooks | Writing focus; may attract communication-minded students |
| 10 | How much would you enjoy measuring how much of the time an online service is working properly? | Service measurement | — |
| 11 | How much would you enjoy making the tools a team of programmers uses every day faster and easier to use? | Platform tooling | Overlaps `int_low_level_systems_5` (tools for programmers) |
| 12 | **Scenario (#3):** A team releases app updates only once a month because each release takes a day of manual steps. How much would you enjoy changing this so they can release safely every day? | Scenario-framed | Depends on #3 |

### 5.10 `security_defense`: Protecting systems and people
*Core for:* Cybersecurity. *Supporting for:* Cloud Engineer, Systems Architect.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy keeping track of the software an organisation uses and updating anything with a known weakness? | Patching | Contains "and"; linked steps |
| 8 | How much would you enjoy watching for unusual sign-ins, such as one account logging in from two countries at once? | Detection | — |
| 9 | How much would you enjoy scrambling information so that only the right person can read it? | Encryption | — |
| 10 | How much would you enjoy writing rules about what staff may install or open on their work computers? | Security policy | May feel administrative |
| 11 | How much would you enjoy helping an organisation get back to normal safely after an attack has been stopped? | Recovery | — |
| 12 | **Scenario (#3):** Students at your college keep receiving fake emails that look like they come from the college. How much would you enjoy finding out where they come from and stopping them? | Scenario-framed | Depends on #3; contains "and" (investigate, then stop); overlaps `int_security_defense_4` and `_6` |

### 5.11 `quality_testing`: Finding problems before users do
*Core for:* QA / Testing. *Supporting for:* DevOps.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy writing small programs that check an app automatically? | Test automation | Overlaps `automation_reliability` (P7). Experts to confirm |
| 8 | How much would you enjoy testing how an app behaves when many people use it at the same moment? | Load testing | Overlaps cloud capacity |
| 9 | How much would you enjoy checking that an app works for people who use a screen reader? | Accessibility testing | "Screen reader" may need explaining |
| 10 | How much would you enjoy deciding which parts of an app to test first when there is not enough time to test everything? | Risk-based testing | — |
| 11 | How much would you enjoy trying an app on many different devices and browsers to find where it behaves differently? | Compatibility | Overlaps `int_mobile_apps_4` |
| 12 | **Scenario (#3):** Every student will use your college's exam-booking app next week. How much would you enjoy testing it beforehand to find problems? | Scenario-framed | Depends on #3; close to `int_quality_testing_1` |

### 5.12 `embedded_hardware`: Devices, sensors and gadgets
*Core for:* Embedded / IoT. *Supporting for:* Systems Programmer.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy connecting small electronic parts, like buttons and lights, to a tiny computer board? | Hardware wiring | Prior access to kits differs between students (fairness) |
| 8 | How much would you enjoy writing a program that makes a motor turn by exactly the right amount? | Motor control | — |
| 9 | How much would you enjoy making a device react within a fraction of a second, for example to stop a machine safely? | Real-time response | — |
| 10 | How much would you enjoy updating the software inside a device that is already in someone's home? | Remote updates | — |
| 11 | How much would you enjoy designing a small device worn on the wrist that counts steps? | Wearables | Product-design flavour |
| 12 | **Scenario (#3):** A college greenhouse needs plants watered when the soil gets dry. How much would you enjoy building a device that does this automatically? | Scenario-framed | Depends on #3; close to `int_embedded_hardware_1` |

### 5.13 `low_level_systems`: How computers work underneath
*Core for:* Systems Programmer. *Supporting for:* Cybersecurity, Embedded / IoT.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy writing a program that controls exactly how much memory it uses? | Memory control | "Memory" may need explaining |
| 8 | How much would you enjoy tracking down a problem that makes a program crash only once in a while? | Hard debugging | Debugging also fits other areas |
| 9 | How much would you enjoy making two programs on the same computer share information quickly? | Inter-process communication | Abstract |
| 10 | How much would you enjoy writing the software that lets a computer talk to a new device, like a printer? | Device drivers | Overlaps `embedded_hardware` |
| 11 | How much would you enjoy building a tool that turns written program instructions into steps a computer can carry out? | Compilers | Overlaps `int_low_level_systems_5`; phrased as building, not learning (see audit C9) |
| 12 | **Scenario (#3):** A game runs smoothly on new computers but stutters on older ones. How much would you enjoy finding exactly what slows it down and fixing it? | Scenario-framed | Depends on #3; close to `int_low_level_systems_2` and `_4`; contains "and" |

### 5.14 `system_design`: Planning how large systems fit together
*Core for:* Systems Architect. *Supporting for:* Backend Engineer, Systems Programmer.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy deciding where a large app should keep copies of its information so people everywhere get fast answers? | Data placement | Overlaps `int_cloud_infrastructure_5` |
| 8 | How much would you enjoy planning how a system should grow over the next few years as more people use it? | Long-term planning | Overlaps cloud capacity items |
| 9 | How much would you enjoy choosing which ready-made services a large system should use and which parts to build yourself? | Build or buy | — |
| 10 | How much would you enjoy deciding how the different parts of a large system should send messages to each other? | Communication between parts | Overlaps `int_server_apis_2` |
| 11 | How much would you enjoy reviewing another team's design and pointing out where it might fail as it grows? | Design review | Contains "and"; linked |
| 12 | **Scenario (#3):** A city wants one system that connects its buses, trains and bike hire. How much would you enjoy planning how all these parts fit together? | Scenario-framed | Depends on #3; close to `int_system_design_1` |

### 5.15 `product_strategy`: Deciding what to build and why
*Core for:* Product Management. *Supporting for:* AI Engineer, UI/UX Design.

| n | Wording | Adds | Possible ambiguity / overlap |
|---|---|---|---|
| 7 | How much would you enjoy looking at what similar apps offer to find a gap that a new app could fill? | Market research | — |
| 8 | How much would you enjoy deciding how to tell whether a new app is succeeding? | Success measures | Close to `int_product_strategy_5` |
| 9 | How much would you enjoy writing a short, clear description of a new feature so a team knows exactly what to build? | Feature specification | Overlaps `int_quality_testing_5` (audit C9) |
| 10 | How much would you enjoy deciding how a new app could earn enough money to keep running? | Business model | Some students may find money topics off-putting; fairness review |
| 11 | How much would you enjoy planning how to introduce a new app to the people who should use it? | Launch | — |
| 12 | **Scenario (#3):** Your college's events app gets many complaints, but nobody agrees why. How much would you enjoy finding out what the real problem is? | Scenario-framed | Depends on #3; close to `int_product_strategy_3` |

---

## 6. Draft catalogue: 8 thinking ratings, 1 learning rating, 2 experience checklists

### 6.1 Thinking: one per construct (`prop_thk_<construct>_6`)

| Field | Value |
|---|---|
| Channel | Thinking preference (descriptive notes only) |
| Format | Current scale "Not like me at all … Very much like me" (**#6 may change this**) |
| Interpretation | Keyed high, as for existing items, unless #6 adopts balanced keying; low-keyed alternatives are given |
| Career relevance | Notes for careers listing the construct; never changes a band |
| Status | **DRAFT — NOT REVIEWED** |
| Dependencies | #6, #5, expert review of construct boundaries (audit §3.9) |

| Construct | Draft (high-keyed) | Low-keyed alternative, if #6 adopts balanced keying | Possible ambiguity |
|---|---|---|---|
| analytical_thinking | I like to test my guesses about why something happened before I accept them. | I usually go with my first explanation of why something happened. | — |
| creative_thinking | I enjoy combining ideas from very different areas to make something new. | I prefer to use methods that are already known to work. | The low version may read as a sensible preference rather than low creativity |
| logical_thinking | When two statements disagree, I like working out which one must be wrong. | I am comfortable leaving disagreements between statements unresolved. | — |
| systematic_thinking | I like to finish one step properly before moving on to the next. | I like to jump between steps as ideas come to me. | Overlaps `work_rhythm` (planned) |
| attention_to_detail | I like comparing two versions of something line by line to find what changed. | I prefer to look at the big picture rather than small details. | — |
| user_empathy | I notice when instructions assume knowledge that not everyone has. | I mostly think about how something works for me. | High version may read as an ability; reviewers to check |
| technical_curiosity | I like trying the settings and hidden options of apps to see what they do. | I use apps as they are without exploring how they work. | — |
| collaboration_communication | I like asking others for feedback on my work while it is still unfinished. | I prefer to show my work only when it is finished. | Low version is a legitimate working style; this is not a deficit |

### 6.2 Learning willingness: 1 slot (`prop_lrn_6`)

| Field | Value |
|---|---|
| Channel | Learning willingness (reported separately; never used for career fit) |
| Draft A (high-keyed) | I am happy to start learning something even before I know whether I will be good at it. |
| Draft B (low-keyed; balances the 5 existing high-keyed items, see audit C5) | I prefer to stick with ways of doing things that I already know. |
| Status / dependencies | **DRAFT — NOT REVIEWED.** Depends on #6. The audit notes social desirability in all existing learning items; draft B is offered to allow a balance check |

### 6.3 Experience checklists: 2 slots (`prop_exp_checklist_1`, `_2`)

| Field | Value |
|---|---|
| Channel | Experience (information only; never used for career fit) |
| Format | Multi-select "Which of these have you tried? Choose all that apply." plus "None of these yet" |
| Status / dependencies | **DRAFT — NOT REVIEWED.** **BLOCKED** on #13: the response contract cannot store a checklist. Anna must also decide whether checklists replace or supplement the 15 single-select experience items |

| Checklist | Options |
|---|---|
| 1 (making things) | Made or changed a web page · Designed a screen for an app or website · Made a simple phone app · Programmed a small electronics kit · Tried a beginner activity where a computer learns from examples · Built something with an AI tool (not just chatted with it) · None of these yet |
| 2 (behind the scenes) | Organised data in a spreadsheet with formulas · Set up something to happen automatically · Reported a problem in an app with clear steps · Changed security settings for an account · Drew a diagram of how parts of a system connect · Planned a project with a group · None of these yet |

**Fairness note:** prior access to kits and devices differs between students. Results must never be read as ability.

---

## 7. Not drafted

| Slots | Count | Why |
|---|---|---|
| Interest reserve | 17 | Purpose and assignment undecided (#2). Writing them now would mean choosing an allocation |
| Extra items for distinct similarity groups | up to 23 | Depends on reviewer-confirmed groups |

## 8. Totals

| | Count |
|---|---|
| Empty R2.1 slots | 134 |
| Drafted here | 117: 16 contrastive (2 of them BLOCKED on P8), 90 interest, 8 thinking, 1 learning, 2 checklists (BLOCKED on #13) |
| Not drafted | 17 reserve |
| Draft proposals counted as authored, reviewed or in the bank | **0** |

## 9. Next steps

1. **Anna:** decide #6, #2 / #14, #3, RD-9, #13 and RD-11 (§3).
2. **Experts:** review the 16 contrastive drafts first, with the career profile sheet; resolve the P8 design.
3. **Developer**, after approval: import approved drafts as new **draft** records with history (schema proposal: `docs/v2/V2_QUESTION_RECORD_SCHEMA_PROPOSAL.md`), then rerun the coverage and quality audits.
4. **Cognitive interviews:** include the scenario-framed and contrastive drafts. They carry the most wording risk.
