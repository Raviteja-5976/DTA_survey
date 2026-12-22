# DevTrack V2 — Overnight Handover

> **Historical record (note added 2026-12-20).** The counts and status here describe the project when this document was written. For the current state, see `docs/v2/V2_REMAINING_WORK_COMPLETION_REPORT.md`: 1,253 tests in 40 files; review-integrity hardening; response-quality check; the bank unchanged at 220 questions and 186 placed. "Complete" in this document means engineering for that session only. It never meant reviewed, piloted or validated.


Status: **COMPLETE for this session** (final career intelligence engine mission, 2026-12-19). The previous session's handover (2026-12-18) is kept at the end as history, with its text unchanged.

**Verdict: Engineering requirements complete; ready for manual testing.**

This is not a validated career assessment.
- The questions, the career mapping and the calculation rules are provisional and have not been reviewed by experts or tried with students.
- The 0 to 100 values are summaries of a student's own answers, not chances of success.

**Where the details are:**
- formulas, mapping table and worked examples: `docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md`;
- modules and commands: `docs/archive/V2_IMPLEMENTATION_STATUS.md`;
- decisions and conflicts: research doc §20.5.

## 1. Actual engineering completion

| Measure | Value | Basis |
|---|---|---|
| **A. Engineering completion** | **About 95%** | All 20 acceptance criteria (table below) are met and tested. Not done: (1) a review by someone other than the implementer, since the Stage 11 review was a self-review; (2) a typed manual run by a person, since the terminal was tested with scripted and piped input only. |
| **B. Assessment validation** | **0%** | No expert review, no cognitive interviews, no pilot, no reliability, validity or fairness evidence. The automated bank screening (duplicates, wording flags, coverage) supports review but is not validation. |

The system calculates all 15 domain results and all 16 career results, but **the calculation model is provisional and experimental**. It runs only with `--experimental-scores`, and the default report stays descriptive.

### Acceptance criteria (mission Part 13)

| # | Criterion | Met | Evidence |
|---|---|---|---|
| 1 | At least 180 valid original questions | Yes | 220, valid under Task 2; `questionBank.test.ts` |
| 2 | Coverage report generated from actual data | Yes | `node src/v2/cli/coverage.ts`; tested against the computed counts |
| 3 | All 15 domains represented, coverage measurable | Yes | 6 ratings + 1 experience each; per-form counts |
| 4 | All 16 careers have explicit mappings | Yes | `careerConfig.ts`; 0 mapping gaps; 0 identical, same-main-area or interest-only pairs |
| 5 | Domain calculations implemented and tested | Yes | `calculations.test.ts` "area results" |
| 6 | Career calculations implemented and tested | Yes | `calculations.test.ts` "career results", "ordering", "differentiation" |
| 7 | Missing evidence handled honestly | Yes | Skips and unanswered statements left out, never 0; `no_answers`/`not_in_form`; `partial`/`insufficient_evidence` |
| 8 | Learning and experience never influence career fit | Yes | Identical result objects when they change (tested) |
| 9 | Report includes all 15 domains | Yes | Both modes; `experimentalReport.test.ts` |
| 10 | Report includes all 16 directions | Yes | "ALL 16 CAREER DIRECTIONS" in both modes |
| 11 | Numerical outputs include their explanation | Yes | Every value has a formula and coverage; method section |
| 12 | Terminal workflow works end to end | Yes | Scripted tests for all three forms and both modes; piped runs exit 0 (§13) |
| 13 | Existing tests remain intact | Yes | One expectation updated for the new CLI field; none removed or weakened |
| 14 | New tests pass | Yes | 94 new tests pass |
| 15 | Lint passes | Yes | exit 0 |
| 16 | Typecheck passes | Yes | exit 0 |
| 17 | Build passes | Yes | exit 0 |
| 18 | Documentation reflects actual code | Yes | Figures and examples taken from code output; worked examples match tests |
| 19 | No V1 files modified | Yes | All 66 tracked files have unchanged SHA-256 hashes |
| 20 | No Git staging, commit or push | Yes | Nothing staged; refs unchanged |

