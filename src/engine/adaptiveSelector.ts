import {
  ASSESSMENT_QUOTAS,
  type AdaptiveSelectionExplanation,
  type AssessmentSession,
  type CareerCompatibilityResult,
  type CareerFamilyId,
  DIMENSION_IDS,
  type DimensionId,
  EVIDENCE_CATEGORY_IDS,
  type EvidenceCategoryId,
  type NormalizedDimensionScores,
  type QuestionRecord,
} from '../types/contract.ts';
import type { CommonEvidenceAnalysis } from './decisionTree.ts';

/**
 * Input snapshot used to deterministically pick adaptive questions
 * (6 adaptive items selected from the 16-item adaptive bank).
 */
export interface AdaptiveSelectionInput {
  session: AssessmentSession;
  adaptiveBank: QuestionRecord[];
  tentativeDimensionScores: NormalizedDimensionScores;
  tentativeCareerResults?: CareerCompatibilityResult[];
  evidenceAnalysis?: CommonEvidenceAnalysis;
  questionsById?: Map<string, QuestionRecord>;
}

export interface AdaptiveSelectionDecision {
  selectedQuestion: QuestionRecord;
  selectionReason: string;
  targetedDimensions: DimensionId[];
  evidenceGapsAddressed: EvidenceCategoryId[];
  careerDistinctions: Array<[CareerFamilyId, CareerFamilyId]>;
  priorityScore: number;
}

export interface AdaptiveBatchSelectionResult {
  selectedDecisions: AdaptiveSelectionDecision[];
  explanations: AdaptiveSelectionExplanation[];
}

/**
 * Deterministic Adaptive Selector Contract.
 *
 * Responsibilities:
 * - Require all 14 common questions before selecting adaptive items.
 * - Inspect evidence coverage across all 5 evidence categories and 12 dimensions.
 * - Use adaptiveMetadata to resolve under-explored areas and close career pairs.
 * - Deterministically select 6 unique unasked adaptive questions with stable tie-breaking.
 */
export interface AdaptiveQuestionSelector {
  selectNextAdaptiveQuestion(input: AdaptiveSelectionInput): AdaptiveSelectionDecision | null;
  selectAdaptiveBatch(
    input: AdaptiveSelectionInput,
    count?: number
  ): AdaptiveBatchSelectionResult;
}

function pairKey(c1: CareerFamilyId, c2: CareerFamilyId): string {
  return c1 < c2 ? `${c1}::${c2}` : `${c2}::${c1}`;
}

