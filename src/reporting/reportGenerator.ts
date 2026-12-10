import type { AnswerScoringOutput } from '../scoring/answerScorer.ts';
import {
  CONFIDENCE_THRESHOLDS,
  type OverallConfidenceSummary,
} from '../scoring/confidenceEstimator.ts';
import type {
  AssessmentReport,
  AssessmentSession,
  CareerCompatibilityResult,
  CareersConfig,
} from '../types/contract.ts';

/**
 * Explainable Career Report Generator Contract.
 *
 * Responsibilities:
 * - Surface top 3 recommended career paths while returning all 10 ranked careers.
 * - Translate dimension contributions and 5-category evidence into plain English.
 * - Include neutral starting-point summary, exploration areas, heuristic confidence,
 *   and clear non-diagnostic methodology disclaimers.
 */
export interface ReportGenerator {
  generateReport(input: {
    session: AssessmentSession;
    careersConfig: CareersConfig;
    answerScoring: AnswerScoringOutput;
    careerResults: CareerCompatibilityResult[];
    overallConfidence: OverallConfidenceSummary;
  }): AssessmentReport;
}

function buildAreasForFurtherExploration(
  answerScoring: AnswerScoringOutput,
  careerResults: CareerCompatibilityResult[]
): string[] {
  const areas: string[] = [];
  const minObservations = CONFIDENCE_THRESHOLDS.MIN_COMPARABLE_OBSERVATIONS_PER_DIM;

  // 1. Highlight close top career directions worth comparing side-by-side
  const top1 = careerResults[0];
  const top2 = careerResults[1];
  const top3 = careerResults[2];
  if (top1 && top2 && top1.compatibilityPercentage - top2.compatibilityPercentage <= 10) {
    const closeNames =
      top3 && top1.compatibilityPercentage - top3.compatibilityPercentage <= 12
        ? `${top1.careerName}, ${top2.careerName}, and ${top3.careerName}`
        : `${top1.careerName} and ${top2.careerName}`;
    areas.push(
      `Your top matches (${closeNames}) scored closely together—try a short beginner mini-project in more than one of them before narrowing down.`
    );
  }

  // 1b. Clearly identify provisional recommendations (and distinguish them from comparable rankings)
  const provisionalRecommendations = careerResults
    .slice(0, 3)
    .filter((c) => c.rankingStatus === 'provisional');
  if (provisionalRecommendations.length > 0) {
    const summaries = provisionalRecommendations.map(
      (c) =>
        `${c.careerName} (${c.confidence.keySignalsObserved}/${c.confidence.keySignalsExpected} weighted dimensions observed, consistency ${c.confidence.consistencyStatus})`
    );
    areas.push(
      `Provisional recommendations (${summaries.join('; ')}): ${
        provisionalRecommendations.length === 1 ? 'this direction carries' : 'these directions carry'
      } a provisional ranking status due to limited evidence and ${
        provisionalRecommendations.length === 1 ? 'is' : 'are'
      } not equally well-supported as comparable recommendations—do not interpret this score as a confirmed strong or poor fit.`
    );
  }

  // 1c. Identify any provisional careers outside the top 3 as well
  const otherProvisionalCareers = careerResults
    .slice(3)
    .filter((c) => c.rankingStatus === 'provisional');
  if (otherProvisionalCareers.length > 0) {
    const otherNames = otherProvisionalCareers.map((c) => c.careerName).join(', ');
    areas.push(
      `Other provisional career rankings (${otherNames}): these tracks currently have limited evidence and are not equally well-supported as comparable rankings, so lower or higher positions should not be interpreted as a confirmed poor or strong fit.`
    );
  }

  // 2A. Not observed: zero applicable suitability questions answered
  const notObservedDimensions = answerScoring.dimensionDetails
    .filter(
      (d) =>
        (d.probedQuestionCount ?? d.evidenceCount) === 0 ||
        d.observationStatus === 'not_observed'
    )
    .map((d) => d.dimensionName);
  if (notObservedDimensions.length > 0) {
    areas.push(
      `Not observed yet (${notObservedDimensions.slice(0, 4).join(', ')}): no questions in this session focused on these areas, so they remain open to explore—not a sign of low fit or rejection.`
    );
  }

  // 2B. Observed with limited evidence: at least 1 observation, fewer than required comparable observations
  const limitedEvidenceDimensions = answerScoring.dimensionDetails
    .filter((d) => {
      const observedCount = d.probedQuestionCount ?? d.evidenceCount;
      return observedCount > 0 && observedCount < minObservations;
    })
    .map((d) => d.dimensionName);
  if (limitedEvidenceDimensions.length > 0) {
    areas.push(
      `Observed with limited evidence (${limitedEvidenceDimensions.slice(0, 4).join(', ')}): fewer than ${minObservations} comparable questions covered these areas, so trying a short beginner activity can give you a clearer picture.`
    );
  }

  // 2C. Observed with low alignment: sufficient comparable observations exist, low alignment chosen
  const observedLowAlignmentDimensions = answerScoring.dimensionDetails
    .filter((d) => {
      const observedCount = d.probedQuestionCount ?? d.evidenceCount;
      return (
        observedCount >= minObservations &&
        d.observationStatus !== 'not_observed' &&
        (d.observationStatus === 'observed_low_alignment' || d.normalizedScore < 0.25)
      );
    })
    .map((d) => d.dimensionName);
  if (observedLowAlignmentDimensions.length > 0) {
    areas.push(
      `Observed with low alignment (${observedLowAlignmentDimensions.slice(0, 4).join(', ')}): you answered ${minObservations} or more questions covering these areas and prioritized other directions—this reflects your current preferences rather than proof of unsuitability.`
    );
  }

  // 3. Highlight balanced/ambiguous mid-range dimensions with sufficient observations
  const midRangeDimensions = answerScoring.dimensionDetails
    .filter(
      (d) =>
        (d.probedQuestionCount ?? d.evidenceCount) >= minObservations &&
        d.normalizedScore >= 0.4 &&
        d.normalizedScore <= 0.6
    )
    .map((d) => d.dimensionName);
  if (midRangeDimensions.length > 0) {
    areas.push(
      `You showed balanced middle signals in ${midRangeDimensions.slice(0, 3).join(', ')}; real-world mini-challenges can clarify how much you enjoy them.`
    );
  }

  // 4. Highlight any suitability evidence category with sparse coverage
  const sparseCategories = answerScoring.evidenceSummaries
    .filter((e) => e.categoryId !== 'existing_knowledge' && e.questionsAnswered < 2)
    .map((e) => e.categoryName.toLowerCase());
  if (sparseCategories.length > 0) {
    areas.push(
      `Limited observations were recorded for ${sparseCategories.join(', ')}; reflecting on those areas can sharpen your next steps.`
    );
  }

  if (areas.length === 0) {
    areas.push(
      'Your 20 answers covered all core dimensions and evidence categories evenly. A helpful next step is trying a beginner tutorial in each of your top three directions.'
    );
  }

  return areas;
}

