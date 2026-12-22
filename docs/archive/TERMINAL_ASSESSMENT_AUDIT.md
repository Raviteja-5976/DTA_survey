# DevTrack Terminal Assessment — Final End-to-End Audit

## Verdict: PASS WITH LIMITATIONS

The terminal assessment completed successfully in five scripted answer-pattern runs and an invalid-input run. It presented 20 questions with 4 options each, accepted 20 answers, used the configured adaptive selector, and printed the real report. The default output is a concise student-facing report; the actual detailed calculation trace is available with `npm.cmd run assess:terminal -- --trace`. TypeScript lint, all 51 tests, and the Vite production build passed in the latest validation. The build emitted a `node:crypto` browser-compatibility warning, and no browser end-to-end success is claimed.

## Scope and implementation

The command `npm run assess:terminal` is wired in [`package.json`](../../package.json) to the existing [`scripts/explain-assessment.ts`](../../scripts/explain-assessment.ts). No second runner or fake scoring path was introduced.

The runner:

1. Calls `createAssessmentEngine()` from [`src/index.ts`](../../src/index.ts), which loads the checked JSON configuration and wires the decision tree, adaptive selector, scorers, report generator, and in-memory session store.
2. Calls `startAssessment()` and displays the engine-assigned current question. Each question is printed with all four configured option IDs and labels. The terminal accepts `1`–`4` and maps that number to the corresponding option in the actual question record.
3. Submits the answer through `submitAnswer()`. The engine assigns the next question. After common answer 14, the engine analyzes the common evidence and selects six adaptive questions; the runner prints the engine-returned IDs and selection explanations.
4. Calls `completeAssessment()` after answer 20. The completed report remains the source of the final scores and confidence values.
5. Prints the completed report in the default student-facing format. With `--trace`, it also re-runs the configured answer scorer on the session's stored answers only to display actual per-answer and dimension trace values. It does not replace the report's career results.

The runner also reads internal diagnostic outputs (`engine.deps` and `getAdaptiveSelectionExplanations`) because the requested terminal trace includes values that are not in the public report. These diagnostics are local terminal output; they are not public API or student-facing UI output.

## Algorithm audit and actual run

The worked example below is an actual run with option number **1** selected for each displayed question. Option numbers map to the question bank's current option IDs; they are not assumed to be the IDs themselves.

### 1. Common question flow and decision-tree analysis

`DeterministicDecisionTree.getNextCommonQuestion()` in [`src/engine/decisionTree.ts`](../../src/engine/decisionTree.ts) sorts common questions by `orderIndex`, then ID, and returns the first unanswered/unasked item. All 14 common questions are asked; none are removed based on answers. `analyzeCommonEvidence()` runs after the 14th common answer and informs adaptive selection; it does not rank or eliminate careers.

For each common answer, the analyzer increments the primary evidence-category count. Its common-phase category accumulator uses the selected option's primary evidence contribution (default `0.8` when missing) and adds positive secondary-category contributions. The returned common strength is:

```text
commonEvidenceStrength[e] =
  round4(categoryContributionSum[e] / primaryAnswerCount[e])
```

The contribution sum is not returned as a separate field. The runner prints the result and answer-level configured contributions; it does not invent a hidden sum. Since secondary contributions are added without increasing the primary-category denominator and this common-phase value is not clamped, it can exceed 1.

For each dimension, common-phase tentative signal is `round4(earned selected-option signals / maximum available signals)` across applicable common suitability questions; if the maximum is zero, the returned value is zero. Existing-knowledge answers do not enter these suitability signals or exploratory career affinities. Raw common earned/possible accumulators are not exposed by `CommonEvidenceAnalysis`; the runner prints the returned tentative signals and observation counts.

Actual common-phase output for the option-1 run:

| Category | Common answers | Common strength |
|---|---:|---:|
| Interest | 4 | 1.1250 |
| Existing knowledge | 2 | 1.0250 |
| Reasoning | 4 | 1.0125 |
| Motivation | 2 | 1.5250 |
| Aspiration | 2 | 1.2750 |

