import {
  type CareerCompatibilityResult,
  type CareerFamilyRecord,
  type CareerRankingStatus,
  type CareersConfig,
  type CareerWeightProfile,
  type CareerWeightsConfig,
  DIMENSION_IDS,
  type DimensionContribution,
  type DimensionId,
  type DimensionsConfig,
  EVIDENCE_CATEGORY_IDS,
  type EvidenceCategoryId,
  type SubmittedAnswer,
} from '../types/contract.ts';
import type { AnswerScoringOutput } from './answerScorer.ts';
import {
  type ConfidenceEstimator,
  EvidenceConfidenceEstimator,
} from './confidenceEstimator.ts';

/**
 * Weighted Career Compatibility Scorer Contract.
 *
 * Responsibilities:
 * - Compute 0.0–1.0 (and 0–100) compatibility scores for all 10 career families.
 * - Normalize weights so career scores are strictly comparable.
 * - Keep existing_knowledge strictly isolated (0 suitability multiplier).
 * - Prevent double-counting by scoring purely from normalized dimensions.
 */
export interface CareerScorer {
  scoreCareers(
    answerScoring: AnswerScoringOutput,
    careersConfig: CareersConfig,
    weightsConfig: CareerWeightsConfig,
    dimensionsConfig: DimensionsConfig,
    answers?: SubmittedAnswer[]
  ): CareerCompatibilityResult[];
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function deriveAnswersFromTrace(answerScoring: AnswerScoringOutput): SubmittedAnswer[] {
  return answerScoring.traceEntries.map((entry) => ({
    questionId: entry.questionId,
    stage: entry.questionId.startsWith('Q_C') ? 'common' : 'adaptive',
    evidenceCategory: entry.evidenceCategory,
    selectedOptionId: entry.selectedOptionId,
    answeredAt: '',
  }));
}

function normalizeCareerWeights(
  profile: CareerWeightProfile
): Array<{ dimensionId: DimensionId; normalizedWeight: number }> {
  const positiveWeights: Array<{ dimensionId: DimensionId; rawWeight: number }> = [];
  let sum = 0;

  for (const dimId of DIMENSION_IDS) {
    const raw = profile.dimensionWeights[dimId] ?? 0;
    if (Number.isFinite(raw) && raw > 0) {
      positiveWeights.push({ dimensionId: dimId, rawWeight: raw });
      sum += raw;
    }
  }

  if (sum <= 0) {
    return [];
  }

  return positiveWeights.map((item) => ({
    dimensionId: item.dimensionId,
    normalizedWeight: item.rawWeight / sum,
  }));
}

function buildReadinessContextNote(
  career: CareerFamilyRecord,
  existingKnowledgeAlignment: number,
  existingKnowledgeQuestionsAnswered: number
): string {
  if (existingKnowledgeQuestionsAnswered === 0) {
    return `Starting-point note: ${career.beginnerEntryHint} (No prior familiarity check recorded; zero-coding beginners start on equal footing.)`;
  }
  if (existingKnowledgeAlignment < 0.35) {
    return `Starting-point note: You are starting fresh in areas related to ${career.name}, which is completely normal—${career.beginnerEntryHint}`;
  }
  return `Starting-point note: You already recognize some everyday concepts near ${career.name}. This familiarity is noted for learning pacing only and did not raise your compatibility score.`;
}

function buildPlainLanguageExplanation(
  career: CareerFamilyRecord,
  compatibilityPercentage: number,
  topContributions: DimensionContribution[],
  evidenceSupport: Record<EvidenceCategoryId, number>,
  rankingStatus: CareerRankingStatus
): string {
  const topDimNames = topContributions
    .filter((c) => c.studentScore > 0)
    .slice(0, 3)
    .map((c) => c.dimensionName);

  const suitabilityCats: Array<Exclude<EvidenceCategoryId, 'existing_knowledge'>> = [
    'interest',
    'reasoning',
    'motivation',
    'aspiration',
  ];
  const strongestEvidence = suitabilityCats
    .map((cat) => ({ cat, score: evidenceSupport[cat] }))
    .sort((a, b) => b.score - a.score)
    .filter((item) => item.score >= 0.35)
    .slice(0, 2)
    .map((item) => item.cat);

  const provisionalQualifier =
    rankingStatus === 'provisional'
      ? ' Provisional ranking: limited dimension or repeated evidence was recorded here, so this score is not as well-supported as comparable rankings and should not be read as a confirmed strong or poor fit.'
      : '';

  if (topDimNames.length === 0) {
    return `${career.name} (${compatibilityPercentage}/100 exploratory fit): Your current answers did not point strongly toward this track's core patterns (${career.shortTagline.toLowerCase()}), though you are always free to explore it later.${provisionalQualifier}`;
  }

  const evidencePhrase =
    strongestEvidence.length > 0
      ? ` Most of this alignment came through your ${strongestEvidence.join(' and ')} answers.`
      : '';

  return `${career.name} (${compatibilityPercentage}/100 exploratory fit): Your answers showed noticeable alignment in ${topDimNames.join(', ')}.${evidencePhrase} ${career.shortTagline}${provisionalQualifier}`;
}

/**
 * Deterministic Stage 3 weighted career scorer.
 */
export class WeightedCareerScorer implements CareerScorer {
  private readonly confidenceEstimator: ConfidenceEstimator;

  constructor(confidenceEstimator: ConfidenceEstimator = new EvidenceConfidenceEstimator()) {
    this.confidenceEstimator = confidenceEstimator;
  }

