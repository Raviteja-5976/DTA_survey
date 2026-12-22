/**
 * Experimental transparent calculations (src/v2/calculation/careerCalculations.ts).
 * Every expected value below is worked out by hand from the documented rules
 * (docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md), not copied from the output.
 */
import { describe, expect, it } from 'vitest';
import { calculateCareerResults, compareExact, formatIndex, orientedValue, CALCULATION_METHOD } from '../../src/v2/calculation/careerCalculations.ts';
import { createAssessmentForm } from '../../src/v2/config/formValidator.ts';
import { createCareerConfig } from '../../src/v2/content/careerConfig.ts';
import { COMPARISON_PAIRS, RELATED_CAREER_GROUPS } from '../../src/v2/content/careerGuide.ts';
import { createSampleQuestionBank } from '../../src/v2/content/sampleQuestionBank.ts';
import { CALCULATION_RULES_VERSION, COMPONENT_KINDS, type CareerCalculation, type CareerCalculationResult } from '../../src/v2/contract/calculationTypes.ts';
import type { EvidenceProfile } from '../../src/v2/contract/evidenceTypes.ts';
import type { Question } from '../../src/v2/contract/questionTypes.ts';
import type { AdministrationContext, AssessmentSession } from '../../src/v2/contract/sessionTypes.ts';
import { buildEvidenceProfile } from '../../src/v2/evidence/evidenceProfile.ts';
import { abandonSession, completeSession, DEVELOPMENT_RELEASE, loadAdministration, recordResponse, skipQuestion, startSession } from '../../src/v2/session/administration.ts';
import { answerFor, sampleContext, type Pick } from './fixtures/sampleAdministration.ts';

const OPTIONS = { groups: RELATED_CAREER_GROUPS, pairs: COMPARISON_PAIRS };
const short = sampleContext('short');
const full = sampleContext('full');
const extended = sampleContext('extended');

type Answer = Pick | 'skip' | { readonly optionId: string };

interface Plan {
  /** Answer for a question ID (checked first). */
  readonly ids?: Record<string, Answer>;
  /** Answer for every rating statement measuring a target. */
  readonly targets?: Record<string, Answer>;
  /** Facets to push toward one of their descriptions (high-pole statements top, low-pole bottom, or the reverse). */
  readonly toward?: Record<string, 'high' | 'low'>;
  /** Rating statements not otherwise covered (default: middle = 50). */
  readonly rest?: Answer;
  /** Non-rating questions (default: first measuring option). */
  readonly other?: Answer;
}

function choose(q: Question, plan: Plan): Answer {
  const byId = plan.ids?.[q.id];
  if (byId !== undefined) return byId;
  if (q.type !== 'rating') return plan.other ?? 'top';
  const toward = plan.toward?.[q.measures.targetId];
  if (toward !== undefined) return q.measures.pole === toward ? 'top' : 'bottom';
  return plan.targets?.[q.measures.targetId] ?? plan.rest ?? 'middle';
}

function sessionFor(context: AdministrationContext, plan: Plan, finish: 'complete' | 'abandon' = 'complete', only?: number): AssessmentSession {
  let session = startSession(context, 'sess_calc');
  const questions = only === undefined ? context.questions : context.questions.slice(0, only);
  for (const q of questions) {
    const a = choose(q, plan);
    const result = a === 'skip'
      ? skipQuestion(context, session, q.id)
      : recordResponse(context, session, typeof a === 'object' ? { ...answerFor(q), optionId: a.optionId } : answerFor(q, a));
    if (!result.ok) throw new Error(`${q.id}: ${JSON.stringify(result.issues)}`);
    session = result.session;
  }
  const done = finish === 'complete' ? completeSession(context, session) : abandonSession(context, session);
  if (!done.ok) throw new Error(JSON.stringify(done.issues));
  return done.session;
}

function evidenceFor(context: AdministrationContext, plan: Plan = {}, finish: 'complete' | 'abandon' = 'complete', only?: number): EvidenceProfile {
  return buildEvidenceProfile(context, sessionFor(context, plan, finish, only));
}