| Common-phase dimension | Tentative signal |
|---|---:|
| logical_thinking | 0.2644 |
| analytical_thinking | 0.3131 |
| creative_expression | 0.2632 |
| design_thinking | 0.3757 |
| attention_to_detail | 0.3533 |
| problem_solving | 0.2241 |
| technical_curiosity | 0.3759 |
| systems_and_infrastructure | 0.2660 |
| quantitative_and_pattern | 0.3054 |
| physical_and_spatial | 0.1338 |
| security_and_risk_mindset | 0.2067 |
| interactive_experience_focus | 0.3559 |

All ten career IDs were present in the decision-tree output's `eligibleCareers`.

### 2. Adaptive selection

`DeterministicAdaptiveSelector.selectAdaptiveBatch()` in [`src/engine/adaptiveSelector.ts`](../../src/engine/adaptiveSelector.ts) requires all 14 common answers, removes already asked questions, and makes six greedy picks. After each pick it updates simulated dimension, evidence-category, and career-pair coverage.

For each remaining candidate:

- **Dimension gap:** average the urgency for its candidate dimensions. For a dimension with `obs` observations, urgency is `(1 / (1 + obs)) × 1.35` when under-explored, otherwise `(1 / (1 + obs)) × 0.7`. A dimension is under-explored if `obs < 3` or the common analysis marked it under-explored.
- **Evidence gap:** for `existing_knowledge`, the primary-category score is `1.25` at zero observations, `0.7` below two, otherwise `0.08`. For suitability categories, zero observations score `1.25`; below target (interest/reasoning 5, motivation/aspiration 4) score `0.9 / (1 + 0.45 × count)`; at/above target score `0.25 / (1 + 0.5 × count)`. Each qualifying secondary category under three observations adds `0.12`.
- **Career distinction:** each metadata career pair gets a prominence from its exploratory affinities relative to the maximum affinity. Explicit close pairs use `max(0.75, prominence)`; other pairs use `prominence × closenessFactor`. Repeated pair coverage applies a diminishing return of `0.35 ^ alreadyCovered`; the candidate's distinction score is the maximum pair value.
- **Total priority:** `round6(0.38 × dimensionGapScore + 0.30 × evidenceGapScore + 0.32 × careerDistinctionScore)`. Exact priority ties are broken by question ID.

The selector returns total priorities and explanations, but not the three component subscores. The terminal labels those component values unavailable rather than reconstructing them.

Actual selected IDs and returned priorities:

| Order | Question | Priority |
|---:|---|---:|
| 1 | Q_A08 | 0.471747 |
| 2 | Q_A12 | 0.427922 |
| 3 | Q_A04 | 0.417863 |
| 4 | Q_A10 | 0.408573 |
| 5 | Q_A01 | 0.379171 |
| 6 | Q_A07 | 0.375014 |

This is the option-1 run only; it is not a fixed sequence.

### 3. Answer scoring and dimension normalization

`DeterministicAnswerScorer.scoreAnswers()` in [`src/scoring/answerScorer.ts`](../../src/scoring/answerScorer.ts) uses the selected option's dimension signal, clamped to `[0,1]`. For each applicable question, the maximum is the largest signal for that dimension among its four options. Suitability totals exclude `existing_knowledge`; that category is kept separate. The normalized suitability score is:

```text
dimensionScore[d] =
  rawPossible[d] > 0
    ? round4(clamp01(rawEarned[d] / rawPossible[d]))
    : 0
```

An applicable answered question is an observation even if its chosen signal is zero. Status is `not_observed` at zero observations; otherwise it is `observed_low_alignment` when no positive signal was selected or the normalized score is below `0.25`; otherwise it is `observed_positive_alignment`.

Actual answer-level example: for `Q_C01`, option `A` supplied `design_thinking` raw signal `0.9000` against that question's maximum `0.9000`. Across the full session, `design_thinking` accumulated `5.1500 / 13.3500`, so `round4(5.15 / 13.35) = 0.3858`; it was observed in 16 questions and labelled `observed_positive_alignment`.

