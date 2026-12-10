import { createInterface } from 'node:readline/promises';
import { argv, env, stdin, stdout } from 'node:process';
import {
  ASSESSMENT_QUOTAS,
  CAREER_FAMILY_IDS,
  CONFIDENCE_THRESHOLDS,
  DIMENSION_IDS,
  EVIDENCE_CATEGORY_IDS,
  createAssessmentEngine,
} from '../src/index.ts';
import type {
  AdaptiveSelectionExplanation,
  AssessmentSession,
  CareerCompatibilityResult,
  AssessmentReport,
  QuestionRecord,
} from '../src/index.ts';

function section(title: string): void {
  console.log(`\n${'='.repeat(88)}\n${title}\n${'='.repeat(88)}`);
}

function number(value: number | null): string {
  return value === null ? 'not measured' : value.toFixed(4);
}

function formatEntries(entries: Array<[string, number]>): string {
  return entries.length > 0
    ? entries.map(([key, value]) => `${key}=${number(value)}`).join(', ')
    : '(none recorded)';
}

const colorsEnabled = Boolean(stdout.isTTY && env.NO_COLOR === undefined);

function color(text: string, code: string): string {
  return colorsEnabled ? `\u001b[${code}m${text}\u001b[0m` : text;
}

function reportHeading(title: string): void {
  console.log(`\n${color(title, '1;36')}`);
  console.log('-'.repeat(Math.min(78, Math.max(24, title.length))));
}

interface TableColumn {
  label: string;
  width: number;
  align?: 'left' | 'right';
}

function tableCell(value: string, width: number, align: 'left' | 'right' = 'left'): string {
  const clipped = value.length > width
    ? `${value.slice(0, Math.max(0, width - 3))}...`
    : value;
  return align === 'right' ? clipped.padStart(width) : clipped.padEnd(width);
}

function printTable(columns: TableColumn[], rows: string[][]): void {
  const renderRow = (values: string[]): string =>
    columns
      .map((column, index) =>
        tableCell(values[index] ?? '', column.width, column.align ?? 'left')
      )
      .join('  ');

  console.log(renderRow(columns.map((column) => column.label)));
  console.log(columns.map((column) => '-'.repeat(column.width)).join('  '));
  for (const row of rows) {
    console.log(renderRow(row));
  }
}

function progressBar(completed: number, total: number): string {
  const width = 20;
  const boundedCompleted = Math.max(0, Math.min(total, completed));
  const filled = Math.floor((boundedCompleted / total) * width);
  return `[${'#'.repeat(filled)}${'.'.repeat(width - filled)}] ${boundedCompleted}/${total}`;
}

function formatSignal(value: number): string {
  return `${Math.round(value * 100)}/100`;
}

function requireOk<T>(result: { ok: true; data: T } | { ok: false; error: { message: string } }): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.data;
}

async function askForLine(inputLines: AsyncIterator<string>, prompt: string): Promise<string> {
  stdout.write(prompt);
  const next = await inputLines.next();
  if (next.done) {
    throw new Error('Terminal input closed before the assessment was complete.');
  }
  return next.value;
}

function printConfidenceFormula(): void {
  console.log(
    [
      'Career confidence (source: src/scoring/confidenceEstimator.ts):',
      '  dimensionCoverageRatio = Σ(normalized career weight × coverage(observed applicable question count))',
      '  coverage(count): 0→0.00; 1–2→0.18; 3–4→0.36; 5–7→0.54; 8–10→0.72; 11–13→0.86; 14+→1.00',
      '  volumeRatio = clamp01(applicableWeightSum / 12)',
      '  categoryReach = applicableSuitabilityCategoryCount / 4',
      '  evidenceDepthRatio = clamp01(0.65 × volumeRatio + 0.35 × categoryReach)',
      '  baseCoverage = 0.55 × dimensionCoverageRatio + 0.45 × evidenceDepthRatio',
      '  For each weighted dimension with >=3 comparable probes:',
      '    dispersionConsistency = clamp01(1 - populationStdDev(ratios) × 1.85)',
      '    when mean < 0.20, zeroAlignmentGuard = 0.50 + 0.50 × clamp01(mean / 0.20); otherwise 1.00',
      '    dimensionConsistency = clamp01(dispersionConsistency × zeroAlignmentGuard)',
      '  Consistency is measured only with >=3 suitability answers, >=3 measurable weighted dimensions',
      '  (or all dimensions when fewer than 3 are expected), and >=0.60 measurable normalized weight.',
      '  If measured: score = round4(clamp01(baseCoverage × (0.28 + 0.72 × consistencyScore)))',
      '  Otherwise: score = round4(min(0.42, baseCoverage × 0.70))',
      '  The engine exposes the final components listed below, but not volumeRatio, evidenceDepthRatio,',
      '  baseCoverage, or each dimension consistency intermediate; this trace does not recreate them.',
      '',
      'Overall confidence:',
      '  Focus is the top 3 ranked careers; score is their average career-confidence score, capped',
      '  at 0.42 when any focus career lacks measured consistency. Ranking clarity is separate:',
      '  0.45 × clamp01((top1-top2)/0.10) + 0.55 × clamp01((top1-top4)/0.22).',
    ].join('\n')
  );
}