function calc(context: AdministrationContext, plan: Plan = {}, finish: 'complete' | 'abandon' = 'complete', only?: number): CareerCalculationResult {
  return calculateCareerResults(context.config, evidenceFor(context, plan, finish, only), OPTIONS);
}

function contextWith(questionIds: string[]): AdministrationContext {
  const form = createAssessmentForm(
    { formId: 'subset', formVersion: 1, questionIds, bankReference: { schemaVersion: 'v2-sample-bank-0.1' }, configReference: { schemaVersion: 'v2-config-provisional-0.1' } },
    createCareerConfig(),
    createSampleQuestionBank()
  );
  if (!form.ok) throw new Error(JSON.stringify(form.issues));
  const loaded = loadAdministration(createCareerConfig(), createSampleQuestionBank(), form.form, undefined, DEVELOPMENT_RELEASE); // draft sample content
  if (!loaded.ok) throw new Error(JSON.stringify(loaded.issues));
  return loaded.context;
}

const domain = (r: CareerCalculationResult, id: string) => r.domains.find((d) => d.targetId === id)!;
const construct = (r: CareerCalculationResult, id: string) => r.constructs.find((d) => d.targetId === id)!;
const facet = (r: CareerCalculationResult, id: string) => r.facets.find((d) => d.targetId === id)!;
const career = (r: CareerCalculationResult, id: string): CareerCalculation => r.careers.find((c) => c.careerId === id)!;
const main = (r: CareerCalculationResult, id: string) => career(r, id).mainInterest.index;

describe('statement rescaling', () => {
  it('rescales a five-point answer to 0, 25, 50, 75 or 100 and turns low-pole statements around', () => {
    expect([1, 2, 3, 4, 5].map((p) => orientedValue(p, 5, 'high'))).toEqual([
      { numerator: 0, denominator: 1 },
      { numerator: 1, denominator: 4 },
      { numerator: 1, denominator: 2 },
      { numerator: 3, denominator: 4 },
      { numerator: 1, denominator: 1 },
    ]);
    expect(orientedValue(5, 5, 'low')).toEqual({ numerator: 0, denominator: 1 });
    expect(orientedValue(2, 5, 'low')).toEqual({ numerator: 3, denominator: 4 });
    expect(orientedValue(3, 7, 'high')).toEqual({ numerator: 1, denominator: 3 });
    expect(orientedValue(1, 2, 'low')).toEqual({ numerator: 1, denominator: 1 });
  });

  it('refuses a point that is not on the scale', () => {
    for (const [p, n] of [[0, 5], [6, 5], [2.5, 5], [1, 1], [Number.NaN, 5]] as const) expect(() => orientedValue(p, n, 'high')).toThrow(TypeError);
  });

  it('compares exactly and formats to at most one decimal', () => {
    expect(compareExact({ numerator: 1, denominator: 3 }, { numerator: 2, denominator: 6 })).toBe(0);
    expect(compareExact({ numerator: 5, denominator: 6 }, { numerator: 4, denominator: 5 })).toBeGreaterThan(0);
    expect([100, 87.5, 250 / 3, 175 / 3, 56.25, 0].map(formatIndex)).toEqual(['100', '87.5', '83.3', '58.3', '56.3', '0']);
  });
});

