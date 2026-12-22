# DevTrack V2: question bank quality audit (T2, read-only)

**For:** Anna (decisions), future expert reviewers, and the developer who will make any approved corrections
**Date:** 2026-12-19
**Baseline:** branch `v2/development`, checkpoint `b87669a` (unchanged)
**Scope:** all 220 authored V2 questions (`src/v2/content/sampleQuestionBank.ts` + `bankExpansion.ts`)
**Reproduce:** `node src/v2/cli/questionQualityAudit.ts` (text) or `... --json` (full result)

> **What this audit is and is not.** It is a careful read of every question by the development auditor, supported by automated text screens. It is **not** expert review, cognitive testing or psychometric analysis. No question's status changes because of it: all 220 remain `draft`. "No change needed" means only that this read found no problem. It does not mean the question is valid. No research evidence is cited or claimed.

---

## 1. Summary

| Measure | Result |
|---|---|
| Questions inspected | **220 of 220** (220 unique IDs; the script fails if any ID is missing or duplicated) |
| Questions with at least one **confirmed defect** | **13** |
| Questions with a **potential concern** | **70** (inflated by three bank-wide group findings, see 3.7 and 3.9) |
| Questions needing **expert judgement** | **29** |
| Questions in a **near-duplicate group** | **45** (22 groups) |
| Questions flagged for any reason | **130** |
| Questions with **no finding** (no change needed) | **90** |
| Audit integrity | Every automated screen candidate has a recorded verdict; the script exits with code 1 if any does not |

A question can carry several findings, so category totals overlap.

**Overall assessment (section 8):**
- **Wording is generally plain and readable.** It is free of programming jargon, and the interest items mostly describe concrete, single activities.
- **The serious problems are structural, not word-level:**
  - every interest, thinking and learning rating is keyed to one pole, so agreement bias cannot be checked;
  - near-duplicates are concentrated in the work-style and thinking items;
  - 19 descriptive items are declared as career evidence;
  - the experience items are weak proxies for the domains they describe.

---

## 2. Method

**1. Read every question.**
- Each of the 220 records was read in full: scenario context, stem, every option label, target, pole, scale and evidence type.
- A listing of all 220 is produced by the script's `--json` output (`inspectedIds`).

**2. Automated screens** (`src/v2/analysis/questionQualityAudit.ts`).
- The screens only **nominate** candidates:

| Screen | Rule (an audit heuristic, not a standard) | Candidates |
|---|---|---|
| Long stem | more than 20 words | 21 |
| "and"/"or" in a rating stem | possible double-barrel | 54 |
| Comparison in a rating stem | "rather than", "more than", "rather" | 10 |
| Jargon list | 27 terms a beginner may not know | 23 hits |
| School context | school, teacher, homework, classmates, class | 8 questions |
| Option-length imbalance | longest / shortest option ≥ 2 | 2 |
| Word overlap | content-word overlap ≥ 0.25 between two ratings | 29 pairs |

- These limits are audit heuristics for choosing what to read, **not** readability standards or psychometric values.

**3. Recorded verdicts.**
- Every candidate has a written verdict in the script. Most are not problems: of the 54 "and"/"or" stems, 44 join examples ("buttons, menus and pages"), not two activities.
- **The script cannot pass silently.** It reports `UNREVIEWED` and exits with code 1 for any candidate without a verdict, any finding that names an unknown ID, or any finding that a screen verdict claims but that does not exist.
- This was checked: adding one unreviewed test question in memory produced 3 integrity gaps.

**4. Near-duplicates by meaning, not words.**
- 64 question pairs were judged as one of:
  - **near-duplicate:** the same activity or attitude;
  - **overlap:** a shared sub-activity;
  - **mirror:** opposite poles of the same content;
  - **distinct:** the words overlap but the meaning does not.
- **Overlapping words were not treated as duplicates.** 19 of the 29 high word-overlap pairs were judged distinct.
- **Words alone also miss duplicates.** Several true near-duplicates share few words: for example, `int_mobile_apps_1` / `_3`, about phone camera and gestures vs. location.

**5. Levels**

