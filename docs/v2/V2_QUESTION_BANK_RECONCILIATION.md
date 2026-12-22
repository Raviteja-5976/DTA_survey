# DevTrack V2: reconciling the question bank with R2.1

**Date:** 2026-12-19
**Repository:** `devtrack-career-intelligence-engine (5)`, branch `v2/development`, HEAD `11c5030`
**Type of work:** read-only audit. No questions, validators, types, configuration, scoring, tests or Git state were changed. The only new file is this report.

**Status of this document:** this is an engineering and content-planning audit. It does not show that any question is valid, reliable or fit to use with students. All 220 questions are unreviewed drafts. Every judgement in this report about an item's wording or meaning is a flag for human content and expert review, not a decision.

## 0. How to read this report

- **Part I (sections 1–5)** contains only evidence: facts checked against the repository files and the R2.1 blueprint, with the method stated.
- **Part II (section 6)** contains recommendations. These are the auditor's proposals; none has been approved by the owner or an expert.
- **Appendix A** maps every one of the 220 V2 questions individually.
- **Appendix B** records the checks that confirm the repository was not changed.

**Evidence labels:**
- **[F]** read directly from a file;
- **[X]** obtained by running the repository's own content builders or validator from a scratch folder outside the repository;
- **[J]** the auditor's judgement of meaning or wording. This is always a flag for review, never a conclusion.

**Questions excluded:** the simulation package's fixture bank (303 items plus a 97-item stress bank) is simulation input, not repository content. It is not counted or mapped here. The same applies to the 10 test-fixture questions in `tests/v2/fixtures/syntheticQuestionBank.ts`.

---

# Part I — Evidence

## 1. Sources read

| Source | What was used | Notes |
|---|---|---|
| `docs/archive/V2_QUESTION_BANK_AUDIT.md` | The previous counts and claims | Re-checked; see section 1.1 |
| R2.1 blueprint (uploaded `DevTrack_V2_Blueprint.md`, 1,208 lines) | Part 0 change log CL-01–CL-30; Part 0b R2.1 corrections CL-31–CL-46; B2–B8; C1–C12; D1 and D1.1; E1–E4; Appendix 1 (decisions 1–25) | The R2.1 blueprint is **not in the repository**. It was read from the uploaded file |
| `src/v2/content/sampleQuestionBank.ts`, `bankExpansion.ts` | All 220 items | Built with `createSampleQuestionBank()` [X] |
| `src/v2/content/careerConfig.ts` | 15 domains, 9 constructs (8 thinking plus `learning_willingness`), 6 facets with pole labels, 5 evidence types, 16 careers | [F] |
| `src/v2/content/sampleForms.ts`, `careerGuide.ts` | Forms of 34, 72 and 86 questions; comparison pairs | [F], [X] |
| `src/v2/contract/questionTypes.ts`, `responseTypes.ts` | Item and response contracts | [F] |
| `src/v2/config/questionBankValidator.ts`, `responseValidator.ts` | Closed schema, enums, channel/type rules | [F], probed [X] (section 3.4) |
| `tests/v2/questionBank.test.ts` | Assertions that fix the current bank | [F] |

### 1.1 The previous audit, re-checked

| Claim in `V2_QUESTION_BANK_AUDIT.md` | Result |
|---|---|
| 220 V2 items: 220 unique IDs, 220 unique full items, 209 unique question texts | **Confirmed** [X] |
| Breakdown 109 / 46 / 42 / 8 / 15 by evidence type; 171 rating, 14 single-select, 4 multi-select, 16 scenario, 15 experience | **Confirmed** [X] |
| All items `draft`, `core`, version 1; none has a similarity group | **Confirmed** [X] |
| 186 items fit an R2.1 slot, 34 do not; gap of 134 | **Confirmed by count, with qualifications** (section 5): the 36 facet and 5 learning ratings fit by count only, and the 15 experience items fit only after a type mapping |
| "One shared item (`cmp_app_layer`) for P5 and P6" | **Corrected.** P5's only contrast target is `server_apis` and P6's is `ui_frontend` (blueprint E3); each asks whether the *other* side also interests the student. A forced choice between the two sides measures neither. `cmp_app_layer` is reclassified as having no R2.1 slot. The 34 count is unchanged, because the item was already outside the 186 |
| "Near-duplicates: only one pair at overlap ≥ 0.5" | **Accurate for word overlap only.** Reviewing meaning rather than wording finds 24 clusters of same-target items asking the same thing and about 14 overlaps between different targets [J] (section 3.5) |
| "0 references to unknown targets" | **Confirmed** [X] |

## 2. What the 220 items are [X]

| Evidence type (repository) | R2.1 channel | Rating | Single-select | Multi-select | Scenario (choice) | Experience | Total |
|---|---|---|---|---|---|---|---|
| `interest` | domain | 90 | 14 | 3 | 2 | – | 109 |
| `thinking_preference` | construct | 40 | – | 1 | 5 | – | 46 |
| `work_preference` | facet | 36 | – | – | 6 | – | 42 |
| `learning_willingness_report` | learning | 5 | – | – | 3 | – | 8 |
| `experience` | experience | – | – | – | – | 15 | 15 |
| **Total** | | **171** | **14** | **4** | **16** | **15** | **220** |

**Ratings:**
- each domain has 6 ratings, each construct 5, each facet 6 (3 per pole), and learning 5;
- each rating measures exactly one target;
- every domain and construct rating is written toward the high pole; none is reverse-worded;
- all 90 domain ratings use the direct stem "How much would you enjoy …";
- stems are 16.6 words long on average, with a maximum of 23, so all are under R2.1's guideline of about 40 words.

**Choice and scenario items:** each option names a target and pole (`measures`). The repository never counts these answers as evidence; they are descriptive only.

**Use in forms:** 88 items appear in at least one sample form and 132 appear in none.

## 3. Compatibility problems

### 3.1 Missing similarity groups [F, X]

- **No item has a group.** R2.1 B8 and C12 require every item to have one. The repository's equivalent field, `metadata.enemyGroup`, is optional and set on 0 of 220 items.
- **The mechanism exists.** The repository already refuses to administer two items that share an `enemyGroup` (form and response validators), which is the behaviour R2.1 asks of similarity groups. It is optional and has a different name.
- **Effect:** while no item has a group, nothing prevents two items asking the same thing from appearing in one session.
- **Rule difference:** R2.1 counts the operational minimum in *distinct groups*: 4 per domain, 3 per facet and 2 per construct (C2, CL-41). It also requires every item in a 12-item domain pool, and in each construct and facet pool, to be in a distinct group (C6).

### 3.2 R2.1 item fields (C9) against the repository [F]

