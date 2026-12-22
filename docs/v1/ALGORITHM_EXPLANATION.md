# Algorithm Explanation

This document describes the current implementation in plain language. The engine is deterministic: the same configuration and answer sequence produce the same adaptive selections, scores, and ranking. These results are exploratory heuristics, not probabilities or validated career predictions.

## Assessment flow

The engine asks all 14 common questions in `orderIndex` order. After the last common answer, it analyzes the evidence and selects six unique questions from the 16-question adaptive pool. It then scores the 20 answers, returns all 10 careers, and generates a report.

The common flow does not branch or eliminate career families. The decision-tree module's conditional-rule helpers exist, but the current common-question path asks the full common set.

**Source:** [`getNextCommonQuestion` and `analyzeCommonEvidence`](../../src/engine/decisionTree.ts); lifecycle orchestration in [`assessmentEngine.ts`](../../src/engine/assessmentEngine.ts).

## 1. Common-answer analysis

After the 14 common answers, `DeterministicDecisionTree.analyzeCommonEvidence()`:

- Counts each answer under its primary evidence category.
- Tracks applicable suitability observations for each dimension, including a zero selected signal when the question measured that dimension.
- Calculates tentative dimension ratios from the selected signals and each question's maximum available signal.
- Sums non-knowledge career-affinity hints to find career pairs that may need clarification.
- Marks evidence categories and dimensions that are under-explored.
- Keeps all 10 careers eligible.

The common-phase `evidenceStrengths` is an intermediate: it divides primary and positive secondary contributions by the primary-category answer count. It is not clamped and can exceed 1. It is not the final evidence-category score or a career compatibility input.

## 2. Adaptive question selection

`DeterministicAdaptiveSelector.selectAdaptiveBatch()` requires all common answers, filters already asked questions, and makes six greedy picks. After each pick it updates simulated dimension, evidence-category, and career-pair coverage before scoring the remaining candidates.

For each candidate:

### Dimension gap

For each candidate dimension, with `obs` simulated observations:

```text
urgency = (1 / (1 + obs)) * (1.35 if under-explored, otherwise 0.70)
dimensionGapScore = average(urgency for candidate dimensions)
```

A dimension is under-explored when it has fewer than three observations or the common analysis marked its signal as ambiguous.

The common analysis marks a career pair close when both affinities are competitive relative to the strongest affinity and their gap is at most `max(0.75, 0.35 * maxAffinity)`. Its competitiveness checks are `affinity(c1) >= 0.35 * maxAffinity` and `affinity(c2) >= 0.25 * maxAffinity`.

### Evidence-category gap

For `interest`, `reasoning`, `motivation`, and `aspiration`, the target counts are 5, 5, 4, and 4:

```text
if count == 0:       1.25
else if count < target:
                     0.90 / (1 + count * 0.45)
else:                0.25 / (1 + count * 0.50)
```

For `existing_knowledge`, the corresponding values are `1.25` at zero observations, `0.70` below two, and `0.08` otherwise. A qualifying secondary category with fewer than three observations adds `0.12`.

### Career distinction and total priority

Candidate metadata lists career pairs that a question can help distinguish. The selector scores pair prominence and closeness; repeated coverage is reduced by `0.35 ** alreadyCovered`. For a pair marked explicitly close, its base value is at least `0.75`; otherwise it uses prominence multiplied by closeness. The candidate's distinction score is the largest pair value.

```text
maxAffinity = max(0.001, all common-answer career affinities)
prominence = (affinity(c1) + affinity(c2)) / (2 * maxAffinity)

if prominence > 0:
  closenessFactor = max(0.25, 1 - abs(affinity(c1) - affinity(c2)) / maxAffinity)
else:
  closenessFactor = 0

diminishingReturn = 0.35 ** alreadyCovered
basePairValue =
  max(0.75, prominence)       if the common analysis marked the pair close
  prominence * closenessFactor otherwise
pairValue = basePairValue * diminishingReturn
careerDistinctionScore = maximum pairValue for the candidate
```

