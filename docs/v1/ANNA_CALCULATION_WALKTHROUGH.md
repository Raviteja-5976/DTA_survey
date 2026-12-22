# DevTrack Career Intelligence Engine: Calculation Walkthrough

This guide follows one assessment from its first question to its final career report. It describes the implementation that exists now, not a proposed algorithm.

> **Important:** Compatibility and confidence values are deterministic exploratory heuristics. They are not probabilities, validated psychometric measurements, or guaranteed career predictions. The worked example uses a deliberately patterned set of sample answers; it is not a real learner profile or a recommendation.

## Source map

- [Question bank](../../data/questions.json), [career weights](../../data/careerWeights.json), [dimensions](../../data/dimensions.json), [evidence categories](../../data/evidenceCategories.json), and [career descriptions](../../data/careers.json)
- [Assessment orchestration](../../src/engine/assessmentEngine.ts)
- [Common evidence analysis and question flow](../../src/engine/decisionTree.ts)
- [Adaptive selection](../../src/engine/adaptiveSelector.ts)
- [Answer and dimension scoring](../../src/scoring/answerScorer.ts)
- [Career compatibility and ranking](../../src/scoring/careerScorer.ts)
- [Evidence confidence](../../src/scoring/confidenceEstimator.ts)
- [Report generation](../../src/reporting/reportGenerator.ts)
- [Shared contracts and fixed quotas](../../src/types/contract.ts)
- [Default engine factory](../../src/index.ts)

## 1. The journey at a glance

The default engine performs these steps:

1. Start a session and ask all 14 common questions in their configured order.
2. Analyze those answers to find evidence gaps, less-observed dimensions, and career pairs worth clarifying.
3. Greedily choose six unique questions from the 16-question adaptive bank.
4. Ask those six questions, for exactly 20 answers total.
5. Convert selected options into dimension scores and separate evidence summaries.
6. Score all 10 careers with weighted dimension profiles.
7. Estimate evidence sufficiency and repeated-answer consistency.
8. Sort all careers, mark rankings comparable or provisional, and generate explanations and exploration suggestions.

The sample runtime execution in this document followed that flow and completed with 20 answers and 10 career results. It used the real engine factory and question bank.

## 2. Common questions and the “decision tree”

The engine asks `Q_C01` through `Q_C14` by `orderIndex`, using question ID as the tie-break. In the current configuration, these common questions are unconditional: all learners receive the common set, and answers do not skip common questions or remove careers.

The decision-tree module can evaluate answer, dimension-score, and tentative-career-rank conditions, but the common-question path deliberately does not use them to branch. Its main calculation after the common set is an exploratory evidence snapshot:

- Count answers by each question’s **primary** evidence category.
- Derive tentative dimension ratios from non-knowledge answers.
- Count applicable observations per dimension; an answer counts as an observation even if its chosen signal is zero.
- Sum option-level `careerAffinityHints` from non-knowledge common answers to identify career pairs for possible follow-up.
- Mark categories and dimensions that need more evidence.
- Keep all 10 career families eligible.

For common evidence analysis, category observation targets are interest 4, reasoning 4, motivation 3, aspiration 3, and existing knowledge 2. A dimension is under-explored when it has fewer than three applicable observations or its tentative score is between 0.35 and 0.65 inclusive.

The common analysis also stores an intermediate category strength:

```text
commonEvidenceStrength(category) =
  (primary contribution for answers in this category
   + any secondary-category contributions assigned to this category)
  / primary answer count for this category
```

Its primary contribution defaults to 0.8 when absent. This intermediate is not clamped, so it can exceed 1 when secondary contributions are included. Adaptive scoring uses category counts and gaps, not this strength value.

This is a fixed, ordered common flow plus an evidence-analysis step—not a conventional branching tree that routes learners into different common questions.

## 3. How six adaptive questions are selected

Each adaptive question can specify dimensions it clarifies, evidence categories it clarifies, and career pairs it distinguishes. The selector scores every available, unasked candidate, selects the highest-scoring one, updates simulated coverage, and repeats until it has six. Selected IDs are removed from the pool, so the batch contains six unique questions.

For each candidate, the implementation computes three components:

### A. Dimension-gap score