  scoreCareers(
    answerScoring: AnswerScoringOutput,
    careersConfig: CareersConfig,
    weightsConfig: CareerWeightsConfig,
    dimensionsConfig: DimensionsConfig,
    answers?: SubmittedAnswer[]
  ): CareerCompatibilityResult[] {
    if (weightsConfig.status !== 'ready' || weightsConfig.profiles.length === 0) {
      throw new Error(
        'CONFIG_INVALID: data/careerWeights.json must be populated and marked ready before scoring careers.'
      );
    }

    const dimensionNameById = new Map<DimensionId, string>(
      dimensionsConfig.dimensions.map((d) => [d.id, d.name])
    );
    const weightProfileByCareer = new Map<string, CareerWeightProfile>(
      weightsConfig.profiles.map((p) => [p.careerId, p])
    );

    const effectiveAnswers = answers ?? deriveAnswersFromTrace(answerScoring);
    const existingKnowledgeSummary = answerScoring.evidenceSummaries.find(
      (s) => s.categoryId === 'existing_knowledge'
    );
    const existingKnowledgeCount = existingKnowledgeSummary?.questionsAnswered ?? 0;

    const unscoredResults: Array<Omit<CareerCompatibilityResult, 'rank'>> = [];

    for (const career of careersConfig.careers) {
      const profile = weightProfileByCareer.get(career.id);
      if (!profile) {
        throw new Error(`CONFIG_INVALID: Missing weight profile for career '${career.id}'.`);
      }

      const normalizedWeights = normalizeCareerWeights(profile);

      // Compatibility uses ONLY normalized suitability dimensions (never existing_knowledge,
      // and never double-counting careerAffinityHints).
      let rawCompatibility = 0;
      const contributions: DimensionContribution[] = [];

      for (const { dimensionId, normalizedWeight } of normalizedWeights) {
        const studentScore = clamp01(answerScoring.normalizedDimensions[dimensionId] ?? 0);
        const weightedContribution = round4(studentScore * normalizedWeight);
        rawCompatibility += weightedContribution;

        contributions.push({
          dimensionId,
          dimensionName: dimensionNameById.get(dimensionId) ?? dimensionId,
          studentScore: round4(studentScore),
          careerWeight: round4(normalizedWeight),
          weightedContribution,
        });
      }

      contributions.sort((a, b) => {
        const diff = b.weightedContribution - a.weightedContribution;
        if (Math.abs(diff) > 1e-9) return diff;
        return a.dimensionId.localeCompare(b.dimensionId);
      });

      const compatibilityScore = round4(clamp01(rawCompatibility));
      const compatibilityPercentage = Math.round(compatibilityScore * 100);

      // Compute separate 5-category evidence alignment breakdown
      const evidenceSupport = {} as Record<EvidenceCategoryId, number>;
      for (const evId of EVIDENCE_CATEGORY_IDS) {
        const catDimScores = answerScoring.dimensionScoresByEvidenceCategory[evId];
        let catSupport = 0;
        for (const { dimensionId, normalizedWeight } of normalizedWeights) {
          catSupport += clamp01(catDimScores[dimensionId] ?? 0) * normalizedWeight;
        }
        evidenceSupport[evId] = round4(clamp01(catSupport));
      }

      const confidence = this.confidenceEstimator.estimateCareerConfidence(
        career.id,
        profile,
        answerScoring,
        effectiveAnswers
      );

      const hasMissingWeightedSignals =
        confidence.keySignalsObserved < confidence.keySignalsExpected;
      const hasInsufficientConsistency =
        confidence.consistencyStatus === 'insufficient';
      const rankingStatus: CareerRankingStatus =
        hasMissingWeightedSignals || hasInsufficientConsistency
          ? 'provisional'
          : 'comparable';

      let provisionalReason: string | undefined;
      if (rankingStatus === 'provisional') {
        const gaps: string[] = [];
        if (hasMissingWeightedSignals) {
          gaps.push(
            `only ${confidence.keySignalsObserved} of ${confidence.keySignalsExpected} weighted dimensions were observed`
          );
        }
        if (hasInsufficientConsistency) {
          gaps.push('repeated comparable evidence is insufficient to verify consistency');
        }
        provisionalReason = `Provisional ranking (${gaps.join('; ')}): limited evidence was recorded, so this rank is not as well-supported as comparable rankings and should not be interpreted as a confirmed strong or poor fit.`;
      }

      const readinessContextNote = buildReadinessContextNote(
        career,
        evidenceSupport.existing_knowledge,
        existingKnowledgeCount
      );

      const plainLanguageExplanation = buildPlainLanguageExplanation(
        career,
        compatibilityPercentage,
        contributions,
        evidenceSupport,
        rankingStatus
      );

      unscoredResults.push({
        careerId: career.id,
        careerName: career.name,
        compatibilityScore,
        compatibilityPercentage,
        rankingStatus,
        ...(provisionalReason ? { provisionalReason } : {}),
        confidence,
        topContributingDimensions: contributions,
        evidenceSupport,
        readinessContextNote,
        plainLanguageExplanation,
      });
    }

    // Deterministic sort: compatibilityScore desc, then careerId asc
    unscoredResults.sort((a, b) => {
      const diff = b.compatibilityScore - a.compatibilityScore;
      if (Math.abs(diff) > 1e-9) {
        return diff;
      }
      return a.careerId.localeCompare(b.careerId);
    });

    return unscoredResults.map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));
  }
}