| Level | Meaning |
|---|---|
| **Confirmed defect** | The wording objectively has the problem described: two separable activities, an ability claim, a confounded option, an unexplained term |
| **Potential concern** | A likely problem on which reasonable reviewers could disagree |
| **Expert judgement** | Needs domain or measurement expertise to decide (construct fit, domain boundaries, answer mappings) |

---

## 3. Findings by category

The exact IDs for every row are in the script (`REVIEW_FINDINGS`), and its text report lists every flagged question with its category codes.

### 3.1 C1 — Double-barrelled (7 defects, 5 concerns)

| Question | Level | Why it needs attention |
|---|---|---|
| `int_product_strategy_1` | defect | Deciding a priority **and** explaining it; a student may enjoy one, not the other |
| `int_automation_reliability_2` | defect | Quiet monitoring **and** urgent repair; different activities and rhythms |
| `int_visual_interaction_design_1` | defect | Visual layout **and** navigation order (same domain, so evidence impact is small) |
| `int_ml_modeling_2` | defect | Measuring accuracy **and** improving the model |
| `int_security_defense_5` | defect | Auditing access **and** fixing gaps (minor) |
| `int_data_pipelines_1` | defect | Collecting **and** cleaning (minor) |
| `thk_collaboration_communication_3` | defect | Speaking in a group **and** listening to others |
| `thk_collaboration_communication_4` | concern | "Writing **or** presenting": unclear for someone who likes only one |
| `int_embedded_hardware_3` | concern | Reading sensor values and using them: probably one activity |
| `wrk_problem_shape_low` | concern | Two conditions on the same pole |
| `cmp_learning_vs_data` | concern | Option 2 bundles three aims against one |
| `cmp_qa_vs_devops` | concern | Option 2 bundles "updates and monitoring" |

### 3.2 C2 — Ambiguous wording (5 concerns)

| Question | Why |
|---|---|
| `int_ml_modeling_3` | "Learns fairly" has several readings |
| `int_automation_reliability_5` | "A new workspace" may be read as a physical desk |
| `int_low_level_systems_5` | "A tool other programmers use" fits almost any developer tool |
| `scn_club_app_first` | "Start with" invites a logical order ("design first"), not an interest |
| `thk_attention_to_detail_4` | No preference verb; abstract wording (see C4) |

### 3.3 C3 — Jargon (1 defect, 2 concerns)

- `int_system_design_2`: **defect.** "Trade-offs" is unexplained.
- `exp_low_level_systems`: concern. "Task manager" is specific to Windows.
- `int_visual_interaction_design_5`: concern. "Paper mock-ups" is design vocabulary.
- The other 17 jargon-list hits were judged acceptable in context. For example, "sensor" comes with "such as a thermometer", and "phone models" uses the everyday sense of "model".

### 3.4 C4 — Reading difficulty (3 concerns)

- **Unfamiliar or abstract wording:**
  - `int_security_defense_3`: "trickster" is uncommon.
  - `thk_logical_thinking_4`: "jumps to a conclusion that was never shown" is abstract and idiomatic.
  - `thk_attention_to_detail_4`: "inconsistencies" is a long, abstract word.
- **Long stems:** 21 stems exceed 20 words, the longest being 23 (`int_server_apis_1`, `int_server_apis_5`).
  - Each interest stem spends 5 words on the fixed opening "How much would you enjoy".
  - Read one by one, none was judged hard to follow beyond the C1, C2 and C4 findings already listed.
  - Whether students find them easy is a question for cognitive interviews, not this audit.

### 3.5 C5 — Leading or socially desirable wording (1 defect, 12 concerns)

| Question(s) | Level | Why |
|---|---|---|
| `thk_attention_to_detail_1` | **defect** | Rates an **ability relative to others** ("mistakes ... that other people miss"), not a preference; invites self-flattery |
| `lrn_rating_1` – `lrn_rating_5` (5) | concern | All describe a clearly desirable attitude, all keyed high; no low-keyed item to check agreement |
| `scn_learning_stuck`, `scn_learning_new_tool`, `scn_learning_feedback` | concern | Two good-sounding options and one that reads as giving up, under "There is no right answer" |
| `wrk_feedback_horizon_high_3` | concern | "I would be patient" names a virtue |
| `thk_user_empathy_5`, `thk_collaboration_communication_5` | concern | Inclusive, socially valued statements |
| `wrk_scope_high_3` | concern | "Help with whatever part ... needs me most" sounds helpful regardless of preference |