For each dimension in the candidate’s `adaptiveMetadata.clarifiesDimensions` (or `targetDimensions` when metadata is absent):

```text
urgency = (1 / (1 + simulatedObservationCount))
          * (1.35 if under-explored, otherwise 0.70)

dimensionGapScore = average(urgency across candidate dimensions)
```

A dimension is treated as under-explored if it has fewer than three simulated observations or was marked under-explored in the common evidence analysis. After selecting a question, simulated counts increase for the dimensions in that question’s metadata. These are selection-coverage updates; they are not final answer scores.

### B. Evidence-gap score

For primary evidence categories other than existing knowledge, the adaptive selector uses targets of interest 5, reasoning 5, motivation 4, and aspiration 4:

```text
if count == 0:       1.25
else if count < target:
                     0.90 / (1 + count * 0.45)
else:                0.25 / (1 + count * 0.50)
```

Existing knowledge is intentionally deprioritized after its baseline:

```text
if count == 0:       1.25
else if count < 2:   0.70
else:                0.08
```

For each secondary category listed by the candidate, the selector adds `0.12` when that category has fewer than three simulated observations and is not already counted for the candidate.

### C. Career-distinction score

The common analysis supplies exploratory career affinities and close career pairs. Candidate metadata supplies pairs the question can help distinguish.

The common analysis marks a pair as close when both careers are competitive and the gap is small relative to the strongest affinity:

```text
maxAffinity = max(0.001, strongest career affinity)
competitive =
  affinity(c1) >= 0.35 * maxAffinity
  and affinity(c2) >= 0.25 * maxAffinity
closeGap =
  abs(affinity(c1) - affinity(c2)) <= max(0.75, 0.35 * maxAffinity)

explicitlyClose = competitive and closeGap
```

For each pair `(c1, c2)`:

```text
maxAffinity = max(0.001, all common-answer exploratory career affinities)
prominence = (affinity(c1) + affinity(c2)) / (2 * maxAffinity)

closeness =
  max(0.25, 1 - abs(affinity(c1) - affinity(c2)) / maxAffinity)
  when prominence > 0, otherwise 0

diminishingReturn = 0.35 ^ numberOfTimesThisPairWasAlreadyCovered

basePairValue =
  max(0.75, prominence)       if the pair was explicitly marked close
  prominence * closeness      otherwise

pairValue = basePairValue * diminishingReturn
distinctionScore = maximum pairValue for this candidate
```

### D. Total candidate priority and tie-breaking

```text
priority =
  0.38 * dimensionGapScore
  + 0.30 * evidenceGapScore
  + 0.32 * distinctionScore
```

The priority is rounded to six decimal places. A score tie is resolved by question ID in ascending lexical order. After a selection, the selector removes the candidate, increments simulated dimension and primary-evidence counts, and records the candidate’s career pairs as covered. That greedy update makes later picks respond to what earlier picks covered.

The selection explanation reports the final priority and the evidence, dimensions, and pairs associated with each choice. The three component scores are not separately included in the public explanation DTO.

## 4. How an answer becomes evidence and dimension scores

The question bank supplies the authoritative primary evidence category and four option records for each question. On submission, the engine stores the question ID, selected option ID, stage, primary category, and timestamp. The scorer then looks the question and option up in the configured bank.

For every answer:

1. The question is counted once under its primary evidence category.
2. The selected option’s evidence contribution for that primary category is used in the category summary.
3. The selected option’s `dimensionSignals` are examined for each dimension.
4. For a dimension, the question’s possible signal is the maximum of that dimension’s signal across the question’s four options.
5. If that maximum is greater than zero, the question is applicable to the dimension. The selected signal is added to the earned total, the maximum is added to the possible total, and the dimension observation count increases.
6. Existing-knowledge questions are recorded in their own evidence category but excluded from suitability dimension totals.

For dimension `d`, the normalized score is:

```text
score(d) =
  round4(clamp01(
    sum(selected option signal for d across suitability answers)
    / sum(max option signal for d across those applicable questions)
  ))
```

`clamp01(x)` limits a finite value to `[0, 1]`; `round4` rounds to four decimal places. A question with no option signal for a dimension has no denominator contribution and does not count as an observation of that dimension.