Actual final dimension results:

| Dimension | Earned / possible | Normalized | Observations | Status |
|---|---:|---:|---:|---|
| logical_thinking | 3.9500 / 13.4000 | 0.2948 | 17 | observed_positive_alignment |
| analytical_thinking | 4.4500 / 15.0500 | 0.2957 | 18 | observed_positive_alignment |
| creative_expression | 3.0500 / 9.8500 | 0.3096 | 12 | observed_positive_alignment |
| design_thinking | 5.1500 / 13.3500 | 0.3858 | 16 | observed_positive_alignment |
| attention_to_detail | 3.7000 / 11.5000 | 0.3217 | 15 | observed_positive_alignment |
| problem_solving | 1.9500 / 11.9000 | 0.1639 | 16 | observed_low_alignment |
| technical_curiosity | 5.0500 / 11.7000 | 0.4316 | 14 | observed_positive_alignment |
| systems_and_infrastructure | 3.3500 / 14.5000 | 0.2310 | 17 | observed_low_alignment |
| quantitative_and_pattern | 4.1000 / 12.7500 | 0.3216 | 15 | observed_positive_alignment |
| physical_and_spatial | 1.9000 / 9.5000 | 0.2000 | 11 | observed_low_alignment |
| security_and_risk_mindset | 2.7000 / 11.7000 | 0.2308 | 13 | observed_low_alignment |
| interactive_experience_focus | 4.0500 / 13.4000 | 0.3022 | 16 | observed_positive_alignment |

All 12 dimensions were observed in this run; therefore, it produced no `not_observed` dimension. The runner prints that status explicitly when a dimension has no observations.

### 4. Evidence-category scoring

The answer scorer counts each answer once in its primary category. Final category signal strength is:

```text
round4(clamp01(sum(primary evidence contributions) / category answer count))
```

A missing primary contribution contributes zero. The category-specific dimension scores use the same earned/possible normalization, calculated separately for each category.

Actual final category inputs and outputs:

| Category | Primary values from answers | Calculation | Signal strength |
|---|---|---|---:|
| Interest | 0.9000, 0.9000, 0.9000, 0.9000, 0.9000 | round4(clamp01(4.5000 / 5)) | 0.9000 |
| Existing knowledge | 0.9000, 0.9000 | round4(clamp01(1.8000 / 2)) | 0.9000 |
| Reasoning | 0.9000, 0.9000, 0.9000, 0.9000, 0.8500 | round4(clamp01(4.4500 / 5)) | 0.8900 |
| Motivation | 0.9000, 0.9000, 0.9000, 0.9500 | round4(clamp01(3.6500 / 4)) | 0.9125 |
| Aspiration | 0.9500, 0.9000, 0.9500, 0.9500 | round4(clamp01(3.7500 / 4)) | 0.9375 |

This final scorer metric is distinct from the unclamped common-phase strength above.

### 5. Career compatibility and ranking

`WeightedCareerScorer.scoreCareers()` in [`src/scoring/careerScorer.ts`](../../src/scoring/careerScorer.ts) normalizes each career's positive raw dimension weights by their sum. For each dimension it rounds `studentScore × normalizedWeight` to four decimals; then it sums contributions, clamps and rounds the compatibility score to four decimals, and computes `Math.round(score × 100)`. The score uses suitability dimensions, not career-affinity hints or existing-knowledge answers.

Worked calculation for the top option-1 result, UI/UX and Product Design:

```text
design_thinking:                  0.3858 × 0.2600 = 0.1003
creative_expression:              0.3096 × 0.2200 = 0.0681
interactive_experience_focus:     0.3022 × 0.1900 = 0.0574
attention_to_detail:               0.3217 × 0.1300 = 0.0418
analytical_thinking:               0.2957 × 0.0900 = 0.0266
problem_solving:                   0.1639 × 0.1100 = 0.0180
sum of engine-rounded contributions                     = 0.3122
percentage = round(0.3122 × 100)                        = 31/100
```

