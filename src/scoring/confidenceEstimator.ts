import {
  type CareerCompatibilityResult,
  type CareerConfidenceEstimate,
  type CareerFamilyId,
  type CareerWeightProfile,
  type ConfidenceLevel,
  type ConsistencyStatus,
  type DimensionId,
  type EvidenceCategoryId,
  type EvidenceSufficiencyLabel,
  type SubmittedAnswer,
} from '../types/contract.ts';
import type { AnswerScoringOutput } from './answerScorer.ts';

export interface OverallConfidenceSummary {
  level: ConfidenceLevel;
  evidenceLabel: EvidenceSufficiencyLabel;
  score: number;
  consistencyStatus: ConsistencyStatus;
  consistencyScore: number | null;
  rankingClarityScore: number | null;
  uncertaintyFactors: string[];
  summary: string;
}

/**
 * Evidence Sufficiency & Uncertainty Estimator Contract.
 *
 * Responsibilities:
 * - Measure actual applicable observations answered per weighted dimension (including rawSignal = 0).
 * - Distinguish absence of observation from observed low alignment without penalizing beginners.
 * - Measure within-dimension consistency across >= 3 comparable probes per dimension covering
 *   meaningful weight (>= 60%), reporting "insufficient" when repeated probes are lacking.
 * - Attenuate repeated zero-alignment observations so all-zero series never yield 1.0 consistency.
 * - Keep overall evidence sufficiency strictly independent of career ranking gaps while surfacing
 *   rankingClarityScore and close-ranking uncertainty factors separately.
 */
export interface ConfidenceEstimator {
  estimateCareerConfidence(
    careerId: CareerFamilyId,
    weightProfile: CareerWeightProfile,
    answerScoring: AnswerScoringOutput,
    answers: SubmittedAnswer[]
  ): CareerConfidenceEstimate;

  estimateOverallConfidence(
    careerConfidences: CareerConfidenceEstimate[],
    answers: SubmittedAnswer[],
    careerResults?: CareerCompatibilityResult[]
  ): OverallConfidenceSummary;
}

const SUITABILITY_EVIDENCE_CATEGORIES: readonly Exclude<
  EvidenceCategoryId,
  'existing_knowledge'
>[] = ['interest', 'reasoning', 'motivation', 'aspiration'];

/**
 * Documented conservative thresholds for consistency and sufficiency safeguards:
 * - MIN_SUITABILITY_ANSWERS_FOR_CONSISTENCY: 3 (a 2-answer session is always insufficient)
 * - MIN_COMPARABLE_OBSERVATIONS_PER_DIM: 3 comparable suitability questions per dimension
 * - MIN_MEASURABLE_WEIGHT_RATIO: 0.60 (at least 60% of a career's weight must have >= 3 probes)
 * - ZERO_ALIGNMENT_ATTENUATION_FLOOR: 0.50 (pure [0, 0, 0] series cannot yield 1.0 consistency)
 * - INSUFFICIENT_CONSISTENCY_SCORE_CAP: 0.42 (keeps unmeasured consistency in "Limited evidence")
 */
export const CONFIDENCE_THRESHOLDS = {
  MIN_SUITABILITY_ANSWERS_FOR_CONSISTENCY: 3,
  MIN_COMPARABLE_OBSERVATIONS_PER_DIM: 3,
  MIN_MEASURABLE_WEIGHT_RATIO: 0.60,
  ZERO_ALIGNMENT_ATTENUATION_FLOOR: 0.50,
  ZERO_ALIGNMENT_MEAN_THRESHOLD: 0.20,
  INSUFFICIENT_CONSISTENCY_SCORE_CAP: 0.42,
} as const;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function toConfidenceLevel(score: number): ConfidenceLevel {
  if (score >= 0.72) return 'high';
  if (score >= 0.45) return 'moderate';
  return 'low';
}