## 2. Bank count

**220 questions** (72 original, IDs unchanged, plus 148 new). All are `draft`, and every rubric starts "PROVISIONAL sample item: requires human content, language and fairness review". All are original wording.

## 3. Counts by type

rating 171, single_select 14, multi_select 4, scenario 16, experience 15.

## 4. Counts by channel

domain 109, construct 46, facet 42, learning 8, experience 15.

## 5. Fifteen-domain coverage

Every domain has:
- 6 interest ratings;
- 1 experience question;
- 2 to 4 descriptive choice or scenario questions.

| Form | Interest statements per domain |
|---|---|
| short (34, unchanged) | 1 |
| full (72, unchanged) | 2 |
| extended (86, new) | 3 |

Other coverage:
- Thinking: 5 ratings for each of the 8 career-fit constructs.
- Work: 3 + 3 per facet.
- Learning: 5 ratings and 3 scenarios.

## 6. Sixteen-career mapping

The full table is in the scoring doc, §5. Bank analysis:
- 120 pairs;
- 0 identical;
- 0 with the same main areas;
- 0 differing only in interest;
- 0 mapping gaps.

The required distinctions are present in the mapping and tested by predictable order changes:
- AI/ML;
- Cloud/DevOps;
- Systems Programmer/Architect;
- Frontend/Mobile;
- QA/DevOps;
- Full Stack vs Frontend and Backend;
- PM vs UI/UX and engineering.

Frontend and Mobile share main thinking and work profiles. With equal interest, only related thinking separates them, and the report says when nothing does.

## 7. Domain formulas

- `rescaled = (p - 1) / (P - 1) x 100`.
- A low-pole statement uses `100 - rescaled`.
- **Area result** = mean of the answered statements. Skipped and unanswered statements are left out; no answers means no result.
- Exact fractions are used throughout, with one decimal for display.
- **Coverage:** `not_in_form`, `no_answers`, `single_statement` or `several_statements`, with the numbers answered, skipped and unanswered and the question IDs.

## 8. Career formulas

| Component | Formula |
|---|---|
| Main interest | **Lowest** of the main-area results that have answers |
| Related interest | Mean of the related areas that have answers |
| Main thinking | Mean of the main constructs that have answers |
| Related thinking | Mean of the related constructs that have answers |
| Work-style match | Mean of the facet results turned toward the direction's side (H: value; L: 100 − value); M left out |

Rules applied on top:
- **Status:** `calculated`, `partial` or `insufficient_evidence`.
- **Ordering:** by main interest only, with exact ties.
- **Placement:** `leading` (strictly above 50), `related_to_leading`, `other` or `insufficient_evidence`.
- Tiers never become weights. Thinking and work are shown beside main interest, not combined.

## 9. Worked examples

See the scoring doc, §9. Synthetic examples:
- **A:** a Frontend-leaning student. Frontend 87.5, UI/UX 75, Full Stack = lowest(87.5, 37.5) = 37.5, tied with Backend.
- **B:** Full Stack is 0, not 50, when frontend is 100 and backend is 0.
- **C:** a skip is left out, not counted as 0, and gives a `partial` result.
- **D:** QA vs DevOps work-style match is 40/60 and reverses with rhythm.
- **E:** all middle answers give a 16-way tie and no leading direction.
- **F:** thirds in the extended form: 5/6, displayed 83.3.

## 10. Files created (all untracked)

- `src/v2/content/bankExpansion.ts`: 148 new questions.
- `src/v2/analysis/bankCoverage.ts`: coverage and screening analysis.
- `src/v2/contract/calculationTypes.ts`, `src/v2/calculation/careerCalculations.ts`: the experimental calculations.
- `src/v2/cli/coverage.ts`: the coverage command.
- Tests: `tests/v2/questionBank.test.ts` (24), `tests/v2/calculations.test.ts` (44), `tests/v2/experimentalReport.test.ts` (16).
- `docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md`.

## 11. Files modified (all untracked V2 files; no tracked file changed)

