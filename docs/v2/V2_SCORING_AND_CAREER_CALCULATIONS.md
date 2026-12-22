# DevTrack V2: Scoring and Career Calculations (experimental)

**Status: EXPERIMENTAL and PROVISIONAL (2026-12-19).** This document describes code that exists and is tested, not a validated method.
- Every question, mapping and rule below is a draft awaiting expert review.
- Nothing has been tried with students.
- No reliability or validity evidence exists.
- The calculation mode is **off by default**. The approved report stays descriptive, with no numbers.

**Versions:**
- Calculation rules: `v2-calculation-experimental-0.1` (`src/v2/contract/calculationTypes.ts`).
- Report rules: `v2-report-provisional-0.2`.
- Bank analysis: `v2-bank-analysis-0.1`.

**Code:**
- `src/v2/calculation/careerCalculations.ts`
- `src/v2/analysis/bankCoverage.ts`
- `src/v2/reporting/report.ts`
- `src/v2/reporting/renderText.ts`

**Tests:**
- `tests/v2/calculations.test.ts`
- `tests/v2/questionBank.test.ts`
- `tests/v2/experimentalReport.test.ts`
- `tests/v2/integration.test.ts`
- `tests/v2/terminalRunner.test.ts`

---

## 1. What this is, and what it is not

| It is | It is not |
|---|---|
| A transparent summary of a student's own rating answers on a 0 to 100 scale, with the arithmetic shown for every number | A probability of success, a percentage of suitability, a measure of ability or a score with known reliability |
| An ordering of the 16 directions by one value (main interest), with exact ties kept | A recommendation, a ranking validated against outcomes, or a decision about what a student can do |
| An opt-in mode (`--experimental-scores`) for engineering review and manual testing on sample content | Something to show real students before the decisions in §11 are made |

## 2. Relationship to earlier decisions (conflict documented, not overridden)

Earlier decisions restrict numeric results:
- **Research doc §19 item 8:** "Do not show any score, ranking or percentage to students until Stage C–D evidence exists; if an engineering scoring prototype is built earlier, it must run only on synthetic data and be labelled experimental."
- **Research doc §20.3:** "No scores, rankings or results are shown" in a pilot.
- **Blueprint U-05:** whether and how P/S tiers and L/M/H targets become numbers is unresolved ("any numbers would be invented now").

The 2026-12-19 mission asked for actual calculations. Following its instruction for this case, the conflict is handled as follows:

1. **The approved mode is unchanged.** The descriptive report (rules ER-1 to ER-6) remains the default. It now also lists all 15 areas and all 16 directions, still without numbers.
2. **There is a separate experimental mode.** It is enabled only by `--experimental-scores` (or `experimentalCalculations: true` in the terminal runner). It is labelled as experimental in the introduction, at the top of the report and in the limitations, and its rules version is printed.
3. **Tiers never become weights.** P and S decide which component an input belongs to. Every input in a component counts equally. This does not resolve U-05; it avoids inventing numbers for it.
4. **Usage restriction.** The mode must only be used with sample content and test users. That keeps it within §19 item 8's allowance for an experimental prototype on synthetic data. Showing it to real students needs decisions CD-1 and CD-8 (§11).

None of the earlier decisions has been changed or re-dated. This mode was **not** previously approved.

## 3. Classification of everything in this document

| Category | Items |
|---|---|
| **Empirically supported findings** | None about DevTrack. No DevTrack data exists. General methodological points are cited in the research doc (for example, conventional forced-choice scoring gives ipsative data: S07–S09, the basis of U-07). None of them validates any rule here. |
| **Provisional measurement decisions** (need psychometrician review) | Linear rescaling of rating points to 0–100; equal weighting of statements and of mapped areas; "lowest of the main areas" for directions with two main areas; the 50 midpoint as the "leading" line; ordering by main interest only; leaving M facet targets out of work-style match; showing thinking and work values beside main interest without combining them. |
| **Engineering implementation choices** | Exact fractions for every mean, so ties are decided exactly. Display to one decimal. Coverage statuses. Placement categories. The extended 86-question form. Screening limits in the bank analysis (word similarity 0.5, 30 words). Frozen outputs. TypeErrors for mismatched inputs. |
| **Unresolved expert decisions** | CD-1 to CD-8 (§11), plus the earlier U-01, U-03, U-04, U-05, U-09 and U-12, and research doc §20.3. |