describe('area results', () => {
  it('averages the answered statements of a domain exactly', () => {
    const r = calc(full, { ids: { int_ui_frontend_1: 5, int_ui_frontend_2: 4 } });
    const d = domain(r, 'ui_frontend');
    expect(d).toMatchObject({ channel: 'domain', statementsInForm: 2, answered: 2, skipped: 0, unanswered: 0, coverage: 'several_statements', index: 87.5, exact: { numerator: 7, denominator: 8 } });
    expect(d.contributions.map((c) => [c.questionId, c.scalePoint, c.rescaled, c.oriented])).toEqual([['int_ui_frontend_1', 5, 100, 100], ['int_ui_frontend_2', 4, 75, 75]]);
    expect(d.formula).toBe('(100 + 75) / 2 = 87.5');
  });

  it('works in thirds with three statements (extended form)', () => {
    const r = calc(extended, { ids: { int_ui_frontend_1: 5, int_ui_frontend_2: 4, int_ui_frontend_3: 4 } });
    const d = domain(r, 'ui_frontend');
    expect(d.exact).toEqual({ numerator: 5, denominator: 6 });
    expect(d.index).toBeCloseTo(250 / 3, 10);
    expect(d.formula).toBe('(100 + 75 + 75) / 3 = 83.3');
  });

  it('turns a low-pole work statement around so 0 is the first description and 100 the second', () => {
    const r = calc(full, { ids: { wrk_output_visibility_high: 4, wrk_output_visibility_low: 2 } });
    const f = facet(r, 'output_visibility');
    expect(f.contributions.map((c) => [c.pole, c.rescaled, c.oriented])).toEqual([['high', 75, 75], ['low', 25, 75]]);
    expect(f.index).toBe(75);
    expect(f.formula).toBe('(75 + (100 - 25)) / 2 = 75');
    expect(f).toMatchObject({ lowPole: 'Behind the scenes', highPole: 'Visible, user-facing results' });
  });

  it('leaves a skipped statement out instead of counting it as 0', () => {
    const r = calc(full, { ids: { int_server_apis_1: 'skip', int_server_apis_2: 'top' } });
    const d = domain(r, 'server_apis');
    expect(d).toMatchObject({ answered: 1, skipped: 1, coverage: 'single_statement', index: 100 });
    expect(d.index).not.toBe(50);
    expect(d.formula).toBe('1 statement: 100 = 100');
  });

  it('gives no result, not 0, when every statement is skipped', () => {
    const r = calc(full, { targets: { server_apis: 'skip' } });
    const d = domain(r, 'server_apis');
    expect(d).toMatchObject({ answered: 0, skipped: 2, coverage: 'no_answers', index: null, exact: null });
    expect(d.formula).toContain('not counted as 0');
  });

  it('gives no result for statements left unanswered when the student stops', () => {
    const r = calc(full, {}, 'abandon', 3);
    const unanswered = r.domains.filter((d) => d.answered === 0);
    expect(unanswered.length).toBeGreaterThan(10);
    for (const d of unanswered) expect(d).toMatchObject({ coverage: 'no_answers', index: null, unanswered: d.statementsInForm });
  });

  it('says when an area was not asked about at all', () => {
    const r = calc(contextWith(['int_ui_frontend_1', 'int_server_apis_1']), { rest: 'top' });
    expect(domain(r, 'mobile_apps')).toMatchObject({ statementsInForm: 0, coverage: 'not_in_form', index: null, formula: 'Not asked in this form: no result.' });
    expect(construct(r, 'logical_thinking').coverage).toBe('not_in_form');
    expect(domain(r, 'ui_frontend')).toMatchObject({ coverage: 'single_statement', index: 100 });
  });

  it('calculates all 15 domains, 8 thinking preferences and 6 work facets', () => {
    const r = calc(full);
    expect(r.domains.map((d) => d.targetId)).toEqual(full.config.domains.map((d) => d.id));
    expect(r.constructs).toHaveLength(8);
    expect(r.constructs.map((c) => c.targetId)).not.toContain('learning_willingness');
    expect(r.facets.map((f) => f.targetId)).toEqual(full.config.facets.map((f) => f.id));
    for (const t of [...r.domains, ...r.constructs, ...r.facets]) expect(t.index).toBe(50);
  });
});

describe('separate evidence never changes the calculations', () => {
  const base: Plan = { targets: { ui_frontend: 'top', server_apis: 4, ml_modeling: 2 } };

  it('ignores learning willingness answers', () => {
    const low = calc(full, { ...base, targets: { ...base.targets, learning_willingness: 'bottom' } });
    const high = calc(full, { ...base, targets: { ...base.targets, learning_willingness: 'top' } });
    expect(high).toEqual(low);
  });

  it('ignores experience answers, so "not tried yet" is never a penalty', () => {
    const experienceIds = full.questions.filter((q) => q.type === 'experience').map((q) => q.id);
    const answersWith = (optionId: string) => Object.fromEntries(experienceIds.map((id) => [id, { optionId }]));
    const notTried = calc(full, { ...base, ids: answersWith('not_tried_yet') });
    const regular = calc(full, { ...base, ids: answersWith('do_regularly') });
    const skipped = calc(full, { ...base, ids: Object.fromEntries(experienceIds.map((id) => [id, 'skip'])) });
    expect(notTried).toEqual(regular);
    expect(skipped).toEqual(regular);
  });

  it('ignores choice and scenario answers (U-07)', () => {
    expect(calc(full, { ...base, other: 'skip' })).toEqual(calc(full, base));
  });
});