function toEvidenceLabel(level: ConfidenceLevel): EvidenceSufficiencyLabel {
  if (level === 'high') return 'Broader evidence';
  if (level === 'moderate') return 'Moderate evidence';
  return 'Limited evidence';
}

function deduplicateAnswers(answers: SubmittedAnswer[]): SubmittedAnswer[] {
  const seen = new Set<string>();
  const unique: SubmittedAnswer[] = [];
  for (const ans of answers) {
    if (seen.has(ans.questionId)) continue;
    seen.add(ans.questionId);
    unique.push(ans);
  }
  return unique;
}

function dimensionCoverageFromObservedCount(observedCount: number): number {
  if (observedCount >= 14) return 1.0;
  if (observedCount >= 11) return 0.86;
  if (observedCount >= 8) return 0.72;
  if (observedCount >= 5) return 0.54;
  if (observedCount >= 3) return 0.36;
  if (observedCount >= 1) return 0.18;
  return 0.0;
}

/**
 * Deterministic evidence-sufficiency and uncertainty estimator.
 */
export class EvidenceConfidenceEstimator implements ConfidenceEstimator {
  estimateCareerConfidence(
    _careerId: CareerFamilyId,
    weightProfile: CareerWeightProfile,
    answerScoring: AnswerScoringOutput,
    answers: SubmittedAnswer[]
  ): CareerConfidenceEstimate {
    const uniqueAnswers = deduplicateAnswers(answers);
    const suitabilityAnswers = uniqueAnswers.filter(
      (a) => a.evidenceCategory !== 'existing_knowledge'
    );

    const rawWeightedEntries = Object.entries(weightProfile.dimensionWeights).filter(
      ([, w]) => (w ?? 0) > 0
    ) as Array<[DimensionId, number]>;
    const weightSum = rawWeightedEntries.reduce((sum, [, w]) => sum + w, 0);
    const normalizedEntries =
      weightSum > 0
        ? rawWeightedEntries.map(
            ([dimId, w]) => [dimId, w / weightSum] as [DimensionId, number]
          )
        : [];
    const keySignalsExpected = normalizedEntries.length;

    if (suitabilityAnswers.length === 0 || keySignalsExpected === 0) {
      return {
        level: 'low',
        evidenceLabel: 'Limited evidence',
        score: 0,
        evidenceCoverageRatio: 0,
        keySignalsObserved: 0,
        keySignalsExpected,
        consistencyStatus: 'insufficient',
        consistencyScore: null,
        rationale:
          'Limited evidence (sufficiency index 0.00): no suitability evidence has been collected yet, and repeated evidence is insufficient to evaluate consistency.',
      };
    }

    const detailByDim = new Map(
      answerScoring.dimensionDetails.map((d) => [d.dimensionId, d])
    );

    // 1. Observed applicable-question coverage per weighted dimension
    //    (includes rawSignal = 0 when the answered question genuinely measures the dimension)
    let dimensionCoverageSum = 0;
    let keySignalsObserved = 0;
    let positiveDimensionsObserved = 0;

    for (const [dimId, normWeight] of normalizedEntries) {
      const observedCount =
        answerScoring.observedQuestionCounts?.[dimId] ??
        detailByDim.get(dimId)?.evidenceCount ??
        0;
      const meaningfulCount =
        answerScoring.meaningfulSignalCounts?.[dimId] ??
        detailByDim.get(dimId)?.positiveMeaningfulCount ??
        0;

      if (observedCount > 0) {
        keySignalsObserved += 1;
      }
      if (meaningfulCount > 0) {
        positiveDimensionsObserved += 1;
      }
      dimensionCoverageSum +=
        normWeight * dimensionCoverageFromObservedCount(observedCount);
    }
    const dimensionCoverageRatio = clamp01(dimensionCoverageSum);

    // 2. Applicable career-relevant observation depth & category reach
    //    (counts answered suitability questions measuring this career's dimensions,
    //     regardless of whether the learner chose positive or low-alignment options)
    const weightByDim = new Map<DimensionId, number>(normalizedEntries);
    const suitabilityTraces = answerScoring.traceEntries.filter(
      (t) => t.contributesToSuitability
    );

    let applicableWeightSum = 0;
    const applicableCategories = new Set<EvidenceCategoryId>();

    for (const trace of suitabilityTraces) {
      let questionApplicableWeight = 0;
      for (const contrib of trace.dimensionContributions) {
        const w = weightByDim.get(contrib.dimensionId) ?? 0;
        if (w > 0 && contrib.maxPossibleForQuestion > 0) {
          questionApplicableWeight += w;
        }
      }
      if (questionApplicableWeight >= 0.25) {
        applicableWeightSum += questionApplicableWeight;
        applicableCategories.add(trace.evidenceCategory);
      }
    }

    const volumeRatio = clamp01(applicableWeightSum / 12.0);
    const categoryReach =
      applicableCategories.size / SUITABILITY_EVIDENCE_CATEGORIES.length;
    const evidenceDepthRatio = clamp01(0.65 * volumeRatio + 0.35 * categoryReach);

    // 3. Within-dimension repeated-answer consistency across >= 3 comparable probes per dimension
    //    covering meaningful weight (>= 60%), with zero-alignment attenuation guard
    const perDimComparableRatios = new Map<DimensionId, number[]>();
    for (const trace of suitabilityTraces) {
      for (const contrib of trace.dimensionContributions) {
        if (contrib.maxPossibleForQuestion <= 0) continue;
        const ratio = clamp01(contrib.rawSignal / contrib.maxPossibleForQuestion);
        const list = perDimComparableRatios.get(contrib.dimensionId) ?? [];
        list.push(ratio);
        perDimComparableRatios.set(contrib.dimensionId, list);
      }
    }

    let measurableDimensions = 0;
    let measurableWeightSum = 0;
    let weightedConsistencySum = 0;

    for (const [dimId, normWeight] of normalizedEntries) {
      const series = perDimComparableRatios.get(dimId) ?? [];
      if (series.length < CONFIDENCE_THRESHOLDS.MIN_COMPARABLE_OBSERVATIONS_PER_DIM) {
        continue;
      }

      measurableDimensions += 1;
      measurableWeightSum += normWeight;

      const mean = series.reduce((acc, v) => acc + v, 0) / series.length;
      const variance =
        series.reduce((acc, v) => acc + (v - mean) ** 2, 0) / series.length;
      const stdDev = Math.sqrt(variance);
      const dispersionConsistency = clamp01(1 - stdDev * 1.85);

      // Repeated zero-alignment ([0, 0, 0]) reflects unconfirmed low alignment rather than
      // perfect positive consistency, so attenuate below 1.0 when mean < 0.20
      const zeroAlignmentGuard =
        mean < CONFIDENCE_THRESHOLDS.ZERO_ALIGNMENT_MEAN_THRESHOLD
          ? CONFIDENCE_THRESHOLDS.ZERO_ALIGNMENT_ATTENUATION_FLOOR +
            (1 - CONFIDENCE_THRESHOLDS.ZERO_ALIGNMENT_ATTENUATION_FLOOR) *
              clamp01(mean / CONFIDENCE_THRESHOLDS.ZERO_ALIGNMENT_MEAN_THRESHOLD)
          : 1.0;

      const dimConsistency = clamp01(dispersionConsistency * zeroAlignmentGuard);
      weightedConsistencySum += normWeight * dimConsistency;
    }

    const minRequiredMeasurableDims = Math.min(3, keySignalsExpected);
    const hasSufficientRepeatedEvidence =
      suitabilityAnswers.length >=
        CONFIDENCE_THRESHOLDS.MIN_SUITABILITY_ANSWERS_FOR_CONSISTENCY &&
      measurableDimensions >= minRequiredMeasurableDims &&
      measurableWeightSum >= CONFIDENCE_THRESHOLDS.MIN_MEASURABLE_WEIGHT_RATIO;

    const consistencyStatus: ConsistencyStatus = hasSufficientRepeatedEvidence
      ? 'measured'
      : 'insufficient';
    const consistencyScore = hasSufficientRepeatedEvidence
      ? round4(clamp01(weightedConsistencySum / measurableWeightSum))
      : null;

    const baseCoverage = 0.55 * dimensionCoverageRatio + 0.45 * evidenceDepthRatio;
    const score =
      consistencyStatus === 'measured' && consistencyScore !== null
        ? round4(clamp01(baseCoverage * (0.28 + 0.72 * consistencyScore)))
        : round4(
            Math.min(
              CONFIDENCE_THRESHOLDS.INSUFFICIENT_CONSISTENCY_SCORE_CAP,
              baseCoverage * 0.70
            )
          );

    const level = toConfidenceLevel(score);
    const evidenceLabel = toEvidenceLabel(level);
    const evidenceCoverageRatio = round4(dimensionCoverageRatio);

    const missingCategories = SUITABILITY_EVIDENCE_CATEGORIES.filter(
      (catId) => !applicableCategories.has(catId)
    );
    const coverageClause =
      missingCategories.length > 0
        ? ` Unobserved evidence categories for this track: ${missingCategories.join(', ')}.`
        : ' Observed across all four suitability evidence categories.';

    const alignmentClause =
      keySignalsObserved > 0 && positiveDimensionsObserved === 0
        ? ' Selected answers showed low current alignment on these dimensions (indicating other priorities were chosen, not proof of unsuitability).'
        : '';

    const consistencyClause =
      consistencyStatus === 'measured' && consistencyScore !== null
        ? ` Within-dimension repeated consistency index: ${consistencyScore.toFixed(2)}.`
        : ' Insufficient repeated comparable evidence to evaluate consistency yet.';

    const rationale =
      `${evidenceLabel} (internal sufficiency index ${score.toFixed(2)}): observed applicable answers across ${keySignalsObserved} of ${keySignalsExpected} weighted dimensions (weighted observation coverage ${evidenceCoverageRatio.toFixed(2)}).${consistencyClause}${coverageClause}${alignmentClause} Not a psychometric metric or probability.`;

    return {
      level,
      evidenceLabel,
      score,
      evidenceCoverageRatio,
      keySignalsObserved,
      keySignalsExpected,
      consistencyStatus,
      consistencyScore,
      rationale,
    };
  }