The actual top career's separate category support is also returned by the scorer. For example, its interest support uses the career's normalized dimension weights against the interest-specific dimension scores:

```text
0.26×0.7969 + 0.22×0.2885 + 0.19×0.4478
+ 0.13×0.2632 + 0.09×0.3415 + 0.11×0.1884
= round4(clamp01(0.441421)) = 0.4414
```

The `existing_knowledge` support value is a separate context metric; it is not added to compatibility.

Actual report ranking for the option-1 run:

| Rank | Career | Score | Status |
|---:|---|---:|---|
| 1 | UI/UX and Product Design | 31/100 | comparable |
| 2 | Data Science and Analytics | 31/100 | comparable |
| 3 | AI and Machine Learning | 31/100 | comparable |
| 4 | Systems Engineering and OS Development | 30/100 | comparable |
| 5 | Blockchain and Web3 | 29/100 | comparable |
| 6 | Cybersecurity | 28/100 | comparable |
| 7 | Software Development | 28/100 | comparable |
| 8 | Mobile and Game Development | 28/100 | comparable |
| 9 | Robotics and IoT | 26/100 | comparable |
| 10 | Cloud and DevOps | 26/100 | comparable |

The runner showed the following actual student scores, normalized weights, engine-rounded weighted contributions, and summed scores for all ten careers:

```text
#1 UI/UX and Product Design
  design_thinking: 0.3858 × 0.2600 = 0.1003
  creative_expression: 0.3096 × 0.2200 = 0.0681
  interactive_experience_focus: 0.3022 × 0.1900 = 0.0574
  attention_to_detail: 0.3217 × 0.1300 = 0.0418
  analytical_thinking: 0.2957 × 0.0900 = 0.0266
  problem_solving: 0.1639 × 0.1100 = 0.0180
  sum=0.3122 -> 31/100

#2 Data Science and Analytics
  quantitative_and_pattern: 0.3216 × 0.2300 = 0.0740
  analytical_thinking: 0.2957 × 0.2400 = 0.0710
  attention_to_detail: 0.3217 × 0.1900 = 0.0611
  design_thinking: 0.3858 × 0.1100 = 0.0424
  technical_curiosity: 0.4316 × 0.0900 = 0.0388
  problem_solving: 0.1639 × 0.1400 = 0.0229
  sum=0.3102 -> 31/100

#3 AI and Machine Learning
  technical_curiosity: 0.4316 × 0.2200 = 0.0950
  quantitative_and_pattern: 0.3216 × 0.2100 = 0.0675
  analytical_thinking: 0.2957 × 0.2000 = 0.0591
  creative_expression: 0.3096 × 0.1100 = 0.0341
  problem_solving: 0.1639 × 0.1700 = 0.0279
  logical_thinking: 0.2948 × 0.0900 = 0.0265
  sum=0.3101 -> 31/100

#4 Systems Engineering and OS Development
  technical_curiosity: 0.4316 × 0.2300 = 0.0993
  logical_thinking: 0.2948 × 0.1900 = 0.0560
  attention_to_detail: 0.3217 × 0.1600 = 0.0515
  systems_and_infrastructure: 0.2310 × 0.2200 = 0.0508
  security_and_risk_mindset: 0.2308 × 0.0900 = 0.0208
  problem_solving: 0.1639 × 0.1100 = 0.0180
  sum=0.2964 -> 30/100

#5 Blockchain and Web3
  logical_thinking: 0.2948 × 0.2100 = 0.0619
  attention_to_detail: 0.3217 × 0.1900 = 0.0611
  security_and_risk_mindset: 0.2308 × 0.2300 = 0.0531
  systems_and_infrastructure: 0.2310 × 0.1700 = 0.0393
  technical_curiosity: 0.4316 × 0.0900 = 0.0388
  quantitative_and_pattern: 0.3216 × 0.1100 = 0.0354
  sum=0.2896 -> 29/100

#6 Cybersecurity
  attention_to_detail: 0.3217 × 0.2100 = 0.0676
  technical_curiosity: 0.4316 × 0.1500 = 0.0647
  security_and_risk_mindset: 0.2308 × 0.2500 = 0.0577
  analytical_thinking: 0.2957 × 0.1900 = 0.0562
  systems_and_infrastructure: 0.2310 × 0.0900 = 0.0208
  problem_solving: 0.1639 × 0.1100 = 0.0180
  sum=0.2850 -> 28/100

#7 Software Development
  logical_thinking: 0.2948 × 0.2100 = 0.0619
  interactive_experience_focus: 0.3022 × 0.1900 = 0.0574
  attention_to_detail: 0.3217 × 0.1700 = 0.0547
  design_thinking: 0.3858 × 0.1100 = 0.0424
  problem_solving: 0.1639 × 0.2300 = 0.0377
  creative_expression: 0.3096 × 0.0900 = 0.0279
  sum=0.2820 -> 28/100

#8 Mobile and Game Development
  interactive_experience_focus: 0.3022 × 0.2400 = 0.0725
  creative_expression: 0.3096 × 0.2200 = 0.0681
  design_thinking: 0.3858 × 0.1600 = 0.0617
  problem_solving: 0.1639 × 0.1800 = 0.0295
  logical_thinking: 0.2948 × 0.0900 = 0.0265
  physical_and_spatial: 0.2000 × 0.1100 = 0.0220
  sum=0.2803 -> 28/100

#9 Robotics and IoT
  technical_curiosity: 0.4316 × 0.2000 = 0.0863
  physical_and_spatial: 0.2000 × 0.2700 = 0.0540
  systems_and_infrastructure: 0.2310 × 0.1500 = 0.0347
  logical_thinking: 0.2948 × 0.1100 = 0.0324
  problem_solving: 0.1639 × 0.1800 = 0.0295
  creative_expression: 0.3096 × 0.0900 = 0.0279
  sum=0.2648 -> 26/100

#10 Cloud and DevOps
  systems_and_infrastructure: 0.2310 × 0.2500 = 0.0578
  attention_to_detail: 0.3217 × 0.1700 = 0.0547
  logical_thinking: 0.2948 × 0.1800 = 0.0531
  technical_curiosity: 0.4316 × 0.0900 = 0.0388
  problem_solving: 0.1639 × 0.2000 = 0.0328
  security_and_risk_mindset: 0.2308 × 0.1100 = 0.0254
  sum=0.2626 -> 26/100
```