## 4. Question bank coverage

Generated from the actual data by `node src/v2/cli/coverage.ts` and checked by `tests/v2/questionBank.test.ts`.

**Bank `v2-sample-bank-0.1`: 220 questions, all `draft`, every rubric starting "PROVISIONAL sample item: requires human content, language and fairness review".**
- The original 72 keep their IDs.
- 148 were added in `src/v2/content/bankExpansion.ts`.
- All are original wording written for this project. None is copied from an instrument.

| By type | Count | By channel | Count |
|---|---|---|---|
| rating | 171 | domain (interest) | 109 |
| single_select | 14 | construct (thinking) | 46 |
| multi_select | 4 | facet (work) | 42 |
| scenario | 16 | learning (report only) | 8 |
| experience | 15 | experience (descriptive) | 15 |

**Coverage by target:**
- Each of the 15 interest domains: 6 rating statements, 2 to 4 descriptive choice or scenario questions, and 1 experience question.
- Each of the 8 career-fit thinking preferences: 5 rating statements.
- Each of the 6 work facets: 3 statements for each pole.
- Learning willingness: 5 rating statements and 3 scenarios.

**Checks the analysis computes:**
- **Mapping issues: 0.** A mapping issue is any target with no rating statement, a facet with statements for only one pole, a domain no career uses, or a career part with no statement.
- **Career pairs: 120.**
  - 0 identical mappings;
  - 0 with the same main interest areas;
  - 0 that differ only in interest areas.
- **Duplicate candidates: 0.** Same question type, compared on identical normalised wording or on content-word Jaccard similarity ≥ 0.5. The highest similarity in the bank is 0.40.
- **Content flags: 0.** Flags cover technical terms from a fixed list, academic-record words, negated rating stems, two or more negatives, and more than 30 words.

These are screening aids. They do not replace the human review of tone, double-barrelled wording and cultural fit.

| Form | Questions | Interest statements per domain | Thinking per construct | Work per facet (high + low) | Learning ratings | Experience |
|---|---|---|---|---|---|---|
| `short` (unchanged) | 34 | 1 | 1 | 1 for one pole only, alternating | 1 | 2 |
| `full` (unchanged: exactly the original 72) | 72 | 2 | 2 | 1 + 1 | 2 | 5 |
| `extended` (new) | 86 | 3 | 2 | 1 + 1 | 2 | 5 |

The extended form exists so that main interest moves in finer steps:
- about 8.3 points with three statements;
- 12.5 points with two;
- 25 points with one.

Three indicators per target is also the usual minimum for a one-factor model to be identifiable. That is a general modelling property, not DevTrack evidence. **None of these lengths is a recommended length** (U-04).

## 5. Career mappings

The provisional mappings are transcribed from blueprint §5.3 into `src/v2/content/careerConfig.ts`. They are hypotheses, not findings (U-01, DR-07).

**Facets:**
- F1: output visibility (behind the scenes → visible results);
- F2: work rhythm (planned → reactive);
- F3: problem shape (well-defined → open-ended);
- F4: scope (deep → broad);
- F5: role focus (hands-on building → coordinating);
- F6: feedback horizon (immediate → long-term).

**Facet targets:**
- L: typically toward the first description;
- H: typically toward the second;
- M: in the middle (left out of work-style match).

**Construct abbreviations:**
- AN: analytical;
- CR: creative;
- LO: logical;
- SY: systematic;
- AD: attention to detail;
- UE: user empathy;
- TC: technical curiosity;
- CC: collaboration and communication.