**Source:**
- `src/v2/content/sampleQuestionBank.ts`: appends the expansion; original IDs unchanged.
- `src/v2/content/sampleForms.ts`: adds the extended form; short and full unchanged.
- `src/v2/content/careerGuide.ts`: the Frontend-Mobile reason now states that their related thinking differs.
- `src/v2/contract/reportTypes.ts`, `src/v2/reporting/report.ts`, `src/v2/reporting/renderText.ts`: report rules 0.2.
- `src/v2/cli/terminalRunner.ts`, `src/v2/cli/main.ts`: the `--experimental-scores` flag and the extended form.

**Tests:**
- `tests/v2/terminalRunner.test.ts`: one expectation updated for the new field; 6 tests added.
- `tests/v2/integration.test.ts`: 4 tests added.

**Docs:**
- `docs/v2/V2_RESEARCH_AND_MEASUREMENT_DECISIONS.md`: header row, §3.1, §3.2, a dated note after §19, new §20.5, table of contents.
- `docs/v2/V2_ASSESSMENT_BLUEPRINT.md`: header note; dated notes on U-03, U-04, U-05, S-6 and Appendix A.
- `docs/archive/V2_IMPLEMENTATION_STATUS.md`: rewritten to the current state.
- This file.

## 12. Terminal commands

```
node src/v2/cli/main.ts                              # short, 34 questions
node src/v2/cli/main.ts full                         # full, 72
node src/v2/cli/main.ts extended                     # extended, 86
node src/v2/cli/main.ts short --no-skip
node src/v2/cli/main.ts full --experimental-scores   # adds the calculations
node src/v2/cli/coverage.ts                          # bank coverage report
```

No npm script was added, because that would change `package.json`.

## 13. Test counts and results

`npm.cmd test`: exit 0. 21 files, **924 passed**, 0 failed.
- V2: 873 tests in 16 files.
- V1: 51 tests in 5 files, unchanged.
- End of the previous session: 830 tests in 18 files. That gives 94 new tests: 84 in the three new files, 6 in the terminal tests and 4 in the integration tests.

**Mutation checks.** Ten mutations were each caught by the new tests and then restored byte for byte:
1. Full Stack mean instead of lowest;
2. low pole not turned;
3. 50 counted as leading;
4. skip counted as 0;
5. ties split;
6. experimental report keeping "No scores ... are shown";
7. negated statements not flagged;
8. one-pole facet not reported;
9. terminal ignoring the flag;
10. learning feeding a calculation.

**Terminal runs from piped input.** short, full and extended, each with and without `--experimental-scores`: all exit 0, reach "Question N of N" and print the report. An unknown argument exits 2.

## 14. Lint result

`npm.cmd run lint` (`tsc --noEmit`): exit 0, no errors.

## 15. Typecheck result

`npm.cmd run typecheck` (`tsc --noEmit`): exit 0, no errors.

## 16. Build result

`npm.cmd run build` (`vite build`): exit 0.
- It writes only to the git-ignored `dist/`.
- Vite prints a pre-existing warning about `__dirname` in `vite.config.ts`, which was not changed.

## 17. Known defects

There is no known failing behaviour. Defects found and fixed in this session:
- The experimental report said "No scores, percentages or rankings are shown". This line is now mode-specific.
- The limitations did not state plainly that content and mapping are unvalidated. A line was added in both modes.
- The Full Stack formula started a sentence with lowercase "lowest". It is now capitalised in report lines.

Known limitations, all documented:
- Values that differ slightly can display the same at one decimal. "(equal)" and "(tied)" are decided on exact values.
- The descriptive category and the experimental placement can disagree. For example, answers 5 and 2 give "mixed signals" and 62.5 ("leading").
- A `partial` Full Stack result can be leading on its one answered main area (CD-7).
- Piped input is not echoed.
- Short-form values are coarse (steps of 25), so ties are common.

## 18. Unresolved decisions

- **CD-1 to CD-8** (scoring doc, §11):
  - showing numbers to real students;
  - linear rescaling;
  - equal weighting and tiers;
  - the "lowest" rule;
  - the 50 line and margins;
  - combining interest, thinking and work;
  - a `partial` result being leading;
  - wording.
