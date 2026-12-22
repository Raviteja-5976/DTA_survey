# DevTrack V2: decisions needed before R2.1 implementation

**For:** the project owner and Anna
**Date:** 2026-12-19
**Repository state:** branch `v2/development`, HEAD `11c5030`. Nothing in this brief has been approved by the owner or by an expert. It does not show that any question, scale or rule is valid or reliable.

## How to read this brief

Every statement carries one of three labels:

| Label | Meaning |
|---|---|
| **[DOC]** | Documented fact, with its source (a blueprint section, a repository file or an audit report) |
| **[REC]** | The auditor's recommendation. Not an owner decision |
| **[ASM]** | An assumption the auditor is making that has not been checked |

Where the blueprint gives its own recommendation, it is quoted as "R2.1 recommends". Where the auditor disagrees or adds conditions, this is said openly.

**Sources:**
- the R2.1 blueprint, `DevTrack_V2_Blueprint.md` (uploaded; **not in the repository**), including Part 0 (CL-01–CL-30), Part 0b (CL-31–CL-46), Appendix 1 (decisions 1–25), Appendix 2 and Document I;
- `docs/archive/V2_QUESTION_BANK_AUDIT.md`;
- `docs/v2/V2_QUESTION_BANK_RECONCILIATION.md`;
- the R2.1 compatibility audit given in this working session (2026-12-19). That audit is **not saved in the repository**. Repository decisions RD-1 to RD-10 come from it; RD-5, RD-6, RD-7 and RD-11 to RD-13 also appear in the reconciliation report.

**Two numbering systems [DOC].** The blueprint numbers its decisions twice: Appendix 1 ("decisions that still require your approval", 1–25) and Document H (a decision *register*, also 1–25). The lists differ; for example, Appendix 1 #1 is stage sizes, while Document H #2 is stage sizes. **This brief uses Appendix 1 numbers throughout**, as did the reconciliation report.

---

## 1. Summary

### 1.1 The six decisions that unblock the most work [REC]

| Priority | Decision | Why first |
|---|---|---|
| 1 | **#25** status rule and band table, with **#4**, **#7** and **#8** | Scoring cannot start without it; the current repository rule conflicts with it |
| 2 | **#6** scales and response-class maps | R2.1 requires this before any question is written; it decides whether 41 existing questions must be reworded |
| 3 | **#2** and **#14** bank allocation and the meaning of "320 approved" | Decides whether the 128–157 writing target applies at all |
| 4 | **#10** and **RD-5** career profiles and facet poles | Decides the content of supporting notes and contrast checks, and which file is the source of truth |
| 5 | **#1** and **#23** stage configuration | Decides foundation size, stage eligibility metadata and the selector |
| 6 | **#5**, **RD-1** and **RD-3** what constructs, facets and the experimental mode may influence | Decides which current repository behaviour must be removed or restricted |

### 1.2 Register of every unresolved decision

**Gate** is the earliest work the decision blocks:
- **W** question writing;
- **M** metadata and contract implementation;
- **S** scoring;
- **A** adaptive selection;
- **E** expert review and pilot.

| ID | Decision (short) | Gate | R2.1 recommendation [DOC] | Auditor recommendation [REC] |
|---|---|---|---|---|
| 1 | Stage sizes, B (15/14/7/7/7) vs A (10×5) | M, A | Approve B | Approve B |
| 2 | Allocation 213/48/36/6/17 and 287/16/15/2 | W | Approve | Approve, as provisional |
| 3 | Scenario-framed ratings count as evidence | W, M | Approve | Approve |
| 4 | Categorical bands, no numerical career score | S | Approve | Approve; then restrict RD-1 |
| 5 | Constructs and facets as notes only | S | Approve for V2 | Approve; apply to pair text too (RD-3) |
| 6 | Scales and class maps fixed before writing | W, S | Approve | Approve, and decide first |
| 7 | "Less reflected" band; Insufficient shown separately | S, E | Approve subject to cognitive testing | Agree |
| 8 | Alphabetical order within bands | S | Approve | Agree |
| 9 | Primary-target-only scoring | W, S | Approve | Agree |
| 10 | Career profiles and facet poles to expert review | W, S, E | Approve | Agree; resolve RD-5 first |
| 11 | Proposed pairs P9–P14 | W, E | Send to expert review | Agree; no reserve conversion yet |
| 12 | D0 configuration values | A | Approve as provisional | Agree |
| 13 | Report-only block of 3 at the end of Stage 5 | A, W | Approve | Agree |
| 14 | "320 approved" = 320 at `expert_reviewed` entering the pilot | W, M, A | Approve | Agree, with a labelled development-only gate (RD-6) |
| 15 | Pass thresholds for the feasibility metrics | A (sign-off), E | Set with an expert after the first simulation | Set after the TypeScript engine is simulated |
| 16 | Contrastive scenarios off by default | A, W | Approve | Agree |
| 17 | How the repository is accessed for the audit | — | "Your choice" | Appears superseded; owner to confirm closure |
| 18 | Throwaway feasibility simulation | — | "Done in R2.1" | Closed (re-executed in the audit) |
| 19 | No Stage 5 class for explanatory facet needs | A | Accept early finish | Agree |
| 20 | Discovery overflow re-checks low single answers | A | Product decision; no evidence-based preference | Keep the re-check for the prototype; measure in the pilot |
| 21 | Coverage retries run before reserved discovery | A | Keep coverage first; rename to "priority" | Agree |
| 22 | All-skip student still sees 18 retries and 3 report-only questions (50 in total) | A | Add an "offer to finish"; threshold is a product decision | Agree; make the threshold a D0 setting |
| 23 | Deferral rule for Configuration A | A, M | Fixed set or per-student rotation | Moot if B; otherwise a fixed set |
| 24 | Wording of the `LOW_DIFFERENTIATION` note | S (placeholder), E | Cognitive testing | Agree; use the D4 draft text until then |
| 25 | Plurality status rule and revised band table | S, A | Approve | Approve; the most consequential decision for code |
| RD-1 | Experimental numeric calculation mode | S | — | Remove from student-facing use |
| RD-2 | 72- and 86-question sample forms | A | — | Keep out of student-facing use; enforce the 50 cap |
| RD-3 | Constructs and facets deciding pair-comparison text | S | — | Stop; domain evidence only |
| RD-4 | Going back to change answers in adaptive stages | A | — | Allow only in the fixed stages |
| RD-5 | Source of truth for career profiles | W, S | — | One table; R2.1 E2 as the starting draft for expert review |
| RD-6 | Lifecycle states and release gate for the prototype | M | — | Adopt C11; labelled development-only gate |
| RD-7 | Which rating questions allow "not tried yet" | W, M | — | Domain ratings only |
| RD-8 | Retire the current lean categories | S | — | Retire once D1 and D6 work |
| RD-9 | Contrast-pair set; "None" option; revising existing drafts | W, A | — | P1–P8 for selection; "None" left to cognitive testing; allow revision |
| RD-10 | Bring R2.1 into the repository docs | all | — | Yes; mark the Task 3A blueprint superseded |
| RD-11 | The 23 questions with no R2.1 slot | W, M | — | Retire from the session bank, with reasons; keep the history |
| RD-12 | Question IDs and version format | M | — | Keep repository IDs; adopt semantic versions |
| RD-13 | Where `careerRelevance` lives | M | — | Derive at build time, outside the item record |

