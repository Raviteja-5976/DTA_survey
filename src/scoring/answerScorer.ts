import {
  DIMENSION_IDS,
  type DimensionId,
  type DimensionObservationStatus,
  type DimensionScoreDetail,
  type DimensionsConfig,
  EVIDENCE_CATEGORY_IDS,
  type EvidenceCategoryId,
  type EvidenceCategorySummary,
  type NormalizedDimensionScores,
  type OptionChoiceId,
  type QuestionRecord,
  type SubmittedAnswer,
} from '../types/contract.ts';

export interface DimensionTraceContribution {
  dimensionId: DimensionId;
  rawSignal: number;
  maxPossibleForQuestion: number;
}

export interface AnswerDimensionTrace {
  questionId: string;
  selectedOptionId: OptionChoiceId;
  evidenceCategory: EvidenceCategoryId;
  contributesToSuitability: boolean;
  dimensionContributions: DimensionTraceContribution[];
  branchTags: string[];
}

export const MEANINGFUL_SIGNAL_THRESHOLD = 0.25;

export interface AnswerScoringOutput {
  normalizedDimensions: NormalizedDimensionScores;
  dimensionDetails: DimensionScoreDetail[];
  evidenceSummaries: EvidenceCategorySummary[];
  /**
   * Scores computed strictly per evidence category so existing_knowledge
   * remains isolated from interest, reasoning, motivation, and aspiration.
   */
  dimensionScoresByEvidenceCategory: Record<EvidenceCategoryId, NormalizedDimensionScores>;
  /**
   * Count of applicable suitability questions actually answered per dimension
   * (includes rawSignal = 0 when the question genuinely measures the dimension).
   */
  observedQuestionCounts: Record<DimensionId, number>;
  /**
   * Count of suitability answers with positive (> 0) selected-option signal per dimension.
   */
  positiveSignalCounts: Record<DimensionId, number>;
  /**
   * Count of suitability answers with meaningful (>= 0.25) selected-option signal per dimension.
   */
  meaningfulSignalCounts: Record<DimensionId, number>;
  /**
   * Distinguishes not observed vs. observed with low alignment vs. observed with positive alignment.
   */
  observationStatuses: Record<DimensionId, DimensionObservationStatus>;
  /**
   * Full per-answer audit trace linking question -> option -> dimension -> evidence category.
   */
  traceEntries: AnswerDimensionTrace[];
}

/**
 * Answer-to-Dimension Scorer Contract.
 *
 * Responsibilities:
 * - Aggregate selected option signals across answered questions.
 * - Normalize every dimension score onto a clean 0.0–1.0 scale.
 * - Keep the five evidence categories separate during aggregation.
 * - Never let existing_knowledge alter suitability dimension scores.
 */
export interface AnswerScorer {
  scoreAnswers(
    answers: SubmittedAnswer[],
    questionsById: Map<string, QuestionRecord>,
    dimensionsConfig: DimensionsConfig
  ): AnswerScoringOutput;
}