function printCommonEvidenceAnalysis(
  session: AssessmentSession,
  questionsById: Map<string, QuestionRecord>,
  engine: ReturnType<typeof createAssessmentEngine>
): void {
  const commonAnswers = session.answers.filter((answer) => answer.stage === 'common');
  const analysis = engine.deps.decisionTree.analyzeCommonEvidence(commonAnswers, questionsById);

  section('Common-phase evidence analysis used by adaptive selection');
  console.log(
    'This is the actual decision-tree analysis method re-run on the exact 14 stored common answers. It feeds the selector; it does not calculate final career compatibility.'
  );
  console.log(`Evidence counts: ${formatEntries(Object.entries(analysis.evidenceCounts))}`);
  console.log(`Common evidence strengths: ${formatEntries(Object.entries(analysis.evidenceStrengths))}`);
  console.log(
    '  Source note: common evidenceStrengths averages primary and positive secondary contributions over primary-category counts; the implementation does not clamp these values, so they can exceed 1.'
  );
  console.log(
    `Under-explored evidence categories: ${analysis.underExploredEvidenceCategories.join(', ') || '(none)'}`
  );
  console.log(
    `Dimension observation counts: ${formatEntries(Object.entries(analysis.dimensionObservationCounts))}`
  );
  console.log(
    `Positive dimension-signal counts: ${formatEntries(Object.entries(analysis.positiveDimensionSignalCounts ?? {}))}`
  );
  console.log(
    `Tentative dimension signals: ${formatEntries(Object.entries(analysis.tentativeDimensionSignals))}`
  );
  console.log(`Under-explored dimensions: ${analysis.underExploredDimensions.join(', ') || '(none)'}`);
  console.log(
    `Exploratory career affinities: ${formatEntries(Object.entries(analysis.exploratoryCareerAffinities))}`
  );
  console.log(
    `Close career pairs: ${analysis.closeCareerPairs.map(([first, second]) => `${first} vs ${second}`).join('; ') || '(none)'}`
  );
  console.log(`Eligible careers: ${analysis.eligibleCareers.join(', ')}`);
  console.log(`Knowledge baseline tags: ${analysis.knowledgeBaselineTags.join(', ') || '(none)'}`);
}

function printAnswerTrace(
  session: AssessmentSession,
  questionsById: Map<string, QuestionRecord>,
  answerScoring: ReturnType<
    ReturnType<typeof createAssessmentEngine>['deps']['answerScorer']['scoreAnswers']
  >
): void {
  section('1. Exact submitted answers and answer-level evidence signals');
  for (const [index, answer] of session.answers.entries()) {
    const question = questionsById.get(answer.questionId);
    if (!question) {
      throw new Error(`Question missing from configured bank: ${answer.questionId}`);
    }
    const option = question.options.find((item) => item.id === answer.selectedOptionId);
    if (!option) {
      throw new Error(`Option ${answer.selectedOptionId} missing for ${question.id}`);
    }
    const trace = answerScoring.traceEntries.find((item) => item.questionId === question.id);
    if (!trace) {
      throw new Error(`Scorer trace missing for ${question.id}`);
    }

    console.log(
      `\n[${String(index + 1).padStart(2, '0')}/20] ${question.id} (${question.stage}, ${question.evidenceCategory})`
    );
    console.log(`  Selected: ${option.id} — ${option.label}`);
    console.log(
      `  Suitability dimension scoring: ${trace.contributesToSuitability ? 'included' : 'excluded (existing_knowledge baseline)'}`
    );
    console.log(
      `  Actual dimension trace: ${
        trace.dimensionContributions.length > 0
          ? trace.dimensionContributions
              .map(
                (item) =>
                  `${item.dimensionId}: raw=${number(item.rawSignal)}, questionMax=${number(item.maxPossibleForQuestion)}`
              )
              .join('; ')
          : '(no dimensions were applicable)'
      }`
    );

    const evidenceValues = Object.entries(option.evidenceContributions ?? {});
    console.log(`  Configured evidenceContributions: ${formatEntries(evidenceValues)}`);
    if (!Object.hasOwn(option.evidenceContributions ?? {}, question.evidenceCategory)) {
      console.log(
        `  Primary evidence value for final summary: 0.0000 (the answer scorer defaults a missing primary value to 0)`
      );
    }
    console.log(
      `  Career affinity hints: ${formatEntries(Object.entries(option.careerAffinityHints ?? {}))} (adaptive exploration only; not added to final compatibility)`
    );
  }
}

