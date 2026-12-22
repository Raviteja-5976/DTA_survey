# DevTrack V2: validation and pilot metrics (definitions)

**Status:** definitions only, 2026-12-20. **No values exist, because there is no pilot data.** Targets and thresholds are blank on purpose. They are set in advance by Anna and the measurement specialist (`docs/v2/V2_PSYCHOMETRIC_VALIDATION_PLAN.md`, PV-1).
**Code:** `src/v2/analysis/pilotMetrics.ts` computes the descriptive metrics marked ✔ from session records, which contain no personal data. It is tested on synthetic sessions only (`tests/v2/pilotMetrics.test.ts`).

## 1. Session metrics

| ID | Metric | Definition | Computed by | Target |
|---|---|---|---|---|
| M-COMP | Completion rate | `completed / (sessions − excludedMismatched)` | ✔ `pilotMetrics` | to be set |
| M-ABAN | Abandonment points | distribution of `stopPositions` (questions shown when the student stopped) | ✔ | to be set |
| M-LEN | Session length | min, median and max questions shown | ✔ `questionsShown` | to be set |
| M-RQ | Response-quality verdicts | count of each verdict (`adequate`, `limited`, `no_clear_preference`, `inconclusive_insufficient`, `inconclusive_contradictory`, `inconclusive_inconsistent`) | ✔ `verdicts` | to be set; review the facilitator notes for each inconclusive session |
| M-DIFF | Career differentiation | distribution of the size of the top group shown to the student (0 when none is suggested) | ✔ `leadingGroupSizes` | to be set |
| M-TIME | Time to complete | from the facilitator log; the software records no times | facilitator | to be set |

## 2. Item metrics

| ID | Metric | Definition | Computed by |
|---|---|---|---|
| M-ITEM-S | Skip rate per item | `skipped / shown` | ✔ `items` |
| M-ITEM-U | "Not tried yet" rate per item | `notTriedYet / shown` | ✔ |
| M-CLAR | Clarity | proportion of students who name the item as confusing (feedback form Q1), plus cognitive-interview findings | manual |
| M-MISS | Missing-data pattern | M-ITEM-S and M-ITEM-U by area and by position in the session | ✔ data; analysis manual |
| M-FIT | Fit to area | from the calibration model (validation plan §3) | specialist |
| M-DIF | Differential functioning | validation plan §6 | specialist; needs consented group data that `pilotMetrics` does not hold |

## 3. Decision rules for questions

These apply only **after** the thresholds are set.

| Outcome | Rule (fill in) |
|---|---|
| Keep | no criterion in validation plan §7 is met |
| Revise | clarity, skip-rate or fit criterion met, and the content is still wanted → new version, new expert review |
| Retire | revision failed, duplicate, or differential functioning that cannot be fixed |

## 4. Report metrics

| ID | Metric | Source |
|---|---|---|
| M-REP | Report understood (feedback form Q3 and Q4) and not read as a test or verdict (debrief) | feedback, debrief |
| M-HARM | Any report of feeling judged or discouraged (feedback Q2, incident log) | feedback, log; **stop rule** in pilot protocol §9 |

## 5. What these metrics cannot show

Completion, clarity and verdict rates show whether the tool *works as software and is understood*. They are **not** evidence that suggested directions are correct, reliable or fair. That needs the studies in the validation plan.