```text
priority =
  round6(
    0.38 * dimensionGapScore
    + 0.30 * evidenceGapScore
    + 0.32 * careerDistinctionScore
  )
```

Priority ties are resolved by ascending question ID. The six returned questions are unique because each selected question is removed from the remaining pool.

**Source:** [`DeterministicAdaptiveSelector.selectAdaptiveBatch`](../../src/engine/adaptiveSelector.ts).

## 3. Answer and dimension scoring

`DeterministicAnswerScorer.scoreAnswers()` looks up each submitted question and selected option in the configured bank. It uses `dimensionSignals` for suitability scoring; career-affinity hints are not added to final scores.

For each dimension, the question's possible signal is the largest signal offered by any of its options. Only `interest`, `reasoning`, `motivation`, and `aspiration` contribute to suitability totals. `existing_knowledge` is counted separately.

```text
rawEarned(d)   = sum(selected option signals for d)
rawPossible(d) = sum(maximum option signals for d)

normalizedScore(d) =
  if rawPossible(d) > 0:
    round4(clamp01(rawEarned(d) / rawPossible(d)))
  else:
    0
```

An answered suitability question is an observation when its maximum possible signal for that dimension is greater than zero, even when the learner selected an option with signal zero. Each dimension receives one of these statuses:

- `not_observed`: no applicable suitability question was answered.
- `observed_low_alignment`: at least one observation, but no positive selected signal or the normalized score is below `0.25`.
- `observed_positive_alignment`: a positive selected signal and a normalized score of at least `0.25`.

Read the status alongside the numeric score. A zero score with `not_observed` means the session collected no evidence for that dimension.

**Source:** [`DeterministicAnswerScorer.scoreAnswers`](../../src/scoring/answerScorer.ts).

## 4. Evidence-category calculations

Each answer is attributed once to its question's primary evidence category. For every category, the report includes:

- The count of answers in that category.
- The average selected-option contribution to that primary category, with missing contributions treated as zero and the result clamped to `[0, 1]`.
- Category-specific normalized dimension scores, calculated with the same earned/possible method but using only answers in that category.

`existing_knowledge` remains a separate baseline. It does not enter the suitability dimension totals or the career compatibility formula. The configured `evidenceCategoryMultipliers` are not applied by the current compatibility scorer.

**Source:** [`DeterministicAnswerScorer.scoreAnswers`](../../src/scoring/answerScorer.ts).

## 5. Career compatibility and ranking

For each career, the scorer normalizes its positive configured dimension weights so they sum to one:

```text
normalizedWeight(c, d) = positiveWeight(c, d) / sum(positive weights for c)

contribution(c, d) =
  round4(normalizedScore(d) * normalizedWeight(c, d))

compatibilityScore(c) =
  round4(clamp01(sum(contribution(c, d) for weighted dimensions)))

compatibilityPercentage(c) = Math.round(compatibilityScore(c) * 100)
```

The scorer rounds each dimension contribution before adding it. It then sorts all careers by compatibility score, highest first; ties are broken by ascending career ID. No career is removed for missing evidence.

For each career and each evidence category, the report also includes a separate category-support value: the clamped, rounded weighted sum of that category's dimension scores. This value explains the evidence profile and is not added to compatibility.

**Source:** [`WeightedCareerScorer.scoreCareers`](../../src/scoring/careerScorer.ts); raw weights are in [`careerWeights.json`](../../data/careerWeights.json).

## 6. Evidence confidence and ranking clarity

Confidence measures evidence sufficiency, not career suitability. The estimator does not use compatibility gaps to increase or decrease evidence confidence.

### Dimension observation coverage

For each positively weighted career dimension, the observation count maps to a bucket:

| Observations | Coverage value |
|---:|---:|
| 0 | 0.00 |
| 1–2 | 0.18 |
| 3–4 | 0.36 |
| 5–7 | 0.54 |
| 8–10 | 0.72 |
| 11–13 | 0.86 |
| 14 or more | 1.00 |

`dimensionCoverageRatio` is the weighted sum of these buckets using the career's normalized dimension weights. An applicable zero signal still counts as an observation.