### 3.6 C6 — Repetition and near-duplicates (22 groups, 45 questions)

See section 4.

**The question opening is repeated, but this is not counted as a defect.**
- All 90 interest ratings open "How much would you enjoy ...".
- This consistency is deliberate and helps comparison.
- Monotony over a session is a question for cognitive interviews.

### 3.7 C7 — Answer options and scale fit (2 defects, 37 concerns)

| Question(s) | Level | Why |
|---|---|---|
| `scn_team_role` | **defect** | The low-pole option ("Film and edit the video yourself") ties hands-on making to one skill; a student who dislikes video editing is pushed to the other pole |
| `wrk_output_visibility_low_3` | **defect** | "A **tricky** hidden problem" vs. something that "looks **impressive**": difficulty and visibility both vary, so the answer cannot be attributed to visibility |
| 8 comparison ratings (`wrk_scope_high`, `wrk_scope_high_2`, `wrk_scope_low_2`, `wrk_output_visibility_low_2`, `wrk_problem_shape_low_3`, `wrk_role_focus_low`, `wrk_role_focus_low_3`, `thk_user_empathy_4`) | concern | A "rather than" statement rated on a one-sided "like me" scale; a middle answer is ambiguous (likes both? neither?) |
| All 14 `cmp_*` items | concern | Two options plus "None of these", but no "Both equally"; "Neither" would read better with two options (RD-9) |
| All 15 `exp_*` items | concern | A yes/no stem ("Have you ever ...?") answered with frequency options ending "Do it regularly" |

**Scales found** (verified by the script):

| Scale | Used by | Count |
|---|---|---|
| Not at all / A little / Somewhat / Quite a lot / Very much | interest ratings | 90 |
| Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | thinking, work-style, learning ratings | 81 |
| Not tried yet / Tried once / Tried a few times / Do it regularly | experience | 15 |

