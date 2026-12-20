/**
 * Task 6 — evidence processing.
 */
import { describe, expect, it } from 'vitest';
import { createAssessmentForm } from '../../src/v2/config/formValidator.ts';
import { createCareerConfig } from '../../src/v2/content/careerConfig.ts';
import { createSampleQuestionBank } from '../../src/v2/content/sampleQuestionBank.ts';
import { EVIDENCE_RULES_VERSION } from '../../src/v2/contract/evidenceTypes.ts';
import type { Question } from '../../src/v2/contract/questionTypes.ts';
import type { AdministrationContext, AssessmentSession } from '../../src/v2/contract/sessionTypes.ts';
import { buildEvidenceProfile, facetDirection, scaleSide, targetDirection } from '../../src/v2/evidence/evidenceProfile.ts';
import { abandonSession, DEVELOPMENT_RELEASE, loadAdministration, recordResponse, skipQuestion, startSession } from '../../src/v2/session/administration.ts';
import { answerFor, completedSession, sampleContext, type Pick } from './fixtures/sampleAdministration.ts';

type Mutable = Record<string, any>;

function ok<T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> {
  if (!result.ok) throw new Error(JSON.stringify(result));
  return result as Extract<T, { ok: true }>;
}

const short = sampleContext('short');
const full = sampleContext('full');

function contextWith(questionIds: string[]): AdministrationContext {
  const form = createAssessmentForm(
    { formId: 'subset', formVersion: 1, questionIds, bankReference: { schemaVersion: 'v2-sample-bank-0.1' }, configReference: { schemaVersion: 'v2-config-provisional-0.1' } },
    createCareerConfig(),
    createSampleQuestionBank()
  );
  if (!form.ok) throw new Error(JSON.stringify(form.issues));
  return ok(loadAdministration(createCareerConfig(), createSampleQuestionBank(), form.form, undefined, DEVELOPMENT_RELEASE)).context; // draft sample content
}

function answered(context: AdministrationContext, picks: Record<string, Pick | 'skip' | Record<string, unknown>>): AssessmentSession {
  let session = startSession(context, 'sess_e');
  for (const [id, pick] of Object.entries(picks)) {
    const question = context.questions.find((q) => q.id === id)!;
    const result = pick === 'skip'
      ? skipQuestion(context, session, id)
      : recordResponse(context, session, typeof pick === 'object' ? { ...answerFor(question), ...pick } : answerFor(question, pick));
    session = ok(result).session;
  }
  return session;
}

describe('scale side and direction rules', () => {
  it('splits each scale at its own midpoint', () => {
    expect([1, 2, 3, 4, 5].map((p) => scaleSide(p, 5))).toEqual(['lower', 'lower', 'middle', 'upper', 'upper']);
    expect([1, 2, 3, 4].map((p) => scaleSide(p, 4))).toEqual(['lower', 'lower', 'upper', 'upper']);
    expect([1, 2].map((p) => scaleSide(p, 2))).toEqual(['lower', 'upper']);
    expect([1, 2, 3, 4, 5, 6, 7].map((p) => scaleSide(p, 7))).toEqual(['lower', 'lower', 'lower', 'middle', 'upper', 'upper', 'upper']);
  });

  it('reverses direction for a low-pole domain or construct statement, and maps facets onto their poles', () => {
    expect(targetDirection('upper', 'high')).toBe('toward');
    expect(targetDirection('lower', 'high')).toBe('away');
    expect(targetDirection('upper', 'low')).toBe('away');
    expect(targetDirection('lower', 'low')).toBe('toward');
    expect(targetDirection('middle', 'low')).toBe('neutral');
    expect(facetDirection('upper', 'high')).toBe('high_pole');
    expect(facetDirection('upper', 'low')).toBe('low_pole');
    expect(facetDirection('lower', 'low')).toBe('high_pole');
    expect(facetDirection('middle', 'high')).toBe('neutral');
  });
});