The scorer emits 12 dimension values and a separate observation status:

- `not_observed`: zero applicable suitability questions; the normalized numeric value is 0, but the status says no evidence was collected.
- `observed_low_alignment`: at least one applicable observation, but no selected option had a positive signal or the normalized score is below 0.25.
- `observed_positive_alignment`: at least one positive selected signal and a normalized score of at least 0.25.

Therefore, a numeric zero by itself must not be interpreted without the observation status. If a career uses a dimension that was not observed, that dimension’s numeric value is still zero in the weighted sum; the career is marked provisional when one of its weighted dimensions is missing. The report can then explain that the dimension remains open to exploration rather than treating it as proof of poor fit.

### Five evidence categories

The categories are interest, existing knowledge, reasoning, motivation, and aspiration. The first, third, fourth, and fifth contribute suitability dimension evidence. Existing knowledge is a separate starting-point signal: it can inform a neutral readiness note but does not raise or lower the compatibility score.

The final evidence summary reports the number of answers in each primary category and a clamped average of the selected options’ primary-category evidence contributions. It also reports category-specific normalized dimension summaries. These explain the evidence profile; they are not extra career-score multipliers.

### Important distinction between fields

- Final answer scoring reads `option.dimensionSignals`.
- Common adaptive guidance may read `option.careerAffinityHints`.
- Final career compatibility does **not** read `careerAffinityHints`.
- `targetDimensions` and `targetCareers` are not substituted for the selected option’s actual dimension signals during answer scoring.
- The `evidenceCategoryMultipliers` fields in the weight JSON are validated as configuration, but the current compatibility formula does not multiply by them. Beginner fairness is implemented by excluding existing-knowledge answers from suitability dimension totals.

## 5. Exact career compatibility calculation

Each career has positive dimension weights in [careerWeights.json](../../data/careerWeights.json). At runtime, the scorer normalizes the positive weights in each profile:

```text
normalizedWeight(d) = positiveWeight(d) / sum(all positive weights in that career profile)

dimensionContribution(d) =
  round4(normalizedDimensionScore(d) * normalizedWeight(d))

compatibilityScore =
  round4(clamp01(sum(dimensionContribution(d) for the career)))

compatibilityPercentage = Math.round(compatibilityScore * 100)
```

The contribution is rounded before it is added to the career total. Profiles currently have six weighted dimensions each and sum to 1.00; runtime normalization still happens. Existing knowledge does not enter the suitability dimension values, and career affinities are not added a second time.

The report also carries a separate evidence-support breakdown for each career and category. It is not added to compatibility:

```text
categoryCareerSupport(category) =
  round4(clamp01(sum(
    category-specific normalized dimension score(d)
    * normalized career weight(d)
  )))
```

The final evidence-profile `signalStrength` is a different summary: the average of each selected option’s contribution to the question’s primary category, with missing contributions treated as zero and the result clamped to `[0, 1]`.

### Current dimension weights

Each row lists the exact positive weights from the current configuration. The omitted dimensions have weight zero for that career.

