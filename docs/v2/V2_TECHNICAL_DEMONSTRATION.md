# DevTrack V2: technical demonstration script

**For:** the project owner presenting to Anna
**Date:** 2026-12-19
Run every command from the repository root in PowerShell or Windows Terminal. Node 22.18+ or 24 is required. Nothing is installed or saved.

Algorithm details and formulas: [V2_ALGORITHM_IMPLEMENTATION_GUIDE.md](./V2_ALGORITHM_IMPLEMENTATION_GUIDE.md). Output audit: [V2_OUTPUT_AUDIT.md](../archive/V2_OUTPUT_AUDIT.md).

## 1. The three presentation modes

| Mode | Who it is for | Command |
|---|---|---|
| 1. Student questions | the person answering | `node src/v2/cli/adaptive.ts --dev-demo --seed demo-1` (answer each question) |
| 2. Student report | the person who answered | printed automatically at the end of mode 1 |
| 3. Developer explanation | Anna, developers, reviewers | add `--explain` to the mode 1 command, or run a scenario (below) |

Student release mode, `node src/v2/cli/adaptive.ts` (no flags), presents **0 questions** today, because no question has been reviewed by experts. Diagnostics are never available in it: `--explain` without `--dev-demo` is refused (exit code 2).

### Mode 1: student questions

**Shown:**
- a title, and how to answer (number, `n` not tried yet, `s` skip, `?` why this question, `q` stop);
- "Stage N of 5" with one plain sentence about what the stage is for;
- "Question N of up to 50 (Stage N of 5)" and the DRAFT label;
- one question with numbered choices;
- a short reason whenever a stage needs no questions.

**Hidden from students:**
- question IDs, priority-class codes, hashes and sort keys;
- budgets and candidate lists.

The `?` key explains a question in plain words. The answer prompt stays `> `, because scripted demos and tests recognise a question by it.

### Mode 2: student report

The report appears in this order:
1. Title and the provisional disclaimer.
2. **Overall summary.** How many questions were about interest areas (only these decide career groups), how many about thinking and work style (notes only), and how many were information only. Answered, skipped and not-tried counts.
3. **Results at a glance.** All 16 careers by group, listed alphabetically (not ranked). Single-answer "less reflected" results are named as weak signals.
4. **Your leading directions.** For each group: what the group means and one next step, stated once. For each career: what the work involves, **why it is here** (its core-area answers), how firm the result is, missing evidence, careers it shares answers with, related areas (context only), and work-style and thinking notes.
5. **Other career directions.** Early signs, alternatives, worth exploring, less reflected, not enough answers.
6. **Your answers by interest area.** All 15 areas with their answer counts (evidence coverage).
7. **Areas worth exploring next.**
8. **Thinking style**, then **work style**, with the one-sided-question caution. Both are notes only.
9. **Learning** and **what you have tried.** Information only.
10. **Limitations and next steps.**

### Mode 3: developer explanation (`--explain`)

The explanation appears in this order:
1. **Executive diagnostic summary:**
   - session reference (policy, bank and seed hashes; no personal data);
   - the question split: interest areas, thinking and work style, report-only;
   - questions per stage;
   - group counts and the leading careers;
   - flags and major limitations.
2. Sections **1–2:** configuration and question-bank status.
3. Section **3.1 stage summary.** For each stage: questions asked, the budget sum, the allowance left out of 50, the priority classes checked (in order), questions by class, why it ended, and the budget carried forward.
4. Section **3.2 detailed selection trace.** Every question, the classes checked and each need's outcome, and the order rule (once per stage). Then every item in the target's pool, one per line, with its exclusion reason or tie-break sort key, plus exhaustion events.
5. Sections **4–9 (calculation audit):**
   - response summary;
   - answer-to-evidence mapping (two lines per response);
   - domain aggregation (table);
   - thinking and work style (table);
   - career-by-career calculation;
   - grouping decisions (one block per group).
6. Section **10:** the student report (in a scenario run). After an interactive run it says the report was shown above.
7. Section **11:** limitations and unresolved decisions.

### Terminal handling (all modes)

- Text wraps to the terminal width when it can be measured:
  - student text: 50–100 columns;
  - explanation: the full width.
