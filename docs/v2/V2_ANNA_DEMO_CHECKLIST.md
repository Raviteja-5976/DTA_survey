# DevTrack V2: demonstration checklist for Anna

**For:** the project owner running the demonstration, and Anna watching it
**Date:** 2026-12-19
**Branch:** `v2/development`, HEAD `11c5030`. All V2 work is uncommitted; V1 is unchanged.

> **Status:** this is a working software demonstration of a **provisional** method. The assessment is **not psychometrically validated** and is **not ready for use with real students**. All 220 questions are DRAFT, and none has been reviewed by experts. The 320-question bank is **not complete**: 134 questions are missing, and 0 of the 16 comparison questions exist.

## Before the session (2 minutes)

- [ ] Open PowerShell or Windows Terminal in the repository root. Node 22.18+ or 24 is required.
- [ ] Optional, to confirm everything still passes: `npm.cmd test`. Expect 1,253 passing tests (count as of 2026-12-20).
- [ ] Widen the terminal window: text wraps to its width.

## Demonstration 1: scripted session (3 minutes)

```
node src/v2/cli/demoSession.ts
```

**What Anna sees:** a synthetic student answering a complete 50-question session, then the student report. Nothing needs typing.

**What to explain:**
- Every question carries **[DRAFT - not reviewed by experts]**.
- Stages 1–5 are announced in plain words. Later questions depend on earlier answers.
- The student never sees internal codes. Only the `?` key ("why this question") explains selection, in plain words.

## Demonstration 2: interactive session (5 minutes)

```
node src/v2/cli/adaptive.ts --dev-demo --seed demo-1
```

**What to do:** answer a few questions with different numbers. Show `?` (why this question), `n` (not tried yet) and `s` (skip). Then type `q` and `y` to stop early and see the report.

**What to explain:**
- The overall summary splits the questions. **Only interest-area questions decide career groups.** Thinking and work-style questions add notes only, and learning and experience questions are information only.
- Stopping early is safe: areas never asked appear as **missing, not negative**.
- Answering the same number to everything gives **NO CLEAR PREFERENCE YET**. That is the intended honest message, not a fault.
- The same seed and the same answers always give the same questions.

## Demonstration 3: how it was calculated (8 minutes)

```
node src/v2/cli/explainScenarios.ts frontend
```

To see the explanation of your own session instead, add `--explain` to the Demonstration 2 command.

| Section | What to point at |
|---|---|
| Executive summary | 50 questions = 28 interest + 19 thinking/work style + 3 information only; 2 leading directions |
| 3.1 Stage summary | Stage 4 asked 5 questions and carried 5 forward, so Stage 5 had a budget of 12 |
| 3.2 Detailed trace | For one question: the needs checked, items excluded ("already asked", "similarity group already used") and the tie-break key |
| 5 Answer to evidence | A low-keyed item: `wrk_work_rhythm_low` answered 3 becomes M |
| 6 Domain aggregation | `ui_frontend H=2 M=0 L=0` becomes high |
| 8 Career calculation | Frontend: `every H >= 2? yes -> stronger`. Full Stack needs both areas, so it is less reflected because `server_apis` is low |
| 9 Grouping | Each group with the rule that fills it |
| 10 | The student report exactly as the student sees it |
| 11 | Limitations and unresolved decisions |

**Optional extras:**
- `node src/v2/cli/explainScenarios.ts`: a one-page summary of all 10 synthetic scenarios.
- `node src/v2/cli/explainScenarios.ts all-low`: Stage 4 asks 0 questions, and the explanation says why.

## Demonstration 4: student release mode is locked (1 minute)

```
node src/v2/cli/adaptive.ts
node src/v2/cli/adaptive.ts --explain
```

**What to explain:**
- Without `--dev-demo`, only questions reviewed by experts may be shown. There are none yet, so **0 questions** appear.
- `--explain` is refused in student mode (exit code 2). Diagnostics never reach students.

## How answers become career directions (plain explanation)