| R2.1 field | Repository | Status |
|---|---|---|
| `id` | `id` (for example `int_ui_frontend_1`; R2.1's `DT2-INT-UIF-001` is only an example) | Present |
| `version` (semantic) | `metadata.version` (positive integer) | Conflicting format |
| `text`, `options` | `text`, `options` | Present |
| `responseFormat` (rating / scenario_single / single_select / multi_select) | `type` (rating / single_select / multi_select / scenario / experience) | Different axis (3.3) |
| `stemStyle` (direct / scenario) | none (`scenarioContext` exists only on choice-type scenarios) | Missing |
| `scaleId` with a response-class map | inline `scale.points` and `scale.anchors`; no class map | Missing |
| `channel` | derived from `evidenceTypeId` | Present (indirect) |
| `primaryTarget` | `measures.targetId` on ratings; on choice items each option has its own `measures` | Partly |
| `keying` (positive/reverse; facet pole at the high end) | `measures.pole` (high/low) | Partly; facet pole definitions differ for `output_visibility` |
| `secondaryTags` (descriptive only) | none; choice options carry `measures` instead | Missing / different meaning |
| `careerRelevance` (derived, read-only) | none; the item contract deliberately holds no career mappings | Missing (compatible if derived outside the item record) |
| `evidenceEligible`, `bandInput` (derived) | none (the evidence code filters ratings at run time) | Missing |
| `stageEligibility`, `foundationDesignated` | `metadata.pool` (core / adaptive); all 220 are `core` | Missing |
| `comprehensionClass` (introductory / standard) | none | Missing |
| `contrastAttestations` | none | Missing |
| `similarityGroup` | `metadata.enemyGroup` (optional; 0 set) | Partly |
| `notTriedYetAllowed` | none; `not_tried_yet` exists only as an experience-item option | Missing |
| `lifecycleStatus` (C11: draft → content_reviewed → expert_reviewed → cognitively_tested → pilot_ready → pilot_analyzed → operational; plus revision_needed, retired) | `metadata.status`: draft / reviewed / active / retired | Conflicting values |
| `reviewHistory`, `reviewerNotes`, timestamps | `metadata.reviews[]` (reviewer, role, decision, date) | Partly; no C10 rubric scores |

### 3.3 Question types R2.1 does not support, or supports differently [F]

- **Experience type.** The repository's `experience` type is a single choice among 4 levels (not tried yet, tried once, tried a few times, do it regularly). R2.1 removed "Learning and experience" as a type (CL-01) and specifies these items as `single_select` with a `not_tried_yet` option. The function matches; the format name does not.
- **Scenario type.** In the repository, `scenario` is a choice format (situation plus options). In R2.1, "scenario" is either a stem style on a rating (CL-25, decision 3) or a "scenario single-select" used *only* for contrastive pairs (16 items). R2.1 allocates no scenario choice items to constructs, facets or learning. 14 repository scenarios fall outside the allocation for that reason, and 2 more because they compare four domains rather than a pair.
- **Multi-select.** R2.1 uses multi-select only for the 2 experience checklists. The repository's 4 multi-selects cover interests and thinking styles, so none has an R2.1 slot.
- **Single-select.** In R2.1, single-select is for experience items. The repository's 14 single-selects are domain comparisons. 11 of them correspond to R2.1 or proposed contrast pairs, but they are not scenario-framed and each has a "None of these" option, which R2.1 does not address.

### 3.4 Validator and schema incompatibilities [X]

The repository's own `validateQuestionBank` was run on modified copies of the bank, in memory, from a scratch folder:

| Change to one item | Validator result |
|---|---|
| None (baseline) | `ok` |
| Add `metadata.similarityGroup` | `UNKNOWN_FIELD` |
| Add top-level `stemStyle` or `evidenceEligible` | `UNKNOWN_FIELD` |
| Set `metadata.status` to `content_reviewed` | `INVALID_ENUM_VALUE` |
| Set `metadata.version` to `"1.0.0"` | `INVALID_VERSION` |
| Give two items the same `enemyGroup` | `ok` (allowed in the bank; enforced only when a form is built or responses are checked) |
| Experience item as `single_select` with a not-tried-yet option | `TYPE_CHANNEL_MISMATCH`, `MISSING_FIELD` |
| Experience **checklist** as `multi_select` | `TYPE_CHANNEL_MISMATCH`, `MISSING_FIELD`, `INVALID_SELECTION_LIMIT` |
| Learning rating with S-LEARN labels ("Not willing" … "Very willing") | `ok` (scale labels are free text) |

**Further conflicts in the response contract and tests:**
- A rating response can only be a scale point or a skip (`responseValidator.ts`), so `not_tried_yet` on a rating cannot be recorded.
- **The R2.1 experience checklist cannot be expressed at all in the current schema**, because the experience channel allows only the `experience` type.
- `tests/v2/questionBank.test.ts` asserts exactly 220 items (line 51), all draft (line 65), and forms of 34, 72 and 86 (lines 156–158). Any change to the bank therefore needs approved test updates.

### 3.5 Duplicate meaning despite different wording [J]

No two items are exact or normalised-text duplicates [X]. Reviewing meaning finds **24 clusters of same-target items that appear to ask the same thing**. Under C12 step 3 these would probably share a similarity group:

| Channel | Clusters (items) |
|---|---|
| Domain (11) | `visual_interaction_design` 2/5 · `cloud_infrastructure` 2/6 · `automation_reliability` 2/4/6 · `security_defense` 1/3 · `quality_testing` 2/6 · `embedded_hardware` 1/3 · `low_level_systems` 2/4 · `data_pipelines` 1/3 · `ml_modeling` 1/6 · `product_strategy` 1/4 · `server_apis` 1/3 |
| Construct (4) | `attention_to_detail` 1/4 and 2/5 · `technical_curiosity` 1/3 · `collaboration_communication` 1/4 |
| Facet (7) | `scope` high_2/low_2 (mirror wordings) · `feedback_horizon` high/high_3 and low/low_2 · `role_focus` low/low_3 · `work_rhythm` low/low_2 and high/high_3 · `problem_shape` low/low_2 |
| Learning (2) | 1/5 · 2/4 |

**If reviewers confirm these clusters:**
- **Operational minimum (session use):** still met everywhere. Distinct groups per domain become 5, except `automation_reliability` at **exactly 4**, and 6 for `ui_frontend`, `mobile_apps`, `ai_applications` and `system_design`. Constructs stay at 3 or more groups and facets at 4 or more.
- **R2.1 pools ("all 12 in distinct groups"):** not met. The pools would need extra items to replace the duplicates (section 5).

### 3.6 Unclear or overlapping targets [J]

**Overlaps between neighbouring domains.** These matter most when the domains form a contrast pair, because career differentiation can only be as good as the distinction between neighbouring domain items (E2, "structural consequence"):

| Items | Overlap | Pair at risk |
|---|---|---|
| `int_automation_reliability_3` ↔ `int_quality_testing_3` | Checks that run after every change | **P7 (designated)**: highest priority |
| `int_ml_modeling_2` ↔ `int_ai_applications_4` | Checking whether outputs are right | **P1 (designated)** |
| `int_ui_frontend_3` ↔ `int_mobile_apps_4` | Fitting different screen sizes | **P4 (designated)** |
| `int_ui_frontend_5`, `int_ui_frontend_6` | Accessibility and "behaves as people expect" can read as design or testing | P9 (proposed) |
| `int_visual_interaction_design_6` ↔ `int_product_strategy_3` | Researching user needs | P13 (proposed) |
| `int_quality_testing_1` ↔ `int_security_defense_3` | Probing unusual or malicious use | P14 (proposed) |
| `int_quality_testing_5` | Defining "working correctly" reads as requirements work | P8 neighbour |
| `int_cloud_infrastructure_3` ↔ `int_system_design_4` | Surviving a failed part | None designated |
| `int_low_level_systems_6` ↔ `int_data_pipelines_2` | Storing without loss | None designated |
| `int_mobile_apps_5` ↔ `int_embedded_hardware_4` | Battery saving | None designated |

**Questions about target fit:**
- Domain items that lean on communication or coordination rather than the domain: `int_system_design_5`, `int_system_design_6`, `int_product_strategy_6` and `int_security_defense_4`.
- `int_low_level_systems_5` (a "tool other programmers use") is not specific to its domain.
- **Constructs:**
  - `thk_analytical_thinking_1` ↔ `thk_technical_curiosity_2`;
  - `thk_analytical_thinking_4` ↔ `thk_logical_thinking_4`;
  - `thk_analytical_thinking_5` reads as systematic thinking;
  - target-fit questions on `thk_logical_thinking_5`, `thk_systematic_thinking_3` and `thk_creative_thinking_5`.
- **Constructs against facets:** `thk_systematic_thinking_1` overlaps the planned-rhythm facet items (`wrk_work_rhythm_low` and `_low_2`), and `wrk_role_focus_high_3` overlaps `collaboration_communication`.
- **Facets:** `wrk_work_rhythm_low_3` (uninterrupted focus) may read as depth of scope, and `wrk_problem_shape_low_3` (improve rather than invent) overlaps creative thinking.
- **Learning:** `lrn_rating_2` is a belief about mistakes rather than willingness to learn.
- **Experience:** four proxy activities are only loosely related to their domain: `exp_server_apis` (an online form), `exp_cloud_infrastructure` (using online storage), `exp_automation_reliability` (a scheduled reminder) and `exp_low_level_systems` (the task manager).

### 3.7 Questions that cannot be used in the intended adaptive flow

**All 220 items [F]:**
- with no `stageEligibility`, `foundationDesignated` or similarity groups, the D2 selector has nothing to choose foundation items or stages from;
- every item is in pool `core` and none in `adaptive`.

**By group:**

| Group | Can it be used in an R2.1 session? |
|---|---|
| 90 domain ratings | Yes, once the metadata exists. A "not tried yet" answer cannot be recorded until the response contract changes |
| 40 construct ratings | Yes, once the metadata exists |
| 36 facet ratings | **Not until decision 6.** D1 keys facet answers toward pole B on a bipolar S-BIP scale. A unipolar "is this like me?" rating of one pole gives a weaker signal: a low rating of a pole-A statement is not clearly a preference for pole B. Whether these items can feed facet statuses is an expert question |
| 5 learning ratings | Report-only block only (2 designated per session); label change if S-LEARN is adopted |
| 15 experience items | Not in the session flow: R2.1 uses them for the pilot only. The session uses 1 checklist, which does not exist and cannot yet be expressed (3.4) |
| 11 pair-comparison single-selects | Only as contrastive scenarios behind a feature flag that is **off by default** (decision 16), and only after revision |
| 23 other choice and scenario items | No R2.1 slot |

### 3.8 Where the blueprint and the implementation contradict each other [F]

1. **Type axis.** The repository has `scenario` and `experience` types. R2.1 treats scenario as a stem style, plus "scenario single-select", and removed experience as a type (CL-01).
2. **Descriptive options.** Repository choice options carry `measures` with a target and pole. R2.1 descriptive items have no primary target, only descriptive secondary tags. The repository does not score these options, so this is a difference in meaning, not in behaviour.
3. **Learning willingness** is listed among the constructs in the repository configuration, with its own `learning` evidence type. R2.1 treats it as a separate channel. This is a modelling difference with no effect on behaviour.
4. **Facet poles.** `output_visibility` is oriented the other way round: the repository's high pole (visible, user-facing results) is R2.1's pole A.
5. **Scales.**
   - Domain scale label 5: "Very much" (repository) vs "A lot" (S-INT).
   - Construct scale label 2: "Not much like me" vs "A little like me" (S-SELF).
   - Facets: self-description scale vs bipolar S-BIP.
   - Learning: self-description scale vs S-LEARN.
6. **Lifecycle and versions.** The repository has 4 states and integer versions; R2.1 has 9 states and semantic versions.
7. **Pools and stages.** The repository's `core`/`adaptive` pool field does not match R2.1's stage eligibility and foundation designation.
8. **Closed schema.** The repository rejects every R2.1 field it does not know (3.4).
9. **Similarity groups.** Optional in the repository, required by R2.1.
10. **"Not tried yet".** Valid only on experience items in the repository; R2.1 counts it on ratings (U counter, closure rule CL-40).
11. **Career data in items.** The repository contract excludes career mappings from items; R2.1 has a derived, read-only `careerRelevance` field. These are compatible if the field is generated outside the item record.
12. **Form length.** The `full` and `extended` sample forms (72 and 86 questions) exceed the 50-question session maximum.

## 4. Coverage

**Actual coverage** means eligible rating items exist whose answers would produce a target status. **Mapping or label** means a target or career is only named: in configuration, in a rationale string such as "(AI Engineer focus)", in an option of a descriptive item, or in `careerGuide.ts`. A mapping or label is not evidence.

### Interest domains (15)

| Domain | Eligible ratings (actual evidence) | R2.1 pool | Gap | Experience item | Descriptive choice items naming it (label only, no evidence) | Designated pairs |
|---|---|---|---|---|---|---|
| ui_frontend | 6 | 12 | 6 | yes | 3 | P4, P6, P8* |
| visual_interaction_design | 6 | 12 | 6 | yes | 4 | — (only proposed P9, P13) |
| mobile_apps | 6 | 12 | 6 | yes | 2 | P4, P8* |
| server_apis | 6 | 12 | 6 | yes | 4 | P5, P8* |
| data_pipelines | 6 | 12 | 6 | yes | 4 | P8* |
| ml_modeling | 6 | 12 | 6 | yes | 3 | P1, P8* |
| ai_applications | 6 | 12 | 6 | yes | 3 | P1, P8* |
| cloud_infrastructure | 6 | 12 | 6 | yes | 4 | P2, P8* |
| automation_reliability | 6 | 12 | 6 | yes | 3 | P2, P7, P8* |
| security_defense | 6 | 12 | 6 | yes | 3 | P8* |
| quality_testing | 6 | 12 | 6 | yes | 4 | P7, P8* |
| embedded_hardware | 6 | 12 | 6 | yes | 3 | P8* |
| low_level_systems | 6 | 12 | 6 | yes | 4 | P3, P8* |
| system_design | 6 | 12 | 6 | yes | 3 | P3 |
| product_strategy | 6 | 12 | 6 | yes | 4 | P8 |

### Thinking constructs (8)

| Construct | Eligible ratings | R2.1 pool | Gap | Descriptive choice items naming it |
|---|---|---|---|---|
| analytical_thinking | 5 | 6 | 1 | 4 |
| creative_thinking | 5 | 6 | 1 | 5 |
| logical_thinking | 5 | 6 | 1 | 2 |
| systematic_thinking | 5 | 6 | 1 | 4 |
| attention_to_detail | 5 | 6 | 1 | 3 |
| user_empathy | 5 | 6 | 1 | 4 |
| technical_curiosity | 5 | 6 | 1 | 2 |
| collaboration_communication | 5 | 6 | 1 | 3 |

### Work-preference facets (6)

| Facet | Ratings (repo high / low pole) | R2.1 pool (3 + 3 counterbalanced) | Count gap | Repo lowPole → highPole | R2.1 pole A → pole B | Orientation | Scenario items |
|---|---|---|---|---|---|---|---|
| output_visibility | 6 (3 / 3) | 6 | 0 | Behind the scenes → Visible, user-facing results | Work people can see and use directly → Behind-the-scenes work | **reversed** | 1 |
| work_rhythm | 6 (3 / 3) | 6 | 0 | Planned and steady → Reactive, responding to surprises | Steady, planned work → Reacting to issues as they come | same | 1 |
| problem_shape | 6 (3 / 3) | 6 | 0 | Well-defined tasks → Open-ended exploration | Clear problems with checkable answers → Open-ended problems | same | 1 |
| scope | 6 (3 / 3) | 6 | 0 | Deep in one area → Broad across many parts | One part, in depth → The whole, and how parts connect | same | 1 |
| role_focus | 6 (3 / 3) | 6 | 0 | Hands-on building → Coordinating and deciding | Making things yourself → Coordinating, deciding | same | 1 |
| feedback_horizon | 6 (3 / 3) | 6 | 0 | Immediate, visible feedback → Long-term outcomes | Seeing results quickly → Results over weeks or months | same | 1 |

"Descriptive choice items naming it" counts choice or scenario items with an option tagged with that target. These are labels only and produce no evidence. P8\* means the domain is in P8 only through the proposed 13-career expansion, which needs expert review.

**What the coverage tables show:**
- **Domains:** every one of the 15 domains has actual evidence coverage (6 ratings), half of R2.1's 12-item pool.
- **Constructs:** each of the 8 constructs has 5 ratings against a pool of 6.
- **Facets:** each of the 6 facets meets the count of 6, with 3 items per pole, but not the S-BIP format.

### Learning willingness

| | Repository | R2.1 |
|---|---|---|
| Ratings | 5 (self-description scale) | 6 on S-LEARN: 2 designated for the session, 4 alternates |
| Other items | 3 scenarios (no R2.1 slot) | – |

Actual coverage: yes, for report-only use.

### Experience evidence

| | Repository | R2.1 |
|---|---|---|
| Per-domain items | 15, one per domain, each with `not_tried_yet` (type `experience`) | 15 single-select (pilot only) |
| Checklist | **0** (and the schema cannot express one) | 2 multi-select wordings; 1 shown per session |

Actual coverage: the per-domain items cover all 15 domains. The session checklist is missing.

### Career directions (16)

In R2.1, a career's band depends only on its **core** domains (E1, D6). Actual career coverage is therefore the number of eligible ratings on its core domains. Supporting domains, construct tiers and facet targets in the repository are mappings, not band evidence.

| Career | Core domain(s) (repository = R2.1) | Core ratings (actual) | Supporting domains: repository vs R2.1 | Designated pairs | Existing pair-comparison drafts |
|---|---|---|---|---|---|
| Frontend Engineer | ui_frontend | 6 | **differs**: VID + server_apis vs VID + mobile_apps | P4, P5, P8\* | P4: `cmp_web_vs_mobile` |
| Backend Engineer | server_apis | 6 | same | P6, P8\* | none |
| Full Stack Engineer | ui_frontend **and** server_apis | 6 + 6 | **differs**: data_pipelines vs system_design | P5, P6 | none (`cmp_app_layer` is not a P5/P6 contrast) |
| AI Engineer | ai_applications | 6 | same | P1, P8\* | P1: `cmp_ai_vs_ml`; P8: `cmp_ai_use_vs_decide` |
| ML Engineer | ml_modeling | 6 | same | P1, P8\* | P1: `cmp_ai_vs_ml` |
| Data Engineer | data_pipelines | 6 | same (different order) | P8\* | none |
| Cloud Engineer | cloud_infrastructure | 6 | same | P2, P8\* | P2: `cmp_cloud_vs_devops` |
| Cybersecurity | security_defense | 6 | same (different order) | P8\* | none |
| QA / Testing | quality_testing | 6 | **differs**: adds ui_frontend | P7, P8\* | P7: `cmp_qa_vs_devops` |
| Embedded / IoT | embedded_hardware | 6 | same | P8\* | none |
| Systems Programmer | low_level_systems | 6 | **differs**: adds system_design | P3, P8\* | P3: `cmp_sysprog_vs_sysarch` |
| Systems Architect | system_design | 6 | **differs**: adds security_defense | P3 | P3: `cmp_sysprog_vs_sysarch` |
| Product Management | product_strategy | 6 | same | P8 | P8: `cmp_ai_use_vs_decide` (one of 13 implementation careers) |
| UI/UX Design | visual_interaction_design | 6 | same (different order) | none (P9 and P13 are proposed) | — |
| DevOps / Platform | automation_reliability | 6 | same | P2, P7, P8\* | P2, P7 |
| Mobile Engineering | mobile_apps | 6 | **differs**: ui_frontend + server_apis vs ui_frontend + VID | P4, P8\* | P4: `cmp_web_vs_mobile` |

(VID = `visual_interaction_design`.)

**Career coverage in summary:**
- All 16 careers have actual core-domain coverage of 6 ratings per core (Full Stack has 12 across two cores).
- 6 careers' supporting domains differ from R2.1. Supporting domains are notes in R2.1, so this affects explanations, not bands.
- The repository's construct tiers (P/S) and full facet targets (L/M/H) are mappings with no band role in R2.1, which uses sparse "relevant constructs" and A/B facet tendencies instead (E2).
- Career names in option rationales (for example "(ML Engineer focus)") and `careerGuide.ts` are labels only.

## 5. Recalculating the missing-question requirement

### 5.1 R2.1 target (C3, C4), recalculated from the blueprint

- Domain: 12 per domain × 15 = **180**, plus **17** reserve.
- Construct: 6 × 8 = **48**.
- Facet: 6 × 6 = **36**.
- Learning: **6**.
- Experience: 15 single-selects + 2 checklists = **17**.
- Contrastive scenarios: 8 pairs × 2 wordings = **16**.
- Total: 180 + 48 + 36 + 6 + 17 + 16 = 303 assigned, + 17 reserve = **320**. This matches C4: rows 213 / 48 / 36 / 6 / 17, columns 287 / 16 / 15 / 2.

### 5.2 Existing items against each slot

| R2.1 slot | Target | Existing items that fit the slot | New items needed | Notes |
|---|---|---|---|---|
| Domain ratings | 180 | 90 | **90** | 6 more per domain |
| Domain reserve ratings | 17 | 0 | **17** | Assigned after cognitive interviews (C3) |
| Contrastive scenarios P1–P8 | 16 | 0 meet the format; 6 drafts could be revised (P1, P2, P3, P4, P7, and P8 if expert-approved) | **10–16** | Each pair needs 2 wordings |
| Construct ratings | 48 | 40 | **8** | 1 more per construct |
| Facet ratings | 36 | 36 by count | **0** | All 36 need rewording if S-BIP is adopted (decision 6) |
| Learning ratings | 6 | 5 | **1** | 5 need label changes if S-LEARN is adopted |
| Experience single-select | 15 | 15 after type mapping | **0** | Contract change: `experience` → `single_select` |
| Experience checklists | 2 | 0 | **2** | Needs a contract change before any can be written |
| **Total** | **320** | **186** | **128–134** | |

### 5.3 How this differs from the previous figure of 134

1. **134 is the upper bound, not a fixed figure.** If the 6 existing pair-comparison drafts are revised into contrastive scenarios, new contrastive writing drops from 16 to 10, so new items needed fall to **128**. If the P8 draft is not accepted, the figure is 129.
2. **Rewording is separate from new writing.** Up to **41** existing items (36 facet, 5 learning) need rewording if decision 6 adopts S-BIP and S-LEARN. The previous report did not count this work.
3. **Confirmed duplicates raise the figure.** R2.1 C6 requires every item in a domain, construct or facet pool to be in a distinct similarity group. If reviewers confirm the clusters in section 3.5, the pools need extra items to replace the duplicates:
   - +12 domain (one per cluster, two for the 3-item `automation_reliability` cluster);
   - +4 construct;
   - +7 facet (fewer if the facet items are rewritten under S-BIP anyway).

   **Conditional upper bound: 134 + 23 = 157.**
4. **The figure assumes no item is rejected.** Each existing item retired in content or expert review adds one to the requirement. In particular, the overlap flags in section 3.6 could lead to rewording or retirement.
5. **Corrections to the previous classification:** `cmp_app_layer` moves from "P5/P6 draft" to no slot; the 34 items outside the allocation are unchanged.

### 5.4 Missing requirements by type

**Essential, meaning an R2.1 session cannot run as specified without it.** Only **1 new item**:
- **E-1:** one experience multi-select checklist (the designated wording) for the Stage 5 report-only block (B3). It requires a contract change first (3.4).
- This assumes reviewers confirm what the current counts allow: at least 4 distinct groups per domain, 3 per facet and 2 per construct, and at least 2 foundation-eligible items per target (current counts allow 58 or more).
- The facet foundation and Stage 4 facet items also depend on decision 6 (3.7).

**Needed for R2.1's 320-item pre-pilot bank (decisions 2 and 14):**

| ID | Requirement |
|---|---|
| B-1 | 90 domain ratings, 6 per domain (see the composition rules below) |
| B-2 | 8 construct ratings, 1 per construct, in distinct groups; contrasting-pole wording, never negation, if any are reverse-keyed |
| B-3 | 1 learning-willingness rating (S-LEARN if adopted) |
| B-4 | 1 alternate experience-checklist wording |
| B-5 | 16 contrastive scenario single-selects, 2 per pair P1–P8, attested to the pair. Up to 6 can come from revising existing drafts. **Optional for the session** while contrastive scenarios are off (decision 16), but part of the 320 allocation |

**Composition rules for B-1 (C6).** Each domain's 12 items must include:
- at least 1 **scenario-framed** rating. None of the 90 existing items is scenario-framed (all use the direct "How much would you enjoy" stem), so at least 1 of the 6 new items per domain must be;
- at least 2 introductory items;
- at least 2 foundation-eligible items;
- at least 2 items attested for each designated pair the domain belongs to;
- all 12 in distinct similarity groups. New items should avoid the existing clusters.

**Reserve:**
- **R-1:** 17 domain ratings, assigned to domains only after the feasibility simulation and the first cognitive interviews. 12 of them may become P9–P14 scenarios, but only if decision 11 is approved *and* contrastive scenarios are enabled or studied (CL-37).

**Dependent on unresolved owner or expert decisions:**
- **Scales (decision 6):**
  - 36 facet ratings reworded to S-BIP;
  - 5 learning ratings relabelled to S-LEARN;
  - domain and construct anchor labels aligned.
- **Facet poles (decision 10):** the `output_visibility` orientation.
- **Contrast pairs (decisions 9, 11 and 16):** the composition of P8, whether "None of these" may appear in contrastive scenarios, and the P9–P14 drafts.
- **Allocation (decisions 2 and 14):** whether 320 at `expert_reviewed` is the target at all.
- **Scenario-framed ratings (decision 3):** whether they are eligible. This decides whether the "at least 1 scenario-framed per domain" rule applies.
- **"Not tried yet" on ratings (RD-7):** which items allow it.

---

# Part II — Recommendations (auditor's proposals; not approved)

## 6. Final recommendations

Decision codes match Appendix A. Every item, including those "safe to retain", still has to pass the C10 content review, expert review and cognitive testing before it moves past `draft` (C11).

### 6.1 Safe to retain: structurally fits R2.1, no item-specific flag (76 items)

- 42 domain ratings;
- 23 construct ratings;
- 11 experience items without a proxy flag (after the type mapping).

Appendix A marks each with decision **R**.

**Also retain, with a similarity-group note (30 items, code RG: 22 domain and 8 construct ratings).** These fit and are retained. Reviewers should place each one in the same group as its cluster partner rather than revise it. They are listed in section 3.5.

### 6.2 Needs revision

| Revision | Items | Code |
|---|---|---|
| Format, if decision 6 adopts S-BIP / S-LEARN | All 36 facet ratings and all 5 learning ratings (6 of them also carry target-fit flags) | V6 |
| Into contrastive scenario single-selects (scenario framing, a second wording, attestation; decide on the "None" option) | `cmp_ai_vs_ml` (P1), `cmp_cloud_vs_devops` (P2), `cmp_sysprog_vs_sysarch` (P3), `cmp_web_vs_mobile` (P4), `cmp_qa_vs_devops` (P7); and `cmp_ai_use_vs_decide` (P8) once P8's composition is decided | VC |
| Metadata only (no wording change): similarity group, stem style, scale ID, comprehension class, stage eligibility and foundation designation, lifecycle mapping, keying as pole A/B for facets | All 220 | — |

### 6.3 Needs item-specific expert review (39 items, code RX, excluding V6 items)

- 26 domain ratings: the cross-domain overlaps, target-fit questions and wording notes in section 3.6, among them the designated-pair risks for P7, P1 and P4;
- 9 construct ratings;
- 4 experience proxies.

The 6 facet and learning items with target-fit flags are counted under V6.

### 6.4 Should not be used in an R2.1 session (23 items, code NU)

No R2.1 slot:
- the 4 multi-selects;
- 14 scenarios on the construct, facet and learning channels;
- 2 four-domain interest scenarios;
- 3 pair comparisons that match no E3 pair (`cmp_logic_vs_data`, `cmp_capacity_vs_protection`, `cmp_app_layer`).

**Recommendation:** do not delete them. The owner decides whether to keep them as descriptive or pilot material outside the scored session, or to retire them. The 6 facet scenarios (forced choices between two poles) could be **reference material** if facet items are rewritten as bipolar S-BIP items. That would be human rewording, and nothing here generates it.

**Depends on decision 11 (5 items, code D):** `cmp_build_vs_design` (P9), `cmp_learning_vs_data` (P10), `cmp_device_vs_computer` (P11), `cmp_design_vs_product` (P13), `cmp_security_vs_testing` (P14).

**Not to be used as written in any student-facing session today:** all 220, because none has been reviewed (C11).

### 6.5 Exact missing coverage

Section 5.4 lists it. In short:

| Category | New items |
|---|---|
| Essential | 1 (the experience checklist) |
| Needed for the 320 bank | 90 domain + 8 construct + 1 learning + 1 checklist + 10–16 contrastive = 110–116 |
| Reserve | 17 |
| **Total** | **128–134** |

Up to +23 if the duplicate clusters are confirmed. Separately, up to 41 rewordings depend on decision 6.

### 6.6 Decisions required from the project owner

1. **Allocation and target:** approve decision 2 (213 / 48 / 36 / 6 / 17) and decision 14 ("320 at `expert_reviewed` entering the pilot"). Without these, the 128–134 figure is only provisional.
2. **Scales (decision 6):** S-BIP for facets and S-LEARN for learning, or keep the current self-description scales. Also the anchor labels for S-INT and S-SELF.
3. **Facet poles and career profiles (decision 10, RD-5):** the `output_visibility` orientation, and which supporting-domain lists are the source of truth.
4. **Contrast pairs (decisions 9, 11 and 16):** the P8 composition, P9–P14, whether "None of these" is allowed, and whether existing pair comparisons may be revised to fill slots.
5. **Scenario-framed ratings (decision 3):** if approved, each domain needs at least 1.
6. **Lifecycle (RD-6):** how `draft / reviewed / active / retired` maps to the C11 states, and the release gate for the prototype.
7. **"Not tried yet" (RD-7):** which rating items allow it, and its wording.
8. **The 23 items with no slot (new, RD-11):** keep as descriptive or pilot material outside the session, or retire.
9. **Item IDs and versions (new, RD-12):** keep the repository IDs and integer versions, or adopt R2.1-style IDs and semantic versions.
10. **Career relevance (new, RD-13):** confirm that `careerRelevance` is derived outside the item record, keeping the repository's rule that items hold no career mappings.
11. **Stage configuration (decisions 1 and 23):** this decides how many foundation items are designated and which ones.

### 6.7 Recommended next five engineering tasks

These are engineering tasks only. Content writing and review are separate work.

1. **Migrate the item contract and validator to R2.1 (after RD-6, RD-7 and RD-12).**
   - Add the C9 fields and make `similarityGroup` required.
   - Map lifecycle states and allow semantic versions if chosen.
   - Allow `single_select` and a `multi_select` checklist on the experience channel.
   - Allow `not_tried_yet` responses on rating items where permitted.
   - Derive `evidenceEligible`, `bandInput` and `careerRelevance` rather than storing them.
   - Existing tests that fix the bank (`questionBank.test.ts`) change only with approval.
2. **Back-fill metadata for the 220 items without rewording.**
   - Generate a reviewable mapping (ID → channel, primary target, keying, stem style, scale ID) from the existing data.
   - Pre-fill *proposed* similarity groups from section 3.5 for reviewers to confirm.
   - Nothing is marked foundation-designated until experts choose.
3. **Add an R2.1 bank coverage check (`bankCoverage.ts`)** covering:
   - per-target counts against 12 / 6 / 6 / 6 and the reserve;
   - distinct similarity groups against the operational minimum (4 / 3 / 2) and the pool rule (all distinct);
   - the C6 composition rules (scenario-framed, introductory, foundation-eligible ≥ 2, attestations per designated pair);
   - contrastive slot fill (2 per pair) and checklist presence.

   The gap in section 5 then becomes a computed, tested report instead of a manual count.
4. **Add a scale registry with response-class maps (after decision 6).** Define S-INT, S-SELF, S-BIP and S-LEARN in configuration, with label → class maps and keying rules; have the validator check that each item's `scaleId` matches its anchors; and include a check of the facet pole mapping (the `output_visibility` orientation).
5. **Support the review workflow in code.**
   - Model the C11 lifecycle as an ordered state machine.
   - Record C10 rubric scores from two reviewers, with the critical-criteria gate.
   - Record review history and reviewer notes.
   - Add a terminal review report listing each item with its flags.

   This is what lets items move past `draft` in a controlled way.

---

# Appendix A — Question-by-question inventory (220 items)

**Missing-metadata codes:**
- **C** (all items): `similarityGroup`, `stemStyle`, `scaleId`, `comprehensionClass`, `stageEligibility`, `foundationDesignated`, the C11 lifecycle state, a semantic version and review history.
- **A[...]**: contrast attestations for the pairs listed. P8\* applies only through the proposed 13-career expansion.
- **N**: `notTriedYetAllowed`, plus support in the response contract.
- **K**: facet keying expressed as R2.1 pole A/B.
- **F**: response-format mapping (`experience` → `single_select`).
- **T**: descriptive `secondaryTags` in place of option `measures`.
- **P**: contrast pair ID and side, a second wording and attestation.

**Forms:** S = short (34), F = full (72), E = extended (86); – = in no form.

**Decision codes:**

| Code | Meaning |
|---|---|
| R | Retain; standard content and expert review |
| RG | Retain; reviewers to place it in a shared similarity group with the named item(s) |
| RX | Retain pending expert review of the flagged issue |
| V6 | Revise format if decision 6 adopts S-BIP / S-LEARN |
| VC | Revise into a contrastive scenario |
| D | Depends on an owner or expert decision |
| NU | Do not use in the R2.1 session flow (no slot) |

Flags are the auditor's judgements [J] for reviewers. They are not findings that an item is invalid.

### A.1 Interest (domain) ratings — 90

| ID | Type | Target(s) | Evidence category (repo → R2.1) | R2.1 requirement / slot | Fits R2.1? | Missing metadata | Forms | Decision | Reason |
|---|---|---|---|---|---|---|---|---|---|
| `int_ui_frontend_1` | rating | ui_frontend (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P6, P8*], N | SFE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_ui_frontend_2` | rating | ui_frontend (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P6, P8*], N | FE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_visual_interaction_design_1` | rating | visual_interaction_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, N | SFE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_visual_interaction_design_2` | rating | visual_interaction_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, N | FE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_visual_interaction_design_5 (testing with people) |
| `int_mobile_apps_1` | rating | mobile_apps (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P8*], N | SFE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_mobile_apps_2` | rating | mobile_apps (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P8*], N | FE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_server_apis_1` | rating | server_apis (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P5, P8*], N | SFE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Close to int_server_apis_3 (business rules) |
| `int_server_apis_2` | rating | server_apis (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P5, P8*], N | FE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_data_pipelines_1` | rating | data_pipelines (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | SFE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_data_pipelines_3 (cleaning/combining) |
| `int_data_pipelines_2` | rating | data_pipelines (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | FE | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Moving/storing without loss overlaps int_low_level_systems_6 |
| `int_ml_modeling_1` | rating | ml_modeling (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | SFE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Close to int_ml_modeling_6 (learning from examples) |
| `int_ml_modeling_2` | rating | ml_modeling (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | FE | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Checking prediction accuracy overlaps int_ai_applications_4 (P1 contrast) |
| `int_ai_applications_1` | rating | ai_applications (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | SFE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_ai_applications_2` | rating | ai_applications (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | FE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_cloud_infrastructure_1` | rating | cloud_infrastructure (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P8*], N | SFE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_cloud_infrastructure_2` | rating | cloud_infrastructure (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P8*], N | FE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_cloud_infrastructure_6 (capacity) |
| `int_automation_reliability_1` | rating | automation_reliability (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P7, P8*], N | SFE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_automation_reliability_2` | rating | automation_reliability (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P7, P8*], N | FE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Cluster with _4 and _6 (monitoring and incidents) |
| `int_security_defense_1` | rating | security_defense (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | SFE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_security_defense_3 (finding weak spots) |
| `int_security_defense_2` | rating | security_defense (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | FE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_quality_testing_1` | rating | quality_testing (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P7, P8*], N | SFE | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Unusual-use probing overlaps int_security_defense_3 (P14 neighbour) |
| `int_quality_testing_2` | rating | quality_testing (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P7, P8*], N | FE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_quality_testing_6 (checking against what it should do) |
| `int_embedded_hardware_1` | rating | embedded_hardware (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | SFE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_embedded_hardware_3 (sensors) |
| `int_embedded_hardware_2` | rating | embedded_hardware (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | FE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_low_level_systems_1` | rating | low_level_systems (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3, P8*], N | SFE | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Reading demand (memory and time sharing): candidate "standard" comprehension class |
| `int_low_level_systems_2` | rating | low_level_systems (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3, P8*], N | FE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_low_level_systems_4 (performance) |
| `int_system_design_1` | rating | system_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3], N | SFE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_system_design_2` | rating | system_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3], N | FE | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Uses "trade-offs" (possible jargon, C10 criterion 3) |
| `int_product_strategy_1` | rating | product_strategy (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8], N | SFE | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Close to int_product_strategy_4 (prioritising what to build) |
| `int_product_strategy_2` | rating | product_strategy (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8], N | FE | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_ui_frontend_3` | rating | ui_frontend (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P6, P8*], N | E | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Screen-size adaptation overlaps int_mobile_apps_4 (P4 neighbour); attestation needed |
| `int_ui_frontend_4` | rating | ui_frontend (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P6, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_ui_frontend_5` | rating | ui_frontend (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P6, P8*], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Accessibility for non-mouse users may read as design (visual_interaction_design, P9 neighbour) |
| `int_ui_frontend_6` | rating | ui_frontend (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P6, P8*], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: "Menu does not open the way people expect" may read as design or testing |
| `int_visual_interaction_design_3` | rating | visual_interaction_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, N | E | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_visual_interaction_design_4` | rating | visual_interaction_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_visual_interaction_design_5` | rating | visual_interaction_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, N | – | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_visual_interaction_design_2 |
| `int_visual_interaction_design_6` | rating | visual_interaction_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: User-needs research overlaps int_product_strategy_3 (P13 neighbour) |
| `int_mobile_apps_3` | rating | mobile_apps (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P8*], N | E | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_mobile_apps_4` | rating | mobile_apps (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P8*], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Overlaps int_ui_frontend_3 (screen sizes; P4) |
| `int_mobile_apps_5` | rating | mobile_apps (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P8*], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Battery saving overlaps int_embedded_hardware_4 |
| `int_mobile_apps_6` | rating | mobile_apps (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P4, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_server_apis_3` | rating | server_apis (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P5, P8*], N | E | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Close to int_server_apis_1 |
| `int_server_apis_4` | rating | server_apis (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P5, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_server_apis_5` | rating | server_apis (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P5, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_server_apis_6` | rating | server_apis (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P5, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_data_pipelines_3` | rating | data_pipelines (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | E | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_data_pipelines_1 |
| `int_data_pipelines_4` | rating | data_pipelines (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_data_pipelines_5` | rating | data_pipelines (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_data_pipelines_6` | rating | data_pipelines (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_ml_modeling_3` | rating | ml_modeling (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | E | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_ml_modeling_4` | rating | ml_modeling (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_ml_modeling_5` | rating | ml_modeling (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_ml_modeling_6` | rating | ml_modeling (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | – | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Close to int_ml_modeling_1 |
| `int_ai_applications_3` | rating | ai_applications (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | E | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_ai_applications_4` | rating | ai_applications (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Checking AI answers overlaps int_ml_modeling_2 (P1 contrast) |
| `int_ai_applications_5` | rating | ai_applications (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_ai_applications_6` | rating | ai_applications (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P1, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_cloud_infrastructure_3` | rating | cloud_infrastructure (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P8*], N | E | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Surviving one computer failing overlaps int_system_design_4 |
| `int_cloud_infrastructure_4` | rating | cloud_infrastructure (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_cloud_infrastructure_5` | rating | cloud_infrastructure (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_cloud_infrastructure_6` | rating | cloud_infrastructure (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P8*], N | – | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_cloud_infrastructure_2 |
| `int_automation_reliability_3` | rating | automation_reliability (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P7, P8*], N | E | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Automatic checks on every change overlaps int_quality_testing_3 (P7 contrast); highest-priority attestation risk |
| `int_automation_reliability_4` | rating | automation_reliability (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P7, P8*], N | – | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Cluster with _2 and _6 |
| `int_automation_reliability_5` | rating | automation_reliability (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P7, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_automation_reliability_6` | rating | automation_reliability (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P2, P7, P8*], N | – | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Cluster with _2 and _4 |
| `int_security_defense_3` | rating | security_defense (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | E | **RX; RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Misuse imagining overlaps int_quality_testing_1 (P14) and is close to int_security_defense_1 |
| `int_security_defense_4` | rating | security_defense (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Teaching people leans on communication; check target fit |
| `int_security_defense_5` | rating | security_defense (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_security_defense_6` | rating | security_defense (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_quality_testing_3` | rating | quality_testing (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P7, P8*], N | E | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Re-checking after changes overlaps int_automation_reliability_3 (P7 contrast) |
| `int_quality_testing_4` | rating | quality_testing (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P7, P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_quality_testing_5` | rating | quality_testing (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P7, P8*], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Defining "working correctly" before building reads as requirements work (product_strategy, P8) |
| `int_quality_testing_6` | rating | quality_testing (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P7, P8*], N | – | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_quality_testing_2 |
| `int_embedded_hardware_3` | rating | embedded_hardware (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | E | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_embedded_hardware_1 |
| `int_embedded_hardware_4` | rating | embedded_hardware (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Battery saving overlaps int_mobile_apps_5 |
| `int_embedded_hardware_5` | rating | embedded_hardware (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_embedded_hardware_6` | rating | embedded_hardware (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8*], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_low_level_systems_3` | rating | low_level_systems (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3, P8*], N | E | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_low_level_systems_4` | rating | low_level_systems (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3, P8*], N | – | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Same idea as int_low_level_systems_2 |
| `int_low_level_systems_5` | rating | low_level_systems (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3, P8*], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Target fit unclear: "tool other programmers use" is not specific to low-level systems |
| `int_low_level_systems_6` | rating | low_level_systems (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3, P8*], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Storing files without loss overlaps int_data_pipelines_2 |
| `int_system_design_3` | rating | system_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3], N | E | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_system_design_4` | rating | system_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Keeping working when a part breaks overlaps int_cloud_infrastructure_3 |
| `int_system_design_5` | rating | system_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Explaining to a team leans on collaboration_communication and role_focus rather than system design |
| `int_system_design_6` | rating | system_design (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P3], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Setting rules for teams leans on coordination (role_focus B) |
| `int_product_strategy_3` | rating | product_strategy (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8], N | E | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Talking with users overlaps int_visual_interaction_design_6 (P13 neighbour) |
| `int_product_strategy_4` | rating | product_strategy (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8], N | – | **RG** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Close to int_product_strategy_1 |
| `int_product_strategy_5` | rating | product_strategy (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8], N | – | **R** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot") |
| `int_product_strategy_6` | rating | product_strategy (high) | interest → Band input | C4 domain rating (12/domain) | Yes | C, A[P8], N | – | **RX** | Positive hypothetical-enjoyment stem; one primary domain; fits S-INT except anchor 5 label ("Very much" vs "A lot"). Flag: Helping groups agree leans on collaboration_communication |

### A.2 Thinking (construct) ratings — 40

| ID | Type | Target(s) | Evidence category (repo → R2.1) | R2.1 requirement / slot | Fits R2.1? | Missing metadata | Forms | Decision | Reason |
|---|---|---|---|---|---|---|---|---|---|
| `thk_analytical_thinking_1` | rating | analytical_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | SFE | **RX** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Finding causes overlaps thk_technical_curiosity_2 |
| `thk_analytical_thinking_2` | rating | analytical_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | FE | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_creative_thinking_1` | rating | creative_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | SFE | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_creative_thinking_2` | rating | creative_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | FE | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_logical_thinking_1` | rating | logical_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | SFE | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_logical_thinking_2` | rating | logical_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | FE | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_systematic_thinking_1` | rating | systematic_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | SFE | **RX** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Planning steps overlaps work_rhythm A facet items (wrk_work_rhythm_low, _low_2) |
| `thk_systematic_thinking_2` | rating | systematic_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | FE | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_attention_to_detail_1` | rating | attention_to_detail (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | SFE | **RG** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Same idea as thk_attention_to_detail_4 (noticing inconsistencies) |
| `thk_attention_to_detail_2` | rating | attention_to_detail (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | FE | **RG** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Same idea as thk_attention_to_detail_5 (re-checking work) |
| `thk_user_empathy_1` | rating | user_empathy (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | SFE | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_user_empathy_2` | rating | user_empathy (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | FE | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_technical_curiosity_1` | rating | technical_curiosity (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | SFE | **RG** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Same idea as thk_technical_curiosity_3 |
| `thk_technical_curiosity_2` | rating | technical_curiosity (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | FE | **RX** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Finding out why something broke overlaps thk_analytical_thinking_1 |
| `thk_collaboration_communication_1` | rating | collaboration_communication (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | SFE | **RG** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Same idea as thk_collaboration_communication_4 (explaining) |
| `thk_collaboration_communication_2` | rating | collaboration_communication (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | FE | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_analytical_thinking_3` | rating | analytical_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_analytical_thinking_4` | rating | analytical_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **RX** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Evaluating evidence overlaps thk_logical_thinking_4 |
| `thk_analytical_thinking_5` | rating | analytical_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **RX** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Breaking problems into parts overlaps the systematic_thinking definition |
| `thk_creative_thinking_3` | rating | creative_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_creative_thinking_4` | rating | creative_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_creative_thinking_5` | rating | creative_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **RX** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Personal style/expression rather than idea generation; check target fit |
| `thk_logical_thinking_3` | rating | logical_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_logical_thinking_4` | rating | logical_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **RX** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Spotting unsupported conclusions overlaps thk_analytical_thinking_4 |
| `thk_logical_thinking_5` | rating | logical_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **RX** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Preference for clear checkable rules overlaps problem_shape A (facet); check target fit |
| `thk_systematic_thinking_3` | rating | systematic_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **RX** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Tidiness of belongings may not indicate systematic thinking; check target fit |
| `thk_systematic_thinking_4` | rating | systematic_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_systematic_thinking_5` | rating | systematic_thinking (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_attention_to_detail_3` | rating | attention_to_detail (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_attention_to_detail_4` | rating | attention_to_detail (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **RG** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Same idea as thk_attention_to_detail_1 |
| `thk_attention_to_detail_5` | rating | attention_to_detail (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **RG** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Same idea as thk_attention_to_detail_2 |
| `thk_user_empathy_3` | rating | user_empathy (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_user_empathy_4` | rating | user_empathy (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_user_empathy_5` | rating | user_empathy (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_technical_curiosity_3` | rating | technical_curiosity (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **RG** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Same idea as thk_technical_curiosity_1 |
| `thk_technical_curiosity_4` | rating | technical_curiosity (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_technical_curiosity_5` | rating | technical_curiosity (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_collaboration_communication_3` | rating | collaboration_communication (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |
| `thk_collaboration_communication_4` | rating | collaboration_communication (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **RG** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me"). Flag: Same idea as thk_collaboration_communication_1 |
| `thk_collaboration_communication_5` | rating | collaboration_communication (high) | thinking_preference → Descriptive scored | C4 construct rating (6/construct) | Yes | C | – | **R** | Self-description, positive keying; fits S-SELF except anchor 2 label ("Not much like me" vs "A little like me") |

### A.3 Work-preference (facet) ratings — 36

| ID | Type | Target(s) | Evidence category (repo → R2.1) | R2.1 requirement / slot | Fits R2.1? | Missing metadata | Forms | Decision | Reason |
|---|---|---|---|---|---|---|---|---|---|
| `wrk_output_visibility_high` | rating | output_visibility (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | SFE | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Pole labels reversed vs R2.1 (repo high = R2.1 pole A) |
| `wrk_output_visibility_low` | rating | output_visibility (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | FE | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Pole labels reversed vs R2.1 (repo high = R2.1 pole A) |
| `wrk_work_rhythm_high` | rating | work_rhythm (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | FE | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_work_rhythm_high_3 |
| `wrk_work_rhythm_low` | rating | work_rhythm (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | SFE | **V6; RG; RX** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_work_rhythm_low_2; overlaps thk_systematic_thinking_1 |
| `wrk_problem_shape_high` | rating | problem_shape (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | SFE | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_problem_shape_low` | rating | problem_shape (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | FE | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_problem_shape_low_2 |
| `wrk_scope_high` | rating | scope (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | FE | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_scope_low` | rating | scope (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | SFE | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_role_focus_high` | rating | role_focus (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | SFE | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_role_focus_low` | rating | role_focus (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | FE | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_role_focus_low_3 |
| `wrk_feedback_horizon_high` | rating | feedback_horizon (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | FE | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_feedback_horizon_high_3 |
| `wrk_feedback_horizon_low` | rating | feedback_horizon (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | SFE | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_feedback_horizon_low_2 |
| `wrk_output_visibility_high_2` | rating | output_visibility (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Pole labels reversed vs R2.1 (repo high = R2.1 pole A) |
| `wrk_output_visibility_high_3` | rating | output_visibility (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Pole labels reversed vs R2.1 (repo high = R2.1 pole A) |
| `wrk_output_visibility_low_2` | rating | output_visibility (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Pole labels reversed vs R2.1 (repo high = R2.1 pole A) |
| `wrk_output_visibility_low_3` | rating | output_visibility (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Pole labels reversed vs R2.1 (repo high = R2.1 pole A) |
| `wrk_work_rhythm_high_2` | rating | work_rhythm (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_work_rhythm_high_3` | rating | work_rhythm (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_work_rhythm_high |
| `wrk_work_rhythm_low_2` | rating | work_rhythm (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RG; RX** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_work_rhythm_low; overlaps thk_systematic_thinking_1 |
| `wrk_work_rhythm_low_3` | rating | work_rhythm (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RX** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Uninterrupted focus may read as scope (depth) rather than planned rhythm; check target fit |
| `wrk_problem_shape_high_2` | rating | problem_shape (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_problem_shape_high_3` | rating | problem_shape (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_problem_shape_low_2` | rating | problem_shape (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_problem_shape_low |
| `wrk_problem_shape_low_3` | rating | problem_shape (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RX** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Improve-vs-invent overlaps creative_thinking; check target fit |
| `wrk_scope_high_2` | rating | scope (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Mirror of wrk_scope_low_2; C12 suggests one group for the same idea |
| `wrk_scope_high_3` | rating | scope (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_scope_low_2` | rating | scope (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Mirror of wrk_scope_high_2 |
| `wrk_scope_low_3` | rating | scope (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_role_focus_high_2` | rating | role_focus (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_role_focus_high_3` | rating | role_focus (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RX** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Talking with people overlaps collaboration_communication |
| `wrk_role_focus_low_2` | rating | role_focus (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_role_focus_low_3` | rating | role_focus (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_role_focus_low |
| `wrk_feedback_horizon_high_2` | rating | feedback_horizon (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |
| `wrk_feedback_horizon_high_3` | rating | feedback_horizon (high) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_feedback_horizon_high |
| `wrk_feedback_horizon_low_2` | rating | feedback_horizon (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6; RG** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole). Flag: Same idea as wrk_feedback_horizon_low |
| `wrk_feedback_horizon_low_3` | rating | feedback_horizon (low) | work_preference → Descriptive scored | C4 facet rating (6/facet, S-BIP) | Partly | C, K | – | **V6** | Unipolar self-description of one pole; R2.1 specifies bipolar S-BIP items. Counterbalance satisfied (3 per pole) |

### A.4 Learning-willingness ratings — 5

| ID | Type | Target(s) | Evidence category (repo → R2.1) | R2.1 requirement / slot | Fits R2.1? | Missing metadata | Forms | Decision | Reason |
|---|---|---|---|---|---|---|---|---|---|
| `lrn_rating_1` | rating | learning_willingness (high) | learning_willingness_report → Report-only | C4 learning rating (6, S-LEARN) | Partly | C | SFE | **V6; RG** | Uses self-description scale; R2.1 specifies S-LEARN willingness labels (schema accepts them). Flag: Close to lrn_rating_5 (persistence) |
| `lrn_rating_2` | rating | learning_willingness (high) | learning_willingness_report → Report-only | C4 learning rating (6, S-LEARN) | Partly | C | FE | **V6; RX** | Uses self-description scale; R2.1 specifies S-LEARN willingness labels (schema accepts them). Flag: Belief about mistakes rather than willingness to learn; check target fit |
| `lrn_rating_3` | rating | learning_willingness (high) | learning_willingness_report → Report-only | C4 learning rating (6, S-LEARN) | Partly | C | – | **V6** | Uses self-description scale; R2.1 specifies S-LEARN willingness labels (schema accepts them) |
| `lrn_rating_4` | rating | learning_willingness (high) | learning_willingness_report → Report-only | C4 learning rating (6, S-LEARN) | Partly | C | – | **V6; RG** | Uses self-description scale; R2.1 specifies S-LEARN willingness labels (schema accepts them). Flag: Close to lrn_rating_2 (mistakes) |
| `lrn_rating_5` | rating | learning_willingness (high) | learning_willingness_report → Report-only | C4 learning rating (6, S-LEARN) | Partly | C | – | **V6; RG** | Uses self-description scale; R2.1 specifies S-LEARN willingness labels (schema accepts them). Flag: Close to lrn_rating_1 |

### A.5 Experience items — 15

| ID | Type | Target(s) | Evidence category (repo → R2.1) | R2.1 requirement / slot | Fits R2.1? | Missing metadata | Forms | Decision | Reason |
|---|---|---|---|---|---|---|---|---|---|
| `exp_ui_frontend` | experience | ui_frontend (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | SFE | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |
| `exp_visual_interaction_design` | experience | visual_interaction_design (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | FE | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |
| `exp_data_pipelines` | experience | data_pipelines (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | FE | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |
| `exp_embedded_hardware` | experience | embedded_hardware (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | FE | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |
| `exp_product_strategy` | experience | product_strategy (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | SFE | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |
| `exp_mobile_apps` | experience | mobile_apps (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | – | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |
| `exp_server_apis` | experience | server_apis (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | – | **RX** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select. Flag: Proxy activity (online form) is loosely related to server logic |
| `exp_ml_modeling` | experience | ml_modeling (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | – | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |
| `exp_ai_applications` | experience | ai_applications (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | – | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |
| `exp_cloud_infrastructure` | experience | cloud_infrastructure (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | – | **RX** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select. Flag: Proxy activity (using online storage) is consumer use, not infrastructure work |
| `exp_automation_reliability` | experience | automation_reliability (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | – | **RX** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select. Flag: Proxy activity (scheduled reminder) is loosely related |
| `exp_security_defense` | experience | security_defense (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | – | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |
| `exp_quality_testing` | experience | quality_testing (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | – | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |
| `exp_low_level_systems` | experience | low_level_systems (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | – | **RX** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select. Flag: Proxy activity (task manager) is loosely related |
| `exp_system_design` | experience | system_design (subject) | experience → Descriptive | C4 experience single-select (15; pilot only, not in session) | Partly | C, F, N(option exists) | – | **R** | One per domain with not_tried_yet, as R2.1 requires; repo type "experience" must map to single_select |

### A.6 Choice and scenario items — 34

| ID | Type | Target(s) | Evidence category (repo → R2.1) | R2.1 requirement / slot | Fits R2.1? | Missing metadata | Forms | Decision | Reason |
|---|---|---|---|---|---|---|---|---|---|
| `cmp_ai_vs_ml` | single_select | ai_applications, ml_modeling | interest → Descriptive | C6 contrastive scenario P1 (designated) | Partly | C, T, P | SFE | **VC** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `cmp_cloud_vs_devops` | single_select | cloud_infrastructure, automation_reliability | interest → Descriptive | C6 contrastive scenario P2 (designated) | Partly | C, T, P | FE | **VC** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `cmp_web_vs_mobile` | single_select | ui_frontend, mobile_apps | interest → Descriptive | C6 contrastive scenario P4 (designated) | Partly | C, T, P | FE | **VC** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `pick_activities` | multi_select | visual_interaction_design, data_pipelines, security_defense, quality_testing, embedded_hardware, product_strategy | interest → Descriptive | None (no R2.1 slot) | No | C, T | F | **NU** | R2.1 uses multi-select only for 2 experience checklists |
| `scn_timetable_problem` | scenario | analytical_thinking, user_empathy, systematic_thinking, creative_thinking | thinking_preference → Descriptive | None (no R2.1 slot) | No | C, T | SFE | **NU** | R2.1 allocates no scenario/choice items to the construct channel |
| `scn_project_role` | scenario | scope | work_preference → Descriptive | None (no R2.1 slot) | No | C, T | F | **NU** | R2.1 allocates no scenario/choice items to the facet channel |
| `scn_learning_stuck` | scenario | learning_willingness | learning_willingness_report → Descriptive | None (no R2.1 slot) | No | C, T | FE | **NU** | R2.1 allocates no scenario/choice items to the learning channel |
| `cmp_sysprog_vs_sysarch` | single_select | low_level_systems, system_design | interest → Descriptive | C6 contrastive scenario P3 (designated) | Partly | C, T, P | E | **VC** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `cmp_qa_vs_devops` | single_select | quality_testing, automation_reliability | interest → Descriptive | C6 contrastive scenario P7 (designated) | Partly | C, T, P | – | **VC** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `cmp_build_vs_design` | single_select | ui_frontend, visual_interaction_design | interest → Descriptive | No C6 slot; P9 is proposed (decision 11): only via reserve conversion (CL-37) | Partly | C, T, P | – | **D** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `cmp_design_vs_product` | single_select | visual_interaction_design, product_strategy | interest → Descriptive | No C6 slot; P13 is proposed (decision 11): only via reserve conversion (CL-37) | Partly | C, T, P | – | **D** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `cmp_security_vs_testing` | single_select | security_defense, quality_testing | interest → Descriptive | No C6 slot; P14 is proposed (decision 11): only via reserve conversion (CL-37) | Partly | C, T, P | – | **D** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `cmp_logic_vs_data` | single_select | server_apis, data_pipelines | interest → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | Pair not in E3 (designated or proposed) |
| `cmp_device_vs_computer` | single_select | embedded_hardware, low_level_systems | interest → Descriptive | No C6 slot; P11 is proposed (decision 11): only via reserve conversion (CL-37) | Partly | C, T, P | – | **D** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `cmp_learning_vs_data` | single_select | ml_modeling, data_pipelines | interest → Descriptive | No C6 slot; P10 is proposed (decision 11): only via reserve conversion (CL-37) | Partly | C, T, P | – | **D** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `cmp_capacity_vs_protection` | single_select | cloud_infrastructure, security_defense | interest → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | Pair not in E3 (designated or proposed) |
| `cmp_app_layer` | single_select | ui_frontend, server_apis | interest → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | Pair not in E3 (designated or proposed) |
| `cmp_ai_use_vs_decide` | single_select | ai_applications, product_strategy | interest → Descriptive | C6 contrastive scenario P8 candidate (AI Engineer instance; P8 set is EXPERT-REVIEW) | Partly | C, T, P | – | **D; VC** | Forced choice between the pair's two domains, but single-select without a scenario, one wording only, has a "None of these" option, no attestation |
| `scn_slow_app` | scenario | analytical_thinking, systematic_thinking, user_empathy, creative_thinking | thinking_preference → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the construct channel |
| `scn_group_disagree` | scenario | collaboration_communication, logical_thinking, user_empathy, creative_thinking | thinking_preference → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the construct channel |
| `scn_new_gadget` | scenario | technical_curiosity, attention_to_detail, systematic_thinking, collaboration_communication | thinking_preference → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the construct channel |
| `scn_poster_check` | scenario | attention_to_detail, creative_thinking, analytical_thinking | thinking_preference → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the construct channel |
| `scn_launch_day` | scenario | work_rhythm | work_preference → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the facet channel |
| `scn_visible_or_hidden` | scenario | output_visibility | work_preference → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the facet channel |
| `scn_open_or_clear` | scenario | problem_shape | work_preference → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the facet channel |
| `scn_team_role` | scenario | role_focus | work_preference → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the facet channel |
| `scn_long_or_quick` | scenario | feedback_horizon | work_preference → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the facet channel |
| `scn_club_app_first` | scenario | visual_interaction_design, product_strategy, server_apis, cloud_infrastructure | interest → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | Multi-domain scenario (4 domains); R2.1 contrastive scenarios are pair-based |
| `scn_robot_team` | scenario | embedded_hardware, low_level_systems, quality_testing, system_design | interest → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | Multi-domain scenario (4 domains); R2.1 contrastive scenarios are pair-based |
| `scn_learning_new_tool` | scenario | learning_willingness | learning_willingness_report → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the learning channel |
| `scn_learning_feedback` | scenario | learning_willingness | learning_willingness_report → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 allocates no scenario/choice items to the learning channel |
| `pick_behind_scenes` | multi_select | server_apis, cloud_infrastructure, automation_reliability, low_level_systems, system_design | interest → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 uses multi-select only for 2 experience checklists |
| `pick_ai_and_data` | multi_select | ai_applications, ml_modeling, data_pipelines, mobile_apps | interest → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 uses multi-select only for 2 experience checklists |
| `pick_thinking_ways` | multi_select | analytical_thinking, creative_thinking, logical_thinking, systematic_thinking, attention_to_detail, user_empathy, technical_curiosity, collaboration_communication | thinking_preference → Descriptive | None (no R2.1 slot) | No | C, T | – | **NU** | R2.1 uses multi-select only for 2 experience checklists |

---

# Appendix B — Checks that the repository was not changed

**Before the audit:**
- recorded SHA-256 hashes of all 123 tracked and untracked repository files (excluding `node_modules`);
- recorded `git status --porcelain --untracked-files=all` (57 entries), HEAD `11c503088cf6d99c8624c3b189e847bf4f7e9803` and branch `v2/development`.

**Immediately before this file was saved:**
- all 123 hashes matched;
- `git status` was identical;
- HEAD and branch were unchanged;
- nothing was staged and there was no stash.

**How the audit ran:** every probe and generator ran from a scratch folder outside the repository. They imported the repository's content builders and validator read-only; validator probes changed only in-memory copies of the bank.

**The only change:** this report, added as one new untracked file, `docs/v2/V2_QUESTION_BANK_RECONCILIATION.md`. Nothing was staged or committed.