**Related matters that are not owner decisions [DOC]** (Appendix 2 and Document H #18–#20): the C10 critical-criteria set, foundation item designation, pilot form design, pilot sample sizes and the expert-review panel's judgements. These are expert or pilot matters. They are listed under the gates in section 4.

---

## 2. Decisions in detail

Each decision lists: what needs deciding, why it matters, the options, advantages and disadvantages, impact on question content, impact on scoring and selection, dependencies, and the recommendation. Option lists come from the source wherever the source gives them. Where the source gives only one proposal, the options are "approve", "reject or modify" and any alternative the source names.

### Group A — scoring rules

#### #25 Plurality status rule and revised band table (D1, D6)

- **What needs deciding:** whether to adopt the D1 rule, under which any high together with any low is "mixed" (and terminal), and an exact tie between high and middle gives `leaning_high` (likewise for low). Also whether to adopt the D6 table: Stronger needs a high status with at least 2 high answers per core; Full Stack uses the conjunctive rule CL-42. [DOC: D1, D1.2, D6, CL-34, CL-35, CL-42]
- **Why it matters:** this rule turns answers into career bands. The repository's current "lean" rule disagrees with D1 in 6 of 19 answer combinations (for example, HMM gives "toward" in the repository but "middle" in R2.1). The repository also shows Full Stack as "connected" when one core is unanswered, and two repository tests assert that behaviour (`careerExploration.test.ts:37`, `calculations.test.ts:262`). [DOC: compatibility audit]
- **Options:**
  - **(a) Approve D1 and D6.**
    - For: verified symmetric (D1.2 reproduced exactly in the audit); missing evidence never produces a negative band (simulation invariant 11, 0 violations); deterministic and explainable.
    - Against: the band rules are provisional (Appendix 2); `stronger.minPerCore = 2` is not evidence-based.
  - **(b) Keep the repository's lean rule and categories.**
    - For: already implemented and tested.
    - Against: conflicts with R2.1 on core cases; no leaning statuses; merges middle, mixed and low; the Full Stack missing-core defect stays.
  - **(c) Modify D1 or D6** (for example, a different Stronger threshold).
    - For: flexibility.
    - Against: needs re-verification and re-simulation; no evidence currently favours any variant.
- **Impact on question content:** none directly. The rule works on response classes, so it depends on #6.
- **Impact on scoring and selection:** decisive for both. Statuses drive the band (D6), the selector's needs (D2 raises the required answers for high and leaning statuses; mixed is terminal, CL-43) and the sensitivity labels (D5, six classes).
- **Dependencies:** #6 (class maps); #4 (no score); #7 (band set and wording); #10 (core domains). It enables RD-8.
- **Recommendation [REC]:** **(a) approve**, as provisional rules to be revisited after the pilot. Changing the two tests that encode the Full Stack behaviour needs explicit owner approval when implementation begins.

#### #4 Categorical bands with no numerical career score

- **What needs deciding:** whether careers are placed only in categorical bands, never given a number or a numerical ranking. [DOC: CL-05, D6, D7]
- **Why it matters:** the repository has an opt-in experimental mode that shows 0–100 values, orders careers by them and labels some as "leading". [DOC: compatibility audit]
- **Options:**
  - **(a) Approve.**
    - For: avoids implying precision the evidence does not have (CL-05).
    - Against: less "ranked" output for students who want a single answer.
  - **(b) Allow numeric output.**
    - For: familiar to users.
    - Against: equal weights and target sets are unvalidated (CL-05); conflicts with F5's limits on what DevTrack may claim.
- **Impact on question content:** none.
- **Impact on scoring:** removes or restricts the numeric path (RD-1); the report follows E6.
- **Dependencies:** #25; RD-1.
- **Recommendation [REC]:** **(a) approve.**

#### #5 Constructs and facets as notes only, not band inputs

- **What needs deciding:** whether thinking-style (construct) and work-style (facet) results can never change a career's band in V2. [DOC: D6, CL-31, CL-32]
- **Why it matters:**
  - This conflicts with the original brief's phrase "career-fit constructs" [DOC: D6].
  - In the repository, construct and facet differences currently decide which career a pair comparison "leans toward" (RD-3).
  - Document I notes that 14 of the 29 foundation questions (about 30% of scored slots) go to these notes.
- **Options:**
  - **(a) Approve for V2** and revisit after the pilot.
    - For: no justified way to combine them with domain evidence; most constructs apply to nearly every career, so they would add noise (D6).
    - Against: the brief's label is not met; the notes carry less weight with students.
  - **(b) Let them influence bands.**
    - For: matches the brief's wording.
    - Against: needs weights or combination rules that nothing justifies.
  - **(c) Approve (a), and stop screening constructs every session** (Document I, point 3).
    - For: frees 8 slots for domain depth.
    - Against: construct notes would lack evidence for many students.
- **Impact on question content:** under (c), fewer construct questions are needed per session, but the pool target (48) is unchanged unless #2 changes.
- **Impact on scoring and selection:** in D2, constructs have a cap of 1 and facets are served only for explanatory needs, after domain needs. RD-3 must follow.
- **Dependencies:** RD-3, #1 (foundation composition), #2.
- **Recommendation [REC]:** **(a)**. Option (c) is an open question for the owner and an expert, and nothing here pre-empts it.

#### #7 New band "Less reflected in your current answers", with "Insufficient evidence" shown separately

- **What needs deciding:** the band set and draft headings in D6, including a negative band and a separate section for careers without enough evidence.
- **Why it matters:** students see this wording. Document I, point 9, warns that it could discourage students.
- **Options:**
  - **(a) Approve the band set, with wording cognitively tested.**
  - **(b) Drop the negative band and merge it into others.**
    - For: avoids a discouraging message.
    - Against: hides real low evidence and breaks the symmetric reading of D1.
  - **(c) Change the headings now.**
    - Against: wording without testing.
- **Impact on content:** none on questions; the report text is affected.
- **Impact on scoring:** fixes the set of band outputs.
- **Dependencies:** #25, #24 (similar cognitive testing).
- **Recommendation [REC]:** **(a)**. Implement the band identifiers now and treat the heading text as replaceable.

#### #8 Alphabetical order within bands

- **What needs deciding:** report order. Bands appear in a fixed order; careers within a band are listed alphabetically, and the report says so. [DOC: D7, CL-12]
- **Why it matters:** the repository lists careers in configuration order. [DOC: compatibility audit]
- **Options:**
  - **(a) Alphabetical.** For: shows no hidden ranking. Against: none significant.
  - **(b) Configuration order.** Against: reads as an implicit ranking.
  - **(c) Any score-based order.** Against: conflicts with #4.
- **Impact:** report only.
- **Dependencies:** #4, #25.
- **Recommendation [REC]:** **(a)**.

#### #9 Primary-target-only scoring

- **What needs deciding:** each answered rating counts towards exactly one target; secondary tags never count. [DOC: C5, D1 step 4, D2]
- **Why it matters:** an answer to a question that covers two domains cannot be split between them without invented weights (C5).
- **Options:**
  - **(a) Approve.** Against: a question cannot serve two domains at once.
  - **(b) Multi-target scoring.** Against: needs a measurement model with calibrated parameters (A8), which is out of scope.
- **Impact on content:** writers must keep each rating question to one idea and one target, which C10 criterion 1 already requires. The existing 171 ratings already measure one target each [DOC: reconciliation, section 2].
- **Impact on scoring and selection:** D1 counts and the D2 deficit reductions.
- **Dependencies:** none.
- **Recommendation [REC]:** **(a)**. The repository already behaves this way.

#### #24 Wording of the `LOW_DIFFERENTIATION` note

- **What needs deciding:** the student-facing note shown when all 15 domain statuses are identical. The D4 draft reads: "You rated most areas the same way, so this report cannot separate them much."
- **Why it matters:** in the audit, a student who gave every question the same rating saw all 16 careers marked "connected" with no note. Neither the repository nor the simulator implements D4. [DOC: compatibility audit]
- **Options:** the source gives only "cognitive testing". In practice: (a) use the D4 draft until tested; (b) write new wording now.
- **Impact:** report only.
- **Dependencies:** #25 (statuses), #7.
- **Recommendation [REC]:** **(a)**, using the D4 draft as a clearly marked placeholder.

### Group B — scales, profiles and contrasts

#### #6 Response scale and response-class map fixed and expert-reviewed before question writing

- **What needs deciding:** the four scales in D1.1:
  - **S-INT** for domains: 1–2 low, 3 middle, 4–5 high; label 5 is "A lot";
  - **S-SELF** for constructs: label 2 is "A little like me";
  - **S-BIP**, bipolar, for facets;
  - **S-LEARN** for learning willingness.
- **Why it matters:** "Changing which labels count as 'high' changes bands" (Document I, point 5). The repository differs on every scale [DOC: reconciliation, section 3.8]:
  - S-INT label 5 is "Very much";
  - S-SELF label 2 is "Not much like me";
  - facets use a one-sided self-description of a single pole, not S-BIP;
  - learning uses the self-description scale.
- **Options (per scale):**
  - **(a) Adopt the D1.1 scales as written.**
    - For: the blueprint is consistent; S-BIP gives clear pole evidence for the D1 keying.
    - Against: all 36 facet ratings and 5 learning ratings need rewording; domain and construct labels change slightly.
  - **(b) Keep the repository scales.**
    - For: no rewording.
    - Against: a low rating of a one-sided statement about pole A is not clearly evidence for pole B, so the D1 facet status becomes questionable; this needs expert agreement.
  - **(c) Mixed:** keep the domain and construct scales, with labels chosen by an expert, and adopt S-BIP and S-LEARN.
- **Impact on question content:** up to 41 rewordings under (a) or (c). Label alignment affects all 130 domain and construct ratings only through the scale definition, not the question text.
- **Impact on scoring:** fixes the response-class maps. D1 needs one per scale.
- **Dependencies:** none upstream. It blocks all question writing and #25 implementation.
- **Recommendation [REC]:** **(c)**, subject to expert review. Choose the S-INT and S-SELF labels on expert advice; nothing documented favours "Very much" over "A lot", or "Not much" over "A little". Adopt S-BIP for facets, because D1 keys facets towards pole B on a bipolar scale. Decide this **first**.

#### #10 Draft career profiles and facet poles go to expert review

- **What needs deciding:** core and supporting domains, facet tendencies and relevant constructs for all 16 careers, plus the six facet pole definitions. [DOC: E2]
- **Why it matters:**
  - Core domains decide bands. These match between the repository and R2.1 for all 16 careers [DOC: compatibility audit].
  - Supporting domains differ for 6 careers: Frontend, Full Stack, QA, Systems Programmer, Systems Architect and Mobile [DOC: reconciliation, section 4].
  - `output_visibility` is oriented the other way round: the repository's high pole is R2.1's pole A [DOC].
- **Options:** (a) approve sending the profiles to expert review; (b) treat the drafts as final.
- **Impact on content:** attestation requirements depend on the pairs; facet wording depends on pole definitions.
- **Impact on scoring:** core domains drive D6; supporting domains, facet tendencies and constructs appear in notes (E1).
- **Dependencies:** RD-5 (which draft experts review); #11.
- **Recommendation [REC]:** **(a)**, after RD-5 is resolved.

#### #11 Proposed contrast pairs P9–P14 (affect 12 reserve questions)

- **What needs deciding:** whether to designate P9 (UI/UX–Frontend), P10 (ML–Data), P11 (Embedded–Systems Programmer), P12 (Systems Architect–Backend), P13 (UI/UX–Product Management) and P14 (Cybersecurity–QA). If approved, whether 12 of the 17 reserve slots become contrastive scenarios. [DOC: E3, C3, CL-37]
- **Why it matters:** pairs that are not designated are never differentiated by D3. The repository already has drafts for P9, P10, P11, P13 and P14 [DOC: reconciliation].
- **Options:**
  - **(a) Send to expert review** (R2.1).
  - **(b) Designate now.**
  - **(c) Reject.**
  - **Sub-option, conversion (CL-37):** convert only if contrastive scenarios will be enabled or studied; otherwise keep all 17 as rating reserve.
- **Impact on content:** under conversion, 28 contrastive scenarios instead of 16; the total stays at 320.
- **Impact on selection:** designated pairs add D3 needs and attestation preferences in D2.
- **Dependencies:** #16, RD-9, #10.
- **Recommendation [REC]:** **(a)**, with no reserve conversion while #16 keeps scenarios off.

#### RD-5 Source of truth for career profiles

- **What needs deciding:** which profile table is authoritative: the R2.1 E2 draft (sparse A/B facet tendencies and "relevant constructs"), or the repository's `careerConfig.ts` (full L/M/H facet targets and P/S construct tiers, with different supporting domains for 6 careers). [DOC]
- **Why it matters:** two tables means two sources of truth (C8). Expert review needs one draft.
- **Options:**
  - **(a) R2.1 E2 as the draft.** For: newest; passes validator rules V1–V8 in the simulation. Against: the repository content and tests must change.
  - **(b) Repository table.** For: already coded. Against: it was designed before R2.1 (Task 3A) and fails V3 (no conjunctive flag).
  - **(c) Merge.** Against: expert time is needed to reconcile the two.
- **Impact:** supporting notes, contrast attestations and the career guide text.
- **Dependencies:** enables #10.
- **Recommendation [REC]:** **(a)**, with the 6 differences listed for the experts to decide one by one.

#### #16 Contrastive scenarios off by default

- **What needs deciding:** whether the in-session contrastive scenario is off by default (`contrastiveScenarios.enabled = false`). [DOC: D0, D3, CL-30]
- **Why it matters:** beginners' understanding of forced-choice scenarios is unproven (Document I).
- **Options:** (a) off by default, with questions still written for the pilot; (b) on.
- **Impact on content:** the 16 contrastive scenarios stay in the 320 bank but are **optional for a session**.
- **Impact on selection:** under (a), D3 Stage 4 class 2 is inactive.
- **Dependencies:** #11, RD-9.
- **Recommendation [REC]:** **(a)**.

#### RD-9 Contrast-pair set, the "None" option and revision of existing drafts

- **What needs deciding:**
  1. which pair table the code uses: R2.1 P1–P8, or the repository's `COMPARISON_PAIRS`, which has no P8 but includes P9, P11, P13, P14, Data–QA and Data–DevOps [DOC: compatibility audit];
  2. whether contrastive scenarios may offer "None of these" (every repository draft does; R2.1 is silent) [DOC: reconciliation];
  3. whether the 6 existing pair-comparison drafts may be revised to fill contrastive slots [DOC: reconciliation, section 5.3].
- **Why it matters:**
  - Item 1 drives D3 selection.
  - Item 2 affects how much the answers can tell us.
  - Item 3 is what separates the 128 and 134 estimates (section 3).
- **Options:**
  - Item 1: (a) P1–P8 for selection, with extra pairs descriptive only pending #11; (b) the repository set.
  - Item 2: (a) keep "None"; (b) a forced choice without "None"; (c) decide after cognitive testing.
  - Item 3: (a) allow revision, as a new version of each question; (b) write all 16 new.
- **Trade-offs:**
  - Without "None", a student who likes neither activity must pick one at random.
  - With "None", a forced-choice comparison gives less data.
  - Revision saves writing, but revised questions still need full review.
- **Dependencies:** #11, #16, #10 (P8 composition).
- **Recommendation [REC]:** item 1 (a); item 2 (c), keeping "None" until then; item 3 (a).

### Group C — bank size, lifecycle and metadata

#### #2 Revised channel totals and type axis

- **What needs deciding:** the 320-item allocation: channels 213 / 48 / 36 / 6 / 17 and types 287 / 16 / 15 / 2, with "Learning and experience" removed as a type. [DOC: C2–C4, CL-01, CL-02]
- **Why it matters:** it sets the writing target. The multipliers (3 for domains, 2 for the rest) are assumed (Appendix 2).
- **Options:**
  - **(a) Approve.**
  - **(b) Keep R1's totals** (110 / 80 / 80 / 25 / 25). C3 shows this gives about 6.3 items per domain pool and oversized construct and facet pools.
  - **(c) Other totals, recomputed.**
- **Impact on content:** 128–157 new questions (section 3).
- **Impact on selection:** pool sizes; the operational minimum is about 94 scored items (C2).
- **Dependencies:** #14.
- **Recommendation [REC]:** **(a)**, as provisional; the pilot will change it.

#### #14 "320 approved" means 320 questions at `expert_reviewed` entering the pilot

- **What needs deciding:** the meaning of the 320 requirement, and the release gate `minReleaseStatus = expert_reviewed` (D0, "Decision for you"). [DOC: C11, D0]
- **Why it matters:** every one of the 220 repository questions is `draft`. With the literal gate, **no question would be eligible** and an R2.1 session could not run at all. [DOC: reconciliation; D0 eligibility formula]
- **Options:**
  - **(a) Approve as written.**
  - **(b) Approve, and add a development-only gate** (for example, `minReleaseStatus = draft` in a named development policy that is recorded in the policy hash and can never be used with students).
  - **(c) Define "320" differently.**
- **Advantages and disadvantages:** (b) lets engineering proceed, but carries a risk that drafts reach students. That risk is reduced by recording the policy hash and adding a test that the student policy uses `expert_reviewed`.
- **Impact:** lifecycle metadata (RD-6); selector filtering.
- **Dependencies:** RD-6, #2.
- **Recommendation [REC]:** **(b)**. The development gate is the auditor's proposal, not a blueprint provision, and needs explicit owner approval.

#### #3 Scenario-framed rating questions count as evidence

- **What needs deciding:** whether eligibility depends on response format, not on whether the stem is framed as a scenario. [DOC: C1, CL-25]
- **Why it matters:** C6 requires each domain's 12 questions to include at least one scenario-framed rating. None of the 90 existing domain ratings is scenario-framed. [DOC: reconciliation]
- **Options:**
  - **(a) Approve.** For: allows varied stems. Against: at least 15 of the new domain questions must be scenario-framed.
  - **(b) Reject.** For: simpler writing. Against: the C6 composition rule must change.
- **Impact on content:** the composition of B-1 (the 90 new domain questions).
- **Impact on metadata:** a `stemStyle` field is needed.
- **Dependencies:** none.
- **Recommendation [REC]:** **(a)**.

#### RD-6 Lifecycle states and release gate for the prototype

- **What needs deciding:** replace the repository's statuses (draft / reviewed / active / retired) with C11's nine states, and decide how they map across. [DOC: reconciliation, section 3.2]
- **Options:**
  - **(a) Adopt C11.** Mapping is trivial today, because all 220 questions are `draft`.
  - **(b) Keep the repository statuses.** Against: cannot express `expert_reviewed` or `cognitively_tested`.
- **Impact:** contract and validator; the C10 rubric record; the review workflow.
- **Dependencies:** #14.
- **Recommendation [REC]:** **(a)**.

#### RD-7 Which rating questions allow "not tried yet"

- **What needs deciding:**
  - the set of rating questions that may be answered "not tried yet" (the U counter, the CL-40 closure rule, the "Worth exploring" band);
  - the wording of the option.
- **Why it matters:**
  - At present a rating response cannot be "not tried yet", so "unfamiliar" statuses, discovery and the S+U closure rule cannot be built [DOC: reconciliation, section 3.4].
  - The blueprint itself is in tension: B4 says "haven't tried yet" is "always acceptable", but C9 says `notTriedYetAllowed` is true "only where the item asks about an activity the student may not have tried" [DOC].
- **Options:**
  - (a) all domain ratings;
  - (b) domain ratings chosen one by one;
  - (c) all ratings.
- **Trade-offs:**
  - (a) is simple and matches beginners' unfamiliarity with technical activities.
  - (c) suits self-descriptions badly ("not tried yet" does not answer "I like plans").
  - (b) costs reviewer time.
- **Impact:** per-question metadata, the response contract, terminal wording, D1 and D2.
- **Dependencies:** #6, #25.
- **Recommendation [REC]:** **(a)**. Construct, facet and learning self-descriptions keep "skip" only.

#### RD-11 The 23 questions with no R2.1 slot

- **What needs deciding:** what happens to 4 multi-selects, 14 construct, facet and learning scenarios, 2 four-domain interest scenarios and 3 pair comparisons that match no R2.1 pair. [DOC: reconciliation, section 6.4]
- **Options:**
  - (a) keep them as descriptive or pilot material outside the scored session;
  - (b) retire them (C11 `retired`, with a reason);
  - (c) keep some (for example, the 6 facet scenarios as reference for S-BIP rewording) and retire the rest.
- **Trade-offs:**
  - (a) extends the pilot but adds review cost and session time outside R2.1's budget.
  - (b) is cleanest.
  - (c) keeps useful reference material.
- **Impact on content:** none on the 128–157 figure.
- **Impact on metadata:** a retired question still needs status metadata.
- **Dependencies:** RD-6, #6.
- **Recommendation [REC]:** **(c)**. Retire them from the session bank, keeping the history and reasons; the facet scenarios stay as rewording reference if #6 adopts S-BIP.

#### RD-12 Question IDs and version format

- **What needs deciding:**
  - keep the repository IDs (such as `int_ui_frontend_1`) or adopt R2.1-style IDs (C9 gives `DT2-INT-UIF-001` only as an example);
  - integer or semantic versions. C9 asks for semantic; the validator currently rejects `"1.0.0"` [DOC].
- **Options:** keep IDs or rename; integer or semantic versions.
- **Trade-offs:** renaming breaks forms and tests for no measurement benefit. Semantic versions are a small contract change.
- **Dependencies:** RD-6.
- **Recommendation [REC]:** keep the IDs; adopt semantic versions at the contract migration.

#### RD-13 Where `careerRelevance` lives

- **What needs deciding:** C9 has a derived, read-only `careerRelevance` field, but the repository contract keeps career mappings out of question records. [DOC]
- **Options:**
  - (a) generate it at build time from the profile table, outside the question record;
  - (b) store it in each record.
- **Trade-offs:** (b) risks two sources of truth, which C8 warns against.
- **Dependencies:** RD-5.
- **Recommendation [REC]:** **(a)**.

#### RD-10 Bring R2.1 into the repository docs

- **What needs deciding:** whether the R2.1 blueprint (and its companion report) is added to `docs/`, and whether `docs/v2/V2_ASSESSMENT_BLUEPRINT.md` (Task 3A) is marked superseded. No repository document mentions R2.1. [DOC: compatibility audit]
- **Options:** (a) yes; (b) keep R2.1 outside the repository.
- **Trade-offs:** under (b), the repository's documentation contradicts the design being built.
- **Dependencies:** none.
- **Recommendation [REC]:** **(a)**. Copying the files needs the owner's explicit approval.

### Group D — sessions and adaptive selection

#### #1 Stage sizes: 15/14/7/7/7 (Configuration B) instead of 10×5 (Configuration A)

- **What needs deciding:** the stage configuration. Configuration A remains the stated product requirement until the owner approves B (CL-39). [DOC: B2]
- **Why it matters:** a 20-question foundation cannot screen all 29 targets (B1, R-2). Configuration A needs a deferral rule (#23).
- **Options:**
  - **(a) Configuration B.**
    - For: a common 29-question foundation gives every student complete foundation data for the pilot.
    - Against: changes the product requirement.
  - **(b) Configuration A.**
    - For: meets the original requirement.
    - Against: unequal or non-common screening.
- **Simulation evidence [DOC: R2.1 report, re-executed in the audit; synthetic responders only]:**

  | Measure | A | B |
  |---|---|---|
  | Many-skip sessions using no reserved discovery slot | 88.0% | 56.7% |
  | Broad-profile sessions with a construct or facet never presented | 7.2% | 0% |
  | Many-mixed-profile sessions with a construct or facet never presented | 13.7% | 0% |
  | Supportive bands with 2 or more answers per core | 87.7% | 87.8% |

  These are not student data.
- **Impact on content:** the number of foundation-designated questions (29 under B); stage eligibility metadata.
- **Impact on selection:** the stage controller and the carry-forward budget.
- **Dependencies:** #23; #13; #5 (option c).
- **Recommendation [REC]:** **(a) Configuration B**. Build the stage configuration so both are supported, as the blueprint intends, so that coding is not blocked.

#### #23 Configuration A does not define which domains and constructs are deferred

- **Options [DOC]:**
  - (a) a fixed set: common foundation, unequal deferral;
  - (b) per-student rotation: equal deferral, but the foundation is no longer common.

  The simulation used a seeded rotation, which it labelled a simulation choice.
- **Trade-offs:** (a) treats some areas as second-class; (b) loses complete common data for the pilot (A12).
- **Dependencies:** applies only if #1 chooses A.
- **Recommendation [REC]:** moot under B. If A is required, choose **(a)**, with the deferred set chosen by an expert, so the pilot keeps a common foundation.

#### #12 Initial D0 configuration values

- **What needs deciding:** the provisional settings:
  - `maxNonEvidenceRetriesPerTarget` = 1;
  - `discoveryReservedSlots` = 2;
  - `maxDiscoveryPerTarget` = 1;
  - caps of 3 / 2 / 1;
  - `stronger.minPerCore` = 2;
  - `carryForward` = true;
  - `tieHash` FNV-1a;
  - the others listed in D0.
- **Options:** approve as provisional; or change individual values.
- **Trade-offs:** every value is recorded in a policy hash and can be tuned (D0). Changing values needs a fresh simulation.
- **Dependencies:** #1, #19–#22, #25.
- **Recommendation [REC]:** approve as provisional.

#### #13 Report-only block of 3 at the end of Stage 5

- **What needs deciding:** 2 learning-willingness ratings followed by 1 experience checklist, last in the session (B3, CL-24).
- **Why it matters:** the checklist **does not exist and cannot be expressed** in the current schema. It is the only new question R2.1 needs before a session can run as specified. [DOC: reconciliation, section 5.4]
- **Options:** (a) approve; (b) a different block, or no block.
- **Trade-offs:** placing the block last is meant to reduce anchoring of interest answers, an assumption the pilot should test (Appendix 2).
- **Impact on content:** one essential checklist plus one alternate wording.
- **Impact on metadata:** contract support for the checklist.
- **Dependencies:** #1.
- **Recommendation [REC]:** **(a)**.

#### #19 Stage 5 has no class for explanatory facet needs

- **Options [DOC]:** (a) add a final, lowest-priority Stage 5 class for explanatory facet needs; (b) accept early finish. R2.1 recommends (b).
- **Evidence [DOC, re-executed]:** the uniform responder (same answer to everything) left Stage 5 capacity unused in 100% of sessions, finishing at 47 questions in Configuration B.
- **Trade-offs:** (a) gives more facet evidence for notes that cannot change bands; (b) means shorter sessions.
- **Dependencies:** #5, #12.
- **Recommendation [REC]:** **(b)**.

#### #20 Discovery overflow re-checks low single answers

- **What needs deciding:** whether a domain with a single low answer gets a second look. In focused profiles, about 6 of roughly 10 discovery questions are such re-checks; this is why almost every session reaches 50 questions.
- **Options [DOC]:** (a) keep the re-check (fewer false negatives); (b) finish early. R2.1 "has no evidence-based preference; this is a product decision."
- **Evidence [DOC, re-executed]:**
  - in Configuration A, profile 1 used 6.49 of 10.33 discovery questions as low re-checks;
  - 98.6% (A) and 98.8% (B) of generated sessions reached 50 questions.
- **Trade-offs:** Document I, point 4, names "one low answer is rarely rechecked" as a false-negative risk. The cost of re-checking is session length.
- **Dependencies:** #12, #21.
- **Recommendation [REC]:** **(a) for the prototype**, measured in the pilot. This is a judgement call; the owner may reasonably prefer shorter sessions.

#### #21 Coverage retries run before the reserved discovery slots

- **Options [DOC]:**
  - (a) make the reservation binding, with discovery before retries;
  - (b) keep coverage first and rename the slots "priority". R2.1 recommends (b).
- **Evidence [DOC, re-executed]:** 56.7% (B) and 88.0% (A) of many-skip sessions used no reserved discovery slot.
- **Trade-offs:** (a) protects discovery for students who skip a lot, at the cost of evidence for skipped areas.
- **Dependencies:** #12, #20, #22.
- **Recommendation [REC]:** **(b)**.

#### #22 An all-skip student still sees 18 retries and the 3 report-only questions

- **Options [DOC]:** add an "offer to finish" prompt after consecutive skips. "The number of skips is a product decision; none is proposed here."
- **Evidence [DOC, re-executed]:** an all-skip session reaches 50 questions with 18 retries, in both configurations.
- **Repository today [DOC]:** a manual stop with confirmation exists; there is no offer to finish.
- **Trade-offs:** the offer respects a disengaged student. Too early a threshold cuts evidence short.
- **Dependencies:** #12, #21.
- **Recommendation [REC]:** add the offer, with the threshold as a named D0 setting the owner chooses. No evidence supports a particular number, so none is proposed.

#### #15 Pass thresholds for the B1 feasibility metrics

- **What needs deciding:** thresholds for the metrics B1 requires a simulation to report:
  - the distribution of adaptive demand;
  - the share of sessions where any domain has no evidence;
  - single-answer supportive placements;
  - pool exhaustion;
  - session length;
  - early-finish rate.

  The source says: "Set with an expert after the first simulation run."
- **Why it matters:** the simulation gate is mandatory before implementation sign-off (Document I, revised recommendations).
- **Options:** (a) set now, from the Python reference simulation; (b) set after the TypeScript engine is simulated.
- **Trade-offs:** the Python reference has known defects (section 5), so thresholds based on it could be wrong.
- **Dependencies:** #1, #12, #19–#22.
- **Recommendation [REC]:** **(b)**, with an expert.

#### RD-4 Going back to change answers in adaptive stages

- **What needs deciding:** the terminal currently lets a student go back (`b`) and replace answers. Under adaptive selection, a changed answer invalidates later selections and breaks D2 replay. R2.1 does not address this. [DOC: compatibility audit]
- **Options:**
  - (a) allow going back only in the fixed stages (1, 2 and the report-only block);
  - (b) allow it everywhere, re-running selection from the changed answer, with every edit logged;
  - (c) never allow it.
- **Trade-offs:**
  - (a) is simple and replayable.
  - (b) is the most student-friendly but complex, and the edit log enlarges the replay record.
  - (c) is the strictest and least friendly.
- **Dependencies:** #1, D2 replay.
- **Recommendation [REC]:** **(a)**.

#### RD-2 The 72- and 86-question sample forms

- **What needs deciding:** the `full` (72) and `extended` (86) forms exceed `maxQuestions = 50`, and no cap is enforced in code. Tests assert these sizes (`questionBank.test.ts:156–158`). [DOC]
- **Options:**
  - (a) remove them from student-facing use, enforce the cap, and keep them only as test fixtures if needed;
  - (b) shorten them to 50 or fewer;
  - (c) keep them.
- **Trade-offs:** (c) violates simulation invariant 1 ("No session presents more than 50 questions").
- **Dependencies:** #1. Test changes need approval.
- **Recommendation [REC]:** **(a)**.

#### RD-1 The experimental numeric calculation mode

- **What needs deciding:** keep, restrict or retire the opt-in mode that shows 0–100 values and a numeric order. [DOC: compatibility audit]
- **Options:**
  - (a) retire it;
  - (b) a developer-only flag, never shown to students;
  - (c) keep it opt-in.
- **Trade-offs:** (c) conflicts with #4. (b) keeps a debugging aid, at some risk of the output being misused.
- **Dependencies:** #4.
- **Recommendation [REC]:** **(a) or (b)**. Never in student-facing output.

#### RD-3 Constructs and facets deciding pair-comparison text

- **What needs deciding:** at present, construct and facet differences set which career a pair comparison "leans toward". In the audit, a creative-thinking answer alone, with no domain answers, made AI vs ML lean towards AI. [DOC: compatibility audit]
- **Options:**
  - (a) pair outcomes from domain evidence only, with facets as explanatory notes (consistent with #5 and CL-32);
  - (b) keep the current behaviour.
- **Dependencies:** #5.
- **Recommendation [REC]:** **(a)**.

#### RD-8 Retire the current lean categories

- **What needs deciding:** remove the repository's lean rule and its four categories once D1 and D6 exist, or keep both systems.
- **Options:** (a) retire; (b) keep both.
- **Trade-offs:** two career-result rules that disagree would confuse students and testers.
- **Dependencies:** #25. Test changes need approval.
- **Recommendation [REC]:** **(a)**.

### Group E — decisions that appear closed

#### #17 Repository access for the audit

- **[DOC]** "Connect GitHub … or attach the repository as a zip: Your choice." Since then, the repository has been audited directly on the owner's machine (compatibility audit, question bank audit and reconciliation).
- **[REC]** Treat this as superseded. The owner should confirm closure, because this brief does not assume approval.

#### #18 Throwaway feasibility simulation

- **[DOC]** Marked "Done in R2.1". The audit re-ran it: `summary.json` and `traces.json` were identical to the stored results, except for runtime and Python version.
- **Status:** closed.

---

## 3. Reconciling the 128, 134 and 157 estimates

### 3.1 Starting point [DOC: blueprint C3 and C4; reconciliation, section 5]

**R2.1 target: 320** = 180 domain + 17 reserve + 16 contrastive + 48 construct + 36 facet + 6 learning + 15 experience single-selects + 2 checklists.

**Existing questions that fit an R2.1 slot: 186 of 220**:
- 90 domain ratings;
- 40 construct ratings;
- 36 facet ratings (by count; the format depends on #6);
- 5 learning ratings;
- 15 experience questions (after a type mapping).

### 3.2 The three figures

| Figure | Exact composition | What causes it | Assumptions |
|---|---|---|---|
| **134** (previous estimate) | 90 domain + 17 reserve + 16 contrastive + 8 construct + 1 learning + 2 checklists | 320 − 186 | (i) None of the 11 existing pair comparisons fills a contrastive slot. (ii) Every existing fitting question survives review. (iii) Existing same-target questions count as distinct similarity groups |
| **128** (minimum) | 134 − 6 | Six existing drafts each fill one of their pair's two contrastive slots: `cmp_ai_vs_ml` (P1), `cmp_cloud_vs_devops` (P2), `cmp_sysprog_vs_sysarch` (P3), `cmp_web_vs_mobile` (P4), `cmp_qa_vs_devops` (P7), `cmp_ai_use_vs_decide` (P8) | Needs RD-9 item 3 (revision allowed), a P8 composition that accepts the AI Engineer instance (#10, #11), and acceptance of each revision in review. **129** if the P8 draft is not accepted |
| **157** (maximum from identified causes) | 134 + 23 | C6 requires every question in each domain, construct and facet pool to be in a **distinct** similarity group. The reconciliation flagged same-target clusters. If reviewers confirm them, each extra cluster member must be replaced: **+12 domain** (11 clusters, one with 3 members), **+4 construct** (4 clusters), **+7 facet** (7 clusters) | Learning clusters (2) are excluded, because C6 does not require distinct groups for learning. Builds on 134, not 128 |

### 3.3 What the figures do not include [DOC, REC]

- **Combined case [REC]:** if both effects apply (6 drafts revised and all clusters confirmed), the figure is **151** (128 + 23).
- **Facet uncertainty:** if #6 adopts S-BIP, all 36 facet ratings are reworded, and reworded questions can be designed to fall into distinct groups. The +7 facet portion may then disappear, giving 150 instead of 157 (or 144 combined).
- **Rewording is not new writing:** up to 41 questions (36 facet, 5 learning) need rewording if #6 adopts S-BIP and S-LEARN. This work is in none of the figures.
- **Attrition:** every existing question retired in content or expert review adds one. **157 is therefore not an absolute ceiling.** It is the maximum from the causes identified so far. The overlap flags on the designated pairs P7, P1 and P4 are the likeliest sources of attrition [ASM].
- **Allocation:** if #2 or #14 is not approved, all three figures need recomputing.
- **Reserve conversion:** if #11 is approved and scenarios are enabled (CL-37), 12 reserve ratings become scenarios. The total does not change.
- **Essential subset:** only **1** new question is required before an R2.1 session can run as specified: the experience checklist (#13). The rest serves the 320-question pre-pilot bank.

---

## 4. Which decisions must come before each stage of work

The tables show the earliest stage each decision blocks. Items marked † are expert or pilot matters, not owner decisions.

### 4.1 Before question writing

| Decision | Reason |
|---|---|
| #6 scales and class maps | R2.1 requires the scale to be fixed before writing (D1 failure modes; Appendix 1 #6) |
| #2, #14 allocation and target | Decide how many questions to write and why |
| #10, RD-5 profiles and facet poles | Facet wording, contrast distinctions and attestations depend on them |
| #3 scenario-framed ratings | Decides whether each domain needs at least 1 scenario-framed question |
| #9 primary-target-only | The one-target writing rule |
| #11, #16, RD-9 contrast pairs, "None" option, revision | Decide what contrastive scenarios to write |
| RD-7 "not tried yet" | Affects the stem and intro wording for domain questions |
| RD-11 the 23 questions with no slot | Decides whether any of them is revised or used as reference |
| † C10 critical criteria | The writing and review checklist (expert) |

### 4.2 Before metadata and contract implementation

| Decision | Reason |
|---|---|
| RD-6, #14 | Lifecycle values and the release gate |
| RD-7 | `notTriedYetAllowed` and the rating-response contract |
| RD-12 | Version format; the ID policy |
| RD-13 | Whether `careerRelevance` is stored |
| #6 | `scaleId` values and the scale registry |
| #1, #23 | Meaning of `stageEligibility` and `foundationDesignated` |
| #3 | Meaning of `stemStyle` |
| #13 | The experience checklist format |
| RD-11 | Status of questions without a slot |

### 4.3 Before scoring implementation

| Decision | Reason |
|---|---|
| #25 (with #4, #7, #8) | Status and band rules, output set, ordering |
| #6 | Class maps |
| #9 | Counting rule |
| #5, RD-3 | What constructs and facets may influence |
| #10, RD-5 | Core domains; Full Stack conjunctive flag |
| RD-1, RD-8 | What happens to the existing numeric and lean paths |
| #24 | A placeholder is acceptable |

### 4.4 Before adaptive selection

| Decision | Reason |
|---|---|
| #1, #23 | Stage controller |
| #12 | Policy values |
| #13 | Final fixed block |
| #16, #11, RD-9 | D3 contrast table and flags |
| #19, #20, #21, #22 | Selector behaviours the simulation exposed |
| #25 | Statuses drive selection needs |
| #14 | Candidate filter (`minReleaseStatus`) |
| RD-4 | Going back versus replay |
| RD-2 | The 50-question cap |
| #15 | Required for implementation **sign-off**, not for starting to code |

### 4.5 Before expert review and pilot testing

| Decision | Reason |
|---|---|
| #10, #11 | Send profiles, poles and pairs to experts |
| #6 | Expert review of scales |
| #14 | What "approved" means |
| #7, #24 | Wording that needs cognitive testing |
| #15 | Feasibility pass thresholds |
| † Foundation designation | 29 questions under B |
| † Pilot form design and sample sizes | Document H #18–#19 |
| † Fixed forms for the pilot | CL-22 |

---

## 5. Contradictions between the blueprint, the simulation, the questions and the code

All of these are **[DOC]** unless marked. None is resolved here.

### 5.1 Within the blueprint

1. **Two decision numberings.** Appendix 1 and Document H both run 1–25 with different content.
2. **"Not tried yet" scope.** B4 says it is "always acceptable"; C9 allows it "only where the item asks about an activity the student may not have tried" (RD-7).
3. **P8 slot count.** C6 allows 2 contrastive scenarios per designated pair, but D3 evaluates P8 "against each implementation career" (13 proposed). Two questions cannot each be a two-sided forced choice for 13 different career cores. The scenario count for P8 is unclear (expert review, RD-9).
4. **Release gate.** D0's gate `minReleaseStatus = expert_reviewed` makes every current question ineligible, which means a prototype session cannot run on today's bank (#14). This is a consequence rather than a contradiction, but the blueprint does not address it.
5. **Superseded plan.** The Document G seven-hour plan assumed the existing scoring was sound. Document I, point 12, says it is re-baselined if not. The compatibility audit found conflicts, so G4 is superseded.

### 5.2 Simulation against the blueprint (re-executed in the audit; synthetic responders only)

6. **Stage 1 order.** `STAGE1_ORDER` puts `embedded_hardware` next to `product_strategy`, breaking B4's no-adjacent-pairs rule for P8. The simulator's own check loops over P1–P7 only, so it reports no error.
7. **Exhaustion code.** The simulator marks a target exhausted on `SIMILARITY_BLOCKED`; D2 reserves `exhausted_t` for `POOL_EXHAUSTED`.
8. **Logging.** `STAGE_INELIGIBLE` events are never logged; D2 says every event is logged.
9. **Missing flags.** The D4 flags (`MIXED`, `LOW_DIFFERENTIATION`) are not modelled.
10. **Configuration A deferral.** The seeded rotation is a simulation choice, not a specification (#23).
11. **Report wording.** A4's "47 in every session" is true for B only (A ranged from 47 to 48). The 87.8% figure is a share of career placements, not of sessions. "0.5%" is about 0.55%.
12. **Invariants by construction.** Invariant 8 holds by construction, so it is not empirical evidence. The invariant 12 pattern would flag the repository's negated disclaimers ("does not … predict").
13. **Simulated questions.** The simulation's question banks (303 items plus a 97-item stress bank) are fixtures, not authored questions.

### 5.3 Existing questions against the blueprint (reconciliation)

14. **Scales.** Facets use one-sided self-descriptions, not S-BIP; learning uses the self-description scale, not S-LEARN; the S-INT and S-SELF anchor labels differ.
15. **Stem style.** No domain rating is scenario-framed; C6 requires at least 1 per domain.
16. **Similarity groups.** No question has one, and 24 clusters of near-identical questions were flagged.
17. **Pair overlaps.** Domains in designated pairs overlap: P7 (`int_automation_reliability_3` and `int_quality_testing_3`), P1 and P4.
18. **Contrast drafts.** The pair-comparison drafts are single-selects, not scenario-framed, and offer "None"; R2.1 is silent on "None".
19. **Formats.** The `experience` type differs from R2.1's single-select; 23 questions have no slot.
20. **Facet pole.** `output_visibility` is oriented the other way round.

### 5.4 TypeScript implementation against the blueprint (compatibility audit, reconciliation)

21. **Status rule.** The lean rule differs from D1 in 6 of 19 combinations; the four categories do not match the D6 bands.
22. **Full Stack.** A missing core still gives "connected" (and "leading" in experimental mode), against CL-42. Tests assert it.
23. **Numeric output.** Experimental 0–100 values and a numeric order conflict with #4.
24. **Pair text.** Constructs and facets drive pair outcomes, against #5 and CL-32.
25. **Form length.** The 72- and 86-question forms exceed the 50-question maximum, and no cap is enforced.
26. **Schema.** The question schema is closed and rejects every C9 field; the lifecycle enum differs; versions are integers.
27. **Responses.** "Not tried yet" cannot be recorded on rating questions; the experience checklist cannot be expressed.
28. **Profiles.** Supporting domains differ for 6 careers; there is no conjunctive flag (V3).
29. **Report order.** Configuration order, not alphabetical within bands.
30. **Replay.** Going back to change answers is incompatible with replay; there is no seed, log or trace.
31. **Pair set.** `COMPARISON_PAIRS` has no P8 and includes the proposed pairs plus Data–QA and Data–DevOps.

### 5.5 Simulation against the code

32. The simulation implements D1 and D6, D2 selection and replay; the code implements none of them. The simulation is a reference to port carefully, not code to copy, because of points 6–9.

---

## 6. Dependency-ordered implementation roadmap [REC]

Every phase begins only after the decisions listed for it. No phase assumes approval.

```
Phase 0  Decisions ─┬─► Phase 1 Contract & metadata ─► Phase 2 Scoring core ─┐
                    │                                                         ├─► Phase 4 Adaptive selection ─► Phase 5 TS simulation & feasibility gate ─► Phase 6 Expert review, cognitive testing, pilot
                    └─► Phase 3 Content (expert review of profiles/pairs/scales; question writing) ─┘
```

| Phase | Needs decisions | Work | Exit check |
|---|---|---|---|
| **0. Decisions** | — | The owner records the decisions in section 1.1 (#25, #6, #2, #14, #10, RD-5, #1, #23, #5, RD-1, RD-3), plus RD-10. Copying R2.1 into `docs/` happens only with approval | A written decision record |
| **1. Contract and metadata** | RD-6, RD-7, RD-12, RD-13, #3, #6, #13, #14 | Migrate the question contract and validator: C9 fields, required similarity groups, C11 lifecycle, semantic versions, experience single-select and checklist, rating "not tried yet". Add a scale registry with class maps. Back-fill metadata for the 220 questions without rewording, with *proposed* similarity groups for reviewers. Add an R2.1 coverage checker for counts, distinct groups, C6 composition and contrast slots | Validator and tests pass; the coverage checker reproduces the section 3 figures. Test changes only with approval |
| **2. Scoring core** | #25, #4, #7, #8, #9, #5, #10, RD-1, RD-3, RD-8 | D1 status, D6 bands with CL-42, D5 leave-one-out, D4 flags (placeholder wording for #24), E6 report order and fields; retire or restrict the lean and experimental paths | Exhaustive D1.2 table, band-table, symmetry and CL-42 tests. Invariants 4–8, 10–12 as repository tests |
| **3. Content** (runs alongside 1 and 2) | #6, #2, #14, #10, #11, #16, RD-9, RD-11, #3 | Expert review of scales, profiles, poles and pairs. Write the 1 essential checklist, then the pool requirements (B-1 to B-5) under the C6 composition rules. Reviewers assign similarity groups and attest contrasts | Coverage checker shows slots filled; C10 gate records |
| **4. Adaptive selection** | #1, #23, #12, #13, #16, #19–#22, RD-4, RD-2, #14 | D0 policy object and hash; stage controller; D2 and D3 selector with FNV-1a tie-breaks; exhaustion codes with every event logged (fixing points 7–8); the P8-safe Stage 1 order (fixing point 6); closure and carry-forward; seed, log, trace and replay; 50-question cap; offer to finish | The 12 invariants and 11 mutation checks ported as TypeScript tests; replay is deterministic |
| **5. TypeScript simulation and feasibility gate** | #15 (with an expert) | Simulate the real engine on fixture banks, including a stress bank; compare with the Python reference, explaining each difference | The B1 metrics meet the thresholds the owner and expert set |
| **6. Expert review, cognitive testing, pilot** | #7, #24, #14; † pilot design | Advance questions through C11; cognitively test band headings and the `LOW_DIFFERENTIATION` note; pilot on fixed forms (CL-22) | Pilot plan approved; no validity claims before pilot analysis |

---

## 7. Limits of this brief

- **Recommendations are not decisions.** No owner or expert approval is implied anywhere.
- **Simulation figures are not student evidence.** All simulation figures come from synthetic responders and fixture banks. They describe arithmetic and software behaviour, not student performance or validity.
- **Item flags are the auditor's judgements.** The question-level flags cited here come from the reconciliation report and are labelled there as judgements for expert review.
- **Not everything is saved in the repository.** RD-1 to RD-10 come from the compatibility audit given in this working session; that audit is not saved in the repository. The R2.1 blueprint is also not in the repository (RD-10).