| Career | Main interest (P) | Related interest (S) | Main thinking (P) | Related thinking (S) | F1 F2 F3 F4 F5 F6 |
|---|---|---|---|---|---|
| Frontend Engineer | ui_frontend | visual_interaction_design, server_apis | UE, AD | CR, LO | H M M M L L |
| Backend Engineer | server_apis | data_pipelines, system_design | LO, SY | AD, AN | L M M M L M |
| Full Stack Engineer | ui_frontend, server_apis | data_pipelines | LO, UE | TC, SY | M M M H L L |
| AI Engineer | ai_applications | server_apis, ml_modeling, product_strategy | CR, TC | LO, UE | M M H M L L |
| ML Engineer | ml_modeling | data_pipelines, ai_applications | AN, LO | TC, AD | L L H L L H |
| Data Engineer | data_pipelines | server_apis, cloud_infrastructure | SY, AD | AN, LO | L M L L L M |
| Cloud Engineer | cloud_infrastructure | automation_reliability, security_defense | SY, TC | AD, LO | L M L H L M |
| Cybersecurity | security_defense | low_level_systems, cloud_infrastructure | AN, AD | TC, LO | L H H M L M |
| QA / Testing | quality_testing | ui_frontend, automation_reliability | AD, SY | UE, AN | M L L H L L |
| Embedded / IoT | embedded_hardware | low_level_systems | TC, LO | AD, SY | M M M M L L |
| Systems Programmer | low_level_systems | embedded_hardware, system_design | LO, AD | TC, AN | L L M L L H |
| Systems Architect | system_design | cloud_infrastructure, server_apis, security_defense | SY, AN | CC, LO | L L M H H H |
| Product Management | product_strategy | visual_interaction_design | UE, CC | AN, CR | H M H H H M |
| UI/UX Design | visual_interaction_design | product_strategy, ui_frontend | UE, CR | CC, AN | H L H M M L |
| DevOps / Platform Engineering | automation_reliability | cloud_infrastructure, quality_testing | SY, AD | CC, TC | L H L H L M |
| Mobile Engineering | mobile_apps | ui_frontend, server_apis | UE, AD | CR, TC | H M M M L L |

Each domain is the main interest area of exactly one direction, except that `ui_frontend` and `server_apis` are also Full Stack's two main areas. Ordering by main interest therefore mirrors the domain results.

**How the required pairs differ, beyond their names** (each difference is tested in `tests/v2/calculations.test.ts`, "career differentiation"):
- **AI vs ML:**
  - main areas: ai_applications vs ml_modeling;
  - main thinking: CR+TC vs AN+LO;
  - work: ML leans planned, deep and long-term.
- **Cloud vs DevOps:**
  - main areas: cloud_infrastructure vs automation_reliability;
  - main thinking: SY+TC vs SY+AD;
  - rhythm: planned (L) vs reactive (H).
- **Systems Programmer vs Systems Architect:**
  - main areas: low_level_systems vs system_design;
  - scope: deep (L) vs broad (H);
  - role: building (L) vs coordinating (H).
- **Frontend vs Mobile:**
  - main areas: ui_frontend vs mobile_apps;
  - related thinking: CR+LO vs CR+TC.
  - Their main thinking and work profiles are identical. With equal interest, only related thinking can separate them, and the report says when nothing does.
- **QA vs DevOps:**
  - main areas: quality_testing vs automation_reliability;
  - rhythm: planned (L) vs reactive (H);
  - output visibility: M vs L.
- **Full Stack vs Frontend and Backend:**
  - Full Stack needs both main areas (§6.4, "lowest" rule);
  - scope: broad (H).
- **Product Management vs design and engineering:**
  - main area: product_strategy;
  - main thinking: UE+CC;
  - role: coordinating (H).
  - No programming question is involved.

## 6. Calculation steps (exactly as implemented)

All arithmetic uses exact fractions. A value is converted to a decimal only for display, rounded to one decimal place, and whole numbers are shown without a decimal.

### 6.1 Statement value

For a rating answer on a scale with `P` points, the student chooses `p` (1 to `P`).

```
rescaled = (p - 1) / (P - 1) x 100
```

On the five-point scales used in the bank this gives 0, 25, 50, 75 or 100. Only rating questions are used.

### 6.2 Direction (pole)

```
oriented = rescaled          if the statement measures the high pole
oriented = 100 - rescaled    if it measures the low pole
```

The original answer is kept unchanged. In the bank, only work-facet statements use the low pole. A facet's low pole is not reverse keying (research doc §9.4, D-1).

### 6.3 Area result (15 domains, 8 thinking preferences, 6 facets)

```
area result = mean of the oriented values of the answered statements
```