- **Ordered and balanced.** All three scales are ordered, and the two rating scales are balanced around a middle point.
- **No bipolar scale.** Work-style ratings use the one-sided "like me" scale, not the bipolar S-BIP scale in R2.1 (decision #6). This is why the comparison items above are ambiguous.

### 3.8 C8 — Work-style pole balance

See section 5.

### 3.9 C9 — Fit to declared domain, construct or channel (2 defects, 19 concerns, 27 expert)

**Confirmed defects**
- `exp_cloud_infrastructure` (sharing files online) and `exp_ai_applications` (using an AI chat tool) ask about everyday **consumer use** that nearly every student will have done.
- Neither indicates experience of the domain activity: running infrastructure, or building with AI.

**Concern: the channel is declared wrongly for 19 items** (14 `cmp_*`, 3 `pick_*` interest items, `scn_club_app_first`, `scn_robot_team`).
- Each declares evidence type `interest`, which is a career-evidence channel, yet its rubric says "Not career-fit evidence".
- The record format cannot express "descriptive interest". The adaptive engine does not use these items.
- This needs decisions RD-9 and RD-11.

**Expert judgement (27 questions)**

| Area | Questions | Question for experts |
|---|---|---|
| Domain boundaries | `int_quality_testing_3` / `int_automation_reliability_3` | Manual vs. automatic regression checks; does this blur the QA / DevOps contrast? |
| | `int_visual_interaction_design_6` / `int_product_strategy_3` | Does user research belong to UI/UX, Product, or both? |
| | `int_ai_applications_4`, `int_quality_testing_5`, `int_system_design_5`, `int_security_defense_4`, `int_low_level_systems_5` | Each is close to a neighbouring domain (testing, requirements, communication, teaching, generic tools) |
| Interest vs. curiosity | `int_low_level_systems_1`, `_3` | Phrased as *learning about* a computer, which overlaps the technical-curiosity construct |
| Thinking constructs | `thk_analytical_thinking_4` / `_5`, `thk_logical_thinking_5`, `thk_systematic_thinking_2` / `_3`, `thk_creative_thinking_5` | Each could belong to another construct or facet; constructs need agreed definitions |
| Option mapping | `scn_slow_app` | Is "go through each step" systematic or analytical? |
| | `scn_learning_stuck`, `scn_learning_feedback` | Is "take a break / try again another day" high learning willingness, or avoidance? |
| Experience proxies | `exp_security_defense`, `exp_automation_reliability`, `exp_server_apis`, `exp_product_strategy`, `exp_system_design`, `exp_low_level_systems`, `exp_data_pipelines` | Acceptable as information-only beginner proxies? They must never be read as domain experience |
| Facet definitions | `wrk_work_rhythm_low_3`, `wrk_problem_shape_low_3` | See section 5 |

### 3.10 C10 — Suitability for college students (5 concerns)

- **School settings.** `scn_timetable_problem`, `scn_poster_check`, `scn_robot_team`, `scn_open_or_clear` and `scn_slow_app` are set at school: "a school event", "your school", "a teacher offers", "homework-sharing app", "classmates".
- **Possible mismatch.** College students may find these settings juvenile. A college, club or internship setting would fit the intended audience better.
- **Acceptable uses.** Three other uses of "class" and "teacher" fit college too: "in a class", "a friend or teacher".

---

## 4. Near-duplicate groups

**What a near-duplicate means here.** Both questions ask about the same activity or attitude, so a student's two answers add little independent information. The adaptive engine already prevents some pairs from appearing in the same session through `PROPOSED_SIMILARITY_CLUSTERS` in `src/v2/adaptive/items.ts`. **This audit does not change that list.**

| Group | Questions | Same meaning |
|---|---|---|
| G01 | `int_ai_applications_1`, `_3` | AI-powered app feature (\_3 is an instance of \_1) **[new]** |
| G02 | `int_automation_reliability_2`, `_4` | Monitoring a running service |
| G03 | `int_cloud_infrastructure_2`, `_6` | Capacity planning |
| G04 | `int_data_pipelines_1`, `_3` | Combining messy data into a clean form |
| G05 | `int_embedded_hardware_1`, `_3` | Device responding to sensor readings |
| G06 | `int_ml_modeling_1`, `_6` | Training a model from examples |
| G07 | `int_mobile_apps_1`, `_3` | Using phone hardware features **[new]** |
| G08 | `int_product_strategy_1`, `_4` | Deciding what to build first |
| G09 | `int_quality_testing_2`, `_6` | Checking an app against what it should do |
| G10 | `int_security_defense_1`, `_3` | Finding how an attacker could misuse an app |
| G11 | `int_server_apis_1`, `_3` | Business rules behind an action |
| G12 | `thk_attention_to_detail_1`, `_4` | Noticing small errors |
| G13 | `thk_attention_to_detail_2`, `_5` | Re-checking one's own work |
| G14 | `thk_collaboration_communication_1`, `_4` | Explaining so others can follow |
| G15 | `thk_technical_curiosity_1`, `_3` | Interest in how technology works |
| G16 | `wrk_feedback_horizon_high`, `_high_2`, `_high_3` | Accepting long waits for results (`_high_2` is **new** to the group) |
| G17 | `wrk_feedback_horizon_low`, `_low_2` | Wanting results straight away |
| G18 | `wrk_problem_shape_low`, `_low_2` | Knowing the goal before starting |
| G19 | `wrk_role_focus_low`, `_low_3` | Making things over organising |
| G20 | `wrk_scope_low`, `_low_3` | Going deep into one area **[new]** |
| G21 | `wrk_work_rhythm_high`, `_high_3` | Responding to urgent problems |
| G22 | `wrk_work_rhythm_low`, `_low_2` | Following a plan |

**Comparison with the 24 clusters already proposed in `items.ts`**

- **19 confirmed as near-duplicates.** Of the three-question automation cluster, only `_2` / `_4` are near-duplicates; `_6`, a post-incident investigation, overlaps but is distinct.
- **5 judged differently:**
  - `int_visual_interaction_design_2` / `_5`: overlap. Observing a finished app vs. paper prototypes.
  - `int_low_level_systems_2` / `_4`: overlap. Two steps of performance work.
  - `lrn_rating_1` / `_5` and `lrn_rating_2` / `_4`: overlap.
  - `wrk_scope_high_2` / `wrk_scope_low_2`: a **mirror pair** (exact opposites), not a duplicate. Keeping them apart stops the session from using them as an agreement-bias check. Reviewers should decide.
- **4 new near-duplicate relations** that are not in the clusters: G01, G07, G16 (adds `_high_2`) and G20.

**Related questions that reviewers should see together.** 21 further pairs were judged **overlap** rather than duplicate: related questions that reviewers should keep in mind when assigning similarity groups. They include five cross-domain or cross-channel overlaps:
- `int_quality_testing_3` / `int_automation_reliability_3`;
- `int_visual_interaction_design_6` / `int_product_strategy_3`;
- `int_low_level_systems_6` / `int_cloud_infrastructure_3`;
- `int_visual_interaction_design_4` / `thk_user_empathy_1`;
- `thk_systematic_thinking_1` / `wrk_work_rhythm_low_2`.

**Effect on the 320 target.**
- 22 groups hold 45 questions, so the bank has about 23 fewer distinct items than its count suggests. This matches the roadmap's range of 134 to 157 missing items.
- The adjustment depends on whether reviewers confirm these groups.

---

## 5. Work-style balance analysis

**Count balance (verified):**
- Every facet has **3 high-keyed and 3 low-keyed ratings**, plus one two-option scenario with one option per pole.
- Overall, the bank is balanced by count: 18 high-keyed and 18 low-keyed ratings.

| Facet | Ratings high / low | Scenario options high / low |
|---|---|---|
| feedback_horizon | 3 / 3 | 1 / 1 |
| output_visibility | 3 / 3 | 1 / 1 |
| problem_shape | 3 / 3 | 1 / 1 |
| role_focus | 3 / 3 | 1 / 1 |
| scope | 3 / 3 | 1 / 1 |
| work_rhythm | 3 / 3 | 1 / 1 |

**But balance in content is weaker than balance in count:**

1. **Duplicates within a pole.**
   - 5 of the 6 facets have a near-duplicate pair or trio inside one pole (G16–G22).
   - So several "3 items per pole" sets contain only 2 distinct ideas.
   - `feedback_horizon` high has 3 near-identical items.
2. **Tolerance, not preference.**
   - `wrk_output_visibility_low` and `wrk_feedback_horizon_high` say "I would be happy ... even if".
   - A student who prefers the opposite pole can still agree, which weakens the contrast.
3. **Off-definition items.** Two low-pole items may measure something other than their facet:
   - `wrk_work_rhythm_low_3` measures uninterrupted focus and self-rated performance ("I work best"), not planned vs. reactive days.
   - `wrk_problem_shape_low_3` measures improving vs. inventing (novelty), not clear vs. open problems.
4. **Confounds.**
   - `wrk_output_visibility_low_3` mixes difficulty with visibility.
   - `scn_team_role` ties the low pole to video editing.
5. **Comparisons on a one-sided scale.**
   - Seven work-style ratings state a "rather than" comparison.
   - On a "like me" scale, their middle answers cannot be interpreted.
   - A bipolar scale (decision #6) would address this.
6. **What a session serves.**
   - The bank is balanced, but the earlier output audit (`docs/archive/V2_OUTPUT_AUDIT.md`, L-1) found that work-style items actually served in sessions were all keyed high.
   - As a result, an all-agree student leans to the high pole of every facet.
   - That is an engine selection matter (decisions #5 and #6), not a bank defect, and this audit does not change it.

**Other channels for comparison.** No interest, thinking or learning **rating** is keyed low:
- domains: 6 / 0 each;
- constructs: 5 / 0 each;
- learning: 5 / 0.

Within those channels, general agreement cannot be separated from genuine interest. Whether to add low-keyed or bipolar items is a scale and design decision (#6) for Anna and a measurement expert. This audit makes no claim about what research recommends.

---

## 6. Questions needing expert judgement (29)

**Domain boundaries and fit:**
- `int_quality_testing_3`, `int_automation_reliability_3`
- `int_visual_interaction_design_6`, `int_product_strategy_3`
- `int_ai_applications_4`, `int_quality_testing_5`, `int_system_design_5`, `int_security_defense_4`
- `int_low_level_systems_1`, `int_low_level_systems_3`, `int_low_level_systems_5`

**Thinking-construct fit:**
- `thk_analytical_thinking_4`, `thk_analytical_thinking_5`
- `thk_logical_thinking_5`
- `thk_systematic_thinking_2`, `thk_systematic_thinking_3`
- `thk_creative_thinking_5`

**Work-style facet definitions:**
- `wrk_work_rhythm_low_3`, `wrk_problem_shape_low_3`

**Scenario option mapping:**
- `scn_slow_app`, `scn_learning_stuck`, `scn_learning_feedback`

**Experience proxies:**
- `exp_security_defense`, `exp_automation_reliability`, `exp_server_apis`, `exp_product_strategy`, `exp_system_design`, `exp_low_level_systems`, `exp_data_pipelines`

**Bank-wide decisions experts and Anna should also see:**
- whether the 22 near-duplicate groups (and the 21 overlap pairs) should become reviewed similarity groups;
- the one-pole keying of interest, thinking and learning ratings;
- the descriptive role of the 19 `cmp`, `pick` and `scn` interest items.

---

## 7. Questions with no finding (90)

These questions were read in full and no problem was found. They are draft content: they still need expert review, cognitive testing and pilot evidence like every other question.

- **Interest (50):**
  - `int_ui_frontend_1`, `_2`, `_3`, `_4`, `_5`, `_6`
  - `int_visual_interaction_design_2`, `_3`, `_4`
  - `int_mobile_apps_2`, `_4`, `_5`, `_6`
  - `int_server_apis_2`, `_4`, `_5`, `_6`
  - `int_data_pipelines_2`, `_4`, `_5`, `_6`
  - `int_ml_modeling_4`, `_5`
  - `int_ai_applications_2`, `_5`, `_6`
  - `int_cloud_infrastructure_1`, `_3`, `_4`, `_5`
  - `int_automation_reliability_1`, `_6`
  - `int_security_defense_2`, `_6`
  - `int_quality_testing_1`, `_4`
  - `int_embedded_hardware_2`, `_4`, `_5`, `_6`
  - `int_low_level_systems_2`, `_4`, `_6`
  - `int_system_design_1`, `_3`, `_4`, `_6`
  - `int_product_strategy_2`, `_5`, `_6`
- **Thinking (21):**
  - `thk_analytical_thinking_1`, `_2`, `_3`
  - `thk_creative_thinking_1`, `_2`, `_3`, `_4`
  - `thk_logical_thinking_1`, `_2`, `_3`
  - `thk_systematic_thinking_1`, `_4`, `_5`
  - `thk_attention_to_detail_3`
  - `thk_user_empathy_1`, `_2`, `_3`
  - `thk_technical_curiosity_2`, `_4`, `_5`
  - `thk_collaboration_communication_2`
- **Work style (12):**
  - `wrk_output_visibility_high`, `_high_2`, `_high_3`
  - `wrk_work_rhythm_high_2`
  - `wrk_problem_shape_high`, `_high_2`, `_high_3`
  - `wrk_role_focus_high`, `_high_2`, `_high_3`, `_low_2`
  - `wrk_feedback_horizon_low_3`
- **Scenario / multi-select (7):**
  - `scn_project_role`, `scn_group_disagree`, `scn_new_gadget`, `scn_launch_day`, `scn_visible_or_hidden`, `scn_long_or_quick`
  - `pick_thinking_ways`

Not every activity a domain covers has been checked against expert domain definitions; that is part of expert review.

---

## 8. Overall quality assessment

**Strengths**
- **Language.** Plain, concrete and mostly jargon-free. The interest items describe recognisable activities, often with an everyday example ("such as a thermometer", "a club's own documents").
- **One construct per item.** No item measures a mixture of targets. Every rating has exactly one target and pole.
- **Separation of evidence.** Interest, thinking, work-style, learning and experience questions are kept apart, and their scales match their channel.
- **Fairness hygiene.** There is no ability testing, apart from `thk_attention_to_detail_1`, and no "correct" interest answers.

**Weaknesses, in order of importance**
1. **Interest, thinking and learning ratings are keyed to one pole only,** so agreement bias cannot be checked within those channels. (Design decision #6.)
2. **Near-duplicates are clustered in the work-style and thinking items,** and are sometimes mirror pairs. The bank has fewer distinct ideas than its count suggests.
3. **Work-style content has problems despite balanced counts:** tolerance wording, two items that measure something other than their facet, confounds, and comparison statements on a one-sided scale.
4. **19 descriptive items are declared as career evidence,** and the 14 comparisons have no "both" option.
5. **Experience items are weak proxies.** Two measure consumer use.
6. **13 wording defects,** each easy to fix once editing is approved.
7. **School settings** in five scenarios.

**Verdict**
- **What the bank is.** A reasonable draft for its stated purpose: provisional sample content for a technical prototype.
- **What it is not.** Ready for expert review as it stands. Correcting the confirmed defects and settling the structural decisions first would save reviewer time.
- **What was not tested.** No statement here concerns validity or reliability. Those need the expert review, cognitive interviews and pilot described in `docs/v2/V2_FINAL_COMPLETION_ROADMAP.md`.

---

## 9. Recommended correction priorities

**No correction is made by this audit.** Each step below needs Anna's approval before any question is edited. Steps that touch selection settings also need approval under the standing rule.

| Priority | Action | Questions | Needs |
|---|---|---|---|
| **P1** | Decide the scale question (#6): bipolar or balanced items for work style; whether to add low-keyed thinking and learning items. Every later rewording depends on it | Up to 81 non-interest ratings | Anna (+ measurement expert) |
| **P2** | Decide the role of the 19 descriptive `cmp`, `pick` and `scn` items, and whether comparisons get a "Both equally" option | 19 | Anna (RD-9, RD-11) |
| **P3** | Fix the 13 confirmed defects (split the double-barrels, remove the ability claim and the confounds, explain "trade-offs", replace the 2 consumer-use experience items) | 13 | Anna's approval to edit; new versions keep their history |
| **P4** | Send the 22 near-duplicate groups, the 21 overlaps and the 5 cluster disagreements to reviewers; only reviewed groups should replace `PROPOSED_SIMILARITY_CLUSTERS` | 45 + overlaps | Reviewers, then Anna (selection setting) |
| **P5** | Revise work-style content: tolerance wording, the 2 off-definition items, the comparison wording (may be solved by P1) | ~12 | After P1 |
| **P6** | Learning items: reduce social desirability; review the "take a break" mappings | 8 | After P1; expert for the mappings |
| **P7** | Concerns: school settings, ambiguous terms, the experience stem grammar, jargon | ~25 | Anna's approval; cognitive interviews can confirm |
| **P8** | The 29 expert-judgement questions go into the T3 review packets | 29 | Experts |

---

## 10. Files and reproducibility

**Files added** (new, untracked; nothing existing was changed):
- `src/v2/analysis/questionQualityAudit.ts`
  - the screens;
  - the recorded verdicts (`REVIEW_FINDINGS`, `PAIR_JUDGEMENTS`, `CONJUNCTION_VERDICTS`, `JARGON_VERDICTS`, `OTHER_SCREEN_VERDICTS`);
  - the integrity checks;
  - the renderer.
- `src/v2/cli/questionQualityAudit.ts`: a read-only command-line runner. Exit code 1 if there are integrity gaps.
- `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`: this report.

**What the audit does not touch.**
- **Only reads.** It loads the bank through its own builder and validator and writes nothing.
- **No changes to existing code or tests.** The question bank, validators, scoring, the adaptive engine and the tests are all unchanged, and no test was added or edited.

**Verified on 2026-12-19:**
- `tsc --noEmit` passes;
- 1,090 / 1,090 tests pass;
- `git diff` is empty for tracked files;
- HEAD is `b87669a`.

**If the bank changes,** re-run the script. Any new or reworded question that a screen nominates will show as `UNREVIEWED` until someone records a verdict.
