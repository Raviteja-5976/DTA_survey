import { useState } from 'react';
import {
  ASSESSMENT_QUOTAS,
  CAREER_FAMILY_IDS,
  DIMENSION_IDS,
  EVIDENCE_CATEGORY_IDS,
  createAssessmentEngine,
} from './index.ts';
import type {
  AdaptiveSelectionExplanation,
  AssessmentReport,
  AssessmentSession,
  EngineResult,
  OptionChoiceId,
  PublicQuestionPayload,
  SessionProgress,
} from './types/contract.ts';
import type { CommonEvidenceAnalysis } from './engine/decisionTree.ts';
import type { AnswerScoringOutput } from './scoring/answerScorer.ts';
import { CONFIDENCE_THRESHOLDS } from './scoring/confidenceEstimator.ts';
import type { QuestionRecord } from './types/contract.ts';

type CompletedAssessment = {
  report: AssessmentReport;
  session: AssessmentSession;
  adaptiveExplanations: AdaptiveSelectionExplanation[];
  commonEvidence: CommonEvidenceAnalysis;
  answerScoring: AnswerScoringOutput;
};

function unwrap<T>(result: EngineResult<T>): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.data;
}

function formatScore(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function formatIndex(value: number): string {
  return `${Math.round(value * 100)}/100`;
}

function formatDecimal(value: number | null): string {
  return value === null ? 'Unavailable' : value.toFixed(4);
}

function formatEntries(entries: Array<[string, number]>): string {
  return entries.length > 0
    ? entries.map(([name, value]) => `${name}: ${formatDecimal(value)}`).join(', ')
    : 'No mapped values';
}

function progressValue(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status.replaceAll('_', '-')}`}>{status}</span>;
}

function ScoreBar({
  value,
  label,
  className = '',
}: {
  value: number;
  label: string;
  className?: string;
}) {
  return (
    <progress
      className={`score-progress ${className}`}
      max={100}
      value={progressValue(value)}
      aria-label={label}
    />
  );
}

function CalculationSection({
  number,
  title,
  subtitle,
  children,
}: {
  number: number;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <details className="calculation-card">
      <summary className="calculation-summary">
        <span className="step-number">STEP {String(number).padStart(2, '0')}</span>
        <span className="step-copy">
          <strong>{title}</strong>
          <span>{subtitle}</span>
        </span>
        <span className="disclosure-indicator" aria-hidden="true">
          +
        </span>
      </summary>
      <div className="calculation-content">{children}</div>
    </details>
  );
}

function ResultDashboard({
  completed,
  engine,
  onRestart,
}: {
  completed: CompletedAssessment;
  engine: ReturnType<typeof createAssessmentEngine>;
  onRestart: () => void;
}) {
  const { report, session, answerScoring, commonEvidence, adaptiveExplanations } = completed;
  const config = engine.deps.config;
  const leadingCareer = report.allCareerResults[0];
  const topThree = report.allCareerResults.slice(0, 3);
  const questionById = new Map(
    config.questions.questions.map((question) => [question.id, question])
  );
  const optionLabel = (questionId: string, optionId: string): string => {
    const option = questionById
      .get(questionId)
      ?.options.find((candidate) => candidate.id === optionId);
    return option?.label ?? 'Option label unavailable';
  };
  const weightedProfiles = new Map(
    config.careerWeights.profiles.map((profile) => [profile.careerId, profile])
  );
  const dimensionNames = new Map(
    config.dimensions.dimensions.map((dimension) => [dimension.id, dimension.name])
  );
  const careerNames = new Map(
    config.careers.careers.map((career) => [career.id, career.name])
  );

  if (!leadingCareer) {
    return <div className="error-card">The engine returned no career results.</div>;
  }

  return (
    <main className="dashboard-shell">
      <section className="dashboard-heading">
        <div>
          <p className="eyebrow">YOUR DEVTRACK RESULTS</p>
          <h1>Career discovery summary</h1>
          <p className="heading-description">
            A transparent view of your answers and the engine’s exploratory career matches.
          </p>
        </div>
        <button className="button button-secondary" onClick={onRestart}>
          Start a new assessment
        </button>
      </section>

      <section className="summary-grid" aria-label="Assessment summary">
        <article className="summary-card">
          <span className="summary-label">Assessment status</span>
          <strong className="summary-value">
            {report.questionsAnswered}/{ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT}
          </strong>
          <span className="summary-support">All questions answered</span>
        </article>
        <article className="summary-card summary-card-featured">
          <span className="summary-label">Leading career</span>
          <strong className="summary-value summary-career-name">{leadingCareer.careerName}</strong>
          <span className="summary-support">
            {leadingCareer.compatibilityPercentage}/100 compatibility
          </span>
        </article>
        <article className="summary-card">
          <span className="summary-label">Evidence strength</span>
          <strong className="summary-value summary-evidence">
            {report.overallConfidence.evidenceLabel}
          </strong>
          <span className="summary-support">
            Confidence index {formatIndex(report.overallConfidence.score)} (not a probability)
          </span>
        </article>
        <article className="summary-card">
          <span className="summary-label">Ranking clarity</span>
          <strong className="summary-value">
            {report.overallConfidence.rankingClarityScore === null
              ? 'Unavailable'
              : formatIndex(report.overallConfidence.rankingClarityScore)}
          </strong>
          <span className="summary-support">Separate from evidence strength</span>
        </article>
      </section>

      <section className="primary-grid">
        <article className="panel lead-panel">
          <div className="panel-heading-row">
            <div>
              <p className="eyebrow">TOP MATCH</p>
              <h2>{leadingCareer.careerName}</h2>
            </div>
            <div className="lead-score">
              <strong>{leadingCareer.compatibilityPercentage}</strong>
              <span>/ 100</span>
            </div>
          </div>
          <ScoreBar
            value={leadingCareer.compatibilityPercentage}
            label={`Leading career compatibility ${leadingCareer.compatibilityPercentage} out of 100`}
            className="score-progress-large"
          />
          <p className="lead-explanation">{leadingCareer.plainLanguageExplanation}</p>
          <div className="driver-list">
            {leadingCareer.topContributingDimensions
              .filter((contribution) => contribution.studentScore > 0)
              .slice(0, 3)
              .map((contribution) => (
                <div className="driver-chip" key={contribution.dimensionId}>
                  <span>{contribution.dimensionName}</span>
                  <strong>{formatScore(contribution.studentScore)} signal</strong>
                </div>
              ))}
          </div>
        </article>

        <aside className="panel context-panel">
          <p className="eyebrow">HOW TO READ THIS</p>
          <h2>Exploration, not prediction</h2>
          <p>
            Compatibility scores compare your answer signals with the engine’s career-weight
            profiles. They are not probabilities, guarantees, or a measure of ability.
          </p>
          {report.overallConfidence.uncertaintyFactors.length > 0 ? (
            <ul className="uncertainty-list">
              {report.overallConfidence.uncertaintyFactors.map((factor) => (
                <li key={factor}>{factor}</li>
              ))}
            </ul>
          ) : (
            <p className="quiet-note">The engine returned no overall uncertainty flags.</p>
          )}
          {topThree.some((career) => career.rankingStatus === 'provisional') && (
            <div className="provisional-callout">
              One or more leading careers have provisional rankings. Their scores have limited
              supporting evidence and should not be read as a confirmed strong or poor fit.
            </div>
          )}
        </aside>
      </section>

      <section className="panel ranking-panel">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">ALL CAREER DIRECTIONS</p>
            <h2>Career ranking</h2>
          </div>
          <span className="table-caption">Sorted by the engine’s final compatibility score</span>
        </div>
        <div className="table-scroll">
          <table className="ranking-table">
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Career</th>
                <th scope="col">Compatibility</th>
                <th scope="col">Evidence status</th>
              </tr>
            </thead>
            <tbody>
              {report.allCareerResults.map((career) => (
                <tr
                  className={career.rank <= 3 ? `top-rank top-rank-${career.rank}` : ''}
                  key={career.careerId}
                >
                  <td>
                    <span className="rank-number">{String(career.rank).padStart(2, '0')}</span>
                  </td>
                  <td>
                    <strong>{career.careerName}</strong>
                    {career.rank === 1 && <span className="leader-tag">LEADING MATCH</span>}
                  </td>
                  <td>
                    <div className="score-cell">
                      <span>{career.compatibilityPercentage}/100</span>
                      <ScoreBar
                        value={career.compatibilityPercentage}
                        label={`${career.careerName} compatibility ${career.compatibilityPercentage} out of 100`}
                      />
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={career.rankingStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel explanation-panel">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">RESULT EXPLANATION</p>
            <h2>What contributed to the ranking?</h2>
          </div>
        </div>
        <div className="explanation-grid">
          {topThree.map((career) => (
            <article className="match-card" key={career.careerId}>
              <div className="match-card-heading">
                <span className="rank-number">{String(career.rank).padStart(2, '0')}</span>
                <div>
                  <h3>{career.careerName}</h3>
                  <span>{career.compatibilityPercentage}/100</span>
                </div>
                <StatusBadge status={career.rankingStatus} />
              </div>
              <p>{career.plainLanguageExplanation}</p>
              <ul className="compact-contributions">
                {career.topContributingDimensions
                  .filter((contribution) => contribution.studentScore > 0)
                  .slice(0, 3)
                  .map((contribution) => (
                    <li key={contribution.dimensionId}>
                      {contribution.dimensionName}: {formatScore(contribution.studentScore)} answer
                      signal
                    </li>
                  ))}
              </ul>
            </article>
          ))}
        </div>
        {report.areasForFurtherExploration && report.areasForFurtherExploration.length > 0 && (
          <div className="exploration-note">
            <h3>Evidence and next steps</h3>
            <ul>
              {report.areasForFurtherExploration.map((area) => (
                <li key={area}>{area}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="calculation-section">
        <div className="section-title-row calculation-heading">
          <div>
            <p className="eyebrow">TRANSPARENT ENGINE TRACE</p>
            <h2>How these results were calculated</h2>
          </div>
          <p>Expand a step to inspect the actual values returned by the engine.</p>
        </div>

        <CalculationSection
          number={1}
          title="Decision-tree analysis"
          subtitle={`The ${ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT} common answers create a broad evidence snapshot; no career is removed.`}
        >
          <p className="formula-note">
            Common questions are presented in their configured order. The decision tree counts
            category and dimension observations, calculates tentative common-phase signals, and
            records exploratory career affinities for adaptive selection.
          </p>
          <p className="formula-note">
            For each common-phase dimension: tentative signal = toFixed4(earned selected-option
            signal ÷ maximum available signal across applicable questions); it is 0 when no
            applicable signal is available. Common evidence strength = toFixed4(primary-category
            contribution sum plus positive secondary contributions ÷ primary answer count); a
            missing primary contribution defaults to 0.8 in this analysis.
            Existing-knowledge answers do not enter suitability dimensions or exploratory career
            affinities.
          </p>
          <div className="data-grid">
            <div className="data-card">
              <h3>Evidence categories</h3>
              <CompactTable
                headers={['Category', 'Answers', 'Common strength']}
                rows={EVIDENCE_CATEGORY_IDS.map((category) => [
                  category,
                  String(commonEvidence.evidenceCounts[category]),
                  formatDecimal(commonEvidence.evidenceStrengths[category]),
                ])}
              />
            </div>
            <div className="data-card">
              <h3>Dimension observations</h3>
              <CompactTable
                headers={['Dimension', 'Observed', 'Positive signals', 'Tentative score']}
                rows={DIMENSION_IDS.map((dimension) => [
                  dimensionNames.get(dimension) ?? dimension,
                  String(commonEvidence.dimensionObservationCounts[dimension]),
                  String(commonEvidence.positiveDimensionSignalCounts?.[dimension] ?? 0),
                  formatDecimal(commonEvidence.tentativeDimensionSignals[dimension]),
                ])}
              />
            </div>
            <div className="data-card">
              <h3>Career exploration affinities</h3>
              <CompactTable
                headers={['Career', 'Affinity']}
                rows={CAREER_FAMILY_IDS.map((careerId) => [
                  careerNames.get(careerId) ?? careerId,
                  formatDecimal(commonEvidence.exploratoryCareerAffinities[careerId]),
                ])}
              />
              <p className="quiet-note">
                These common-phase affinities help identify close pairs for follow-up. They are not
                added to the final compatibility score.
              </p>
            </div>
          </div>
          <div className="tag-row">
            <span className="tag-label">Under-explored categories</span>
            {commonEvidence.underExploredEvidenceCategories.map((category) => (
              <span className="data-tag" key={category}>
                {category}
              </span>
            ))}
            {commonEvidence.underExploredEvidenceCategories.length === 0 && (
              <span className="quiet-note">None</span>
            )}
          </div>
          <div className="tag-row">
            <span className="tag-label">Under-explored dimensions</span>
            {commonEvidence.underExploredDimensions.map((dimension) => (
              <span className="data-tag" key={dimension}>
                {dimensionNames.get(dimension) ?? dimension}
              </span>
            ))}
            {commonEvidence.underExploredDimensions.length === 0 && (
              <span className="quiet-note">None</span>
            )}
          </div>
          <p className="quiet-note">
            Common evidence strength uses the decision-tree’s own aggregation. It is not clamped in
            that analysis and may exceed 1; the value shown is the engine output.
          </p>
        </CalculationSection>

        <CalculationSection
          number={2}
          title="Adaptive question selection"
          subtitle={`${ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT} unique alternatives are selected from the ${ASSESSMENT_QUOTAS.ADAPTIVE_BANK_COUNT}-question bank.`}
        >
          <p className="formula-note">
            Priority = round6(0.38 × dimension gap + 0.30 × evidence gap + 0.32 × career
            distinction). The selector greedily updates simulated coverage after each pick and
            breaks ties by question ID.
          </p>
          <div className="adaptive-list">
            {adaptiveExplanations.map((explanation) => {
              const question = questionById.get(explanation.questionId);
              return (
                <article className="adaptive-card" key={explanation.questionId}>
                  <div className="adaptive-card-top">
                    <span className="step-number">PICK {explanation.selectionOrder}</span>
                    <strong>{explanation.questionId}</strong>
                    <span className="priority-pill">
                      Priority {explanation.priorityScore.toFixed(6)}
                    </span>
                  </div>
                  {question && <p className="adaptive-prompt">{question.prompt}</p>}
                  <p>{explanation.selectionReason}</p>
                  <div className="adaptive-meta">
                    <span>
                      Evidence: {explanation.evidenceGapsAddressed.join(', ') || 'Unavailable'}
                    </span>
                    <span>
                      Dimensions:{' '}
                      {explanation.clarifiedDimensions
                        .map((dimension) => dimensionNames.get(dimension) ?? dimension)
                        .join(', ') || 'Unavailable'}
                    </span>
                    <span>
                      Career pairs:{' '}
                      {explanation.careerDistinctions
                        .map(([first, second]) => `${careerNames.get(first) ?? first} / ${careerNames.get(second) ?? second}`)
                        .join('; ') || 'Unavailable'}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="quiet-note">
            The engine returns the total priority and explanation, not the three underlying priority
            subscores. Those subscores are unavailable here.
          </p>
        </CalculationSection>

        <CalculationSection
          number={3}
          title="Answer-level evidence contributions"
          subtitle="Each accepted option is linked to its configured signals and the scorer’s trace."
        >
          <p className="formula-note">
            The answer scorer reads dimensionSignals for dimension calculations. Primary evidence
            contributions feed category summaries. Career-affinity hints are used for exploration,
            not added to final compatibility.
          </p>
          <div className="answer-trace-list">
            {session.answers.map((answer, index) => {
              const question = questionById.get(answer.questionId);
              const option = question?.options.find((item) => item.id === answer.selectedOptionId);
              const trace = answerScoring.traceEntries.find(
                (item) => item.questionId === answer.questionId
              );
              if (!question || !option || !trace) {
                return (
                  <article className="answer-trace-card" key={answer.questionId}>
                    <strong>{answer.questionId}</strong>
                    <p>Calculation trace unavailable for this answer.</p>
                  </article>
                );
              }
              return (
                <article className="answer-trace-card" key={answer.questionId}>
                  <div className="answer-trace-heading">
                    <span className="rank-number">{String(index + 1).padStart(2, '0')}</span>
                    <strong>{answer.questionId}</strong>
                    <span>{answer.stage}</span>
                    <span>{answer.evidenceCategory}</span>
                    <span className="answer-choice">
                      {answer.selectedOptionId}: {option.label}
                    </span>
                  </div>
                  <p className="answer-suitability">
                    {trace.contributesToSuitability
                      ? 'Included in suitability dimension scoring'
                      : 'Existing-knowledge baseline; excluded from suitability dimension scoring'}
                  </p>
                  <div className="trace-columns">
                    <div>
                      <h4>Dimension signals: raw / question maximum</h4>
                      <p>
                        {trace.dimensionContributions.length > 0
                          ? trace.dimensionContributions
                              .map(
                                (contribution) =>
                                  `${dimensionNames.get(contribution.dimensionId) ?? contribution.dimensionId} ${formatDecimal(contribution.rawSignal)} / ${formatDecimal(contribution.maxPossibleForQuestion)}`
                              )
                              .join(' · ')
                          : 'No applicable dimension signals'}
                      </p>
                    </div>
                    <div>
                      <h4>Configured evidence contributions</h4>
                      <p>
                        {formatEntries(Object.entries(option.evidenceContributions ?? {}))}
                      </p>
                    </div>
                    <div>
                      <h4>Career affinity hints</h4>
                      <p>
                        {formatEntries(Object.entries(option.careerAffinityHints ?? {}))}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </CalculationSection>

        <CalculationSection
          number={4}
          title="Normalized scores across 12 dimensions"
          subtitle="Raw earned signals are compared with the maximum available signals."
        >
          <p className="formula-note">
            For each dimension: normalized score = round4(clamp01(raw earned ÷ raw possible). If
            raw possible is zero, the score is 0; the observation status distinguishes “not
            observed” from observed low alignment.
          </p>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Dimension</th>
                  <th>Score</th>
                  <th>Raw earned / possible</th>
                  <th>Observed questions</th>
                  <th>Observation status</th>
                </tr>
              </thead>
              <tbody>
                {answerScoring.dimensionDetails.map((detail) => {
                  const observed =
                    detail.observationStatus !== 'not_observed' &&
                    (detail.probedQuestionCount ?? detail.evidenceCount) > 0;
                  return (
                    <tr key={detail.dimensionId}>
                      <td>
                        <strong>{detail.dimensionName}</strong>
                      </td>
                      <td>
                        <div className="dimension-score-cell">
                          <span>
                            {observed
                              ? `${formatScore(detail.normalizedScore)} · ${formatDecimal(detail.normalizedScore)}`
                              : 'Not observed'}
                          </span>
                          <ScoreBar
                            value={detail.normalizedScore * 100}
                            label={`${detail.dimensionName} score ${observed ? formatScore(detail.normalizedScore) : 'not observed'}`}
                            className={!observed ? 'score-progress-muted' : ''}
                          />
                        </div>
                      </td>
                      <td>
                        {formatDecimal(detail.rawEarned)} / {formatDecimal(detail.rawPossible)}
                      </td>
                      <td>{detail.probedQuestionCount ?? detail.evidenceCount}</td>
                      <td>
                        <StatusBadge status={detail.observationStatus ?? 'unavailable'} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CalculationSection>

        <CalculationSection
          number={5}
          title="Five separate evidence categories"
          subtitle="Interest, knowledge, reasoning, motivation, and aspiration stay distinct."
        >
          <p className="formula-note">
            Category signal strength = round4(clamp01(sum of selected options’ primary-category
            evidenceContributions ÷ category answer count)); a missing primary contribution is
            treated as 0. Category-specific dimension scores use round4(clamp01(earned ÷ possible)),
            or 0 when possible is 0. Existing knowledge is a neutral baseline and does not raise or
            lower compatibility.
          </p>
          <p className="quiet-note">
            A zero in a category-specific dimension table may mean no applicable observation or no
            selected signal. The report does not include category-specific observation counts; see
            Step 3 for the answer-level traces and Step 4 for overall observation status.
          </p>
          <div className="evidence-grid">
            {answerScoring.evidenceSummaries.map((summary) => (
              <article className="evidence-card" key={summary.categoryId}>
                <div className="evidence-card-heading">
                  <h3>{summary.categoryName}</h3>
                  <span>{summary.questionsAnswered} answers</span>
                </div>
                <strong className="evidence-value">{formatScore(summary.signalStrength)}</strong>
                <span className="muted-label">
                  Engine signal strength · exact {formatDecimal(summary.signalStrength)}
                </span>
                <p>{summary.summaryNote}</p>
                <details className="nested-details">
                  <summary>Dimension scores in this category</summary>
                  <CompactTable
                    headers={['Dimension', 'Score']}
                    rows={DIMENSION_IDS.map((dimension) => [
                      dimensionNames.get(dimension) ?? dimension,
                      formatDecimal(answerScoring.dimensionScoresByEvidenceCategory[summary.categoryId][dimension]),
                    ])}
                  />
                </details>
              </article>
            ))}
          </div>
        </CalculationSection>

        <CalculationSection
          number={6}
          title="Weighted compatibility for all 10 careers"
          subtitle="The report’s actual normalized weights and contribution values are shown."
        >
          <p className="formula-note">
            For each career, positive raw dimension weights are normalized to sum to 1. Each
            weighted contribution is rounded by the engine, then summed into the 0–1 score and
            rounded to a percentage. Career-affinity hints are not added a second time.
          </p>
          <div className="career-calculation-list">
            {report.allCareerResults.map((career) => {
              const profile = weightedProfiles.get(career.careerId);
              return (
                <article className="career-calculation-card" key={career.careerId}>
                  <div className="career-calculation-heading">
                    <span className="rank-number">{String(career.rank).padStart(2, '0')}</span>
                    <div className="career-calculation-title">
                      <strong>{career.careerName}</strong>
                      <span>
                        {career.compatibilityPercentage}/100 · {career.rankingStatus}
                      </span>
                    </div>
                    <ScoreBar
                      value={career.compatibilityPercentage}
                      label={`${career.careerName} weighted compatibility`}
                    />
                  </div>
                  <p className="weighted-equation">
                    {career.topContributingDimensions
                      .map(
                        (contribution) =>
                          `${contribution.dimensionId} (${formatDecimal(contribution.studentScore)} × ${formatDecimal(contribution.careerWeight)} = ${formatDecimal(contribution.weightedContribution)})`
                      )
                      .join(' + ')}
                    {' = '}
                    <strong>{formatDecimal(career.compatibilityScore)}</strong>
                  </p>
                  <details className="nested-details">
                    <summary>Inspect raw and normalized weights</summary>
                    <CompactTable
                      headers={['Dimension', 'Student score', 'Raw weight', 'Normalized weight', 'Contribution']}
                      rows={career.topContributingDimensions.map((contribution) => [
                        contribution.dimensionName,
                        formatDecimal(contribution.studentScore),
                        formatDecimal(profile?.dimensionWeights[contribution.dimensionId] ?? 0),
                        formatDecimal(contribution.careerWeight),
                        formatDecimal(contribution.weightedContribution),
                      ])}
                    />
                    <h4 className="subsection-title">Evidence support by category</h4>
                    <CompactTable
                      headers={['Evidence category', 'Support']}
                      rows={EVIDENCE_CATEGORY_IDS.map((category) => [
                        category,
                        formatDecimal(career.evidenceSupport[category]),
                      ])}
                    />
                    {career.provisionalReason && (
                      <p className="provisional-callout">{career.provisionalReason}</p>
                    )}
                  </details>
                </article>
              );
            })}
          </div>
        </CalculationSection>

        <CalculationSection
          number={7}
          title="Evidence sufficiency and confidence"
          subtitle="Confidence describes evidence coverage, not the height of a career score."
        >
          <p className="formula-note">
            Dimension coverage = Σ(normalized career weight × coverage(observed count)), where
            coverage is 0 for no observations, 0.18 for 1–2, 0.36 for 3–4, 0.54 for 5–7, 0.72 for
            8–10, 0.86 for 11–13, and 1.00 for 14+. A dimension counts as observed when an answered
            suitability question measures it, even if the selected signal is zero.
          </p>
          <p className="formula-note">
            For each suitability answer, applicable weight is the sum of this career’s normalized
            weights for dimensions measured by that question. Only answers with applicable weight
            ≥ 0.25 count toward volume and category reach. volumeRatio = clamp01(applicableWeightSum
            ÷ 12); categoryReach = observed suitability categories ÷ 4; evidenceDepthRatio =
            clamp01(0.65 × volumeRatio + 0.35 × categoryReach); baseCoverage = 0.55 ×
            dimensionCoverageRatio + 0.45 × evidenceDepthRatio.
          </p>
          <p className="formula-note">
            For each weighted dimension with at least{' '}
            {CONFIDENCE_THRESHOLDS.MIN_COMPARABLE_OBSERVATIONS_PER_DIM} comparable probes, the
            estimator compares each selected signal ÷ that question’s maximum signal. dispersion =
            clamp01(1 − population standard deviation × 1.85). If the mean is below{' '}
            {formatScore(CONFIDENCE_THRESHOLDS.ZERO_ALIGNMENT_MEAN_THRESHOLD)}, a zero-alignment
            guard attenuates the consistency value: {CONFIDENCE_THRESHOLDS.ZERO_ALIGNMENT_ATTENUATION_FLOOR.toFixed(2)}
            {' + (1 − '}
            {CONFIDENCE_THRESHOLDS.ZERO_ALIGNMENT_ATTENUATION_FLOOR.toFixed(2)}
            {') × clamp01(mean ÷ '}
            {formatScore(CONFIDENCE_THRESHOLDS.ZERO_ALIGNMENT_MEAN_THRESHOLD)}
            {')'}; otherwise the guard is 1.00. Dimension consistency is dispersion × guard, and the
            career consistency score is the normalized-weighted average across measurable
            dimensions.
          </p>
          <p className="formula-note">
            Consistency is measured only with at least{' '}
            {CONFIDENCE_THRESHOLDS.MIN_SUITABILITY_ANSWERS_FOR_CONSISTENCY} suitability answers,
            measurable dimensions ≥ min(3, expected weighted dimensions), and at least{' '}
            {formatScore(CONFIDENCE_THRESHOLDS.MIN_MEASURABLE_WEIGHT_RATIO)} of career weight
            measurable. If measured: confidence = round4(clamp01(baseCoverage × (0.28 + 0.72 ×
            consistencyScore))). Otherwise: confidence = round4(min(
            {CONFIDENCE_THRESHOLDS.INSUFFICIENT_CONSISTENCY_SCORE_CAP.toFixed(2)}, baseCoverage ×
            0.70)). Levels are high at 0.72+, moderate at 0.45+, and low below 0.45.
          </p>
          <p className="formula-note">
            Overall confidence averages the top three career confidence indices and caps the result
            at {CONFIDENCE_THRESHOLDS.INSUFFICIENT_CONSISTENCY_SCORE_CAP.toFixed(2)} when any top
            career lacks measured consistency. Ranking clarity is separate:
            0.45 × clamp01((top1 − top2) ÷ 0.10) + 0.55 × clamp01((top1 − top4) ÷ 0.22); it does
            not alter evidence sufficiency.
          </p>
          <p className="formula-note">
            The report exposes each career’s final confidence index, dimension coverage ratio,
            observed/expected weighted dimensions, and consistency status/score. Internal
            intermediates such as volumeRatio, evidenceDepthRatio, and baseCoverage are unavailable
            in the report contract and are not reconstructed here.
          </p>
          <div className="confidence-list">
            {report.allCareerResults.map((career) => (
              <article className="confidence-card" key={career.careerId}>
                <div className="confidence-heading">
                  <div>
                    <strong>{career.careerName}</strong>
                    <span>
                      {career.confidence.evidenceLabel} · {career.confidence.level}
                    </span>
                  </div>
                  <strong>
                    {formatIndex(career.confidence.score)} · {formatDecimal(career.confidence.score)}
                  </strong>
                </div>
                <ScoreBar
                  value={career.confidence.score * 100}
                  label={`${career.careerName} evidence confidence`}
                  className="score-progress-confidence"
                />
                <div className="confidence-metrics">
                  <span>
                    Dimension coverage{' '}
                    <strong>
                      {formatIndex(career.confidence.evidenceCoverageRatio)} ·{' '}
                      {formatDecimal(career.confidence.evidenceCoverageRatio)}
                    </strong>
                  </span>
                  <span>
                    Weighted dimensions <strong>{career.confidence.keySignalsObserved}/{career.confidence.keySignalsExpected}</strong>
                  </span>
                  <span>
                    Consistency <strong>{career.confidence.consistencyStatus}</strong>
                  </span>
                  <span>
                    Consistency score <strong>{formatDecimal(career.confidence.consistencyScore)}</strong>
                  </span>
                </div>
                <p>{career.confidence.rationale}</p>
              </article>
            ))}
          </div>
          <div className="overall-confidence-card">
            <h3>Overall confidence from the report</h3>
            <p>{report.overallConfidence.summary}</p>
            <div className="confidence-metrics">
              <span>
                Index{' '}
                <strong>
                  {formatIndex(report.overallConfidence.score)} · {formatDecimal(report.overallConfidence.score)}
                </strong>
              </span>
              <span>
                Ranking clarity{' '}
                <strong>
                  {report.overallConfidence.rankingClarityScore === null
                    ? 'Unavailable'
                    : `${formatIndex(report.overallConfidence.rankingClarityScore)} · ${formatDecimal(report.overallConfidence.rankingClarityScore)}`}
                </strong>
              </span>
              <span>
                Consistency <strong>{report.overallConfidence.consistencyStatus}</strong>
              </span>
              <span>
                Consistency score <strong>{formatDecimal(report.overallConfidence.consistencyScore)}</strong>
              </span>
            </div>
          </div>
        </CalculationSection>

        <CalculationSection
          number={8}
          title="Final ranking and explanation generation"
          subtitle="The report sorts all careers and attaches engine-generated explanations."
        >
          <p className="formula-note">
            Careers are sorted by compatibility score descending; exact score ties use career ID
            order. The report generator then returns the top three recommendations, all ten results,
            confidence, evidence summaries, exploration notes, and a methodology disclaimer.
          </p>
          <div className="final-explanation-list">
            {report.allCareerResults.map((career) => (
              <article className="final-explanation-card" key={career.careerId}>
                <div className="final-explanation-heading">
                  <span className="rank-number">{String(career.rank).padStart(2, '0')}</span>
                  <strong>{career.careerName}</strong>
                  <span>{career.compatibilityPercentage}/100</span>
                  <StatusBadge status={career.rankingStatus} />
                </div>
                <p>{career.plainLanguageExplanation}</p>
                {career.provisionalReason && <p className="provisional-copy">{career.provisionalReason}</p>}
              </article>
            ))}
          </div>
          <p className="methodology-disclaimer">{report.methodologyDisclaimer}</p>
        </CalculationSection>
      </section>
    </main>
  );
}

function CompactTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: string[][];
}) {
  return (
    <div className="table-scroll compact-table-scroll">
      <table className="data-table compact-table">
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row[0]}-${index}`}>
              {row.map((cell, cellIndex) => (
                <td key={`${cellIndex}-${cell}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [engine] = useState(createAssessmentEngine);
  const [screen, setScreen] = useState<'intro' | 'assessment' | 'finishing' | 'results'>('intro');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [progress, setProgress] = useState<SessionProgress | null>(null);
  const [question, setQuestion] = useState<PublicQuestionPayload | null>(null);
  const [selectedOption, setSelectedOption] = useState<OptionChoiceId | null>(null);
  const [completed, setCompleted] = useState<CompletedAssessment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function startAssessment(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const started = unwrap(await engine.startAssessment());
      const currentProgress = unwrap(
        await engine.getProgress({ sessionId: started.sessionId })
      ).progress;
      setSessionId(started.sessionId);
      setQuestion(started.firstQuestion);
      setProgress(currentProgress);
      setSelectedOption(null);
      setCompleted(null);
      setScreen('assessment');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  }

  async function finishAssessment(activeSessionId: string): Promise<CompletedAssessment> {
    const completion = unwrap(
      await engine.completeAssessment({ sessionId: activeSessionId })
    );
    if (
      completion.report.questionsAnswered !== ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT ||
      completion.report.allCareerResults.length !== CAREER_FAMILY_IDS.length
    ) {
      throw new Error(
        `Unexpected report output: ${completion.report.questionsAnswered} answers and ${completion.report.allCareerResults.length} careers.`
      );
    }

    const session = await engine.deps.sessionStore.getById(activeSessionId);
    if (!session) {
      throw new Error('The completed assessment session could not be loaded.');
    }
    if (session.answers.length !== ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT) {
      throw new Error(
        `The completed session contains ${session.answers.length} answers, not ${ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT}.`
      );
    }

    const adaptiveExplanations = unwrap(
      await engine.getAdaptiveSelectionExplanations(activeSessionId)
    );
    if (adaptiveExplanations.length !== ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT) {
      throw new Error(
        `The engine returned ${adaptiveExplanations.length} adaptive explanations, not 6.`
      );
    }

    const questionsById = new Map(
      engine.deps.config.questions.questions.map((record) => [record.id, record])
    );
    const commonAnswers = session.answers.filter((answer) => answer.stage === 'common');
    const commonEvidence = engine.deps.decisionTree.analyzeCommonEvidence(
      commonAnswers,
      questionsById
    );
    const answerScoring = engine.deps.answerScorer.scoreAnswers(
      session.answers,
      questionsById,
      engine.deps.config.dimensions
    );

    return {
      report: completion.report,
      session,
      adaptiveExplanations,
      commonEvidence,
      answerScoring,
    };
  }

  async function submitAnswer(): Promise<void> {
    if (!sessionId || !question || !selectedOption || busy) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const submission = unwrap(
        await engine.submitAnswer({
          sessionId,
          questionId: question.questionId,
          selectedOptionId: selectedOption,
        })
      );
      setProgress(submission.progress);
      setSelectedOption(null);

      if (submission.nextQuestion) {
        setQuestion(submission.nextQuestion);
        return;
      }

      setQuestion(null);
      setScreen('finishing');
      const finalResult = await finishAssessment(sessionId);
      setCompleted(finalResult);
      setScreen('results');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  }

  async function retryReportGeneration(): Promise<void> {
    if (!sessionId || busy) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const finalResult = await finishAssessment(sessionId);
      setCompleted(finalResult);
      setScreen('results');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  }

  function restart(): void {
    setScreen('intro');
    setQuestion(null);
    setSessionId(null);
    setProgress(null);
    setSelectedOption(null);
    setCompleted(null);
    setError(null);
  }

  const activeQuestionRecord: QuestionRecord | undefined = question
    ? engine.deps.config.questions.questions.find(
        (record) => record.id === question.questionId
      )
    : undefined;

  return (
    <div className="app-frame">
      <header className="site-header">
        <div className="brand-lockup">
          <span className="brand-mark">D</span>
          <span>
            <strong>DevTrack</strong>
            <small>Career discovery</small>
          </span>
        </div>
        <span className="header-note">Student assessment</span>
      </header>

      {error && (
        <div className="global-error" role="alert">
          <strong>We couldn’t complete that step.</strong>
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
            Dismiss
          </button>
        </div>
      )}

      {screen === 'intro' && (
        <main className="welcome-shell" id="top">
          <section className="welcome-card">
            <div className="welcome-copy">
              <p className="eyebrow">A CLEARER WAY TO EXPLORE TECH</p>
              <h1>Find technology paths worth exploring.</h1>
              <p className="welcome-description">
                Answer short, scenario-based questions about what interests you, how you approach
                challenges, and what you hope to build. Your results explain the signals behind
                every match.
              </p>
              <button
                className="button button-primary"
                onClick={() => void startAssessment()}
                disabled={busy}
              >
                {busy ? 'Preparing assessment…' : 'Start assessment'}
              </button>
              <p className="microcopy">No coding experience is needed. There are no right or wrong answers.</p>
            </div>
            <div className="welcome-aside">
              <div className="welcome-stat">
                <strong>{ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT}</strong>
                <span>questions per assessment</span>
              </div>
              <div className="welcome-stat">
                <strong>{CAREER_FAMILY_IDS.length}</strong>
                <span>career directions compared</span>
              </div>
              <div className="welcome-stat">
                <strong>{DIMENSION_IDS.length}</strong>
                <span>technology dimensions considered</span>
              </div>
              <p>Results are exploratory guidance, not a prediction or a test of ability.</p>
            </div>
          </section>
        </main>
      )}

      {screen === 'assessment' && question && (
        <main className="assessment-shell">
          <section className="assessment-topline">
            <div>
              <p className="eyebrow">
                {question.stage === 'common' ? 'DISCOVERY QUESTIONS' : 'PERSONALIZED FOLLOW-UP'}
              </p>
              <h1>Your career discovery assessment</h1>
            </div>
            <span className="question-count">
              {question.questionNumber} <span>of {question.totalQuestions}</span>
            </span>
          </section>
          <div className="progress-header">
            <span>Assessment progress</span>
            <strong>{progress?.percentComplete ?? 0}%</strong>
          </div>
          <progress
            className="assessment-progress"
            max={100}
            value={progress?.percentComplete ?? 0}
            aria-label={`Assessment ${progress?.percentComplete ?? 0}% complete`}
          />
          <section className="question-card">
            <div className="question-meta">
              <span>{question.stage === 'common' ? 'Common question' : 'Adaptive question'}</span>
              <span>{question.evidenceCategory.replaceAll('_', ' ')}</span>
            </div>
            {question.scenarioContext && (
              <p className="scenario-context">{question.scenarioContext}</p>
            )}
            <h2>{question.prompt}</h2>
            <fieldset className="answer-options" disabled={busy}>
              <legend className="visually-hidden">Choose one answer</legend>
              {question.options.map((option) => (
                <button
                  className={`answer-option ${selectedOption === option.id ? 'answer-option-selected' : ''}`}
                  key={option.id}
                  type="button"
                  aria-pressed={selectedOption === option.id}
                  onClick={() => setSelectedOption(option.id)}
                >
                  <span className="option-marker">{option.id}</span>
                  <span>{option.label}</span>
                </button>
              ))}
            </fieldset>
            <div className="question-footer">
              <span>Your response helps us understand your preferences, not your technical skill.</span>
              <button
                className="button button-primary"
                onClick={() => void submitAnswer()}
                disabled={!selectedOption || busy}
              >
                {busy
                  ? 'Saving…'
                  : question.questionNumber === question.totalQuestions
                    ? 'Complete assessment'
                    : 'Continue'}
              </button>
            </div>
          </section>
          {activeQuestionRecord && (
            <p className="question-id-note">Question reference: {activeQuestionRecord.id}</p>
          )}
        </main>
      )}

      {screen === 'finishing' && (
        <main className="assessment-shell">
          <section className="question-card finishing-card" aria-live="polite">
            <p className="eyebrow">ASSESSMENT COMPLETE</p>
            <h1>Preparing your results</h1>
            <p>
              Your answers are saved. The engine is assembling the ranking and calculation
              breakdown.
            </p>
            <button
              className="button button-primary"
              onClick={() => void retryReportGeneration()}
              disabled={busy}
            >
              {busy ? 'Preparing…' : 'Retry results'}
            </button>
          </section>
        </main>
      )}

      {screen === 'results' && completed && (
        <ResultDashboard completed={completed} engine={engine} onRestart={restart} />
      )}

      <footer className="site-footer">
        <span>DevTrack Career Intelligence Engine</span>
        <span>Exploration guidance only</span>
      </footer>
    </div>
  );
}