function printDimensionTrace(
  answerScoring: ReturnType<
    ReturnType<typeof createAssessmentEngine>['deps']['answerScorer']['scoreAnswers']
  >
): void {
  section('2. Dimension normalization from the actual answer-scorer output');
  console.log(
    'Formula in src/scoring/answerScorer.ts: normalized = round4(clamp01(rawEarned / rawPossible)); if rawPossible=0, score=0.'
  );
  console.log(
    'rawEarned sums selected-option signals for applicable suitability answers; rawPossible sums each question’s maximum available signal. Existing-knowledge answers do not enter these suitability totals.'
  );
  for (const detail of answerScoring.dimensionDetails) {
    console.log(
      `${detail.dimensionId} (${detail.dimensionName}): ${number(detail.rawEarned)} / ${number(detail.rawPossible)} -> ${number(detail.normalizedScore)}; observedQuestions=${detail.probedQuestionCount ?? detail.evidenceCount}; status=${detail.observationStatus ?? 'not provided'}`
    );
  }

  console.log('\nEvidence-category-specific dimension scores returned by the same scorer:');
  for (const evidenceCategory of EVIDENCE_CATEGORY_IDS) {
    const scores = answerScoring.dimensionScoresByEvidenceCategory[evidenceCategory];
    console.log(
      `  ${evidenceCategory}: ${DIMENSION_IDS.map((dimensionId) => `${dimensionId}=${number(scores[dimensionId])}`).join(' | ')}`
    );
  }
  console.log(
    '  These category-specific scores are scorer outputs. A zero is not by itself proof of a negative preference; use the answer traces and observed-question counts above.'
  );
}

function printEvidenceTrace(
  session: AssessmentSession,
  questionsById: Map<string, QuestionRecord>,
  answerScoring: ReturnType<
    ReturnType<typeof createAssessmentEngine>['deps']['answerScorer']['scoreAnswers']
  >
): void {
  section('3. Evidence-category observations and actual category summaries');
  console.log(
    'Final evidence signalStrength in src/scoring/answerScorer.ts is round4(clamp01(sum of each answer’s primary evidenceContributions value / answer count)); a missing primary value contributes 0. Each answer is counted once in its question’s primary category.'
  );
  for (const summary of answerScoring.evidenceSummaries) {
    const observations = session.answers
      .filter((answer) => answer.evidenceCategory === summary.categoryId)
      .map((answer) => {
        const question = questionsById.get(answer.questionId);
        const option = question?.options.find((item) => item.id === answer.selectedOptionId);
        const value = option?.evidenceContributions?.[summary.categoryId] ?? 0;
        return `${answer.questionId}/${answer.selectedOptionId}=${number(value)}`;
      });

    console.log(
      `\n${summary.categoryName} (${summary.categoryId}): answers=${summary.questionsAnswered}; engine signalStrength=${number(summary.signalStrength)}`
    );
    console.log(`  Primary-category values: ${observations.join(', ') || '(none)'}`);
    console.log(`  Engine summary: ${summary.summaryNote}`);
    console.log(
      `  Category-specific normalized dimensions: ${formatEntries(
        DIMENSION_IDS.map((dimensionId) => [
          dimensionId,
          answerScoring.dimensionScoresByEvidenceCategory[summary.categoryId][dimensionId],
        ])
      )}`
    );
  }
}