describe('career results', () => {
  it('returns all 16 careers in configuration order with five explained components each', () => {
    const r = calc(full, { targets: { ui_frontend: 'top' } });
    expect(r.careers.map((c) => c.careerId)).toEqual(full.config.careers.map((c) => c.id));
    for (const c of r.careers) {
      for (const key of ['mainInterest', 'relatedInterest', 'mainThinking', 'relatedThinking', 'workStyle'] as const) {
        expect(c[key].formula, `${c.careerId} ${key}`).not.toBe('');
        expect(COMPONENT_KINDS).toContain(c[key].kind);
      }
      expect(c.mainInterest.rule).toBe('lowest');
      expect(c.relatedInterest.rule).toBe('mean');
    }
    expect(r).toMatchObject({ rulesVersion: CALCULATION_RULES_VERSION, experimental: true, sessionId: 'sess_calc', scale: { min: 0, max: 100, midpoint: 50 } });
    expect(r.method).toEqual([...CALCULATION_METHOD]);
  });

  it('averages related areas and thinking preferences without weights', () => {
    const r = calc(full, { targets: { visual_interaction_design: 'top', server_apis: 'bottom', user_empathy: 4, attention_to_detail: 2 } });
    const fe = career(r, 'frontend-engineer');
    expect(fe.relatedInterest.index).toBe(50);
    expect(fe.relatedInterest.formula).toBe('(Designing how products look and flow 100 + Behind-the-scenes app logic 0) / 2 = 50.');
    expect(fe.mainThinking.index).toBe(50);
  });

  it('turns work preferences toward the side typical for the direction and leaves middle targets out', () => {
    const r = calc(full, { toward: { output_visibility: 'high' } });
    const fe = career(r, 'frontend-engineer');
    expect(fe.workStyle.mapped).toBe(3);
    expect(fe.workStyle.excluded).toEqual(['Rhythm of the work', 'Shape of the problems', 'Breadth of the work']);
    expect(fe.workStyle.inputs.find((i) => i.targetId === 'output_visibility')).toMatchObject({ careerLevel: 'H', targetIndex: 100, value: 100 });
    const be = career(r, 'backend-engineer');
    expect(be.workStyle.inputs.find((i) => i.targetId === 'output_visibility')).toMatchObject({ careerLevel: 'L', targetIndex: 100, value: 0 });
    expect(be.workStyle.formula).toContain('Visibility of your work (100 - 100) 0');
    expect(fe.workStyle.index).toBeCloseTo(200 / 3, 10);
  });

  it('uses the lower of the two main areas for Full Stack, not their average', () => {
    const r = calc(full, { targets: { ui_frontend: 'top', server_apis: 'bottom' } });
    expect(main(r, 'frontend-engineer')).toBe(100);
    expect(main(r, 'backend-engineer')).toBe(0);
    expect(main(r, 'full-stack-engineer')).toBe(0);
    expect(main(r, 'full-stack-engineer')).not.toBe(50);
    expect(career(r, 'full-stack-engineer').mainInterest.formula).toBe('lowest of Building web pages and apps 100 and Behind-the-scenes app logic 0 = 0.');
  });

  it('puts Full Stack level with Frontend and Backend only when both sides are liked', () => {
    const both = calc(full, { targets: { ui_frontend: 4, server_apis: 4 } });
    const group = both.comparison.ordering[0]!;
    expect(group.index).toBe(75);
    expect(group.careerIds).toEqual(['frontend-engineer', 'backend-engineer', 'full-stack-engineer']);
    for (const plan of [{ ui_frontend: 5, server_apis: 2 }, { ui_frontend: 1, server_apis: 4 }, { ui_frontend: 3, server_apis: 3 }] as const) {
      const r = calc(full, { targets: plan });
      expect(main(r, 'full-stack-engineer')).toBe(Math.min(main(r, 'frontend-engineer')!, main(r, 'backend-engineer')!));
    }
  });

  it('marks a direction partial when only some main areas have answers, saying what was left out', () => {
    const r = calc(full, { targets: { ui_frontend: 'top', server_apis: 'skip' } });
    const fs = career(r, 'full-stack-engineer');
    expect(fs.status).toBe('partial');
    expect(fs.mainInterest).toMatchObject({ mapped: 2, withEvidence: 1, index: 100 });
    expect(fs.mainInterest.formula).toBe('Building web pages and apps 100 = 100. Left out because unanswered (not counted as 0): Behind-the-scenes app logic.');
    expect(fs.missing).toContainEqual({ kind: 'main_interest', targetId: 'server_apis', name: 'Behind-the-scenes app logic' });
    const be = career(r, 'backend-engineer');
    expect(be).toMatchObject({ status: 'insufficient_evidence', placement: 'insufficient_evidence', orderPosition: null, tiedWith: [] });
    expect(r.comparison.insufficientEvidence).toEqual(['backend-engineer']);
    expect(r.comparison.ordering.flatMap((g) => g.careerIds)).not.toContain('backend-engineer');
  });

  it('lists supporting, weaker and missing evidence for each direction', () => {
    const r = calc(full, { targets: { ml_modeling: 'top', data_pipelines: 'bottom', analytical_thinking: 'skip' } });
    const ml = career(r, 'ml-engineer');
    expect(ml.supporting).toContainEqual({ kind: 'main_interest', targetId: 'ml_modeling', name: expect.any(String), value: 100 });
    expect(ml.weaker).toContainEqual({ kind: 'related_interest', targetId: 'data_pipelines', name: expect.any(String), value: 0 });
    expect(ml.missing).toContainEqual({ kind: 'main_thinking', targetId: 'analytical_thinking', name: expect.any(String) });
    // A value of exactly 50 is neither supporting nor weaker.
    expect([...ml.supporting, ...ml.weaker].some((p) => p.value === 50)).toBe(false);
  });
});