- **Earlier decisions still open:**
  - U-01, U-02 (mappings and definitions);
  - U-03, U-04 (bank size and length);
  - U-05 (tiers to numbers);
  - U-06 (language);
  - U-08 (review workflow);
  - U-09 (report wording);
  - U-10 (reverse keying);
  - U-12 (related groups);
  - U-13 (forced choice).
- **Privacy and consent before real data:** research doc §20.3.
- **Bank and release decisions:** G-2, G-4 (release identity), G-3 (pilot status), G-7 (issue limits), D-9 (option order).
- **Whether the descriptive report may be shown in a pilot at all:** research doc §20.4.

## 19. Manual testing instructions

1. Run `node src/v2/cli/main.ts extended --experimental-scores` and answer honestly. Then check:
   - the introduction says experimental calculation mode is on;
   - the report has these sections, in order: CAREER COMPARISON (EXPERIMENTAL CALCULATION), ALL 16 CAREER DIRECTIONS, "Calculated values (experimental)" in the enjoy, think and work sections, and HOW THE NUMBERS WERE CALCULATED;
   - every number has a formula, and no "%" appears.
2. Recalculate two values by hand from your answers with the scoring doc, §6. Suggested: one interest area, and Full Stack's main interest as the lower of its two areas.
3. Run the full form, answer the two frontend statements 5 and the two backend statements 1, and check that Full Stack shows 0, not 50.
4. Answer every statement 3, and check that the report says no direction is leading and shows a 16-way tie.
5. Skip both backend statements and check:
   - Backend Engineer appears under "Not enough answers to calculate";
   - Full Stack is marked with a left-out area, "not counted as 0".
6. Run `node src/v2/cli/main.ts` without the flag and check:
   - there are no numbers other than counts;
   - all 15 areas and 16 directions are still listed.
7. Repeat the earlier key checks from the 2026-12-18 instructions below: skip, back, keep, invalid input, stop, multi-select and `--no-skip`.
8. Run `node src/v2/cli/coverage.ts` and compare its counts with §2–§6 above.
9. Read 20 or more of the new questions in `src/v2/content/bankExpansion.ts` for wording, beginner level and fairness.

## 20. Expert review requirements

- **Career-guidance expert and practitioners** (U-01, U-02, U-08):
  - the 16 definitions and mappings;
  - the new comparison and scenario questions;
  - whether each required distinction is real for beginners.
- **Content, language and fairness reviewers:**
  - all 220 questions, with each one recorded as kept, revised or removed;
  - reading level, cultural fit, double-barrelled wording, tone.
- **Psychometrician:**
  - CD-1 to CD-8 and ER-1 to ER-6;
  - whether linear rescaling and equal weighting are acceptable even descriptively;
  - the pilot design (§14 of the research doc), including reliability by form length, internal structure, separability of related directions and fairness analyses.
- **Project owner:**
  - CD-1 (any numbers for real students);
  - the privacy and consent model (§20.3);
  - which forms a pilot uses.

## 21. Git state

- Branch `v2/development`, HEAD `11c5030`. Nothing staged and no commits, pushes, stashes, resets or branch changes.
- All refs are identical to the start, and all 66 tracked files have unchanged SHA-256 hashes, so V1, `package.json` and the lockfile are untouched.
- `git status` shows only untracked `docs/` files (now including `V2_SCORING_AND_CAREER_CALCULATIONS.md`), `src/v2/` and `tests/v2/`.

## 22. Exact remaining tasks

1. A person runs the manual tests in §19 and records any wording or flow problems.
2. A reviewer other than the implementer reviews the new code. Suggested: `src/v2/calculation/careerCalculations.ts`, `src/v2/analysis/bankCoverage.ts` and the report changes.
3. Decide what to commit. Nothing has been staged.
4. Expert and content review (§20); revise or remove questions based on it.
5. Project owner and psychometrician decide CD-1. Until then, use the calculation mode only with sample content and test users.
6. If a pilot is approved: the privacy decisions (§20.3), then session files, resume and raw export (§20.2 modules 5–6), and a decision on adding npm scripts (needs approval to change `package.json`).
7. Decide G-2, G-3, G-4, G-7 and D-9.