- Piped or saved output uses fixed widths (78 for student text; 100 for explanation prose, with tables up to 140), so files are identical from run to run.
- Tables that don't fit are printed as one record per row.
- A few data lines are never broken, so they can be searched for verbatim; the terminal wraps them instead.
- Bold headings appear only in an interactive terminal. Set `NO_COLOR=1` to turn them off. Nothing depends on colour, and saved output contains no colour codes.
- No new dependencies.

## 2. Commands

| Purpose | Command |
|---|---|
| Student questions + student report | `node src/v2/cli/adaptive.ts --dev-demo --seed demo-1` |
| Same, then the full developer explanation | `node src/v2/cli/adaptive.ts --dev-demo --seed demo-1 --explain` |
| Student report with "why each question was asked" | add `--trace` |
| Scripted synthetic session (nothing to type) | `node src/v2/cli/demoSession.ts` |
| Summary of the 10 deterministic scenarios | `node src/v2/cli/explainScenarios.ts` |
| Full explanation of one scenario | `node src/v2/cli/explainScenarios.ts frontend` (also: `all-low`, `all-middle`, `all-high`, `backend`, `ai-ml`, `mixed`, `many-skips`, `many-not-tried`, `early-stop`) |
| Student release mode (0 questions today) | `node src/v2/cli/adaptive.ts` |
| Bank coverage | `node src/v2/cli/masterBank.ts` |

To keep a long explanation as a file: `node src/v2/cli/explainScenarios.ts frontend > explain-frontend.txt`. Delete the file afterwards.

## 3. Walkthrough for Anna (about 20 minutes)

1. **A student completing the assessment (5 min).**
   - Run `node src/v2/cli/adaptive.ts --dev-demo --seed demo-1`.
   - Point out the stage line, "Question N of up to 50", the [DRAFT] label, and `?` (why this question).
   - Answer a few questions, then type `q` and `y` to see the honest early-stop report. Missing areas are shown as missing, not negative.
2. **The student report (4 min).**
   - Run `node src/v2/cli/explainScenarios.ts frontend` and scroll to section 10.
   - Overall summary: 28 interest questions decide the groups, 19 thinking and work-style questions are notes, 3 are information only.
   - Glance list, then Frontend Engineer's "Why it is here: … higher interest (2 answers)".
   - The "Shares answers with: Full Stack Engineer" line.
3. **How follow-up questions are chosen (4 min).** Same output:
   - **3.1:** Stage 4 asked 5 questions (all `facet_second`) and carried 5 forward; Stage 5 then had a budget of 12.
   - **3.2:** pick one question. Show the need ranks, the excluded items ("already asked", "similarity group … already used") and the `key[…]` tie-break.
4. **How answers become evidence (3 min).**
   - Section 5: answer → class, for example `wrk_work_rhythm_low` answered 3 → M, because it is keyed to the low pole.
   - Section 6: `ui_frontend | H,H | H=2 M=0 L=0 … | high`.
5. **How career groups are calculated (3 min).**
   - Section 8: Frontend `every H >= 2? yes -> stronger`.
   - Full Stack is conjunctive: `least supportive = low -> less_reflected`.
   - Section 9 shows each group with its rule.
6. **Why it is still provisional (1 min).**
   - Executive summary "Major limitations", and section 11.
   - Then `node src/v2/cli/explainScenarios.ts all-high`: every area was rated high, so the report says NO CLEAR PREFERENCE YET.

## 4. What to say clearly

- The engine counts answer classes and applies ordered rules. It has **no numeric scores or weights**.
- The rules are R2.1 proposals (#25), **not approved**. The questions are **DRAFT**, and none has been reviewed by experts.
- Synthetic scenarios show that the software follows its rules. They are **not evidence** about students.
- Frontend, Backend and Full Stack share answers and **cannot be separated** until the comparison questions exist.
- This redesign changed presentation only. The structured engine output is byte-identical to the pre-redesign baseline (see V2_TEST_RESULTS.md, section 5c).

## 5. Current limitations

See [V2_OUTPUT_AUDIT.md](../archive/V2_OUTPUT_AUDIT.md) and section 13 of the algorithm guide. In short:
- weak adaptivity with consistent answers (D-12);
- five areas are deferred, which affects early leavers;
- an all-skip student still sees about 50 questions;
- work-style questions are one-sided (#6). A student who agrees with everything is shown leaning to the high-pole side of all 6 work styles, because the first question for each is written for that side (acquiescence);
- each thinking note rests on one answer;
- no expert review, cognitive testing or pilot data.