| Career | Dimension weights |
|---|---|
| AI and Machine Learning (`ai-ml`) | technical curiosity 0.22; quantitative and pattern 0.21; analytical thinking 0.20; problem solving 0.17; creative expression 0.11; logical thinking 0.09 |
| Blockchain and Web3 (`blockchain-web3`) | security and risk mindset 0.23; logical thinking 0.21; attention to detail 0.19; systems and infrastructure 0.17; quantitative and pattern 0.11; technical curiosity 0.09 |
| Software Development (`software-development`) | problem solving 0.23; logical thinking 0.21; interactive experience focus 0.19; attention to detail 0.17; design thinking 0.11; creative expression 0.09 |
| Data Science and Analytics (`data-science-analytics`) | analytical thinking 0.24; quantitative and pattern 0.23; attention to detail 0.19; problem solving 0.14; design thinking 0.11; technical curiosity 0.09 |
| Cybersecurity (`cybersecurity`) | security and risk mindset 0.25; attention to detail 0.21; analytical thinking 0.19; technical curiosity 0.15; problem solving 0.11; systems and infrastructure 0.09 |
| Cloud and DevOps (`cloud-devops`) | systems and infrastructure 0.25; problem solving 0.20; logical thinking 0.18; attention to detail 0.17; security and risk mindset 0.11; technical curiosity 0.09 |
| UI/UX and Product Design (`ui-ux-product-design`) | design thinking 0.26; creative expression 0.22; interactive experience focus 0.19; attention to detail 0.13; problem solving 0.11; analytical thinking 0.09 |
| Robotics and IoT (`robotics-iot`) | physical and spatial 0.27; technical curiosity 0.20; problem solving 0.18; systems and infrastructure 0.15; logical thinking 0.11; creative expression 0.09 |
| Systems Engineering and OS Development (`systems-os-engineering`) | technical curiosity 0.23; systems and infrastructure 0.22; logical thinking 0.19; attention to detail 0.16; problem solving 0.11; security and risk mindset 0.09 |
| Mobile and Game Development (`mobile-game-development`) | interactive experience focus 0.24; creative expression 0.22; problem solving 0.18; design thinking 0.16; physical and spatial 0.11; logical thinking 0.09 |

## 6. Evidence confidence and provisional rankings

Confidence is a separate evidence-sufficiency heuristic. It does not change compatibility scores or sort order.

### A. Weighted dimension coverage

For each positively weighted career dimension, the observation count maps to a coverage bucket:

| Applicable suitability observations | Coverage bucket |
|---:|---:|
| 0 | 0.00 |
| 1–2 | 0.18 |
| 3–4 | 0.36 |
| 5–7 | 0.54 |
| 8–10 | 0.72 |
| 11–13 | 0.86 |
| 14 or more | 1.00 |

The career’s `dimensionCoverageRatio` is the weighted sum of these buckets using normalized career weights. A zero selected signal still counts if the question genuinely measured that dimension.

### B. Applicable evidence depth

For each suitability answer, sum the career’s normalized weights for the career dimensions that question could measure. Only answers whose applicable weight sum is at least 0.25 add to the applicable-weight total and count toward evidence-category reach.

```text
volumeRatio = clamp01(applicableWeightSum / 12)
categoryReach = number of reached suitability categories / 4
evidenceDepthRatio = clamp01(0.65 * volumeRatio + 0.35 * categoryReach)
baseCoverage = 0.55 * dimensionCoverageRatio + 0.45 * evidenceDepthRatio
```

Existing knowledge is excluded from suitability-category reach.

### C. Repeated-answer consistency

For each applicable suitability question and weighted dimension, the estimator forms a comparable ratio:

```text
ratio = clamp01(selected signal / maximum possible signal for that question)
```

A dimension can be measured for consistency only when it has at least three comparable probes. For each such dimension:

```text
mean = average(ratios)
stdDev = population standard deviation of ratios
dispersionConsistency = clamp01(1 - stdDev * 1.85)

if mean < 0.20:
  zeroAlignmentGuard = 0.50 + 0.50 * clamp01(mean / 0.20)
else:
  zeroAlignmentGuard = 1.00

dimensionConsistency = clamp01(dispersionConsistency * zeroAlignmentGuard)
```

The zero-alignment guard prevents repeated zeros from being treated as perfect positive consistency. Dimension consistency is then averaged using normalized career weights over the measurable dimensions.

Consistency is considered sufficiently measured only when all of these are true:

- At least 3 suitability answers were given.
- At least `min(3, number of weighted career dimensions)` dimensions have three or more comparable probes.
- At least 60% of the career’s normalized weight is covered by those measurable dimensions.

Otherwise consistency is `insufficient` and its score is null.

### D. Career confidence score and label

```text
if consistency is measured:
  confidenceScore =
    round4(clamp01(baseCoverage * (0.28 + 0.72 * consistencyScore)))
else:
  confidenceScore =
    round4(min(0.42, baseCoverage * 0.70))
```

The label is `high` / “Broader evidence” at 0.72 or above, `moderate` / “Moderate evidence” at 0.45 or above, and otherwise `low` / “Limited evidence.” These are internal heuristic labels, not probabilities or psychometric classifications.

### E. Comparable versus provisional