---

# Previous session handover (2026-12-18), kept as history (text unchanged; headings moved down one level)

Status: **COMPLETE for this session** (2026-12-18). Details of modules and rules: `docs/archive/V2_IMPLEMENTATION_STATUS.md`. Provisional rules and open decisions: research doc §20.4.

### 1. Overall engineering completion

About **85%** of the engineering scope in the overnight brief. Stages 1–6 are implemented and tested end to end. Not done: session files, resume from disk and raw export (optional in the brief, and they need privacy decisions first), plus manual testing by a person.

This is engineering completion only. Psychometric validation is **0%**: no content has been expert-reviewed or tried with students.

### 2. Tasks completed

- Provisional content: 16-career configuration (blueprint §5.3), a 72-question sample bank, short (34) and full (72) forms, and a career guide with distinctions, related groups and comparison pairs.
- Task 5B: form administration and in-memory sessions.
- Task 6: evidence processing (ratings-only career fit, U-07).
- Task 7: career exploration for all 16 directions, with related groups and pairs, no weights and no ranking.
- Task 8: report model and fixed-width text rendering.
- Terminal journey: one question at a time, with skip, back, keep, stop and multi-select toggling.
- Integration tests; docs updated.

### 3. Tasks partially completed

- Administration has an explicit skip policy and restore logic, but no file persistence.
- Related-group reporting uses a provisional categorical rule (ER-5); U-12 stays open.

### 4. Tasks not started

- Session files, resume from file, raw export (research doc §20.2 modules 5–6).
- Bank release references (G-2/G-4), pilot status policy (G-3), issue-count limits (G-7), option-order randomisation (D-9).
- Any numeric scoring, adaptive selection or uncertainty estimate (excluded on purpose).

### 5. Files created (all untracked)

- `src/v2/content/`: `careerConfig.ts`, `careerGuide.ts`, `sampleQuestionBank.ts`, `sampleForms.ts`.
- `src/v2/contract/`: `sessionTypes.ts`, `evidenceTypes.ts`, `explorationTypes.ts`, `reportTypes.ts`.
- Other source:
  - `src/v2/session/administration.ts`, `src/v2/session/multiSelect.ts`;
  - `src/v2/evidence/evidenceProfile.ts`;
  - `src/v2/matching/careerExploration.ts`;
  - `src/v2/reporting/report.ts`, `src/v2/reporting/renderText.ts`;
  - `src/v2/cli/terminalRunner.ts`, `src/v2/cli/main.ts`.
- Tests:
  - `tests/v2/fixtures/sampleAdministration.ts`;
  - `tests/v2/administration.test.ts`, `evidenceProfile.test.ts`, `careerExploration.test.ts`, `report.test.ts`, `terminalRunner.test.ts`, `integration.test.ts`.
- `docs/archive/V2_IMPLEMENTATION_STATUS.md`.

### 6. Files modified (all untracked V2 files; no tracked file changed)

- `docs/v2/V2_RESEARCH_AND_MEASUREMENT_DECISIONS.md`:
  - §3.1 status rows;
  - §3.2 test counts;
  - new §20.4 (rules ER-1 to ER-6, and the results-display decision);
  - Appendix B D-5.
- `docs/v2/V2_ASSESSMENT_BLUEPRINT.md`: U-07, U-11 and U-12 rows, and two coverage rows.
- `docs/archive/V2_OVERNIGHT_HANDOVER.md`: this file.

### 7. Architecture and module relationships

The pipeline runs **content → form (5A) → session (5B) → evidence (6) → exploration (7) → report (8) → text → terminal**.

- Each stage reads only the frozen, validated output of the previous stage.
- Every response is validated by Task 4 when it is recorded.
- The evidence stage re-validates the whole session.
- The report refuses an exploration built from another session.

See the diagram in `V2_IMPLEMENTATION_STATUS.md` §1.

