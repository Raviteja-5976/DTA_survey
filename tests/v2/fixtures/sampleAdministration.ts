/**
 * Test helpers built on the PROVISIONAL sample content (src/v2/content).
 * They create administration contexts and well-formed raw responses for the
 * Task 5B–8 tests. Nothing here is real student data.
 */
import { createAssessmentForm } from '../../../src/v2/config/formValidator.ts';
import { createCareerConfig } from '../../../src/v2/content/careerConfig.ts';
import { createSampleFormRequest, type SampleFormKind } from '../../../src/v2/content/sampleForms.ts';
import { createSampleQuestionBank } from '../../../src/v2/content/sampleQuestionBank.ts';
import type { AssessmentForm } from '../../../src/v2/contract/formTypes.ts';
import type { Question } from '../../../src/v2/contract/questionTypes.ts';
import type { AdministrationContext, AdministrationPolicy, AssessmentSession } from '../../../src/v2/contract/sessionTypes.ts';
import {
  completeSession,
  DEVELOPMENT_RELEASE,
  loadAdministration,
  recordResponse,
  skipQuestion,
  startSession,
} from '../../../src/v2/session/administration.ts';

export function sampleForm(kind: SampleFormKind = 'short'): AssessmentForm {
  const result = createAssessmentForm(createSampleFormRequest(kind), createCareerConfig(), createSampleQuestionBank());
  if (!result.ok) throw new Error(`Sample form ${kind} is invalid:\n${JSON.stringify(result.issues, null, 2)}`);
  return result.form;
}

/** A DEVELOPMENT context: the sample bank is all DRAFT, so it cannot load at student release level. */
export function sampleContext(kind: SampleFormKind = 'short', policy?: AdministrationPolicy): AdministrationContext {
  const result = loadAdministration(createCareerConfig(), createSampleQuestionBank(), sampleForm(kind), policy, DEVELOPMENT_RELEASE);
  if (!result.ok) throw new Error(`Sample administration ${kind} is invalid:\n${JSON.stringify(result.issues, null, 2)}`);
  return result.context;
}

/** How to answer a question: the top, bottom or middle of a rating scale, or a specific scale point. */
export type Pick = 'top' | 'bottom' | 'middle' | number;

/** A valid raw answer to `question`. Choice questions take their first measuring option. */
export function answerFor(question: Question, pick: Pick = 'top'): Record<string, unknown> {
  const common = { questionId: question.id, questionVersion: question.metadata.version, type: question.type, status: 'answered' };
  switch (question.type) {
    case 'rating': {
      const points = question.scale.points;
      const scalePoint = typeof pick === 'number' ? pick : pick === 'top' ? points : pick === 'bottom' ? 1 : Math.ceil(points / 2);
      return { ...common, scalePoint };
    }
    case 'multi_select':
      return { ...common, optionIds: [question.options.find((o) => o.isNoneOption !== true)!.id] };
    case 'experience':
      return { ...common, optionId: question.options[0]!.id };
    case 'single_select':
    case 'scenario':
      return { ...common, optionId: question.options.find((o) => o.isNoneOption !== true)!.id };
  }
}

/**
 * Answers every form question (or skips those `skip` selects) using `chooser`,
 * then completes the session.
 */
export function completedSession(
  context: AdministrationContext,
  chooser: (question: Question) => Pick | 'skip' = () => 'top'
): AssessmentSession {
  let session = startSession(context, 'sess_test');
  for (const question of context.questions) {
    const choice = chooser(question);
    const result = choice === 'skip' ? skipQuestion(context, session, question.id) : recordResponse(context, session, answerFor(question, choice));
    if (!result.ok) throw new Error(`Could not record ${question.id}: ${JSON.stringify(result.issues)}`);
    session = result.session;
  }
  const done = completeSession(context, session);
  if (!done.ok) throw new Error(`Could not complete: ${JSON.stringify(done.issues)}`);
  return done.session;
}