A career ranking is `provisional` if **any** positively weighted dimension has no applicable observation, or if repeated consistency is insufficient. Otherwise it is `comparable`. All 10 career profiles are scored and returned regardless of evidence gaps.

This status is different from the confidence label. A career can have a “Limited evidence” label and still have a comparable ranking if its weighted dimensions are observed and the consistency requirements are met. Conversely, a career with missing evidence is provisional even if some of its other signals look strong.

### F. Overall confidence and ranking clarity

Overall confidence averages the confidence scores of the top three compatibility-ranked careers. Overall consistency is measured only if all three leading careers have measured consistency; if so, their consistency scores are averaged. If overall consistency is insufficient, the overall score is capped at 0.42 and cannot exceed the average focus confidence.

Ranking separation is reported separately and never changes evidence confidence:

```text
gap12 = max(0, top1 compatibility - top2 compatibility)
gap14 = max(0, top1 compatibility - top4 compatibility)

rankingClarityScore =
  round4(0.45 * clamp01(gap12 / 0.10)
       + 0.55 * clamp01(gap14 / 0.22))
```

Close rankings, narrow top-four spreads, low measured consistency, and low evidence sufficiency can appear as separate uncertainty notes.

## 7. Ranking, explanations, and report

The career scorer:

1. Produces a compatibility score, percentage, confidence estimate, evidence-support breakdown, and weighted dimension contributions for every configured career.
2. Sorts by compatibility score descending, with career ID ascending as the deterministic tie-break.
3. Assigns ranks after sorting.
4. Adds a provisional reason where evidence requirements are not met.
5. Builds an explanation from the highest positive dimension contributions and the strongest suitability evidence categories. Existing knowledge can only add neutral readiness context.

The report generator returns the top three as `recommendedCareerDirections` and the complete 10-career list as `allCareerResults`. It also includes all 12 dimension details, five evidence summaries, overall confidence, a starting-point summary, exploration suggestions, and a methodology disclaimer.

The exploration suggestions can call out close top careers, provisional recommendations, dimensions not observed, dimensions with fewer than three comparable observations, observed low alignment, balanced mid-range signals, or sparse evidence categories. They are wording and next-step guidance; they do not recalculate career scores.

## 8. Worked sample assessment

### Sample construction

This sample selected option IDs by cycling `A`, `B`, `C`, `D` over each question’s zero-based position in the configured question bank. It was executed once through `createAssessmentEngine()` and the actual engine lifecycle. It is intentionally arbitrary and is not intended to represent a learner.

| Stage | Question and chosen option IDs |
|---|---|
| Common | `Q_C01:A`, `Q_C02:B`, `Q_C03:C`, `Q_C04:D`, `Q_C05:A`, `Q_C06:B`, `Q_C07:C`, `Q_C08:D`, `Q_C09:A`, `Q_C10:B`, `Q_C11:C`, `Q_C12:D`, `Q_C13:A`, `Q_C14:B` |
| Adaptive | `Q_A16:B`, `Q_A07:A`, `Q_A04:B`, `Q_A06:D`, `Q_A10:D`, `Q_A08:B` |

The run answered **14 common + 6 adaptive = 20 questions**. The adaptive IDs were unique.

### Adaptive choices observed in this run

Priority is the rounded total score from the formula above. The reason summaries below are the selector’s recorded explanations; they are not a fixed sequence for all learners.

| Order | Adaptive ID | Priority | Recorded focus |
|---:|---|---:|---|
| 1 | `Q_A16` | 0.499770 | Motivation; attention to detail, creative expression, physical/spatial dimensions; cybersecurity vs UI/UX and robotics vs blockchain |
| 2 | `Q_A07` | 0.459133 | Aspiration; security/risk mindset; blockchain vs cybersecurity and cybersecurity vs systems/OS |
| 3 | `Q_A04` | 0.434838 | Interest; design thinking, creative expression, interactive experience; UI/UX vs mobile/game and UI/UX vs software |
| 4 | `Q_A06` | 0.413802 | Reasoning; security/risk mindset and design thinking; blockchain vs software and blockchain vs UI/UX |
| 5 | `Q_A10` | 0.392565 | Aspiration; physical/spatial, interactive experience, security/risk; robotics vs mobile/game and systems/OS vs cybersecurity |
| 6 | `Q_A08` | 0.207425 | Motivation; creative expression and physical/spatial; UI/UX vs data science and cloud vs robotics |