1. **Each answer gets a class.** "Quite a lot" or "Very much" counts as higher interest (H), "Somewhat" as middle (M), and "Not at all" or "A little" as lower (L). Questions written the other way round are reversed first. Skips and "not tried yet" are counted separately and are **never** treated as low.
2. **Each of the 15 interest areas gets a status from its counts.** For example: more H than M gives higher interest; both H and L gives mixed. There are no scores, averages or weights, only counts and ordered rules.
3. **Each career depends on one or two core interest areas.** The career takes the status of its **weakest** core area:
   - **stronger:** at least 2 higher-interest answers in every core area;
   - **promising:** fewer higher answers, or a tie with middle answers;
   - **possible alternative:** answers pointed both ways;
   - **worth exploring:** middle answers, or not tried yet;
   - **less reflected:** lower-interest answers only;
   - **not enough answers:** nothing to go on yet.
4. **The report presents the groups.** A leading result that rests on a single answer is shown as an "early sign", and a "less reflected" result from one answer is called a weak signal.
5. **Thinking style, work style, learning and experience never change a career group.**

## What the system currently does well

- **Deterministic and replayable:** the same seed and answers always give the same questions and results.
- **Fully explainable:** every selection, exclusion, count, status and band is printed from the running engine. An independent recount found 0 discrepancies across 71 sessions.
- **Honest about weak evidence:**
  - missing evidence is never negative;
  - single-answer results are qualified;
  - uniform answers give "no clear preference";
  - careers that share evidence are named.
- **Safe release gate:** draft questions and diagnostics are available only with `--dev-demo`.
- **Test suite:** 1,253 automated tests (2026-12-20; 1,090 when this checklist was written), plus typecheck, lint and build all pass. The structured engine output was byte-identical before and after the presentation redesign.

## Known limitations

- **No validation.** No expert review, cognitive interviews, pilot data, or evidence of reliability, fairness or prediction.
- **Incomplete bank.**
  - 220 questions written of 320 planned; 134 missing.
  - 0 of 16 comparison questions written, so Frontend, Backend and Full Stack cannot be told apart.
- **Weak adaptivity with consistent answers.** Most sessions run 47–50 questions, and different students see largely the same questions (D-12).
- **Work-style questions are one-sided.** A student who agrees with everything leans to the same side of all 6 work styles. These are notes only.
- **Thinking notes rest on one answer each.**
- **"Not tried yet" in a core area gives "worth exploring",** the same as middle answers.
- **Uniform answers put all 16 careers in one group.** The report says "no clear preference", but the rule itself is unchanged.

Full details: `docs/archive/V2_OUTPUT_AUDIT.md` (sections L-1 to L-7) and section 13 of `docs/v2/V2_ALGORITHM_IMPLEMENTATION_GUIDE.md`.

## Questions requiring Anna's approval

None of these has been decided. The software uses a clearly labelled provisional choice for each.

1. **#25 Result rules:** approve, change or reject the area-status rule (D1), the career-band rule (D6) and the single-answer sensitivity rule (D5).
2. **#1 Stage sizes:** keep 10 questions per stage (configuration A) or choose another layout.
3. **#23 Deferral:** is it acceptable that 5 interest areas and 4 thinking areas are first asked in later stages? (This affects students who stop early.)
4. **#14 Release threshold:** confirm that only expert-reviewed questions may reach students, and define what an expert review record must contain.
5. **#22 Early finish:** should students be offered to finish after several skips in a row? If so, after how many?
6. **RD-7 "Not tried yet":** keep it only on interest questions, or offer it elsewhere?
7. **#6 Work style:** rewrite the one-sided work-style questions, or keep reading a low rating as a lean to the other side?
8. **D-12 Re-checking single middle or low answers:** keep it (about 50 questions; students see similar questions) or switch it off (about 41 questions; more variation)?
9. **Comparison questions:** approve the content of the 16 comparison questions, and the rule for using them to separate careers that share evidence.
10. **Expert review plan:** who reviews the 220 draft questions and the 134 still to be written, and when.

## Not claimed

- The assessment is **not psychometrically validated**.
- It does **not** predict career success, and must not be used with real students yet.
- The 320-question bank is **not** complete.
- **No** question has been reviewed by experts.
- Synthetic scenarios demonstrate software behaviour only. They are not evidence about students.