describe('ordering, ties and placement', () => {
  it('keeps exact ties together instead of forcing a winner', () => {
    const r = calc(full);
    expect(r.comparison.ordering).toHaveLength(1);
    expect(r.comparison.ordering[0]).toMatchObject({ index: 50, careerIds: full.config.careers.map((c) => c.id) });
    for (const c of r.careers) {
      expect(c.orderPosition).toBe(1);
      expect(c.tiedWith).toHaveLength(15);
    }
  });

  it('calls nothing leading when no main interest is above the midpoint of 50', () => {
    for (const rest of ['middle', 'bottom', 2] as const) {
      const r = calc(full, { rest });
      expect(r.comparison.leading).toEqual([]);
      expect(r.careers.every((c) => c.placement === 'other')).toBe(true);
    }
  });

  it('places a direction above 50 as leading and the directions grouped or paired with it as related', () => {
    const r = calc(full, { targets: { ai_applications: 'top' }, rest: 'bottom' });
    expect(r.comparison.leading).toEqual([{ index: 100, exact: { numerator: 1, denominator: 1 }, careerIds: ['ai-engineer'] }]);
    expect(r.comparison.relatedToLeading).toEqual(['ml-engineer']);
    expect(career(r, 'ml-engineer').placement).toBe('related_to_leading');
    expect(r.comparison.other.flatMap((g) => g.careerIds)).toHaveLength(14);
  });

  it('numbers positions by how many directions are strictly higher', () => {
    const r = calc(full, { targets: { ui_frontend: 'top', visual_interaction_design: 4, mobile_apps: 4 }, rest: 'bottom' });
    expect(career(r, 'frontend-engineer').orderPosition).toBe(1);
    expect(career(r, 'ui-ux-design').orderPosition).toBe(2);
    expect(career(r, 'mobile-engineering').orderPosition).toBe(2);
    expect(career(r, 'ui-ux-design').tiedWith).toEqual(['mobile-engineering']);
    expect(career(r, 'backend-engineer').orderPosition).toBe(4);
  });

  it('compares every related-group pair and comparison pair', () => {
    const r = calc(full, { targets: { cloud_infrastructure: 'top', automation_reliability: 'bottom' } });
    const groupPairs = RELATED_CAREER_GROUPS.reduce((n, g) => n + (g.careerIds.length * (g.careerIds.length - 1)) / 2, 0);
    expect(r.comparison.pairs).toHaveLength(groupPairs + COMPARISON_PAIRS.length);
    const cd = r.comparison.pairs.find((p) => p.firstCareerId === 'cloud-engineer' && p.secondCareerId === 'devops-platform')!;
    expect(cd.mainInterest).toBe('first_higher');
    expect(cd.groupId).toBe('cloud-devops');
    expect(cd.components.map((c) => c.kind)).toEqual([...COMPONENT_KINDS]);
  });

  it('is deterministic', () => {
    const plan: Plan = { targets: { ui_frontend: 4, mobile_apps: 'top', logical_thinking: 2 }, toward: { scope: 'high' } };
    expect(JSON.stringify(calc(full, plan))).toBe(JSON.stringify(calc(full, plan)));
  });
});

