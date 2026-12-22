# DevTrack V2: response-quality and evidence-quality check

**Status:** implemented and tested, **PROVISIONAL**. Version `v2-response-quality-0.2-provisional`, revised on 2026-12-20 by the assessment-quality correction sprint. The thresholds are developer choices, not research findings, and are waiting for Anna's decision **RQ-1**.

**Code:** `src/v2/adaptive/responseQuality.ts`. It is used by `buildAdaptiveReport` and `renderAdaptiveReport` in `src/v2/adaptive/report.ts`.

**Tests:**
- `tests/v2/adaptive/responseQuality.test.ts` (38 tests);
- `tests/v2/adaptive/careerEvidenceSupport.test.ts` (4 tests);
- the early-sign tests in `tests/v2/adaptive/releaseSafetyAndHonesty.test.ts`;
- the test changes disclosed in §6.

**Date:** 2026-12-20. The change history is in `docs/archive/V2_FINAL_ASSESSMENT_QUALITY_CORRECTION_REPORT.md`.

---

## 1. What it is for

Before this check, a student who answered at random could get a confident report, for example "Leading directions: ML Engineer", with no warning (audit H-1). Version 0.1 added the check. Version 0.2 corrects four problems found by `docs/archive/V2_FINAL_INDEPENDENT_VERIFICATION.md`:
- **F-1:** random answering still named careers in about half of sessions;
- **F-2:** liking some activities in an area more than others was treated as a contradiction;
- **F-3:** liking both sides of a work-style dimension was treated as a contradiction;
- **F-4:** explanations quoted the interest scale even for statements about the student.

The check decides how much confidence the report may express:

| Verdict | When | What the report does |
|---|---|---|
| `adequate` | none of the rules below fire | suggests directions as usual |
| `limited` | many skips; a few opposite answers; answers that differ in degree as much as unconnected answers would, but none opposite; too few comparisons to check; leading directions resting on single answers; or more than 5 careers in the top group | still suggests directions, marked **tentative**, with the reasons |
| `no_clear_preference` | every interest area got the same status, or almost every answer was identical while every answered area had the same status | suggests **no** direction; every career is still listed |
| `inconclusive_insufficient` | fewer than half the interest areas have a rated answer | suggests **no** direction; says this is not a negative result |
| `inconclusive_contradictory` | many topics got opposite answers | suggests **no** direction; says this is not a judgement of the student |
| `inconclusive_inconsistent` (new in 0.2) | answers about the same topics agree no more often than unconnected answers would, **and** at least one topic got opposite answers | suggests **no** direction; says this is not a judgement of the student |

When no direction is suggested, the careers that the bands placed in "stronger" or "promising" are still shown. They appear under **"NOT SUGGESTED – these groups come from answers that cannot support a suggestion"**, so nothing is hidden. Early-sign lines are also withheld, because they appear only when directions may be shown.

## 2. How answers are compared (0.2)

**What counts as a topic.** A *topic* is one interest area, thinking style or work-style dimension. Answers are compared only with answers to statements on the **same side** of that topic.

Each work-style statement describes one side only, such as "I like working alone" or "I like working with others". So liking both sides is a **mixed preference**, not a contradiction. The report says "both … sound like you (a mixed preference, which is common; not a contradiction)". Career work-style notes say "you described both sides as like you". Rating both sides low is shown as "neither … clearly sounds like you".

**How the answers about one side of a topic are classed** (`classifyTopicAnswers`):

| Class | Example (interest scale) | Counts as a conflict? | Shown to the student as |
|---|---|---|---|
| consistent | "Quite a lot" and "Very much" | no | — |
| varied (normal variation) | "Somewhat" and "Very much" | no | — |
| mixed interest | "A little" and "Very much" | **no** | "you rated some activities here much higher than others (mixed interest, not a contradiction)" |
| contradictory | "Not at all" and "Quite a lot" or "Very much" | **yes** | "your answers about this area pointed in opposite directions" |
| insufficient | a single answer | not compared | — (the session-level rule Q1 covers missing evidence) |

**Why only the bottom answer against an answer above the middle counts.** Only that pair has labels that say opposite things. "A little" still expresses some interest. This rule follows from the wording of the scale; it is not a research finding.

