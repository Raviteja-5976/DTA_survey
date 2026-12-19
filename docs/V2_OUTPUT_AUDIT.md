# DevTrack V2: output and calculation audit (terminal UX redesign)

**For:** Anna and the project owner
**Date:** 2026-12-19
**Scope:** the latest `--explain` output and the student report, audited independently before the terminal redesign. This audit changed **presentation only**. No rule, priority, budget, question or result was changed.

## How the audit was done

- **The owner's output.** It was not attached to the request. The audit reproduced the relevant runs from the repository with the same seed (`demo-1`) and configuration (A, `dev-draft`):
  - the interactive development demo with every answer 4: 48 questions;
  - the 10 scenarios: 50 questions in frontend, backend, ai-ml, mixed, many-skips and many-not-tried.
- **Independent recount.** A separate script (not using `scoring.ts` or `profiles.ts`) recomputed everything from the raw response logs and `careerConfig.ts`:
  - question accounting;
  - response classes (including low-keyed items);
  - per-target counts and D1 statuses;
  - core domains;
  - D6 bands, early-sign flags and report groups;
  - the career names in each report group.
- **Coverage:** 71 sessions (10 scenarios, the all-4 dev demo, 60 seeded random sessions).
- **Result: 0 discrepancies,** before and after the redesign.
- **Additional checks:**
  - 310 sessions for single-answer qualification;
  - 300 sessions for which question types appear in which stage;
  - a manual reading of every section of the explanation and the report.

## A. Question accounting

**About the "50 questions: 47 career evidence + 3 report-only" claim:** the totals reconcile in every session, but the "career evidence" label is **wrong**. The 47 scored questions include thinking and work-style questions, which never affect careers.

| Run (seed demo-1) | Shown | Interest (career evidence) | Thinking / work style (notes) | Report-only | Stages 1/2/3/4/5 |
|---|---|---|---|---|---|
| frontend | 50 | 28 | 19 | 3 | 10/10/10/5/12 |
| many-skips | 50 | 33 | 14 | 3 | 10/10/10/10/7 |
| dev demo, all answers 4 | 48 | 30 | 15 | 3 | 10/10/10/10/5 |
| early-stop | 15 | 10 | 5 | 0 | 10/5/0/0/0 |

Answered + skipped + not tried = scored questions in every session. No session exceeds 50.

## Findings

Severity is critical / high / medium / low.

### Confirmed defects (all presentation; fixed)

| # | Severity | Evidence | Why it matters | Fix |
|---|---|---|---|---|
| O-1 | High | Report said "47 of them are used for your career results" (frontend), and explanation section 4 / the scenario summary said "used for results 47". Only 28 of the 47 feed careers; 19 are thinking and work-style notes. | Overstates how much evidence the career groups rest on. | Counts now split: interest areas (decide groups) / thinking and work style (notes only) / information only, everywhere. |
| O-2 | Medium | A single-answer "less reflected" result for **Full Stack** was not called a weak signal, because the check added up answers across both core areas. 95 of 1,318 such cases in 310 sessions (e.g. `ui_frontend` high/3, `server_apis` low/1). | One answer can push a conjunctive career into "less reflected" with no caveat. | Qualified whenever every lower-interest core area rests on one answer. It is also listed in the summary. Test added. |
| O-3 | Medium | Uniform-high session: all 16 careers under "STRONGER CURRENT EVIDENCE - Your answers point here most clearly", directly after "NO CLEAR PREFERENCE YET". | Contradictory message. | Uniform-high heading now says the rating was the same for every area. |
| O-4 | Medium | Explanation section 6 listed "unfamiliar" as missing evidence, but the band rule ranks "unfamiliar" with "middle" (→ worth exploring). The algorithm guide said the same. | Misstates the implemented rule. | Text corrected in the explanation and the guide. |
| O-5 | Low | "You rated most areas the same way" was printed when the flag means **all 15** areas. | Inaccurate and redundant. | Removed; the exact "every one of the 15" statement remains. |
| O-6 | Low | `--trace` printed internal question IDs in the student report. | Internal details shown to students. | IDs removed; plain reasons kept. |
| O-7 | Low | An interactive `--explain` silently skipped section number 10. | Looks like a missing section. | A section 10 line now says the report was shown above. |

### Presentation issues (fixed by the redesign)

- **Line widths:** explanation lines up to 508 characters; 190 lines over 120 characters in one scenario.
- **Over-wide tables:** section 5 was 224 characters wide and section 9 was 311.
- **Repetition:**
  - the order rule was repeated for every question (47 times);
  - the same "next step" sentence was repeated under every career (16 times in the all-low report);
  - "a note only" was repeated per career.
- **Wrapping:** a wrapped group heading produced a line starting with "- interests can change", which reads like a bullet.
- **Ordering:** leading directions and their reasons were not first, and evidence coverage was hard to find.

### Design limitations (not changed; documented)

| # | Severity | Evidence | Why it matters |
|---|---|---|---|
| L-1 | High | A student who answers 4 to everything leans to the high pole of all 6 work styles (every work-style item served was keyed high). Careers whose typical style is the low pole then show "your answers lean the other way". | Acquiescence: work-style notes reflect agreement, not preference (#6). |
| L-2 | Medium | Each thinking note rests on exactly one answer (construct cap 1), yet reads "sounds like you". | A first impression is shown as a trait. The report now gives answer counts. |
| L-3 | Medium | "Less reflected" can come from one answer (10 careers after an early stop at 15 questions). | Now always labelled a weak signal; the rule itself is #25. |
| L-4 | Medium | "Not tried yet" in a core area gives "worth exploring", the same as middle answers. | Unfamiliar and lukewarm are merged by the R2.1 rule. |
| L-5 | High | Frontend, Backend and Full Stack share core areas; 0 of 16 comparison questions exist. | These careers cannot be told apart. |
| L-6 | Medium | Uniform answering (all 4 or all 5) puts all 16 careers in the strongest band. | The report states "no clear preference", but the bands are unchanged (#25). |
| L-7 | Medium | Consistent answers use about 47–50 questions with large overlap between students (D-12). | Weak adaptivity. |

### Pending owner decisions (not resolved here)

- **#25:** D1, D5 and D6 rules.
- **#1:** stage sizes.
- **#23:** deferral.
- **#14:** release threshold and review-record format.
- **#22:** early-finish offer.
- **RD-7:** "not tried yet" placement.
- **#6:** work-style interpretation.
- **D-12:** `lowSingleAnswerRecheck`.
- **Comparison questions:** content and use.

## What this audit does not show

Internal consistency is not validity. The rules are applied exactly as written, but nothing here shows that the rules, questions or groups are valid, reliable or fair for students.