The terminal also prints all ten exact 0–1 scores, the five category-support values for every career, and each career explanation. Example category-support output (interest / existing knowledge / reasoning / motivation / aspiration):

| Career | Interest | Knowledge context | Reasoning | Motivation | Aspiration |
|---|---:|---:|---:|---:|---:|
| UI/UX and Product Design | 0.4414 | 0.7800 | 0.2148 | 0.4226 | 0.1317 |
| Data Science and Analytics | 0.3355 | 0.3000 | 0.4150 | 0.1916 | 0.3796 |
| AI and Machine Learning | 0.3095 | 0.4022 | 0.3539 | 0.1684 | 0.4780 |
| Systems Engineering and OS Development | 0.2793 | 0.2378 | 0.3686 | 0.2996 | 0.2779 |
| Blockchain and Web3 | 0.2047 | 0.0500 | 0.4125 | 0.3211 | 0.2860 |
| Cybersecurity | 0.2410 | 0.1933 | 0.3957 | 0.3068 | 0.2512 |
| Software Development | 0.3368 | 0.6200 | 0.2442 | 0.3655 | 0.1880 |
| Mobile and Game Development | 0.3538 | 0.9100 | 0.1201 | 0.3715 | 0.2413 |
| Robotics and IoT | 0.2260 | 0.6511 | 0.1829 | 0.1968 | 0.4517 |
| Cloud and DevOps | 0.2275 | 0.2500 | 0.3146 | 0.2988 | 0.2621 |

### 6. Confidence and ranking clarity