### 8. Exact commands to run the assessment

```
node src/v2/cli/main.ts
node src/v2/cli/main.ts full
node src/v2/cli/main.ts short --no-skip
```

No npm script was added, because that needs approval to change `package.json`. Node 24 runs the TypeScript directly.

### 9. Focused test results

| File | Tests |
|---|---|
| `administration.test.ts` | 34 passed |
| `evidenceProfile.test.ts` | 16 passed |
| `careerExploration.test.ts` | 19 passed |
| `report.test.ts` | 19 passed |
| `terminalRunner.test.ts` | 18 passed |
| `integration.test.ts` | 8 passed |

Two mutations were each caught by a test and then reverted:
- the single-statement limitation always on;
- a skip recorded as an answer.

### 10. Full test results

`npm.cmd test`: 18 files, **830 passed**, 0 failed. Baseline at session start was 12 files and 716 passed. No test was removed or weakened.

### 11. Lint result

`npm.cmd run lint` (`tsc --noEmit`): exit 0, no errors.

### 12. Typecheck result

`npm.cmd run typecheck` (`tsc --noEmit`): exit 0, no errors.

### 13. Build result

`npm.cmd run build` (`vite build`): exit 0. It writes only to the git-ignored `dist/`. Vite prints a pre-existing warning about `__dirname` in `vite.config.ts`, which was not changed.

### 14. Known defects

No known failing behaviour. Limitations:

- Piped input is not echoed, so piped transcripts look run-together.
- On the short form most areas rest on one statement; the report says so.
- Frontend and Mobile differ only by interest in the provisional mapping.

### 15. Unresolved research decisions

- **Whether a pilot may show any results to students.** The research doc §20.3 says no results are shown; the brief asked for a report. See §20.4.
- Review of the provisional rules ER-1 to ER-6 and all report wording (U-09).
- Expert review of the 16-career mapping and every sample question (U-08). The sample items are original and marked provisional.
- Skip policy and timestamps (§20.2 prerequisite 3); privacy and consent (§20.3).
- When to report related groups (U-12), and reverse keying (U-10).

### 16. Manual testing instructions for tomorrow

1. Run `node src/v2/cli/main.ts`. Answer honestly; check the wording reads easily and that no question needs programming knowledge.
2. Try every key:
   - `s` on a question;
   - `b` twice, then Enter to keep an answer, then change one;
   - an invalid entry such as `9` or `abc`;
   - `q`, then Enter to continue;
   - later `q`, then `y` to stop. The report should say you stopped and list unanswered areas as "no information".
3. Run `node src/v2/cli/main.ts full` and reach the "Which of these would you like to try?" multi-select. Then:
   - pick 4 options (the 4th is refused);
   - pick "None of these" (the others are cleared);
   - pick another option ("none" is cleared);
   - press `d`.
4. Run `node src/v2/cli/main.ts --no-skip` and check that `s` is refused.
5. In the report, check:
   - there are no numbers other than counts;
   - learning and experience appear separately;
   - "Not tried yet" is described as normal;
   - Product Management does not imply coding is required;
   - Systems Architect is described as later-career.

### 17. Next prioritized actions

1. The project owner decides whether results may be shown in a pilot. Until then, use the system only with test users.
2. Psychometrician review of ER-1 to ER-6, and content review of the mapping, questions and report wording.
3. Review this work, then decide what to commit (nothing has been staged).
4. If a pilot is approved: decide privacy, then build session files, resume and raw export (§20.2 modules 5–6), and decide on an npm script.
5. Decide G-2/G-3/G-7 and D-9.

### 18. Git state

- Branch `v2/development`, HEAD `11c5030`. Nothing staged and no commits made.
- Refs are identical to the start of the session. All 66 tracked files have unchanged SHA-256 hashes, so V1, `package.json` and the lockfile are untouched.
- `git status` shows only untracked `docs/` and `src/v2/`/`tests/v2/` files.

### 19. Final readiness verdict

**Engineering implementation ready for manual testing.**

This is not readiness for real students: the content and rules are provisional and unvalidated, and the results-display decision is open.
