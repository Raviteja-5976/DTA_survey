/**
 * DevTrack V2 — evidence processing (Task 6).
 *
 * Turns a session's validated raw responses into a descriptive evidence
 * profile (see contract/evidenceTypes.ts for the rules). The session is a
 * trusted dependency: it is re-validated with Task 4 against its form, and an
 * invalid one throws a TypeError instead of producing evidence.
 *
 * Nothing here weights, sums, averages, ranks or scores. Careers are not
 * consulted at all; Task 7 reads this profile.
 */
import { validateResponseSet } from '../config/responseValidator.ts';
import { copyData, describeValue } from '../config/validationPrimitives.ts';
import {
  EVIDENCE_RULES_VERSION,
  type ChosenOption,
  type DescriptiveChoice,
  type EvidenceAvailability,
  type EvidenceProfile,
  type ExperienceEntry,
  type FacetDirection,
  type FacetEvidence,
  type FacetLean,
  type LearningReport,
  type ResponseStatusInSession,
  type ScaleSide,
  type TargetDirection,
  type TargetEvidence,
  type TargetLean,
} from '../contract/evidenceTypes.ts';
import type { ChoiceOption, Question, RatingQuestion } from '../contract/questionTypes.ts';
import type { QuestionResponse } from '../contract/responseTypes.ts';
import type { AdministrationContext, AssessmentSession } from '../contract/sessionTypes.ts';
import type { ScoringChannel } from '../contract/types.ts';

/** The side of its own scale on which `scalePoint` falls (see ScaleSide). */
export function scaleSide(scalePoint: number, scalePoints: number): ScaleSide {
  // Compare 2 * point with points + 1 to stay in integers.
  const doubled = 2 * scalePoint;
  if (doubled > scalePoints + 1) return 'upper';
  if (doubled < scalePoints + 1) return 'lower';
  return 'middle';
}

/** Direction for a domain, construct or learning rating: a "low" pole statement is reverse-keyed. */
export function targetDirection(side: ScaleSide, pole: 'high' | 'low'): TargetDirection {
  if (side === 'middle') return 'neutral';
  return (side === 'upper') === (pole === 'high') ? 'toward' : 'away';
}

/**
 * Direction for a facet rating. Both poles are substantive preferences, so the
 * facet is treated as one bipolar line (blueprint §7.2): agreeing with a
 * high-pole statement leans to the high pole, disagreeing leans to the low pole,
 * and the reverse for a low-pole statement. A provisional interpretation.
 */
export function facetDirection(side: ScaleSide, pole: 'high' | 'low'): FacetDirection {
  if (side === 'middle') return 'neutral';
  return (side === 'upper') === (pole === 'high') ? 'high_pole' : 'low_pole';
}

function lean<T extends string>(more: number, less: number, neutral: number, moreName: T, lessName: T): T | 'mixed' | 'neutral' | 'no_evidence' {
  if (more > less) return moreName;
  if (less > more) return lessName;
  if (more > 0) return 'mixed';
  return neutral > 0 ? 'neutral' : 'no_evidence';
}

function availability(rated: number, answered: number, unanswered: number): EvidenceAvailability {
  if (rated === 0) return 'not_measured';
  if (answered > 0) return 'answered';
  return unanswered > 0 ? 'not_answered' : 'skipped';
}

function frozen<T>(value: T): T {
  const copy = copyData(value);
  copy.freeze();
  return copy.value as T;
}

interface Lookup {
  readonly channelOf: (question: Question) => ScoringChannel;
  readonly responseOf: (questionId: string) => QuestionResponse | undefined;
}

function statusOf(response: QuestionResponse | undefined): ResponseStatusInSession {
  return response === undefined ? 'unanswered' : response.status;
}

function ratingObservation(question: RatingQuestion, response: QuestionResponse) {
  if (response.status !== 'answered' || response.type !== 'rating') {
    throw new Error(`Internal error: response to ${question.id} is not an answered rating.`);
  }
  const points = question.scale.points;
  const side = scaleSide(response.scalePoint, points);
  return {
    questionId: question.id,
    questionVersion: question.metadata.version,
    scalePoint: response.scalePoint,
    scalePoints: points,
    anchor: question.scale.anchors[response.scalePoint - 1] ?? String(response.scalePoint),
    relativePosition: (response.scalePoint - 1) / (points - 1),
    side,
    pole: question.measures.pole,
  };
}