describe('buildEvidenceProfile — career-fit evidence', () => {
  const profile = buildEvidenceProfile(short, completedSession(short));

  it('reports every domain, ranked construct and facet in configuration order', () => {
    expect(profile.careerFit.domains).toHaveLength(15);
    expect(profile.careerFit.constructs.map((c) => c.targetId)).not.toContain('learning_willingness');
    expect(profile.careerFit.constructs).toHaveLength(8);
    expect(profile.careerFit.facets.map((f) => f.targetId)).toEqual(['output_visibility', 'work_rhythm', 'problem_shape', 'scope', 'role_focus', 'feedback_horizon']);
  });

  it('records each rating answer with its anchor, position and direction, never a score', () => {
    const ui = profile.careerFit.domains.find((d) => d.targetId === 'ui_frontend')!;
    expect(ui).toMatchObject({ availability: 'answered', lean: 'toward', counts: { toward: 1, away: 0, neutral: 0 }, ratingQuestionIds: ['int_ui_frontend_1'] });
    expect(ui.observations).toEqual([{
      questionId: 'int_ui_frontend_1', questionVersion: 1, scalePoint: 5, scalePoints: 5, anchor: 'Very much',
      relativePosition: 1, side: 'upper', pole: 'high', direction: 'toward',
    }]);
    expect(JSON.stringify(profile)).not.toMatch(/"score"|"weight"|"rank"|"percent"|"confidence"/i);
  });

  it('places facet answers between the two poles, whichever pole the statement uses', () => {
    // Short form: high-pole statements for output_visibility, problem_shape, role_focus; low-pole for the others.
    const byId = Object.fromEntries(profile.careerFit.facets.map((f) => [f.targetId, f.lean]));
    expect(byId).toEqual({ output_visibility: 'high_pole', work_rhythm: 'low_pole', problem_shape: 'high_pole', scope: 'low_pole', role_focus: 'high_pole', feedback_horizon: 'low_pole' });
  });

  it('summarises by plurality: toward, away, mixed and neutral', () => {
    const ids = { a: 'int_ui_frontend_1', b: 'int_ui_frontend_2' };
    const lean = (pa: Pick, pb: Pick) => buildEvidenceProfile(full, answered(full, { [ids.a]: pa, [ids.b]: pb })).careerFit.domains.find((d) => d.targetId === 'ui_frontend')!;
    expect(lean('top', 'top').lean).toBe('toward');
    expect(lean('bottom', 2).lean).toBe('away');
    expect(lean('top', 'bottom')).toMatchObject({ lean: 'mixed', counts: { toward: 1, away: 1, neutral: 0 } });
    expect(lean('middle', 'middle')).toMatchObject({ lean: 'neutral', counts: { toward: 0, away: 0, neutral: 2 } });
    expect(lean('top', 'middle').lean).toBe('toward');
  });
});

describe('buildEvidenceProfile — separation of channels (U-07, learning, experience)', () => {
  const careerFitOf = (context: AdministrationContext, chooser: (q: Question) => Pick | 'skip' | Record<string, unknown>) => {
    const picks = Object.fromEntries(context.questions.map((q) => [q.id, chooser(q)]));
    return buildEvidenceProfile(context, answered(context, picks)).careerFit;
  };

  it('choice, comparison and scenario answers never change career-fit evidence', () => {
    const base = careerFitOf(full, () => 'top');
    const changed = careerFitOf(full, (q) => {
      if (q.id === 'cmp_ai_vs_ml') return { optionId: 'train_model' };
      if (q.id === 'pick_activities') return { optionIds: ['none'] };
      if (q.id === 'scn_timetable_problem') return { optionId: 'new_idea' };
      if (q.id === 'scn_project_role') return { optionId: 'one_part' };
      return 'top';
    });
    expect(changed).toEqual(base);
    const skippedChoices = careerFitOf(full, (q) => (q.type === 'rating' ? 'top' : 'skip'));
    expect(skippedChoices).toEqual(base);
  });

  it('lists choice answers separately as descriptive, with what each chosen option measures', () => {
    const profile = buildEvidenceProfile(full, answered(full, {
      pick_activities: { optionIds: ['tidy_data', 'find_bugs'] },
      cmp_ai_vs_ml: { optionId: 'none' },
    }));
    const multi = profile.descriptive.find((d) => d.questionId === 'pick_activities')!;
    expect(multi).toMatchObject({ type: 'multi_select', channel: 'domain', status: 'answered' });
    expect(multi.chosen.map((c) => [c.optionId, c.targetId])).toEqual([['tidy_data', 'data_pipelines'], ['find_bugs', 'quality_testing']]);
    const none = profile.descriptive.find((d) => d.questionId === 'cmp_ai_vs_ml')!;
    expect(none.chosen).toEqual([{ optionId: 'none', label: 'None of these', isNoneOption: true }]);
    expect(profile.descriptive.find((d) => d.questionId === 'cmp_cloud_vs_devops')!).toMatchObject({ status: 'unanswered', chosen: [] });
    expect(profile.descriptive.some((d) => d.channel === 'learning')).toBe(false);
  });

  it('keeps learning willingness in its own report and out of career-fit evidence', () => {
    const high = buildEvidenceProfile(full, completedSession(full, () => 'top'));
    const low = buildEvidenceProfile(full, completedSession(full, (q) => (q.evidenceTypeId === 'learning_willingness_report' ? 'bottom' : 'top')));
    expect(low.careerFit).toEqual(high.careerFit);
    expect(high.learning).toHaveLength(1);
    expect(high.learning[0]!.evidence).toMatchObject({ kind: 'learning', targetId: 'learning_willingness', lean: 'toward', ratingQuestionIds: ['lrn_rating_1', 'lrn_rating_2'] });
    expect(low.learning[0]!.evidence.lean).toBe('away');
    expect(high.learning[0]!.choices.map((c) => c.questionId)).toEqual(['scn_learning_stuck']);
  });

  it('keeps experience descriptive: "not_tried_yet" and "do_regularly" give identical career-fit evidence', () => {
    const levelOf = (optionId: string) => careerFitOf(full, (q) => (q.type === 'experience' ? { optionId } : 'top'));
    expect(levelOf('not_tried_yet')).toEqual(levelOf('do_regularly'));
    const profile = buildEvidenceProfile(full, completedSession(full, (q) => (q.id === 'exp_data_pipelines' ? 'skip' : 'top')));
    expect(profile.experience.map((e) => [e.questionId, e.status, e.level])).toEqual([
      ['exp_ui_frontend', 'answered', 'not_tried_yet'],
      ['exp_visual_interaction_design', 'answered', 'not_tried_yet'],
      ['exp_data_pipelines', 'skipped', undefined],
      ['exp_embedded_hardware', 'answered', 'not_tried_yet'],
      ['exp_product_strategy', 'answered', 'not_tried_yet'],
    ]);
  });

  it('never counts an experience question as interest evidence for its subject domain', () => {
    const context = contextWith(['exp_ui_frontend', 'int_mobile_apps_1']);
    const profile = buildEvidenceProfile(context, answered(context, { exp_ui_frontend: { optionId: 'do_regularly' }, int_mobile_apps_1: 'top' }));
    const ui = profile.careerFit.domains.find((d) => d.targetId === 'ui_frontend')!;
    expect(ui).toMatchObject({ availability: 'not_measured', lean: 'no_evidence', observations: [], ratingQuestionIds: [] });
    expect(profile.experience[0]).toMatchObject({ subjectDomainId: 'ui_frontend', level: 'do_regularly' });
  });
});