const EVIDENCE_DISPLAY_NAMES: Record<EvidenceCategoryId, string> = {
  interest: 'Interest',
  existing_knowledge: 'Existing Knowledge',
  reasoning: 'Reasoning',
  motivation: 'Motivation',
  aspiration: 'Aspiration',
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function createZeroDimensionMap(): NormalizedDimensionScores {
  const map = {} as NormalizedDimensionScores;
  for (const dimId of DIMENSION_IDS) {
    map[dimId] = 0;
  }
  return map;
}

/**
 * Deterministic Stage 3 answer scorer.
 *
 * Prevents double-counting by reading ONLY `option.dimensionSignals` for dimension
 * scores (ignoring `careerAffinityHints` completely during career scoring) and by
 * attributing each answered question once to its primary `evidenceCategory`.
 */
export class DeterministicAnswerScorer implements AnswerScorer {
  scoreAnswers(
    answers: SubmittedAnswer[],
    questionsById: Map<string, QuestionRecord>,
    dimensionsConfig: DimensionsConfig
  ): AnswerScoringOutput {
    const dimensionNameById = new Map<DimensionId, string>(
      dimensionsConfig.dimensions.map((d) => [d.id, d.name])
    );

    const suitEarned = createZeroDimensionMap();
    const suitPossible = createZeroDimensionMap();
    const suitProbedCount = createZeroDimensionMap();
    const positiveSignalCounts = createZeroDimensionMap();
    const meaningfulSignalCounts = createZeroDimensionMap();

    const catEarned = {} as Record<EvidenceCategoryId, NormalizedDimensionScores>;
    const catPossible = {} as Record<EvidenceCategoryId, NormalizedDimensionScores>;
    const catQuestionCounts = {} as Record<EvidenceCategoryId, number>;
    const catSignalStrengthSum = {} as Record<EvidenceCategoryId, number>;

    for (const evId of EVIDENCE_CATEGORY_IDS) {
      catEarned[evId] = createZeroDimensionMap();
      catPossible[evId] = createZeroDimensionMap();
      catQuestionCounts[evId] = 0;
      catSignalStrengthSum[evId] = 0;
    }

    const traceEntries: AnswerDimensionTrace[] = [];
    const seenQuestionIds = new Set<string>();

    for (const answer of answers) {
      // Guard against duplicate answer entries in defensive/synthetic inputs
      if (seenQuestionIds.has(answer.questionId)) {
        continue;
      }
      seenQuestionIds.add(answer.questionId);

      const question = questionsById.get(answer.questionId);
      if (!question) {
        continue;
      }
      const selectedOption = question.options.find((opt) => opt.id === answer.selectedOptionId);
      if (!selectedOption) {
        continue;
      }

      const evCat = question.evidenceCategory;
      const isSuitabilityCategory = evCat !== 'existing_knowledge';

      catQuestionCounts[evCat] += 1;
      const primaryEvStrength = clamp01(selectedOption.evidenceContributions?.[evCat] ?? 0);
      catSignalStrengthSum[evCat] += primaryEvStrength;

      const contributions: DimensionTraceContribution[] = [];

      for (const dimId of DIMENSION_IDS) {
        const rawSignal = clamp01(selectedOption.dimensionSignals[dimId] ?? 0);
        const maxPossibleForQuestion = clamp01(
          Math.max(
            0,
            ...question.options.map((opt) => clamp01(opt.dimensionSignals[dimId] ?? 0))
          )
        );

        if (maxPossibleForQuestion > 0) {
          catEarned[evCat][dimId] += rawSignal;
          catPossible[evCat][dimId] += maxPossibleForQuestion;

          if (isSuitabilityCategory) {
            suitEarned[dimId] += rawSignal;
            suitPossible[dimId] += maxPossibleForQuestion;
            suitProbedCount[dimId] += 1;
            if (rawSignal > 0) {
              positiveSignalCounts[dimId] += 1;
            }
            if (rawSignal >= MEANINGFUL_SIGNAL_THRESHOLD) {
              meaningfulSignalCounts[dimId] += 1;
            }
          }

          contributions.push({
            dimensionId: dimId,
            rawSignal: round4(rawSignal),
            maxPossibleForQuestion: round4(maxPossibleForQuestion),
          });
        }
      }

      traceEntries.push({
        questionId: question.id,
        selectedOptionId: selectedOption.id,
        evidenceCategory: evCat,
        contributesToSuitability: isSuitabilityCategory,
        dimensionContributions: contributions,
        branchTags: selectedOption.branchTags ?? [],
      });
    }

    const normalizedDimensions = createZeroDimensionMap();
    const dimensionDetails: DimensionScoreDetail[] = [];
    const observedQuestionCounts = createZeroDimensionMap();
    const observationStatuses = {} as Record<DimensionId, DimensionObservationStatus>;

    for (const dimId of DIMENSION_IDS) {
      const earned = suitEarned[dimId];
      const possible = suitPossible[dimId];
      const observedCount = suitProbedCount[dimId];
      const normalizedScore = possible > 0 ? round4(clamp01(earned / possible)) : 0;
      normalizedDimensions[dimId] = normalizedScore;
      observedQuestionCounts[dimId] = observedCount;

      let observationStatus: DimensionObservationStatus;
      if (observedCount === 0) {
        observationStatus = 'not_observed';
      } else if (positiveSignalCounts[dimId] === 0 || normalizedScore < MEANINGFUL_SIGNAL_THRESHOLD) {
        observationStatus = 'observed_low_alignment';
      } else {
        observationStatus = 'observed_positive_alignment';
      }
      observationStatuses[dimId] = observationStatus;

      dimensionDetails.push({
        dimensionId: dimId,
        dimensionName: dimensionNameById.get(dimId) ?? dimId,
        normalizedScore,
        rawEarned: round4(earned),
        rawPossible: round4(possible),
        evidenceCount: observedCount,
        positiveMeaningfulCount: meaningfulSignalCounts[dimId],
        probedQuestionCount: observedCount,
        observationStatus,
      });
    }

    const dimensionScoresByEvidenceCategory = {} as Record<
      EvidenceCategoryId,
      NormalizedDimensionScores
    >;
    const evidenceSummaries: EvidenceCategorySummary[] = [];

    for (const evId of EVIDENCE_CATEGORY_IDS) {
      const scoresMap = createZeroDimensionMap();
      for (const dimId of DIMENSION_IDS) {
        const possible = catPossible[evId][dimId];
        const earned = catEarned[evId][dimId];
        scoresMap[dimId] = possible > 0 ? round4(clamp01(earned / possible)) : 0;
      }
      dimensionScoresByEvidenceCategory[evId] = scoresMap;

      const count = catQuestionCounts[evId];
      const signalStrength = count > 0 ? round4(clamp01(catSignalStrengthSum[evId] / count)) : 0;

      const topObservedDimensions = [...DIMENSION_IDS]
        .filter((dimId) => scoresMap[dimId] > 0)
        .sort((a, b) => {
          const diff = scoresMap[b] - scoresMap[a];
          if (Math.abs(diff) > 1e-9) return diff;
          return a.localeCompare(b);
        })
        .slice(0, 3);

      const topNames = topObservedDimensions
        .map((id) => dimensionNameById.get(id) ?? id)
        .join(', ');

      let summaryNote: string;
      if (count === 0) {
        summaryNote = `No ${EVIDENCE_DISPLAY_NAMES[evId].toLowerCase()} answers were recorded yet.`;
      } else if (evId === 'existing_knowledge') {
        const baselineTags = traceEntries
          .filter((t) => t.evidenceCategory === 'existing_knowledge')
          .flatMap((t) => t.branchTags);
        const isFreshBeginner = baselineTags.some(
          (tag) =>
            tag === 'know_fresh_beginner' ||
            tag === 'know_zero_tinkering' ||
            tag === 'adapt_know_none_infra' ||
            tag === 'adapt_know_none_product'
        );
        summaryNote = isFreshBeginner
          ? 'Starting-point check shows you are beginning fresh with no prior coding or behind-the-scenes exposure—all ten career paths remain equally open to you.'
          : `Starting-point check noted casual familiarity${topNames ? ` around ${topNames}` : ''}. This is a neutral baseline note only and does not raise or lower career compatibility.`;
      } else {
        summaryNote = topNames
          ? `Across ${count} ${EVIDENCE_DISPLAY_NAMES[evId].toLowerCase()} question(s), your answers showed clearest alignment with ${topNames}.`
          : `Recorded ${count} ${EVIDENCE_DISPLAY_NAMES[evId].toLowerCase()} question(s) with balanced exploratory signals.`;
      }

      evidenceSummaries.push({
        categoryId: evId,
        categoryName: EVIDENCE_DISPLAY_NAMES[evId],
        questionsAnswered: count,
        signalStrength,
        topObservedDimensions,
        summaryNote,
      });
    }

    return {
      normalizedDimensions,
      dimensionDetails,
      evidenceSummaries,
      dimensionScoresByEvidenceCategory,
      observedQuestionCounts,
      positiveSignalCounts,
      meaningfulSignalCounts,
      observationStatuses,
      traceEntries,
    };
  }
}