  estimateOverallConfidence(
    careerConfidences: CareerConfidenceEstimate[],
    answers: SubmittedAnswer[],
    careerResults?: CareerCompatibilityResult[]
  ): OverallConfidenceSummary {
    const uniqueAnswers = deduplicateAnswers(answers);
    const suitabilityAnswers = uniqueAnswers.filter(
      (a) => a.evidenceCategory !== 'existing_knowledge'
    );

    if (careerConfidences.length === 0 || suitabilityAnswers.length === 0) {
      return {
        level: 'low',
        evidenceLabel: 'Limited evidence',
        score: 0,
        consistencyStatus: 'insufficient',
        consistencyScore: null,
        rankingClarityScore: null,
        uncertaintyFactors: [
          'Insufficient suitability answers to evaluate evidence depth or career separation.',
        ],
        summary:
          'Limited evidence (internal sufficiency index 0.00): insufficient suitability answers to evaluate evidence depth or consistency. This is an internal heuristic indicator, not a psychometric metric or probability.',
      };
    }

    const focusConfidences =
      careerResults && careerResults.length > 0
        ? careerResults.slice(0, 3).map((c) => c.confidence)
        : [...careerConfidences]
            .sort((a, b) => b.score - a.score)
            .slice(0, Math.min(3, careerConfidences.length));

    const focusAvgScore =
      focusConfidences.reduce((sum, item) => sum + item.score, 0) /
      focusConfidences.length;

    // Overall consistency requires ALL leading focus careers to have measured consistency
    const allFocusMeasured =
      focusConfidences.length > 0 &&
      focusConfidences.every(
        (c) => c.consistencyStatus === 'measured' && c.consistencyScore !== null
      );

    const consistencyStatus: ConsistencyStatus = allFocusMeasured
      ? 'measured'
      : 'insufficient';
    const consistencyScore = allFocusMeasured
      ? round4(
          focusConfidences.reduce((sum, c) => sum + (c.consistencyScore ?? 0), 0) /
            focusConfidences.length
        )
      : null;

    // Separate diagnostic indicator for ranking separation (never alters evidence sufficiency)
    let rankingClarityScore: number | null = null;
    const uncertaintyFactors: string[] = [];

    if (careerResults && careerResults.length >= 2) {
      const top1 = careerResults[0]!;
      const top2 = careerResults[1]!;
      const top4 = careerResults[Math.min(3, careerResults.length - 1)]!;

      const gap12 = Math.max(0, top1.compatibilityScore - top2.compatibilityScore);
      const gap14 = Math.max(0, top1.compatibilityScore - top4.compatibilityScore);

      rankingClarityScore = round4(
        0.45 * clamp01(gap12 / 0.10) + 0.55 * clamp01(gap14 / 0.22)
      );

      if (gap12 <= 0.05) {
        uncertaintyFactors.push(
          `Close top rankings: ${top1.careerName} and ${top2.careerName} differ by only ${Math.round(gap12 * 100)} percentage points.`
        );
      }
      if (careerResults.length >= 4 && gap14 <= 0.12) {
        uncertaintyFactors.push(
          `Narrow spread across top four career directions (within ${Math.round(gap14 * 100)} percentage points), indicating broad exploratory overlap.`
        );
      }
    }

    if (consistencyStatus === 'insufficient') {
      uncertaintyFactors.push(
        'Insufficient repeated comparable evidence across all leading career directions to evaluate overall consistency.'
      );
    } else if (consistencyScore !== null && consistencyScore < 0.40) {
      uncertaintyFactors.push(
        `Low within-dimension repeated-answer consistency (${consistencyScore.toFixed(2)}), reflecting mixed or scattered responses.`
      );
    }

    if (focusAvgScore < 0.45) {
      uncertaintyFactors.push(
        'Limited observed evidence sufficiency across the leading career directions.'
      );
    }

    // Evidence sufficiency is strictly independent of ranking clarity and completion percentage
    const score =
      consistencyStatus === 'insufficient'
        ? round4(
            Math.min(
              CONFIDENCE_THRESHOLDS.INSUFFICIENT_CONSISTENCY_SCORE_CAP,
              focusAvgScore
            )
          )
        : round4(clamp01(focusAvgScore));

    const level = toConfidenceLevel(score);
    const evidenceLabel = toEvidenceLabel(level);

    const rankingNote =
      rankingClarityScore !== null
        ? ` Separate ranking-separation indicator: ${rankingClarityScore.toFixed(2)}.`
        : '';

    const uncertaintyNote =
      uncertaintyFactors.length > 0
        ? ` Uncertainty notes: ${uncertaintyFactors.join(' ')}`
        : ' Leading career directions showed clear separation and steady within-dimension signals.';

    return {
      level,
      evidenceLabel,
      score,
      consistencyStatus,
      consistencyScore,
      rankingClarityScore,
      uncertaintyFactors,
      summary: `${evidenceLabel} (internal sufficiency index ${score.toFixed(2)}): evaluated independently of ranking gaps from observed dimension coverage, applicable signal depth, and within-dimension repeated consistency across ${suitabilityAnswers.length} suitability answers.${rankingNote}${uncertaintyNote} This is an internal heuristic coverage indicator, not a statistically or psychometrically validated metric or probability.`,
    };
  }
}