function printCareerTrace(
  careerResults: CareerCompatibilityResult[],
  engine: ReturnType<typeof createAssessmentEngine>
): void {
  section('4. All career compatibility calculations from the actual engine report');
  console.log(
    'Formula in src/scoring/careerScorer.ts: each career’s positive raw dimension weights are normalized by their positive-weight sum. For each dimension, the scorer rounds studentScore × normalizedWeight to 4 decimals, sums those contributions, clamps and rounds the score to 4 decimals, then rounds 100 × score for the percentage.'
  );
  console.log(
    'The displayed normalized weights and contribution values below come from CareerCompatibilityResult.topContributingDimensions; the compatibility result itself is from completeAssessment().'
  );

  const profiles = new Map(
    engine.deps.config.careerWeights.profiles.map((profile) => [profile.careerId, profile])
  );
  for (const result of careerResults) {
    const profile = profiles.get(result.careerId);
    if (!profile) {
      throw new Error(`Career weight profile missing: ${result.careerId}`);
    }

    console.log(
      `\n#${result.rank} ${result.careerName} (${result.careerId}) — ${number(result.compatibilityScore)} = ${result.compatibilityPercentage}/100; ${result.rankingStatus}`
    );
    for (const contribution of result.topContributingDimensions) {
      const rawWeight = profile.dimensionWeights[contribution.dimensionId] ?? 0;
      console.log(
        `  ${contribution.dimensionId}: student=${number(contribution.studentScore)} × normalizedWeight=${number(contribution.careerWeight)} (rawWeight=${number(rawWeight)}) -> engine contribution=${number(contribution.weightedContribution)}`
      );
    }
    console.log(
      `  Engine evidence support: ${formatEntries(
        EVIDENCE_CATEGORY_IDS.map(
          (category) => [category, result.evidenceSupport[category]] as [string, number]
        )
      )}`
    );
    if (result.provisionalReason) {
      console.log(`  Provisional reason: ${result.provisionalReason}`);
    }
  }
}

function printConfidenceTrace(careerResults: CareerCompatibilityResult[]): void {
  section('5. Evidence sufficiency, confidence, and ranking status');
  printConfidenceFormula();

  for (const result of careerResults) {
    const confidence = result.confidence;
    console.log(
      `\n${result.rank}. ${result.careerName}: index=${number(confidence.score)} (${confidence.level}; ${confidence.evidenceLabel}); dimensionCoverageRatio=${number(confidence.evidenceCoverageRatio)}; keySignals=${confidence.keySignalsObserved}/${confidence.keySignalsExpected}; consistency=${confidence.consistencyStatus}; consistencyScore=${number(confidence.consistencyScore)}`
    );
    console.log(`  Actual estimator rationale: ${confidence.rationale}`);
    console.log(
      `  Ranking status: ${result.rankingStatus}${result.provisionalReason ? ` — ${result.provisionalReason}` : ''}`
    );
  }
}

function printFinalRanking(report: AssessmentReport): void {
  section('6. Final report ranking and explanations');
  console.log(`Answers in report: ${report.questionsAnswered}`);
  console.log(
    `Overall confidence: ${report.overallConfidence.level} (${report.overallConfidence.evidenceLabel}), index=${number(report.overallConfidence.score)}`
  );
  console.log(
    `Overall consistency: ${report.overallConfidence.consistencyStatus}; score=${number(report.overallConfidence.consistencyScore)}; rankingClarity=${number(report.overallConfidence.rankingClarityScore)}`
  );
  if (report.overallConfidence.uncertaintyFactors.length > 0) {
    console.log(`Uncertainty: ${report.overallConfidence.uncertaintyFactors.join(' ')}`);
  }
  for (const result of report.allCareerResults) {
    console.log(
      `\n#${result.rank} ${result.careerName} — ${result.compatibilityPercentage}/100 (${result.rankingStatus}; ${result.confidence.evidenceLabel})`
    );
    console.log(`  ${result.plainLanguageExplanation}`);
  }
  console.log(`\nStarting point: ${report.startingPointSummary ?? '(not provided)'}`);
  console.log(
    `\nMethodology: ${report.methodologyDisclaimer}`
  );
}