function roundScore(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function buildFallbackEvidenceAnalysis(input: AdaptiveSelectionInput): CommonEvidenceAnalysis {
  const evidenceCounts = {} as Record<EvidenceCategoryId, number>;
  const evidenceStrengths = {} as Record<EvidenceCategoryId, number>;
  for (const evId of EVIDENCE_CATEGORY_IDS) {
    evidenceCounts[evId] = 0;
    evidenceStrengths[evId] = 0;
  }

  const seenAnswerIds = new Set<string>();
  for (const ans of input.session.answers) {
    if (seenAnswerIds.has(ans.questionId)) {
      continue;
    }
    seenAnswerIds.add(ans.questionId);
    evidenceCounts[ans.evidenceCategory] += 1;
    evidenceStrengths[ans.evidenceCategory] = 0.75;
  }

  const underExploredEvidenceCategories = EVIDENCE_CATEGORY_IDS.filter(
    (evId) => evidenceCounts[evId] < 3
  );

  const dimensionObservationCounts = {} as Record<DimensionId, number>;
  const positiveDimensionSignalCounts = {} as Record<DimensionId, number>;
  const underExploredDimensions: DimensionId[] = [];
  for (const dimId of DIMENSION_IDS) {
    dimensionObservationCounts[dimId] = 0;
    positiveDimensionSignalCounts[dimId] = 0;
  }

  if (input.questionsById) {
    const seenObsQuestionIds = new Set<string>();
    for (const ans of input.session.answers) {
      if (seenObsQuestionIds.has(ans.questionId)) {
        continue;
      }
      seenObsQuestionIds.add(ans.questionId);

      if (ans.evidenceCategory === 'existing_knowledge') {
        continue;
      }
      const q = input.questionsById.get(ans.questionId);
      const opt = q?.options.find((o) => o.id === ans.selectedOptionId);
      if (!q || !opt) {
        continue;
      }
      for (const dimId of DIMENSION_IDS) {
        const chosenSignal = Math.max(0, Math.min(1, opt.dimensionSignals[dimId] ?? 0));
        const maxPossibleForQ = Math.max(
          0,
          ...q.options.map((o) => Math.max(0, Math.min(1, o.dimensionSignals[dimId] ?? 0)))
        );
        if (maxPossibleForQ > 0) {
          dimensionObservationCounts[dimId] += 1;
          if (chosenSignal > 0) {
            positiveDimensionSignalCounts[dimId] += 1;
          }
        }
      }
    }
    for (const dimId of DIMENSION_IDS) {
      const score = input.tentativeDimensionScores[dimId] ?? 0;
      const isAmbiguousMidSignal = score >= 0.35 && score <= 0.65;
      if (dimensionObservationCounts[dimId] < 3 || isAmbiguousMidSignal) {
        underExploredDimensions.push(dimId);
      }
    }
  } else {
    for (const dimId of DIMENSION_IDS) {
      const score = input.tentativeDimensionScores[dimId] ?? 0;
      if ((score >= 0.35 && score <= 0.65) || score === 0) {
        underExploredDimensions.push(dimId);
      }
    }
  }

  const exploratoryCareerAffinities = {} as Record<CareerFamilyId, number>;
  const closeCareerPairs: Array<[CareerFamilyId, CareerFamilyId]> = [];

  if (input.tentativeCareerResults && input.tentativeCareerResults.length > 0) {
    for (const res of input.tentativeCareerResults) {
      exploratoryCareerAffinities[res.careerId] = res.compatibilityScore;
    }
  }

  return {
    evidenceCounts,
    evidenceStrengths,
    underExploredEvidenceCategories,
    dimensionObservationCounts,
    positiveDimensionSignalCounts,
    tentativeDimensionSignals: input.tentativeDimensionScores,
    underExploredDimensions,
    exploratoryCareerAffinities,
    closeCareerPairs,
    eligibleCareers: [],
    knowledgeBaselineTags: [],
  };
}

/**
 * Stage 2B deterministic adaptive selector.
 *
 * Uses greedy iterative selection across 6 picks, updating simulated dimension,
 * evidence-category, and career-pair coverage after each pick so the 6 chosen
 * questions complement each other without redundancy.
 */
export class DeterministicAdaptiveSelector implements AdaptiveQuestionSelector {
  selectAdaptiveBatch(
    input: AdaptiveSelectionInput,
    count: number = ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT
  ): AdaptiveBatchSelectionResult {
    const commonAnsweredCount = input.session.answers.filter((a) => a.stage === 'common').length;
    if (commonAnsweredCount < ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT) {
      throw new Error(
        `ADAPTIVE_PRECONDITION_FAILED: Cannot select adaptive questions until all ${ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT} common questions are answered (currently ${commonAnsweredCount}).`
      );
    }

    const analysis = input.evidenceAnalysis ?? buildFallbackEvidenceAnalysis(input);

    const answeredOrAskedIds = new Set<string>([
      ...input.session.answers.map((a) => a.questionId),
      ...input.session.askedQuestionIds,
    ]);

    const availableAdaptive = [...input.adaptiveBank]
      .filter((q) => q.stage === 'adaptive' && !answeredOrAskedIds.has(q.id))
      .sort((a, b) => a.id.localeCompare(b.id));

    if (availableAdaptive.length < count) {
      throw new Error(
        `INSUFFICIENT_ADAPTIVE_BANK: Need ${count} unasked adaptive questions, but only ${availableAdaptive.length} are available.`
      );
    }

    // Track evolving simulated coverage across iterative picks 1..count
    const simulatedDimCounts = { ...analysis.dimensionObservationCounts };
    const simulatedEvCounts = { ...analysis.evidenceCounts };
    const coveredPairCounts = new Map<string, number>();

    const closePairSet = new Set(
      analysis.closeCareerPairs.map(([c1, c2]) => pairKey(c1, c2))
    );
    const maxCareerAffinity = Math.max(
      0.001,
      ...Object.values(analysis.exploratoryCareerAffinities)
    );

    const remainingPool = [...availableAdaptive];
    const selectedDecisions: AdaptiveSelectionDecision[] = [];
    const explanations: AdaptiveSelectionExplanation[] = [];

    for (let step = 0; step < count; step += 1) {
      let bestCandidate: QuestionRecord | null = null;
      let bestPriority = -1;
      let bestBreakdown: {
        targetedDimensions: DimensionId[];
        evidenceGapsAddressed: EvidenceCategoryId[];
        careerDistinctions: Array<[CareerFamilyId, CareerFamilyId]>;
        reason: string;
      } | null = null;

      for (const candidate of remainingPool) {
        const meta = candidate.adaptiveMetadata;
        const candidateDims = meta?.clarifiesDimensions ?? candidate.targetDimensions;
        const candidatePairs = meta?.distinguishesCareerPairs ?? [];
        const candidateEvCats = meta?.clarifiesEvidenceCategories ?? [candidate.evidenceCategory];

        // 1. Dimension gap urgency (rewards under-explored dimensions)
        let dimScoreSum = 0;
        const addressedDims: DimensionId[] = [];
        for (const dimId of candidateDims) {
          const obs = simulatedDimCounts[dimId] ?? 0;
          const isUnderExplored =
            obs < 3 || analysis.underExploredDimensions.includes(dimId);
          const urgency = (1 / (1 + obs)) * (isUnderExplored ? 1.35 : 0.7);
          dimScoreSum += urgency;
          if (isUnderExplored || obs < 4) {
            addressedDims.push(dimId);
          }
        }
        const dimensionGapScore =
          candidateDims.length > 0 ? dimScoreSum / candidateDims.length : 0;

        // 2. Evidence category gap urgency (rewards missing/low evidence categories,
        //    while preventing already-covered existing_knowledge from crowding out suitability)
        const primaryEv = candidate.evidenceCategory;
        const primaryEvCount = simulatedEvCounts[primaryEv] ?? 0;
        let evidenceGapScore = 0;
        const addressedEvCats: EvidenceCategoryId[] = [];

        if (primaryEv === 'existing_knowledge') {
          if (primaryEvCount === 0) {
            evidenceGapScore = 1.25;
            addressedEvCats.push(primaryEv);
          } else if (primaryEvCount < 2) {
            evidenceGapScore = 0.7;
            addressedEvCats.push(primaryEv);
          } else {
            // Baseline knowledge already captured in common questions; low priority
            evidenceGapScore = 0.08;
          }
        } else {
          const targetByCategory: Record<Exclude<EvidenceCategoryId, 'existing_knowledge'>, number> = {
            interest: 5,
            reasoning: 5,
            motivation: 4,
            aspiration: 4,
          };
          const target = targetByCategory[primaryEv];
          if (primaryEvCount === 0) {
            evidenceGapScore = 1.25;
          } else if (primaryEvCount < target) {
            evidenceGapScore = 0.9 / (1 + primaryEvCount * 0.45);
          } else {
            evidenceGapScore = 0.25 / (1 + primaryEvCount * 0.5);
          }
          if (
            primaryEvCount < target ||
            analysis.underExploredEvidenceCategories.includes(primaryEv)
          ) {
            addressedEvCats.push(primaryEv);
          }
        }

        for (const secEv of candidateEvCats) {
          if (
            secEv !== primaryEv &&
            (simulatedEvCounts[secEv] ?? 0) < 3 &&
            !addressedEvCats.includes(secEv)
          ) {
            evidenceGapScore += 0.12;
            addressedEvCats.push(secEv);
          }
        }

        // 3. Career pair distinction urgency (investigates overlapping top/close careers)
        let distinctionScore = 0;
        const activePairs: Array<[CareerFamilyId, CareerFamilyId]> = [];

        for (const [c1, c2] of candidatePairs) {
          const key = pairKey(c1, c2);
          const alreadyCovered = coveredPairCounts.get(key) ?? 0;
          const affinity1 = analysis.exploratoryCareerAffinities[c1] ?? 0;
          const affinity2 = analysis.exploratoryCareerAffinities[c2] ?? 0;

          const pairProminence = (affinity1 + affinity2) / (2 * maxCareerAffinity);
          const isExplicitClosePair = closePairSet.has(key);
          const closenessFactor =
            pairProminence > 0
              ? Math.max(0.25, 1 - Math.abs(affinity1 - affinity2) / maxCareerAffinity)
              : 0;

          const diminishingReturn = Math.pow(0.35, alreadyCovered);
          const basePairValue = isExplicitClosePair
            ? Math.max(0.75, pairProminence)
            : pairProminence * closenessFactor;
          const pairValue = basePairValue * diminishingReturn;

          distinctionScore = Math.max(distinctionScore, pairValue);
          if (isExplicitClosePair || pairProminence >= 0.35) {
            activePairs.push([c1, c2]);
          }
        }

        const totalPriority = roundScore(
          0.38 * dimensionGapScore + 0.30 * evidenceGapScore + 0.32 * distinctionScore
        );

        const isBetterScore = totalPriority > bestPriority + 1e-9;
        const isDeterministicTieWin =
          Math.abs(totalPriority - bestPriority) <= 1e-9 &&
          bestCandidate !== null &&
          candidate.id.localeCompare(bestCandidate.id) < 0;

        if (bestCandidate === null || isBetterScore || isDeterministicTieWin) {
          bestCandidate = candidate;
          bestPriority = totalPriority;

          const effectiveDims = addressedDims.length > 0 ? addressedDims : [...candidateDims];
          const effectiveEv = addressedEvCats.length > 0 ? addressedEvCats : [primaryEv];
          const effectivePairs = activePairs.length > 0 ? activePairs : [...candidatePairs];

          const pairLabels = effectivePairs.map(([a, b]) => `${a} vs ${b}`).join(', ');
          const reasonParts = [
            `Explores ${effectiveEv.join('/')} evidence (${primaryEv} count=${primaryEvCount})`,
            `clarifies ${effectiveDims.slice(0, 3).join(', ')}`,
          ];
          if (pairLabels.length > 0) {
            reasonParts.push(`and distinguishes ${pairLabels}`);
          }
          if (meta?.clarificationFocus) {
            reasonParts.push(`(${meta.clarificationFocus})`);
          }

          bestBreakdown = {
            targetedDimensions: effectiveDims,
            evidenceGapsAddressed: effectiveEv,
            careerDistinctions: effectivePairs,
            reason: `${reasonParts.join('; ')}.`,
          };
        }
      }

      if (!bestCandidate || !bestBreakdown) {
        break;
      }

      // Commit simulated coverage updates so subsequent picks diversify cleanly
      const idx = remainingPool.findIndex((q) => q.id === bestCandidate!.id);
      if (idx >= 0) {
        remainingPool.splice(idx, 1);
      }

      for (const dimId of bestCandidate.adaptiveMetadata?.clarifiesDimensions ??
        bestCandidate.targetDimensions) {
        simulatedDimCounts[dimId] = (simulatedDimCounts[dimId] ?? 0) + 1;
      }
      simulatedEvCounts[bestCandidate.evidenceCategory] =
        (simulatedEvCounts[bestCandidate.evidenceCategory] ?? 0) + 1;

      for (const [c1, c2] of bestCandidate.adaptiveMetadata?.distinguishesCareerPairs ?? []) {
        const key = pairKey(c1, c2);
        coveredPairCounts.set(key, (coveredPairCounts.get(key) ?? 0) + 1);
      }

      selectedDecisions.push({
        selectedQuestion: bestCandidate,
        selectionReason: bestBreakdown.reason,
        targetedDimensions: bestBreakdown.targetedDimensions,
        evidenceGapsAddressed: bestBreakdown.evidenceGapsAddressed,
        careerDistinctions: bestBreakdown.careerDistinctions,
        priorityScore: bestPriority,
      });

      explanations.push({
        questionId: bestCandidate.id,
        selectionOrder: step + 1,
        evidenceGapsAddressed: bestBreakdown.evidenceGapsAddressed,
        clarifiedDimensions: bestBreakdown.targetedDimensions,
        careerDistinctions: bestBreakdown.careerDistinctions,
        selectionReason: bestBreakdown.reason,
        priorityScore: bestPriority,
      });
    }

    return {
      selectedDecisions,
      explanations,
    };
  }

  selectNextAdaptiveQuestion(input: AdaptiveSelectionInput): AdaptiveSelectionDecision | null {
    const commonAnsweredCount = input.session.answers.filter((a) => a.stage === 'common').length;
    if (commonAnsweredCount < ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT) {
      throw new Error(
        `ADAPTIVE_PRECONDITION_FAILED: Cannot select adaptive questions until all ${ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT} common questions are answered (currently ${commonAnsweredCount}).`
      );
    }

    const batch = this.selectAdaptiveBatch(input, 1);
    return batch.selectedDecisions[0] ?? null;
  }
}