- Each statement counts once.
- Skipped and unanswered statements are left out. They are never counted as 0.
- With no answered statement the result is `null`, shown as "no result".
- A facet result runs from 0 (fully toward its first description) to 100 (fully toward its second).
- Learning willingness is never an area result here.

The coverage status shown with every area is one of:
- `not_in_form`: no statement in this form;
- `no_answers`: statements were asked but none answered;
- `single_statement`;
- `several_statements`.

Each area also records:
- the number of statements in the form;
- the numbers answered, skipped and unanswered;
- each statement's question ID, version, chosen point, anchor label, rescaled value and oriented value;
- the formula string.

### 6.4 Career components (all 16 directions)

| Component | Rule | Inputs |
|---|---|---|
| Main interest | **lowest** of the main-area results that have answers | P domains |
| Related interest | mean of the results that have answers | S domains |
| Main thinking | mean of the results that have answers | P constructs |
| Related thinking | mean of the results that have answers | S constructs |
| Work-style match | mean of the facet results turned toward the direction's typical side: `result` for H, `100 - result` for L; **M targets are left out and listed** | facets with H or L targets |

**Why "lowest" for main interest.** For the 15 directions with one main area, "lowest" is simply that area's result.

For Full Stack, blueprint §5.4 says the direction is "not an average of FE and BE" but "balanced interest in both". A mean would give someone who loves frontend (100) and dislikes backend (0) a Full Stack value of 50, level with someone who mildly likes both. The lowest of the two is high only when both sides are liked.

When one main area has no answers, the other is used alone. The direction is marked `partial`, and the formula names the area left out.

**Why main interest is not a mean over main and related areas.** That alternative was rejected because of this counterexample:
- A student who rates only `ai_applications` at 100 and everything else at 0 would get **AI 25** (mean of 100, 0, 0, 0).
- The same student would get **ML 33.3** (mean of 0, 0, 100).
- So ML would be placed above AI, the opposite of the only interest shown.

**Why thinking and work are not combined into one index.** No tested way exists to combine interest, thinking and work, and no weights may be invented (U-05). They are therefore shown beside main interest for every direction and every compared pair, not added to it.

### 6.5 Status, ordering, ties and placement

- **Status:**
  - `calculated`: every main area has answers;
  - `partial`: some do;
  - `insufficient_evidence`: none do.
- **Ordering** is by main interest only, compared as exact fractions.
  - Equal values form one tie group.
  - Groups keep configuration order inside them.
  - A direction's position is 1 plus the number of directions strictly higher, so tied directions share a position.
- **Placement:**
  - `leading`: main interest strictly above 50, the scale midpoint;
  - `related_to_leading`: in a related group or comparison pair with a leading direction, but not leading itself;
  - `other`: has a value but is neither of the above;
  - `insufficient_evidence`: no main-interest value.
  - If nothing is above 50, nothing is called leading and the report says this is common.
- **Pairs:** every pair inside the related groups, plus the comparison pairs, shows all five components side by side, with the main-interest relation (`first_higher`, `second_higher`, `tied` or `not_comparable`). A tie is reported as "The main-interest comparison cannot separate them."
- **Evidence points:** for each direction, every input above 50 is "supporting", every input below 50 is "weaker", and every input with no answers is "missing". An input of exactly 50 is neither.

## 7. Missing evidence

| Situation | Area result | Career effect | Shown as |
|---|---|---|---|
| Statement skipped | Left out of the mean | None beyond the area | "1 of 2 statements answered; 1 skipped" |
| Statement unanswered (student stopped) | Left out of the mean | As above | "... 1 not answered" |
| All statements of an area skipped or unanswered | `null` | A main area with `null` gives `partial` or `insufficient_evidence`; a related area is left out of the mean and listed | "no result"; formula says "not counted as 0" |
| Area not in the form | `null`, `not_in_form` | As above | "Not asked in this form: no result." |
| Experience `not_tried_yet` | Not used | None | "Not tried yet. That is completely normal, and it is never counted against you." |

## 8. Evidence that never enters a calculation