### Example dimension calculation: design thinking

In this sample, the selected options that measured `design_thinking` contributed the following `(selected signal / maximum possible signal)` pairs:

```text
Q_C01 0.90/0.90; Q_C02 0.00/0.65; Q_C03 0.00/0.70;
Q_C05 0.95/0.95; Q_C06 0.00/0.90; Q_C07 0.70/0.75;
Q_C08 0.00/0.85; Q_C09 0.85/0.85; Q_C10 0.70/0.70;
Q_C11 0.00/0.90; Q_C12 0.00/0.90; Q_A16 0.90/0.90;
Q_A04 0.00/0.95; Q_A06 0.95/0.95; Q_A10 0.00/0.85;
Q_A08 0.00/0.80
```

The totals are `rawEarned = 5.95`, `rawPossible = 13.50`, and `observations = 16`:

```text
5.95 / 13.50 = 0.440740... -> normalized design_thinking score 0.4407
```

`Q_C13:A` also has a `design_thinking` trace value of 0.55/0.55, but `Q_C13` is an existing-knowledge question, so it is excluded from the suitability dimension totals. This illustrates why an option trace and a final suitability score are not the same thing.

### All 12 sample dimension results

| Dimension | Score | Applicable observations | Status |
|---|---:|---:|---|
| Logical Thinking | 0.1709 | 17 | Observed, low alignment |
| Analytical Thinking | 0.1926 | 18 | Observed, low alignment |
| Creative Expression | 0.5455 | 11 | Observed, positive alignment |
| Design Thinking and Human Empathy | 0.4407 | 16 | Observed, positive alignment |
| Attention to Detail and Precision | 0.3574 | 16 | Observed, positive alignment |
| Structured Problem-Solving | 0.1079 | 16 | Observed, low alignment |
| Technical Curiosity | 0.2412 | 12 | Observed, low alignment |
| Systems and Operational Thinking | 0.1685 | 16 | Observed, low alignment |
| Pattern and Quantitative Comfort | 0.1455 | 13 | Observed, low alignment |
| Physical and Spatial Interaction | 0.3043 | 12 | Observed, positive alignment |
| Risk, Trust, and Safety Awareness | 0.4308 | 14 | Observed, positive alignment |
| Interactive and Everyday Product Focus | 0.4981 | 16 | Observed, positive alignment |

All 12 dimensions were observed in this particular sample. That is a result of this sample’s question coverage, not a guarantee about every possible answer set.

### Example career calculation: UI/UX and Product Design

The sample UI/UX profile uses six weights. The corresponding sample scores and rounded contributions were:

| Dimension | Student score | Weight | Rounded contribution |
|---|---:|---:|---:|
| Creative Expression | 0.5455 | 0.22 | 0.1200 |
| Design Thinking | 0.4407 | 0.26 | 0.1146 |
| Interactive Experience Focus | 0.4981 | 0.19 | 0.0946 |
| Attention to Detail | 0.3574 | 0.13 | 0.0465 |
| Problem-Solving | 0.1079 | 0.11 | 0.0119 |
| Analytical Thinking | 0.1926 | 0.09 | 0.0173 |

```text
0.1200 + 0.1146 + 0.0946 + 0.0465 + 0.0119 + 0.0173
= 0.4049 compatibility score

Math.round(0.4049 * 100) = 40%
```

The sample’s final UI/UX result was **0.4049 / 40%**, rank 1. Its leading contributions were creative expression, design thinking, and interactive experience focus. This is an exploratory weighted alignment score, not a 40% probability of succeeding in that career.

### Sample evidence profile

| Evidence category | Answers | Reported signal strength |
|---|---:|---:|
| Interest | 5 | 0.9000 |
| Existing Knowledge | 2 | 0.9000 |
| Reasoning | 5 | 0.8900 |
| Motivation | 4 | 0.8875 |
| Aspiration | 4 | 0.9375 |

The existing-knowledge signal is shown in its own category and does not enter the UI/UX compatibility calculation.