function printAdaptiveTrace(
  explanations: AdaptiveSelectionExplanation[]
): void {
  section('Adaptive selection decisions returned by the engine');
  console.log(
    'Selector formula in src/engine/adaptiveSelector.ts: round6(0.38 × dimensionGapScore + 0.30 × evidenceGapScore + 0.32 × careerDistinctionScore). It greedily selects the highest-priority remaining question, updating simulated coverage after each selection; question-ID order breaks exact ties.'
  );
  console.log(
    'The selector returns each chosen question’s total priority and explanation, but not the three component subscores; this trace reports the engine-returned values rather than recreating those components.'
  );
  explanations.forEach((explanation) => {
    console.log(
      `${explanation.selectionOrder}. ${explanation.questionId}; priority=${explanation.priorityScore.toFixed(6)}; evidence=${explanation.evidenceGapsAddressed.join(', ')}; dimensions=${explanation.clarifiedDimensions.join(', ')}; career pairs=${explanation.careerDistinctions.map(([first, second]) => `${first} vs ${second}`).join(', ') || '(none)'}`
    );
    console.log(`   ${explanation.selectionReason}`);
  });
}

function printStudentReport(
  report: AssessmentReport,
  session: AssessmentSession,
  engine: ReturnType<typeof createAssessmentEngine>,
  selectedAdaptiveIds: string[]
): void {
  const config = engine.deps.config;
  const dimensionDefinitions = new Map(
    config.dimensions.dimensions.map((dimension) => [dimension.id, dimension])
  );
  const evidenceDefinitions = new Map(
    config.evidenceCategories.categories.map((category) => [category.id, category])
  );
  const commonCount = session.answers.filter((answer) => answer.stage === 'common').length;
  const adaptiveCount = session.answers.filter((answer) => answer.stage === 'adaptive').length;

  reportHeading('ASSESSMENT COMPLETED');
  console.log(`Questions answered: ${report.questionsAnswered}/${ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT}`);
  console.log(`Common questions: ${commonCount}/${ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT}`);
  console.log(`Adaptive questions: ${adaptiveCount}/${ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT}`);
  console.log(`Session: ${session.sessionId}`);
  console.log(`Adaptive follow-ups: ${selectedAdaptiveIds.join(', ')}`);

  const leader = report.allCareerResults[0];
  if (!leader) {
    throw new Error('The completed report contains no career results.');
  }

  reportHeading('TOP CAREER DIRECTION');
  console.log(color(`${leader.rank}. ${leader.careerName} - ${leader.compatibilityPercentage}/100`, '1;32'));
  console.log(`Ranking status: ${leader.rankingStatus}`);
  console.log(
    `Evidence confidence: ${leader.confidence.evidenceLabel} (${leader.confidence.level}; index ${leader.confidence.score.toFixed(2)}/1.00)`
  );
  console.log(
    `Evidence consistency: ${leader.confidence.consistencyStatus}${leader.confidence.consistencyScore === null ? '' : ` (${leader.confidence.consistencyScore.toFixed(2)}/1.00)`}`
  );
  console.log(`Why it ranked first: ${leader.plainLanguageExplanation}`);
  const leaderSignals = leader.topContributingDimensions
    .filter((contribution) => contribution.studentScore > 0)
    .slice(0, 3)
    .map((contribution) => contribution.dimensionName);
  console.log(
    `Positive observed dimensions: ${leaderSignals.join(', ') || 'No positive weighted-dimension signal was recorded.'}`
  );
  console.log(
    'The compatibility score is a weighted alignment score, not a probability or a guarantee.'
  );

  reportHeading('ALL 10 CAREER RANKINGS');
  const columns: TableColumn[] = [
    { label: 'Rank', width: 4, align: 'right' },
    { label: 'Career family', width: 36 },
    { label: 'Score', width: 8, align: 'right' },
    { label: 'Evidence sufficiency', width: 20 },
    { label: 'Status', width: 12 },
    { label: 'Main observed signals', width: 34 },
  ];
  const rows = report.allCareerResults.map((result) => [
    String(result.rank),
    result.careerName,
    `${result.compatibilityPercentage}/100`,
    result.confidence.evidenceLabel,
    result.rankingStatus,
    result.topContributingDimensions
      .filter((contribution) => contribution.studentScore > 0)
      .slice(0, 2)
      .map((contribution) => contribution.dimensionName)
      .join(', ') || 'No positive signal recorded',
  ]);
  printTable(columns, rows);
  console.log(
    'Exact ties use the engine’s career-ID tie-break. Displayed whole-number scores can tie after rounding.'
  );

  reportHeading('WHY EACH CAREER RECEIVED ITS RESULT');
  for (const result of report.allCareerResults) {
    console.log(
      `\n${result.rank}. ${result.careerName} - ${result.compatibilityPercentage}/100 (${result.rankingStatus})`
    );
    console.log(`  ${result.plainLanguageExplanation}`);

    const positiveDimensions = result.topContributingDimensions
      .filter((contribution) => contribution.studentScore > 0)
      .slice(0, 3)
      .map((contribution) => contribution.dimensionName);
    console.log(
      `  Positive observed dimensions: ${positiveDimensions.join(', ') || 'none recorded in this career profile'}`
    );

    const unobservedDimensions = result.topContributingDimensions
      .filter(
        (contribution) =>
          contribution.careerWeight > 0 &&
          report.dimensionProfile.find(
            (dimension) => dimension.dimensionId === contribution.dimensionId
          )?.observationStatus === 'not_observed'
      )
      .map((contribution) => contribution.dimensionName);
    console.log(
      `  Weighted dimensions not observed: ${unobservedDimensions.join(', ') || 'none'}`
    );
    console.log(
      `  Evidence sufficiency: ${result.confidence.evidenceLabel}; ${result.confidence.keySignalsObserved}/${result.confidence.keySignalsExpected} weighted dimensions observed; consistency ${result.confidence.consistencyStatus}.`
    );
    if (result.provisionalReason) {
      console.log(`  Limitation: ${result.provisionalReason}`);
    }

    const categorySupport = config.evidenceCategories.categories.map((category) => {
      const support = result.evidenceSupport[category.id];
      const note = category.contributesDirectlyToSuitability ? '' : ' (context only)';
      return `${category.name} ${formatSignal(support)}${note}`;
    });
    console.log(`  Separate evidence-category support: ${categorySupport.join(' | ')}`);
  }
  console.log(
    '\nEvidence confidence describes the amount and consistency of collected evidence; it is not a probability. Category support is shown separately and is not added to compatibility.'
  );

  reportHeading('EVIDENCE ANALYSIS');
  for (const summary of report.evidenceProfile) {
    const definition = evidenceDefinitions.get(summary.categoryId);
    const suitabilityNote = definition?.contributesDirectlyToSuitability
      ? 'Suitability evidence.'
      : 'Neutral prior-familiarity context; it does not raise or lower career suitability.';
    console.log(
      `\n${summary.categoryName}: ${summary.questionsAnswered} answers; signal ${summary.signalStrength.toFixed(2)}/1.00. ${suitabilityNote}`
    );
    if (definition) {
      console.log(`  Measures: ${definition.whatItMeasures}`);
    }
    console.log(`  Report: ${summary.summaryNote}`);
  }

  reportHeading('DIMENSION ANALYSIS');
  const dimensionColumns: TableColumn[] = [
    { label: 'Dimension', width: 38 },
    { label: 'Normalized score', width: 22 },
    { label: 'Observation', width: 34 },
    { label: 'Questions', width: 10, align: 'right' },
  ];
  const dimensionRows = report.dimensionProfile.map((dimension) => {
    const count = dimension.probedQuestionCount ?? dimension.evidenceCount;
    const status =
      dimension.observationStatus === 'not_observed'
        ? 'Not observed'
        : dimension.observationStatus === 'observed_low_alignment'
          ? 'Observed low alignment'
          : 'Observed positive signal';
    const depth =
      count === 0
        ? status
        : count < CONFIDENCE_THRESHOLDS.MIN_COMPARABLE_OBSERVATIONS_PER_DIM
          ? `${status}; limited evidence`
          : status;
    const score =
      dimension.observationStatus === 'not_observed'
        ? `${number(dimension.normalizedScore)} (not observed)`
        : number(dimension.normalizedScore);
    return [dimension.dimensionName, score, depth, String(count)];
  });
  printTable(dimensionColumns, dimensionRows);
  console.log(
    'A zero shown as “not observed” is the engine’s empty-evidence value, not evidence of low interest. Low alignment is shown only when questions actually observed the dimension.'
  );
  for (const dimension of report.dimensionProfile) {
    const definition = dimensionDefinitions.get(dimension.dimensionId);
    if (definition) {
      console.log(`  ${dimension.dimensionName}: ${definition.description}`);
    }
  }

  reportHeading('CONFIDENCE AND RANKING CLARITY');
  console.log(
    `Overall confidence: ${report.overallConfidence.evidenceLabel} (${report.overallConfidence.level}; evidence index ${report.overallConfidence.score.toFixed(2)}/1.00).`
  );
  console.log(
    `Overall consistency: ${report.overallConfidence.consistencyStatus}${report.overallConfidence.consistencyScore === null ? '' : ` (${report.overallConfidence.consistencyScore.toFixed(2)}/1.00)`}.`
  );
  console.log(
    `Ranking clarity: ${report.overallConfidence.rankingClarityScore === null ? 'not available' : `${report.overallConfidence.rankingClarityScore.toFixed(2)}/1.00`}. This separate indicator reflects score separation; it is not evidence confidence.`
  );
  console.log(`Engine summary: ${report.overallConfidence.summary}`);
  if (report.overallConfidence.uncertaintyFactors.length > 0) {
    console.log('Uncertainty notes:');
    report.overallConfidence.uncertaintyFactors.forEach((factor) => console.log(`  - ${factor}`));
  }

  reportHeading('WHAT TO EXPLORE NEXT');
  if (report.areasForFurtherExploration && report.areasForFurtherExploration.length > 0) {
    report.areasForFurtherExploration.forEach((area) => console.log(`- ${area}`));
  } else {
    console.log('No additional exploration notes were returned by the report.');
  }
  console.log(`\n${report.methodologyDisclaimer}`);
}