Tested in `tests/v2/calculations.test.ts` ("separate evidence never changes the calculations") and in `tests/v2/experimentalReport.test.ts`:
- **Learning willingness:** report only. Changing every learning answer from lowest to highest leaves the whole result object identical.
- **Experience:** descriptive only. "Not tried yet", "Do it regularly" and skipped give identical results.
- **Single-select, multi-select and scenario answers:** descriptive only (U-07). Skipping all of them leaves the result identical.

## 9. Worked examples (synthetic answers, computed by the code)

All examples use five-point scales. Unless stated, every other rating statement is answered 2 (rescaled 25) in Example A, or 3 (rescaled 50) in the others, and non-rating questions are skipped or answered without effect (§8).

### Example A: full form, a student drawn to building interfaces

Answers:
- ui_frontend: 5 and 4;
- visual_interaction_design: 4 and 4;
- server_apis: 2 and 3;
- user_empathy: 5 and 4;
- output_visibility: high-pole statement 4, low-pole statement 2;
- everything else: 2.

**Area results:**
- Building web pages and apps: (100 + 75) / 2 = **87.5**
- Designing how products look and flow: (75 + 75) / 2 = **75**
- Behind-the-scenes app logic: (25 + 50) / 2 = **37.5**
- Visibility of your work: (75 + (100 - 25)) / 2 = **75**
- Every other work facet, answered 2 on both poles: (25 + (100 - 25)) / 2 = **50**

**Frontend Engineer:**
- Main interest: Building web pages and apps 87.5 = **87.5**.
- Related interest: (75 + 37.5) / 2 = **56.3**.
- Main thinking: (Attention to detail 25 + User empathy 87.5) / 2 = **56.3**.
- Related thinking: (Creative 25 + Logical 25) / 2 = **25**.
- Work-style match: (Visibility 75 + Building or coordinating (100 - 50) 50 + When you see results (100 - 50) 50) / 3 = **58.3**. Rhythm, problem shape and breadth are left out (M).

**Full Stack Engineer:**
- Main interest: lowest of 87.5 and 37.5 = **37.5**, not 62.5.
- It is tied with Backend Engineer (37.5) at position 3 of 16.

**Comparison:**
- Leading: Frontend Engineer 87.5; UI/UX Design 75.
- Closely related to a leading direction: Backend 37.5, Full Stack 37.5, Product Management 25, Mobile 25.
- Other: ten directions tied at 25.
- Insufficient evidence: none.

### Example B: Full Stack is not an average

ui_frontend answered 5 and 5; server_apis answered 1 and 1.
- Frontend 100.
- Backend 0.
- **Full Stack: lowest of 100 and 0 = 0**, where a mean would give 50.
- With ui_frontend and server_apis both answered 4 and 4, Frontend, Backend and Full Stack are tied at 75, in configuration order.

### Example C: skipping is not zero

server_apis: one statement skipped, the other answered 5.
- Area: "1 statement: 100 = 100". Counting the skip as 0 would wrongly give 50.

With both server_apis statements skipped:
- The area has no result.
- Backend Engineer has `insufficient_evidence`.
- Full Stack is `partial`, with the formula "Building web pages and apps 100 = 100. Left out because unanswered (not counted as 0): Behind-the-scenes app logic."

### Example D: QA / Testing vs DevOps / Platform with equal interest

quality_testing and automation_reliability both answered 5. Work rhythm is pushed to "reactive" (high-pole statement 5, low-pole statement 1). All other facets are at 50.
- **DevOps** (L, H, L, H, L on F1–F5): (50 + 100 + 50 + 50 + 50) / 5 = **60**.
- **QA** (L, L, H, L, L on F2–F6): (0 + 50 + 50 + 50 + 50) / 5 = **40**.
- Pushing rhythm to "planned" reverses this: QA 60, DevOps 40.

### Example E: no leading direction

Every rating answered 3:
- Every area is 50.
- All 16 directions are tied at 50 in one group, at position 1.
- Nothing is above 50, so nothing is leading. The report says this is common for beginners.

### Example F: thirds in the extended form

ui_frontend answered 5, 4 and 4: (100 + 75 + 75) / 3 = 250/3, exactly 5/6. It is displayed as **83.3**, and ties are still decided on the exact 5/6.

## 10. How the report shows the calculations