### All 10 sample career results

| Rank | Career | Compatibility score | Display percentage | Evidence confidence | Ranking status |
|---:|---|---:|---:|---|---|
| 1 | UI/UX and Product Design | 0.4049 | 40% | 0.3681 — Limited evidence | Comparable |
| 2 | Mobile and Game Development | 0.3783 | 38% | 0.3751 — Limited evidence | Comparable |
| 3 | Software Development | 0.3137 | 31% | 0.4087 — Limited evidence | Comparable |
| 4 | Cybersecurity | 0.2827 | 28% | 0.4234 — Limited evidence | Comparable |
| 5 | Blockchain and Web3 | 0.2692 | 27% | 0.4305 — Limited evidence | Comparable |
| 6 | Robotics and IoT | 0.2430 | 24% | 0.4250 — Limited evidence | Comparable |
| 7 | Systems Engineering and OS Development | 0.2330 | 23% | 0.4482 — Limited evidence | Comparable |
| 8 | Data Science and Analytics | 0.2329 | 23% | 0.4460 — Limited evidence | Comparable |
| 9 | Cloud and DevOps | 0.2244 | 22% | 0.4547 — Moderate evidence | Comparable |
| 10 | AI and Machine Learning | 0.2159 | 22% | 0.4558 — Moderate evidence | Comparable |

All ten results were returned. All ten were `comparable` in this run because each had observations across its six weighted dimensions and sufficient repeated evidence for consistency. “Limited evidence” confidence labels do not themselves make a ranking provisional.

### Sample confidence arithmetic

For the UI/UX career, its weighted dimension observation counts map to coverage buckets as follows:

```text
creative expression:          0.22 * 0.86  (11 observations)
design thinking:              0.26 * 1.00  (16)
interactive experience:       0.19 * 1.00  (16)
attention to detail:           0.13 * 1.00  (16)
problem solving:               0.11 * 1.00  (16)
analytical thinking:           0.09 * 1.00  (18)
dimensionCoverageRatio:                    0.9692
```

The sample had 14.66 applicable UI/UX weight units across qualifying answers, so `volumeRatio = clamp01(14.66 / 12) = 1.00`. All four suitability evidence categories were reached, so `categoryReach = 4/4 = 1.00` and `evidenceDepthRatio = 1.00`.

```text
baseCoverage = 0.55 * 0.9692 + 0.45 * 1.00 = 0.98306
UI/UX consistency score = 0.1312
confidence =
  round4(0.98306 * (0.28 + 0.72 * 0.1312))
= 0.3681
```

The overall sample confidence was **0.3840 — Limited evidence**. It averages the top three career confidence values: `(0.3681 + 0.3751 + 0.4087) / 3`. Its separate ranking-clarity score was **0.4252**; that value diagnoses score separation and is not part of the evidence-confidence formula.

## 9. What this engine is—and is not

This is a deterministic TypeScript heuristic engine. Given the same question bank, configuration, and answers, it applies the same fixed rules, weights, tie-breakers, and rounding. Adaptive selection is greedy and deterministic; final career scores are weighted sums; confidence is a transparent coverage/consistency heuristic.

It is **not** a trained machine-learning model: this implementation does not fit parameters from training data or call an AI/LLM to score answers. The career named “AI and Machine Learning” is one career family; its name does not mean the assessment uses a machine-learning model. Although career records contain RIASEC theme metadata, the scoring formulas described here do not calculate a RIASEC score.

### Implementation observations and limits

- The common evidence-analysis `evidenceStrengths` value can exceed 1 because it adds secondary-category evidence contributions but divides by the primary-category answer count without clamping. The intended range for that intermediate field is not specified. It is not the final evidence-profile signal strength and is not used by the final career compatibility or confidence formulas.
- Career-affinity hints help the common analysis identify career pairs for adaptive follow-up. They do not contribute directly to final compatibility.
- `careerWeights.json` stores category multipliers, including zero for existing knowledge, but the current compatibility calculation is based on normalized dimension scores and normalized dimension weights; it does not apply those category multipliers.
- Scores and confidence labels should be presented as exploratory guidance with their caveats, not as validated forecasts or measures of innate ability.