describe('buildEvidenceProfile — missing, skipped and incomplete', () => {
  it('reports unanswered and skipped questions as such, never as answers or zeros', () => {
    const session = answered(short, { int_ui_frontend_1: 'skip', int_mobile_apps_1: 'top' });
    const profile = buildEvidenceProfile(short, session);
    const domains = Object.fromEntries(profile.careerFit.domains.map((d) => [d.targetId, d]));
    expect(domains.ui_frontend).toMatchObject({ availability: 'skipped', lean: 'no_evidence', observations: [], skippedQuestionIds: ['int_ui_frontend_1'], unansweredQuestionIds: [] });
    expect(domains.server_apis).toMatchObject({ availability: 'not_answered', lean: 'no_evidence', observations: [], unansweredQuestionIds: ['int_server_apis_1'] });
    expect(domains.server_apis!.counts).toEqual({ toward: 0, away: 0, neutral: 0 });
    expect(profile.accounting).toEqual({ sessionState: 'in_progress', total: 34, answered: 1, skipped: 1, unanswered: 32, isComplete: false });
  });

  it('works for an abandoned session and marks it incomplete', () => {
    const abandoned = ok(abandonSession(short, answered(short, { int_ui_frontend_1: 'top' }))).session;
    const profile = buildEvidenceProfile(short, abandoned);
    expect(profile.accounting).toMatchObject({ sessionState: 'abandoned', isComplete: false, answered: 1, unanswered: 33 });
  });

  it('reports targets the form does not measure as not measured', () => {
    const context = contextWith(['int_ui_frontend_1']);
    const profile = buildEvidenceProfile(context, answered(context, { int_ui_frontend_1: 'top' }));
    expect(profile.careerFit.domains.filter((d) => d.availability === 'not_measured')).toHaveLength(14);
    expect(profile.careerFit.facets.every((f) => f.availability === 'not_measured' && f.lean === 'no_evidence')).toBe(true);
  });
});

describe('buildEvidenceProfile — trust, immutability, determinism', () => {
  it('throws for a session from another form or with invalid responses', () => {
    const session = completedSession(short);
    expect(() => buildEvidenceProfile(full, session)).toThrow(TypeError);
    const tampered = JSON.parse(JSON.stringify(session)) as Mutable;
    tampered.responses[0].scalePoint = 9;
    expect(() => buildEvidenceProfile(short, tampered as AssessmentSession)).toThrow(/INVALID_SCALE_POINT/);
    const incomplete = { ...tampered, responses: tampered.responses.slice(1), state: 'completed' };
    expect(() => buildEvidenceProfile(short, incomplete as AssessmentSession)).toThrow(/MISSING_RESPONSE/);
  });

  it('returns a deeply frozen profile with provenance, identical for identical input', () => {
    const session = completedSession(short);
    const a = buildEvidenceProfile(short, session);
    expect(a).toEqual(buildEvidenceProfile(short, session));
    expect(a.provenance).toEqual({ rulesVersion: EVIDENCE_RULES_VERSION, sessionId: 'sess_test', formId: 'sample-short', formVersion: 1, bankSchemaVersion: 'v2-sample-bank-0.1', configSchemaVersion: 'v2-config-provisional-0.1' });
    expect(() => { (a.careerFit.domains[0]!.observations as unknown as Mutable[]).push({}); }).toThrow(TypeError);
    expect(() => { (a.accounting as Mutable).answered = 0; }).toThrow(TypeError);
  });
});