/**
 * Deterministic Stage 3 explainable report generator.
 */
export class ExplainableReportGenerator implements ReportGenerator {
  generateReport(input: {
    session: AssessmentSession;
    careersConfig: CareersConfig;
    answerScoring: AnswerScoringOutput;
    careerResults: CareerCompatibilityResult[];
    overallConfidence: OverallConfidenceSummary;
  }): AssessmentReport {
    const recommendedCareerDirections = input.careerResults.slice(0, 3);
    const existingKnowledgeSummary = input.answerScoring.evidenceSummaries.find(
      (s) => s.categoryId === 'existing_knowledge'
    );

    const startingPointSummary =
      existingKnowledgeSummary?.summaryNote ??
      'No prior coding or technical background was assumed or required; your starting familiarity does not raise or lower career compatibility.';

    const areasForFurtherExploration = buildAreasForFurtherExploration(
      input.answerScoring,
      input.careerResults
    );

    return {
      reportVersion: '1.0.0',
      sessionId: input.session.sessionId,
      generatedAt: new Date().toISOString(),
      questionsAnswered: input.session.answers.length,
      recommendedCareerDirections,
      allCareerResults: input.careerResults,
      dimensionProfile: input.answerScoring.dimensionDetails,
      evidenceProfile: input.answerScoring.evidenceSummaries,
      overallConfidence: input.overallConfidence,
      startingPointSummary,
      areasForFurtherExploration,
      methodologyDisclaimer:
        'Exploration Guidance Only: This report offers beginner-friendly career exploration ideas based on your answers across interest, reasoning, motivation, and aspiration. It is NOT a guaranteed career prediction, NOT a coding exam, and NOT a scientifically or psychometrically validated test of personality, intelligence, or innate ability.',
    };
  }
}