### Applicable evidence depth

For each suitability answer, the estimator sums the career's normalized weights for the dimensions the question could measure. The answer contributes to depth and category reach when that sum is at least `0.25`.

```text
volumeRatio = clamp01(applicableWeightSum / 12)
categoryReach = reached suitability categories / 4
evidenceDepthRatio = clamp01(0.65 * volumeRatio + 0.35 * categoryReach)
baseCoverage = 0.55 * dimensionCoverageRatio + 0.45 * evidenceDepthRatio
```

### Repeated-answer consistency

For every applicable suitability answer and dimension:

```text
ratio = clamp01(selected signal / maximum possible signal for that question)
```

A dimension is measurable only with at least three comparable observations. The estimator calculates the population standard deviation of its ratios:

```text
dispersionConsistency = clamp01(1 - standardDeviation * 1.85)

if mean(ratios) < 0.20:
  zeroAlignmentGuard = 0.50 + 0.50 * clamp01(mean(ratios) / 0.20)
else:
  zeroAlignmentGuard = 1.00

dimensionConsistency = clamp01(dispersionConsistency * zeroAlignmentGuard)
```

The weighted consistency score averages measurable dimensions using their career weights. Consistency is `measured` only if all of these conditions hold:

- At least three suitability answers exist.
- At least `min(3, weighted dimension count)` dimensions have three or more comparable observations.
- Measurable dimensions cover at least 60% of the career's normalized weight.

Otherwise, consistency is `insufficient` and its score is `null`.

### Career confidence score

```text
if consistency is measured:
  score = round4(clamp01(
    baseCoverage * (0.28 + 0.72 * consistencyScore)
  ))
else:
  score = round4(min(0.42, baseCoverage * 0.70))
```

The labels are `high` / “Broader evidence” at `0.72` or above, `moderate` / “Moderate evidence” at `0.45` or above, and otherwise `low` / “Limited evidence”. They are internal heuristic labels, not probabilities.

### Overall confidence and ranking clarity

Overall confidence averages the confidence scores for the top three compatibility-ranked careers. Overall consistency is measured only if all three focus careers have measured consistency. If it is insufficient, the overall score is capped at `0.42` and cannot exceed the focus average; otherwise the rounded focus average is used.

Ranking clarity is reported separately:

```text
gap12 = max(0, top1 score - top2 score)
gap14 = max(0, top1 score - top4 score)

rankingClarityScore =
  round4(0.45 * clamp01(gap12 / 0.10)
       + 0.55 * clamp01(gap14 / 0.22))
```

This indicator describes ranking separation and does not alter evidence confidence.

**Source:** [`EvidenceConfidenceEstimator.estimateCareerConfidence` and `estimateOverallConfidence`](../../src/scoring/confidenceEstimator.ts).

## 7. Comparable and provisional rankings

A career is `provisional` when one or more positively weighted dimensions has no applicable observation, or when repeated consistency is insufficient. Otherwise it is `comparable`. All 10 careers remain in the returned ranking.

The confidence label and ranking status answer different questions: a result can have limited evidence confidence but be comparable, or be provisional because a weighted dimension is missing.

**Source:** [`WeightedCareerScorer.scoreCareers`](../../src/scoring/careerScorer.ts).

## 8. Report generation

The report generator returns the top three recommendations and all 10 ranked careers. It also includes all 12 dimension details, five evidence summaries, overall confidence, starting-point context, areas for further exploration, and a methodology disclaimer. Explanations use the largest positive dimension contributions and strongest suitability-category support; they do not recalculate scores.

**Source:** [`ExplainableReportGenerator.generateReport`](../../src/reporting/reportGenerator.ts).

## Deterministic scoring versus machine learning

The current engine applies fixed TypeScript rules, configured JSON signals and weights, arithmetic, and deterministic tie-breaks. It does not train a model, cluster learners, or call an LLM to choose questions or score answers. The career family named “AI and Machine Learning” is a result category, not an algorithm used by the assessment. RIASEC-related metadata in career records is not used to calculate a RIASEC score.