describe('career differentiation', () => {
  const pairs: [string, string, string, string][] = [
    ['ai-engineer', 'ml-engineer', 'ai_applications', 'ml_modeling'],
    ['cloud-engineer', 'devops-platform', 'cloud_infrastructure', 'automation_reliability'],
    ['systems-programmer', 'systems-architect', 'low_level_systems', 'system_design'],
    ['frontend-engineer', 'mobile-engineering', 'ui_frontend', 'mobile_apps'],
    ['qa-testing', 'devops-platform', 'quality_testing', 'automation_reliability'],
    ['product-management', 'ui-ux-design', 'product_strategy', 'visual_interaction_design'],
    ['product-management', 'frontend-engineer', 'product_strategy', 'ui_frontend'],
  ];
  for (const [a, b, da, db] of pairs) {
    it(`${a} vs ${b}: the order follows the main interest areas both ways`, () => {
      const towardA = calc(extended, { targets: { [da]: 'top', [db]: 'bottom' } });
      expect(main(towardA, a)!).toBeGreaterThan(main(towardA, b)!);
      const towardB = calc(extended, { targets: { [da]: 'bottom', [db]: 'top' } });
      expect(main(towardB, b)!).toBeGreaterThan(main(towardB, a)!);
    });
  }

  it('Frontend vs Mobile: with equal interest, related thinking preferences still differ', () => {
    const interest = { ui_frontend: 'top', mobile_apps: 'top' } as const;
    const logical = calc(full, { targets: { ...interest, logical_thinking: 'top', technical_curiosity: 'bottom' } });
    expect(main(logical, 'frontend-engineer')).toBe(main(logical, 'mobile-engineering'));
    expect(career(logical, 'frontend-engineer').relatedThinking.index!).toBeGreaterThan(career(logical, 'mobile-engineering').relatedThinking.index!);
    const curious = calc(full, { targets: { ...interest, logical_thinking: 'bottom', technical_curiosity: 'top' } });
    expect(career(curious, 'mobile-engineering').relatedThinking.index!).toBeGreaterThan(career(curious, 'frontend-engineer').relatedThinking.index!);
  });

  it('QA vs DevOps: a steady or reactive work rhythm moves the work-style match in opposite directions', () => {
    const interest = { quality_testing: 'top', automation_reliability: 'top' } as const;
    const reactive = calc(full, { targets: interest, toward: { work_rhythm: 'high' } });
    expect(career(reactive, 'devops-platform').workStyle.index).toBe(60);
    expect(career(reactive, 'qa-testing').workStyle.index).toBe(40);
    const steady = calc(full, { targets: interest, toward: { work_rhythm: 'low' } });
    expect(career(steady, 'devops-platform').workStyle.index).toBe(40);
    expect(career(steady, 'qa-testing').workStyle.index).toBe(60);
  });

  it('AI vs ML: creative and analytical thinking pull the main thinking result apart', () => {
    const creative = calc(full, { targets: { creative_thinking: 'top', analytical_thinking: 'bottom' } });
    expect(career(creative, 'ai-engineer').mainThinking.index!).toBeGreaterThan(career(creative, 'ml-engineer').mainThinking.index!);
    const analytical = calc(full, { targets: { creative_thinking: 'bottom', analytical_thinking: 'top' } });
    expect(career(analytical, 'ml-engineer').mainThinking.index!).toBeGreaterThan(career(analytical, 'ai-engineer').mainThinking.index!);
  });

  it('Cloud vs DevOps: curiosity and attention to detail pull the main thinking result apart', () => {
    const curious = calc(full, { targets: { technical_curiosity: 'top', attention_to_detail: 'bottom' } });
    expect(career(curious, 'cloud-engineer').mainThinking.index!).toBeGreaterThan(career(curious, 'devops-platform').mainThinking.index!);
  });

  it('Systems Programmer vs Systems Architect: broad scope and coordinating favour the architect', () => {
    const broad = calc(full, { toward: { scope: 'high', role_focus: 'high' } });
    expect(career(broad, 'systems-architect').workStyle.index!).toBeGreaterThan(career(broad, 'systems-programmer').workStyle.index!);
    const deep = calc(full, { toward: { scope: 'low', role_focus: 'low' } });
    expect(career(deep, 'systems-programmer').workStyle.index!).toBeGreaterThan(career(deep, 'systems-architect').workStyle.index!);
  });

  it('Product Management vs coding directions: collaboration and coordinating favour PM without any programming question', () => {
    const r = calc(full, { targets: { collaboration_communication: 'top' }, toward: { role_focus: 'high' } });
    expect(career(r, 'product-management').mainThinking.index!).toBeGreaterThan(career(r, 'backend-engineer').mainThinking.index!);
    expect(career(r, 'product-management').workStyle.index!).toBeGreaterThan(career(r, 'frontend-engineer').workStyle.index!);
    expect(career(r, 'product-management').mainThinking.inputs.map((i) => i.targetId)).toEqual(['user_empathy', 'collaboration_communication']);
  });
});