**Agreement.** Across all same-topic, same-side pairs of answers, the check counts how many pairs are within one step of each other. It compares that with the share that unconnected answers would reach by chance on the same scale: (3k − 2) / k² for a k-point scale, which is 13 of 25 pairs (52%) on a 5-point scale. That figure is arithmetic. The margin above it (Q6) is a developer choice.

## 3. The rules

The exact values are in `RESPONSE_QUALITY_RULES`.

| Rule | Signal | Threshold (PROVISIONAL) | Effect |
|---|---|---|---|
| Q1 | Too little usable evidence | fewer than 50% of the 15 interest areas have a rated answer | inconclusive (insufficient) |
| Q2 | Many contradictions | at least **3** contradictory topics **and** at least **30%** of the topics with two or more comparable answers | inconclusive (contradictory) |
| Q6 | Answers do not agree more than chance | at least **6** comparisons; agreeing share **≤ chance + 0.15**; **and** at least 1 contradictory topic | inconclusive (inconsistent) |
| Q2b | Some contradictions | 2 or more contradictory topics, below Q2 and not Q6 | tentative |
| Q6b | Answers vary within topics | Q6's agreement condition with **no** contradictory topic (e.g. mixed interest in many areas) | tentative; nothing withheld |
| Q7 | Consistency could not be checked | fewer than 6 comparisons | tentative |
| Q3 | Identical answers | at least 12 rated answers, at least 90% using one answer, **and** every answered area has the same status | no clear preference |
| Q4 | Many skips | at least 40% of the questions used for results skipped | tentative |
| Q5 | Weak or undifferentiated lead | every leading career rests on a single answer, or more than 5 careers share the top group | tentative |

**Order of the verdicts.** Insufficient, then contradictory, then inconsistent, then no clear preference, then limited, then adequate.

**Why Q6 needs a contradiction as well as low agreement.** Low agreement alone also describes a student who likes some activities in many areas much more than others. That is legitimate, so it only makes the result tentative (Q6b). In a session whose other answers agree, one unusual answer cannot make the result inconclusive: Q6 also needs agreement no better than chance across at least 6 comparisons.

## 4. Limits, enforced by tests

- **Bands never change.** A test recomputes the bands with the D6 rule and compares them. Question selection is untouched: this module reads a finished session.
- **The student is never described.** No output contains "careless", "dishonest", "lazy" or "random answers". Findings describe the answers.
- **It is not a score.** One label for the whole session, the same for every career. The report contains no percentages, so findings give counts ("within one step in 7 of 15 comparisons").
- **It is deterministic,** and independent of the order of careers.
- **Insufficient, contradictory and inconsistent are separate** verdicts, with separate wording.
- **Explanations quote the scale the student saw.** Interest questions use "Not at all" and "Quite a lot"; statements about the student use "Not like me at all" and "Quite like me". When both scales are involved, each is named with its kind of question.

## 5. What the synthetic results show, and do not show

These are synthetic respondents, not students. The figures show only that the rules separate the patterns they were designed to separate. They are **not** a detection rate, a false-positive rate or evidence of validity. "Before" means version 0.1, re-run from a copy of the start-of-sprint code that matches its recorded hash.

**Calibration set:** 200 seeds per type, development policy `dev-draft`, engine seed `calib`.

| Synthetic respondent | Config A, 0.1 → 0.2 | Config B, 0.1 → 0.2 |
|---|---|---|
| Random, 10% skips and 10% "not tried yet" | adequate 30 → 19; limited 70 → 38; inconclusive 100 → 143 | adequate 28 → 18; limited 63 → 32; inconclusive 109 → 150 |
| Random, no skips | adequate 7 → **10**; limited 86 → 23; inconclusive 107 → 167 | adequate 8 → **17**; limited 90 → 23; inconclusive 102 → 160 |
| Consistent, ±1 noise around "somewhat" | adequate 193 → 191; limited 7 → 9 | adequate 185 → 182; limited 15 → 18 |
| Consistent, two liked areas, ±1 noise | adequate 200 → 196; limited 0 → **4** | adequate 200 → 195; limited 0 → **5** |
| Unusual but consistent (half the areas top, half bottom) | limited 200 → 200 | limited 200 → 200 |