`EvidenceConfidenceEstimator.estimateCareerConfidence()` and `.estimateOverallConfidence()` in [`src/scoring/confidenceEstimator.ts`](../../src/scoring/confidenceEstimator.ts) use:

- Weighted dimension coverage with observation bands: 0 observations → `0`; 1–2 → `0.18`; 3–4 → `0.36`; 5–7 → `0.54`; 8–10 → `0.72`; 11–13 → `0.86`; 14+ → `1.00`.
- Per suitability answer, sum the career's normalized weights for measured dimensions. An answer contributes to evidence volume/category reach only when this applicable weight is at least `0.25`.
- `volumeRatio = clamp01(applicableWeightSum / 12)`.
- `categoryReach = observed suitability categories / 4`.
- `evidenceDepthRatio = clamp01(0.65 × volumeRatio + 0.35 × categoryReach)`.
- `baseCoverage = 0.55 × dimensionCoverageRatio + 0.45 × evidenceDepthRatio`.
- For each weighted dimension with at least three comparable probes, compute selected-signal/max-signal ratios, population standard deviation, and `dispersion = clamp01(1 − stdDev × 1.85)`. If the mean is below `0.20`, apply `0.50 + 0.50 × clamp01(mean / 0.20)`; otherwise the guard is `1.00`. Dimension consistency is dispersion times this guard.
- Consistency is measured only with at least 3 suitability answers, at least `min(3, expected weighted dimensions)` measurable dimensions, and at least `0.60` of normalized career weight measurable. Measured confidence is `round4(clamp01(baseCoverage × (0.28 + 0.72 × consistencyScore)))`; otherwise it is `round4(min(0.42, baseCoverage × 0.70))`.
- Confidence levels are high at `0.72+`, moderate at `0.45+`, low below `0.45`. Overall confidence averages the top three career confidence scores and caps at `0.42` if any top-three career lacks measured consistency.
- Ranking clarity is separate from evidence sufficiency: `0.45 × clamp01((top1 − top2) / 0.10) + 0.55 × clamp01((top1 − top4) / 0.22)`.

Actual per-career report outputs for the option-1 run:

| Rank | Career confidence | Coverage ratio | Weighted dimensions observed | Consistency score |
|---:|---:|---:|---:|---:|
| 1 | 0.3942 | 0.9692 | 6/6 | 0.1680 |
| 2 | 0.4124 | 1.0000 | 6/6 | 0.1839 |
| 3 | 0.4144 | 0.9846 | 6/6 | 0.1916 |
| 4 | 0.4138 | 0.9874 | 6/6 | 0.1899 |
| 5 | 0.4093 | 0.9678 | 6/6 | 0.1899 |
| 6 | 0.4202 | 0.9650 | 6/6 | 0.2062 |
| 7 | 0.4141 | 0.9874 | 6/6 | 0.1903 |
| 8 | 0.4094 | 0.9538 | 6/6 | 0.1945 |
| 9 | 0.4283 | 0.9496 | 6/6 | 0.2230 |
| 10 | 0.4327 | 0.9846 | 6/6 | 0.2172 |

All ten in this run had `consistencyStatus: measured`, while their evidence label remained `Limited evidence`. Overall confidence was `0.4070`; this is the mean of the top three indices `(0.3942 + 0.4124 + 0.4144) / 3`. For ranking clarity, top scores were `0.3122`, `0.3102`, and `0.2964` at ranks 1, 2, and 4: gaps were `0.0020` and `0.0158`, yielding `0.45×(0.0020/0.10) + 0.55×(0.0158/0.22) = 0.0485` after rounding.

The report does not expose `volumeRatio`, `categoryReach`, `evidenceDepthRatio`, `baseCoverage`, or per-dimension standard deviations/means. The runner prints their formulas and explicitly labels these numerical intermediates unavailable; it does not reconstruct or invent them.

### 7. Report and explanations