describe('safety', () => {
  it('returns deeply frozen output', () => {
    const r = calc(short);
    expect(Object.isFrozen(r)).toBe(true);
    expect(Object.isFrozen(r.careers[0]!.mainInterest.inputs)).toBe(true);
    expect(Object.isFrozen(r.domains[0]!.contributions)).toBe(true);
    expect(() => {
      (r.careers as CareerCalculation[]).push(r.careers[0]!);
    }).toThrow(TypeError);
  });

  it('does not change the evidence it reads', () => {
    const evidence = evidenceFor(full, { targets: { ui_frontend: 'top' } });
    const before = JSON.stringify(evidence);
    calculateCareerResults(full.config, evidence, OPTIONS);
    expect(JSON.stringify(evidence)).toBe(before);
  });

  it('throws when the evidence comes from another configuration or a group or pair names an unknown career', () => {
    const evidence = evidenceFor(short);
    const other = { ...evidence, provenance: { ...evidence.provenance, configSchemaVersion: 'v2-config-other' } } as EvidenceProfile;
    expect(() => calculateCareerResults(short.config, other, OPTIONS)).toThrow(TypeError);
    const badGroup = [{ ...RELATED_CAREER_GROUPS[0]!, careerIds: ['frontend-engineer', 'astronaut'] }];
    expect(() => calculateCareerResults(short.config, evidence, { groups: badGroup, pairs: COMPARISON_PAIRS })).toThrow(/unknown career/);
    expect(() => calculateCareerResults(short.config, evidence, { groups: RELATED_CAREER_GROUPS, pairs: [['ai-engineer', 'astronaut']] })).toThrow(/unknown career/);
  });

  it('never describes a value as a probability or a percentage', () => {
    const text = JSON.stringify(calc(full, { targets: { ui_frontend: 'top' } }));
    expect(text).not.toMatch(/%|percent(?!ages of suitability)|probabilit(?!ies)/i);
    expect(CALCULATION_METHOD.at(-1)).toMatch(/not chances of success, not percentages of suitability and not measures of ability/);
  });
});