function ratingsFor(questions: readonly RatingQuestion[], targetId: string, lookup: Lookup) {
  const rated = questions.filter((q) => q.measures.targetId === targetId);
  const answered = rated.filter((q) => lookup.responseOf(q.id)?.status === 'answered');
  return {
    rated,
    answered,
    skipped: rated.filter((q) => lookup.responseOf(q.id)?.status === 'skipped').map((q) => q.id),
    unanswered: rated.filter((q) => lookup.responseOf(q.id) === undefined).map((q) => q.id),
  };
}

function targetEvidence(kind: TargetEvidence['kind'], targetId: string, name: string, questions: readonly RatingQuestion[], lookup: Lookup): TargetEvidence {
  const { rated, answered, skipped, unanswered } = ratingsFor(questions, targetId, lookup);
  const observations = answered.map((q) => {
    const base = ratingObservation(q, lookup.responseOf(q.id)!);
    return { ...base, direction: targetDirection(base.side, base.pole) };
  });
  const counts = {
    toward: observations.filter((o) => o.direction === 'toward').length,
    away: observations.filter((o) => o.direction === 'away').length,
    neutral: observations.filter((o) => o.direction === 'neutral').length,
  };
  return {
    kind,
    targetId,
    name,
    ratingQuestionIds: rated.map((q) => q.id),
    skippedQuestionIds: skipped,
    unansweredQuestionIds: unanswered,
    availability: availability(rated.length, answered.length, unanswered.length),
    observations,
    counts,
    lean: lean(counts.toward, counts.away, counts.neutral, 'toward', 'away') as TargetLean,
  };
}

function facetEvidence(facet: { id: string; name: string; lowPole: string; highPole: string }, questions: readonly RatingQuestion[], lookup: Lookup): FacetEvidence {
  const { rated, answered, skipped, unanswered } = ratingsFor(questions, facet.id, lookup);
  const observations = answered.map((q) => {
    const base = ratingObservation(q, lookup.responseOf(q.id)!);
    return { ...base, direction: facetDirection(base.side, base.pole) };
  });
  const counts = {
    highPole: observations.filter((o) => o.direction === 'high_pole').length,
    lowPole: observations.filter((o) => o.direction === 'low_pole').length,
    neutral: observations.filter((o) => o.direction === 'neutral').length,
  };
  return {
    kind: 'facet',
    targetId: facet.id,
    name: facet.name,
    lowPole: facet.lowPole,
    highPole: facet.highPole,
    ratingQuestionIds: rated.map((q) => q.id),
    skippedQuestionIds: skipped,
    unansweredQuestionIds: unanswered,
    availability: availability(rated.length, answered.length, unanswered.length),
    observations,
    counts,
    lean: lean(counts.highPole, counts.lowPole, counts.neutral, 'high_pole', 'low_pole') as FacetLean,
  };
}

function chosenOptions(options: readonly ChoiceOption[], ids: readonly string[]): ChosenOption[] {
  return ids.map((id) => {
    const option = options.find((o) => o.id === id);
    if (option === undefined) throw new Error(`Internal error: validated option ${id} not found.`);
    return {
      optionId: option.id,
      label: option.label,
      isNoneOption: option.isNoneOption === true,
      ...(option.measures !== undefined ? { targetId: option.measures.targetId, pole: option.measures.pole } : {}),
    };
  });
}

function descriptiveChoice(question: Question, channel: ScoringChannel, response: QuestionResponse | undefined): DescriptiveChoice {
  if (question.type === 'rating' || question.type === 'experience' || channel === 'experience') {
    throw new Error(`Internal error: ${question.id} is not a descriptive choice question.`);
  }
  let chosen: ChosenOption[] = [];
  if (response !== undefined && response.status === 'answered') {
    if (response.type === 'multi_select') chosen = chosenOptions(question.options, response.optionIds);
    else if (response.type === 'single_select' || response.type === 'scenario') chosen = chosenOptions(question.options, [response.optionId]);
  }
  return { questionId: question.id, questionVersion: question.metadata.version, type: question.type, channel, status: statusOf(response), chosen };
}

/**
 * Builds the descriptive evidence profile of `session`. The session must
 * belong to `context` and be a valid response set for its form (re-checked
 * here with Task 4; in "complete" mode when the session is completed). Works
 * for in-progress, completed and abandoned sessions: missing answers are
 * reported as missing, never filled in.
 */