**Named directions in complete rendered reports:** the scenarios of verification finding F-1 (engine seed `verify`, respondents `v0`–`v199`), plus 200 random sessions with no skips.

| Scenario | Config A, 0.1 → 0.2 | Config B, 0.1 → 0.2 |
|---|---|---|
| F-1 seeds: any leading direction named | **98 → 58** | **112 → 55** |
| F-1 seeds: named without a tentative mark | 32 → 24 | 25 → 19 |
| F-1 seeds: exactly one career named | 6 → 6 | 10 → 4 |
| F-1 seeds: early-sign line shown | 29 → 18 | 37 → 18 |
| No skips: any leading direction named | 104 → 24 | 115 → 32 |
| No skips: named without a tentative mark | 4 → 4 | 2 → **10** |

**Legitimate patterns:**
- selective interest ("A little" vs "Very much") in 2, 4, 6 or 15 areas: was limited, limited, inconclusive, inconclusive; now adequate, adequate, limited, limited, with 0 conflicts;
- both sides of every work-style dimension endorsed: was limited in 10 of 15 sessions in both configurations; now adequate in 15 of 15.

**What these figures mean:**
- **Random answering is mostly, but not fully, contained.** In these sets, 71–75% of random sessions with skips, and 80–88% without skips, are now inconclusive. Of the rest, most are tentative.
- **A residual remains.** 58 (A) and 55 (B) of the F-1 sessions still name a direction, and 24 and 19 do so without a tentative mark. In these sessions the answers about each topic happen to agree. With about two questions per topic, the check cannot tell such a session from a real student's. No rule based on these answers can.
- **The F-2 correction pulls in the other direction.** Random sessions whose only differences were "A little" against "Very much" were previously tentative and are now adequate. That is why the random, no-skip "adequate" count rose (A 7 → 10, B 8 → 17; named without a tentative mark 2 → 10 in B). This is the price of not penalising selective interest.
- **A small cost for consistent respondents.** 4–5 of 200 "two liked areas" respondents, and a few more "somewhat" respondents, are now tentative, because their few same-topic answers differed in degree. None is inconclusive.
- **Another cost.** In 5 (A) and 7 (B) of 200 synthetic sessions with ±1 noise plus one deliberately opposite answer, the result is now inconclusive. In those sessions the opposite answer already changes the area to "mixed", so no career was named either way.
- **A real pilot is needed** to know how real students behave (`docs/v2/V2_VALIDATION_METRICS.md`, M-RQ).

## 6. Test changes (disclosed)

| Test | Change | Why |
|---|---|---|
| `stagesAndUniform.test.ts`, "all-high…" (0.1) | expected sentence ends "…suggests no direction."; new assertions | audit M-4 |
| `releaseSafetyAndHonesty.test.ts` (0.1) | 85%-skipped session expects "not suggested" instead of an early sign | insufficient evidence is inconclusive |
| `releaseSafetyAndHonesty.test.ts` (0.2) | that test **retitled** ("with too few answers, a single-answer career is withheld…"); assertions unchanged. A **new** positive test checks the rendered early-sign line, the EARLY SIGNS group and its placement | verification F-5: the old title described a path no longer tested |
| `responseQuality.test.ts` (0.2) | 21 tests added; none of the 17 existing tests changed | F-1 to F-4 |

## 7. Decisions for Anna

- **RQ-1 (still open):** accept, change or replace the thresholds in §3, including the new Q6 margin (0.15), the 6-comparison minimum and the contradiction definition in §2. Before any pilot.
- **RQ-2 (new):** whether a result marked tentative (`limited`) should name careers at all. Today it does, marked "tentative". Not naming them would remove most of the remaining random-session names, but would also stop naming careers for students who skipped a lot or stopped early.
- **#22 (existing):** whether the terminal offers to finish early after a run of skips. The mechanism exists (`--offer-finish-after <n>`) but has no default.
- **Fixed-form path:** the fixed-form report (`src/v2/reporting`) makes no leading suggestion and has no response-quality check. Decide whether it should have one.