`ExplainableReportGenerator.generateReport()` in [`src/reporting/reportGenerator.ts`](../../src/reporting/reportGenerator.ts) returns the top three directions and all ten career results, dimension/evidence profiles, confidence, further-exploration notes, and methodology disclaimer. The career scorer orders results by compatibility descending, with career ID as the tie-breaker.

The engine builds each plain-language explanation from positive top dimension contributions, the strongest suitability-category support values (threshold `0.35`, up to two), and a provisional qualifier when applicable. The option-1 run's actual leading explanation was:

> UI/UX and Product Design (31/100 exploratory fit): Your answers showed noticeable alignment in Design Thinking and Human Empathy, Creative Expression, Interactive and Everyday Product Focus. Most of this alignment came through your interest and motivation answers. Designing digital products that feel clear, welcoming, accessible, and effortless to use.

The terminal output emitted 10 final ranking rows and 10 explanation lines. It also printed the 20-answer total, six adaptive IDs, confidence/ranking clarity, and per-dimension observation statuses.

## Reliability and runtime test results

Each scripted pattern ran the exact command `npm run assess:terminal`; the numbers below are observed output, not Vitest tests. All five runs displayed 20 question prompts and 80 option rows, accepted 20 answers, and produced 10 career results.

| Input pattern | Adaptive IDs selected by engine | Actual leading career / score |
|---|---|---|
| All option 1 | Q_A08, Q_A12, Q_A04, Q_A10, Q_A01, Q_A07 | UI/UX and Product Design — 31/100 |
| All option 2 | Q_A04, Q_A08, Q_A16, Q_A15, Q_A10, Q_A01 | UI/UX and Product Design — 39/100 |
| All option 3 | Q_A12, Q_A06, Q_A15, Q_A04, Q_A16, Q_A07 | Robotics and IoT — 40/100 |
| All option 4 | Q_A10, Q_A03, Q_A16, Q_A07, Q_A12, Q_A09 | Cloud and DevOps — 41/100 |
| Mixed 1,2,3,4 repeated | Q_A16, Q_A07, Q_A04, Q_A06, Q_A10, Q_A08 | UI/UX and Product Design — 37/100 |

Every selection contained six unique IDs. The five runs had distinct session IDs, adaptive selections varied, and full ranking signatures differed. A same-process isolation check started two sessions on one engine instance, submitted one answer to the first, and observed progress `1` versus `0` in the second.

An invalid-input run supplied `x`, `0`, and `5`, followed by 20 valid option-2 answers. The runner rejected all three invalid values with its validation prompt, then completed with 20 accepted answers and 10 career results. It did not silently accept or count invalid input.

Source inspection confirmed final career output iterates `completion.report.allCareerResults`; career names, scores, evidence support, confidence, and explanations are not hardcoded in the runner.

## Validation and limitations

- `npm run lint` (`tsc --noEmit`): **passed**.
- Five full scripted `npm run assess:terminal` runs: **passed**.
- Invalid-input retry flow: **passed**.
- Same-engine session isolation check: **passed**.
- Optional `--trace` mode: **passed**, including 20 answer trace rows and all trace sections.
- `npm test -- --run`: **passed; 5 test files and 51 tests**.
- `npm run build`: **passed; production assets were generated**. Vite warned that `node:crypto` was externalized for browser compatibility.
- Browser verification and Vite development-server startup were **not run**. A successful bundle does not establish that the dashboard works in a browser.

The common-phase `evidenceStrengths` values can exceed 1 because that decision-tree aggregation includes secondary contributions over primary-category counts and does not clamp its result. Final answer-scorer category signal strengths are a separate clamped calculation. Confidence component values noted as unavailable above remain unavailable; the runner does not fabricate them. Earlier validation records reported a Rolldown native-binding policy block; the latest test and build commands succeeded, and no security control was bypassed.

## Files changed and command

The terminal presentation update modified the runner and directly related documentation. No question, mapping, weight, scoring, algorithm, or dashboard files were modified.

Start a live assessment in the VS Code terminal with:

```powershell
npm.cmd run assess:terminal
```

Add `-- --trace` when a detailed calculation trace is needed.