export function buildEvidenceProfile(context: AdministrationContext, session: AssessmentSession): EvidenceProfile {
  if (session === null || typeof session !== 'object' || session.formId !== context.form.formId || session.formVersion !== context.form.formVersion) {
    throw new TypeError(`buildEvidenceProfile: the session does not belong to form ${describeValue(context.form.formId)} version ${context.form.formVersion}.`);
  }
  const formQuestionIds = context.questions.map((q) => q.id);
  const set = validateResponseSet(session.responses, context.bank, {
    mode: session.state === 'completed' ? 'complete' : 'draft',
    formQuestionIds,
  });
  if (!set.ok) {
    throw new TypeError(`buildEvidenceProfile: the session's responses are not valid for its form: ${set.issues.map((i) => `[${i.code}] ${i.path}`).join('; ')}.`);
  }
  const responses = new Map(set.responses.map((response) => [response.questionId, response]));
  const channels = new Map(context.config.evidenceTypes.map((e) => [e.id, e.channel]));
  const lookup: Lookup = {
    channelOf: (question) => {
      const channel = channels.get(question.evidenceTypeId);
      if (channel === undefined) throw new Error(`Internal error: unknown evidence type ${question.evidenceTypeId}.`);
      return channel;
    },
    responseOf: (questionId) => responses.get(questionId),
  };

  // U-07: only rating questions on a ranked channel feed career-fit evidence.
  const ratingsOn = (channel: ScoringChannel): RatingQuestion[] =>
    context.questions.filter((q): q is RatingQuestion => q.type === 'rating' && lookup.channelOf(q) === channel);
  const domainRatings = ratingsOn('domain');
  const constructRatings = ratingsOn('construct');
  const facetRatings = ratingsOn('facet');
  const learningRatings = ratingsOn('learning');

  const reportedOnly = new Set(
    context.config.evidenceTypes.filter((e) => e.channel === 'learning' && e.reportedConstructId !== undefined).map((e) => e.reportedConstructId as string)
  );
  const constructName = (id: string): string => context.config.constructs.find((c) => c.id === id)?.name ?? id;

  const descriptive = context.questions
    .filter((q) => q.type !== 'rating' && q.type !== 'experience' && lookup.channelOf(q) !== 'learning' && lookup.channelOf(q) !== 'experience')
    .map((q) => descriptiveChoice(q, lookup.channelOf(q), lookup.responseOf(q.id)));

  const learning: LearningReport[] = [...reportedOnly].map((constructId) => ({
    evidence: targetEvidence('learning', constructId, constructName(constructId), learningRatings, lookup),
    choices: context.questions
      .filter((q) => q.type !== 'rating' && q.type !== 'experience' && lookup.channelOf(q) === 'learning')
      .filter((q) => q.type !== 'rating' && q.type !== 'experience' && q.options.some((o) => o.measures?.targetId === constructId))
      .map((q) => descriptiveChoice(q, 'learning', lookup.responseOf(q.id))),
  }));

  const domainName = (id: string): string => context.config.domains.find((d) => d.id === id)?.name ?? id;
  const experience: ExperienceEntry[] = context.questions.flatMap((q) => {
    if (q.type !== 'experience') return [];
    const response = lookup.responseOf(q.id);
    const base = { questionId: q.id, questionVersion: q.metadata.version, subjectDomainId: q.subjectDomainId, subjectDomainName: domainName(q.subjectDomainId), status: statusOf(response) };
    if (response === undefined || response.status !== 'answered' || response.type !== 'experience') return [base];
    const option = q.options.find((o) => o.id === response.optionId);
    if (option === undefined) throw new Error(`Internal error: validated experience option ${response.optionId} not found.`);
    return [{ ...base, level: option.experienceLevel, optionLabel: option.label }];
  });

  const skipped = set.responses.filter((r) => r.status === 'skipped').length;
  return frozen<EvidenceProfile>({
    provenance: {
      rulesVersion: EVIDENCE_RULES_VERSION,
      sessionId: session.sessionId,
      formId: context.form.formId,
      formVersion: context.form.formVersion,
      bankSchemaVersion: context.bank.schemaVersion,
      configSchemaVersion: context.config.schemaVersion,
    },
    accounting: {
      sessionState: session.state,
      total: formQuestionIds.length,
      answered: set.responses.length - skipped,
      skipped,
      unanswered: formQuestionIds.length - set.responses.length,
      isComplete: session.state === 'completed',
    },
    careerFit: {
      domains: context.config.domains.map((d) => targetEvidence('domain', d.id, d.name, domainRatings, lookup)),
      constructs: context.config.constructs
        .filter((c) => !reportedOnly.has(c.id))
        .map((c) => targetEvidence('construct', c.id, c.name, constructRatings, lookup)),
      facets: context.config.facets.map((f) => facetEvidence(f, facetRatings, lookup)),
    },
    descriptive,
    learning,
    experience,
  });
}