async function main(): Promise<void> {
  const engine = createAssessmentEngine();
  const config = engine.deps.config;
  const traceEnabled = argv.includes('--trace');
  const questionsById = new Map(
    config.questions.questions.map((question) => [question.id, question])
  );
  const terminal = createInterface({ input: stdin, output: stdout });
  const inputLines = terminal[Symbol.asyncIterator]();

  try {
    reportHeading('DEVTRACK CAREER DISCOVERY');
    console.log('Answer each question by entering 1, 2, 3, or 4.');
    console.log(
      `${ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT} common questions are followed by ${ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT} engine-selected questions.`
    );
    if (traceEnabled) {
      console.log('Detailed calculation trace: enabled; it will appear after the student report.');
    }

    const started = requireOk(await engine.startAssessment());
    let currentQuestion = started.firstQuestion;
    const sessionId = started.sessionId;
    let adaptiveExplanations: AdaptiveSelectionExplanation[] = [];
    let selectedAdaptiveIds: string[] = [];

    for (let index = 0; index < ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT; index += 1) {
      const question = questionsById.get(currentQuestion.questionId);
      if (!question) {
        throw new Error(`Assigned question missing from configured bank: ${currentQuestion.questionId}`);
      }

      const isCommon = question.stage === 'common';
      const stageProgress = isCommon
        ? `Common ${index + 1}/${ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT}`
        : `Adaptive ${index - ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT + 1}/${ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT}`;
      const categoryName =
        config.evidenceCategories.categories.find(
          (category) => category.id === question.evidenceCategory
        )?.name ?? question.evidenceCategory;

      console.log(
        `\n${color(`QUESTION ${index + 1}/${ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT}`, '1;36')}  ${stageProgress}  |  ${categoryName}`
      );
      console.log(`Progress: ${progressBar(index, ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT)}`);
      console.log(`\n${question.prompt}`);
      if (question.scenarioContext) {
        console.log(question.scenarioContext);
      }
      question.options.forEach((option, optionIndex) => {
        console.log(`  ${optionIndex + 1}. [${option.id}] ${option.label}`);
      });

      let selectedIndex = -1;
      while (selectedIndex < 0) {
        const response = await askForLine(inputLines, 'Select an option (1-4): ');
        const trimmedResponse = response.trim();
        if (/^[1-4]$/.test(trimmedResponse) && Number(trimmedResponse) <= question.options.length) {
          selectedIndex = Number(trimmedResponse) - 1;
        } else {
          console.log(color('Invalid entry. Enter 1, 2, 3, or 4.', '1;33'));
        }
      }

      const selectedOption = question.options[selectedIndex];
      if (!selectedOption) {
        throw new Error(`Selected option index ${selectedIndex} is missing for ${question.id}.`);
      }
      const submitted = requireOk(
        await engine.submitAnswer({
          sessionId,
          questionId: question.id,
          selectedOptionId: selectedOption.id,
        })
      );
      console.log(color(`Answer recorded. Progress: ${progressBar(index + 1, ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT)}`, '32'));

      if (index === ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT - 1) {
        adaptiveExplanations = requireOk(await engine.getAdaptiveSelectionExplanations(sessionId));
        if (adaptiveExplanations.length !== ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT) {
          throw new Error(
            `Expected ${ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT} adaptive explanations, received ${adaptiveExplanations.length}.`
          );
        }
        selectedAdaptiveIds = adaptiveExplanations.map((explanation) => explanation.questionId);
        if (new Set(selectedAdaptiveIds).size !== ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT) {
          throw new Error('The engine returned duplicate adaptive question IDs.');
        }
        console.log(
          `\nThe engine selected six adaptive follow-ups: ${selectedAdaptiveIds.join(', ')}`
        );
      }

      if (index < ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT - 1) {
        if (!submitted.nextQuestion) {
          throw new Error(`Engine returned no next question after answer ${index + 1}.`);
        }
        currentQuestion = submitted.nextQuestion;
      } else if (submitted.nextQuestion !== null) {
        throw new Error('Engine returned an unexpected question after answer 20.');
      }
    }

    const completion = requireOk(await engine.completeAssessment({ sessionId }));
    if (
      completion.report.questionsAnswered !== ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT ||
      completion.report.allCareerResults.length !== CAREER_FAMILY_IDS.length
    ) {
      throw new Error(
        `Unexpected completion output: ${completion.report.questionsAnswered} answers, ${completion.report.allCareerResults.length} careers.`
      );
    }

    const session = await engine.deps.sessionStore.getById(sessionId);
    if (!session) {
      throw new Error(`Completed session not found in configured store: ${sessionId}`);
    }
    if (session.answers.length !== ASSESSMENT_QUOTAS.TOTAL_QUESTIONS_PER_STUDENT) {
      throw new Error(`Stored session contains ${session.answers.length} answers instead of 20.`);
    }
    const storedAdaptiveIds = session.plannedAdaptiveQuestionIds ?? [];
    if (
      storedAdaptiveIds.length !== ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT ||
      new Set(storedAdaptiveIds).size !== ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT ||
      storedAdaptiveIds.some((questionId, index) => questionId !== selectedAdaptiveIds[index])
    ) {
      throw new Error('The stored adaptive selection does not match the engine selection output.');
    }
    if (
      session.answers.filter((answer) => answer.stage === 'common').length !==
        ASSESSMENT_QUOTAS.COMMON_QUESTIONS_COUNT ||
      session.answers.filter((answer) => answer.stage === 'adaptive').length !==
        ASSESSMENT_QUOTAS.ADAPTIVE_SELECTED_COUNT
    ) {
      throw new Error('The completed session does not contain the expected common/adaptive answer counts.');
    }

    printStudentReport(completion.report, session, engine, storedAdaptiveIds);

    if (traceEnabled) {
      section('Optional technical calculation trace');
      printCommonEvidenceAnalysis(session, questionsById, engine);
      printAdaptiveTrace(adaptiveExplanations);
      console.log(
        '\nRe-running the configured answer scorer on the exact stored session answers to obtain its per-answer trace fields; the completed report remains the source of the final career and confidence results.'
      );
      const answerScoring = engine.deps.answerScorer.scoreAnswers(
        session.answers,
        questionsById,
        config.dimensions
      );
      printAnswerTrace(session, questionsById, answerScoring);
      printDimensionTrace(answerScoring);
      printEvidenceTrace(session, questionsById, answerScoring);
      printCareerTrace(completion.report.allCareerResults, engine);
      printConfidenceTrace(completion.report.allCareerResults);
      printFinalRanking(completion.report);
    } else {
      console.log(
        '\nFor the detailed source-linked calculation trace, run: npm.cmd run assess:terminal -- --trace'
      );
    }
  } finally {
    terminal.close();
  }
}

main().catch((error: unknown) => {
  console.error('Assessment failed:', error);
  process.exitCode = 1;
});