In experimental mode the report adds the following:
- **A (summary):** an extra notice, "values from 0 to 100 ... not chances of success, percentages of suitability or measures of ability, and ... not tested for reliability".
- **B (all 15 domains), E (thinking) and F (work):** each section ends with "Calculated values (experimental), in a fixed order". Each line gives the value, the formula and the coverage. Areas without answers show "no result".
- **C (all 16 directions):** in both modes, the section "ALL 16 CAREER DIRECTIONS" gives every direction's category, coverage, fits, differences, missing information and the directions it is easily confused with. In experimental mode each entry also has its placement, its position (with ties named) and five component lines with formulas.
- **D (comparison):** the section "CAREER COMPARISON (EXPERIMENTAL CALCULATION)" lists leading directions, closely related directions, other directions (ties marked), insufficient evidence, and side-by-side component values for each related pair.
- **G and H:** unchanged and separate; "not tried yet" is described as normal.
- **I (limitations):**
  - provisional content and mapping;
  - no expert review, pilot, reliability or validity evidence;
  - no guarantee of suitability;
  - four calculation-specific limitations;
  - "HOW THE NUMBERS WERE CALCULATED": the 10 method rules, numbered.

The text never uses "%". It never calls a value a probability, a chance of success or a best match. Values with no answers are never shown as numbers.

## 11. Unresolved decisions (need named reviewers)

| ID | Decision | Who |
|---|---|---|
| CD-1 | Whether any numeric result may ever be shown to real students, and in what pilot stage (conflicts with research doc §19 item 8 and §20.3) | Project owner; psychometrician |
| CD-2 | Whether linear 0–100 rescaling of ordinal rating points is acceptable for description, or results should stay categorical | Psychometrician |
| CD-3 | Equal weighting of statements and mapped areas; whether tiers should ever become weights (U-05) | Psychometrician; expert panel |
| CD-4 | The "lowest of the main areas" rule for directions with two main areas | Psychometrician; career-guidance expert |
| CD-5 | 50 as the "leading" line, and whether any margin should be needed before two values are treated as different | Psychometrician (needs pilot precision data) |
| CD-6 | Whether, and how, interest, thinking and work should ever be combined into one value | Psychometrician (needs pilot data) |
| CD-7 | Whether a `partial` direction (one of two main areas answered) may be called leading | Psychometrician; project owner |
| CD-8 | Wording of every calculated line for beginners (U-09), including how ties and "no result" read | Content and language reviewers; cognitive interviews |

## 12. Limitations and validation requirements

**Limitations:**
- All 220 questions are unreviewed drafts. The mapping is an unreviewed hypothesis.
- No DevTrack data exists, so nothing is known about reliability, dimensionality, item quality, fairness or how stable the ordering is.
- Rating points are ordinal; treating their steps as equal is an assumption.
- With one statement per area (short form), values can only be 0, 25, 50, 75 or 100, so ties are common.
- Small differences mean nothing: no margin has been established.
- Ties are decided exactly, but values that differ slightly can display the same at one decimal. Only exactly equal values are marked "(equal)" or "(tied)".
- The descriptive categories (ER-3: a majority of answers toward or away) and the experimental placement (main interest above 50) summarise the same answers differently and can label a direction differently. For example, answers of 5 and 2 give 62.5 ("leading") and "mixed signals".
- A `partial` Full Stack result uses its one answered main area (CD-7).

**Validation required before the numbers mean more than "a summary of your answers":** the research doc stages A to E, in particular:
- expert review of items and mappings (U-01, U-08);
- cognitive interviews (Stage B);
- a consented pilot (§20.3), with reliability by target and form length, internal-structure analysis, a check that differences between related directions are larger than measurement error, and fairness analyses;
- decisions CD-1 to CD-8.

## 13. Reproducing

```
node src/v2/cli/coverage.ts                          # bank and form coverage from the data
node src/v2/cli/main.ts full --experimental-scores   # take the full form with calculations
node src/v2/cli/main.ts extended --experimental-scores
npm.cmd test
```

The worked examples correspond to tests in `tests/v2/calculations.test.ts`, `tests/v2/experimentalReport.test.ts` and `tests/v2/integration.test.ts`.
