/**
 * Task 7 — career exploration and related-career comparison.
 */
import { describe, expect, it } from 'vitest';
import { COMPARISON_PAIRS, RELATED_CAREER_GROUPS } from '../../src/v2/content/careerGuide.ts';
import type { EvidenceProfile } from '../../src/v2/contract/evidenceTypes.ts';
import type { Question } from '../../src/v2/contract/questionTypes.ts';
import type { AdministrationContext } from '../../src/v2/contract/sessionTypes.ts';
import { buildEvidenceProfile } from '../../src/v2/evidence/evidenceProfile.ts';
import { compareCareers, exploreCareers, facetRelation, interestConnection } from '../../src/v2/matching/careerExploration.ts';
import { startSession } from '../../src/v2/session/administration.ts';
import { completedSession, sampleContext, type Pick } from './fixtures/sampleAdministration.ts';

type Mutable = Record<string, any>;
const OPTIONS = { groups: RELATED_CAREER_GROUPS, pairs: COMPARISON_PAIRS };
const full = sampleContext('full');

/** Rating questions take the pick for their target (or `rest`); other questions take their first option. */
function evidenceFor(context: AdministrationContext, picks: Record<string, Pick>, rest: Pick = 'middle', other?: (q: Question) => Pick | 'skip'): EvidenceProfile {
  const session = completedSession(context, (q) => {
    if (other !== undefined && q.type !== 'rating') return other(q);
    return q.type === 'rating' ? (picks[q.measures.targetId] ?? rest) : 'top';
  });
  return buildEvidenceProfile(context, session);
}

const explore = (evidence: EvidenceProfile) => exploreCareers(full.config, evidence, OPTIONS);
const careerOf = (result: ReturnType<typeof explore>, id: string) => result.careers.find((c) => c.careerId === id)!;

describe('interestConnection and facetRelation rules', () => {
  const link = (lean: string) => ({ targetId: 't', name: 't', tier: 'P' as const, lean: lean as never, availability: 'answered' as const });

  it('decides the connection from primary interest domains only', () => {
    expect(interestConnection([])).toBe('insufficient_evidence');
    expect(interestConnection([link('no_evidence')])).toBe('insufficient_evidence');
    expect(interestConnection([link('toward')])).toBe('connected');
    expect(interestConnection([link('toward'), link('no_evidence')])).toBe('connected');
    expect(interestConnection([link('toward'), link('away')])).toBe('connected_with_mixed_signals');
    expect(interestConnection([link('away')])).toBe('not_connected');
    expect(interestConnection([link('neutral'), link('mixed')])).toBe('not_connected');
  });

  it('relates a facet lean to the career target by category', () => {
    expect(facetRelation('H', 'high_pole')).toBe('matches');
    expect(facetRelation('L', 'low_pole')).toBe('matches');
    expect(facetRelation('H', 'low_pole')).toBe('differs');
    expect(facetRelation('M', 'high_pole')).toBe('middle_target');
    expect(facetRelation('L', 'mixed')).toBe('no_clear_lean');
    expect(facetRelation('H', 'neutral')).toBe('no_clear_lean');
    expect(facetRelation('M', 'no_evidence')).toBe('no_evidence');
  });
});

describe('exploreCareers — all 16 directions', () => {
  const frontendOnly = explore(evidenceFor(full, { ui_frontend: 'top' }, 'bottom'));

  it('covers every configured career once, in configuration order, without numbers', () => {
    expect(frontendOnly.careers.map((c) => c.careerId)).toEqual(full.config.careers.map((c) => c.id));
    expect(frontendOnly.careers).toHaveLength(16);
    const grouped = Object.values(frontendOnly.byConnection).flat();
    expect([...grouped].sort()).toEqual(full.config.careers.map((c) => c.id).sort());
    expect(JSON.stringify(frontendOnly)).not.toMatch(/"score"|"weight"|"rank"|"percent"|"confidence"|"probability"/i);
  });

  it('connects careers whose primary interest area the student leans toward, and flags mixed signals', () => {
    expect(frontendOnly.byConnection.connected).toEqual(['frontend-engineer']);
    // Full Stack's primary areas are web pages AND behind-the-scenes logic; one toward, one away.
    expect(frontendOnly.byConnection.connected_with_mixed_signals).toEqual(['full-stack-engineer']);
    expect(frontendOnly.byConnection.not_connected).toHaveLength(14);
    expect(frontendOnly.byConnection.insufficient_evidence).toEqual([]);
  });

  it('explains each career with supporting, contrasting, unclear and missing evidence', () => {
    const fe = careerOf(frontendOnly, 'frontend-engineer');
    expect(fe.interests.map((l) => [l.targetId, l.tier, l.lean])).toEqual([
      ['ui_frontend', 'P', 'toward'], ['visual_interaction_design', 'S', 'away'], ['server_apis', 'S', 'away'],
    ]);
    expect(fe.supporting.map((n) => n.targetId)).toEqual(['ui_frontend']);
    expect(fe.contrasting.map((n) => n.targetId)).toContain('visual_interaction_design');
    expect(fe.missing).toEqual([]);
  });

  it('reports insufficient evidence for every career when nothing was answered', () => {
    const empty = exploreCareers(full.config, buildEvidenceProfile(full, startSession(full, 'sess_empty')), OPTIONS);
    expect(empty.byConnection.insufficient_evidence).toHaveLength(16);
    expect(careerOf(empty, 'ml-engineer').missing.length).toBeGreaterThan(0);
    expect(careerOf(empty, 'ml-engineer').supporting).toEqual([]);
    expect(empty.interestHighlights).toEqual([]);
  });

  it('treats middle-point answers as no clear lean, not as interest', () => {
    const neutral = explore(evidenceFor(full, {}, 'middle'));
    expect(neutral.byConnection.connected).toEqual([]);
    expect(neutral.byConnection.not_connected).toHaveLength(16);
    expect(careerOf(neutral, 'cybersecurity').unclear.length).toBeGreaterThan(0);
  });

  it('relates work preferences to each career\'s facet targets', () => {
    // High pole on every facet: matches H targets, differs from L targets, M targets are middle.
    const result = explore(evidenceFor(full, Object.fromEntries(['output_visibility', 'work_rhythm', 'problem_shape', 'scope', 'role_focus', 'feedback_horizon'].map((f) => [f, 'top'])), 'middle'));
    // High-pole statements answered "top" and low-pole statements "top" too give one each: mixed.
    expect(careerOf(result, 'product-management').work.every((w) => w.relation === 'no_clear_lean')).toBe(true);

    // Short form: one statement per facet. Agreeing with all of them leans high on
    // output_visibility, problem_shape and role_focus and low on the other three.
    const short = sampleContext('short');
    const leaning = exploreCareers(short.config, buildEvidenceProfile(short, completedSession(short)), OPTIONS);
    const pm = Object.fromEntries(careerOf(leaning, 'product-management').work.map((w) => [w.facetId, [w.target, w.relation]]));
    expect(pm).toEqual({
      output_visibility: ['H', 'matches'], work_rhythm: ['M', 'middle_target'], problem_shape: ['H', 'matches'],
      scope: ['H', 'differs'], role_focus: ['H', 'matches'], feedback_horizon: ['M', 'middle_target'],
    });
    expect(careerOf(leaning, 'product-management').supporting.filter((n) => n.channel === 'facet').map((n) => n.targetId)).toEqual(['output_visibility', 'problem_shape', 'role_focus']);
    expect(careerOf(leaning, 'product-management').contrasting.filter((n) => n.channel === 'facet').map((n) => n.targetId)).toEqual(['scope']);
  });

  it('lists the domains the student leans toward with the careers that name them', () => {
    expect(frontendOnly.interestHighlights).toEqual([
      { domainId: 'ui_frontend', name: 'Building web pages and apps', primaryFor: ['frontend-engineer', 'full-stack-engineer'], secondaryFor: ['qa-testing', 'ui-ux-design', 'mobile-engineering'] },
    ]);
  });
});

describe('exploreCareers — learning willingness and experience never influence careers', () => {
  it('gives identical exploration for opposite learning-willingness answers', () => {
    const picks = { ui_frontend: 'top' as Pick, security_defense: 'top' as Pick };
    const high = explore(evidenceFor(full, { ...picks, learning_willingness: 'top' }, 'bottom'));
    const low = explore(evidenceFor(full, { ...picks, learning_willingness: 'bottom' }, 'bottom'));
    expect(low).toEqual(high);
  });

  it('gives identical exploration for "not_tried_yet" and "do_regularly" experience', () => {
    const notYet = buildEvidenceProfile(full, completedSession(full, (q) => (q.type === 'rating' ? (q.measures.targetId === 'embedded_hardware' ? 'top' : 'bottom') : 'top')));
    const asRegular = JSON.parse(JSON.stringify(notYet)) as Mutable;
    for (const entry of asRegular.experience) Object.assign(entry, { level: 'do_regularly', optionLabel: 'Do it regularly' });
    expect(explore(asRegular as EvidenceProfile)).toEqual(explore(notYet));
    expect(explore(notYet).byConnection.connected).toEqual(['embedded-iot']);
  });

  it('gives identical exploration whatever the descriptive choices were', () => {
    const a = explore(evidenceFor(full, { ml_modeling: 'top' }, 'bottom', () => 'top'));
    const b = explore(evidenceFor(full, { ml_modeling: 'top' }, 'bottom', () => 'skip'));
    expect(b).toEqual(a);
  });
});

describe('related careers and pair comparisons', () => {
  const careers = new Map(full.config.careers.map((c) => [c.id, c]));
  const pair = (a: string, b: string, evidence: EvidenceProfile) => compareCareers(careers.get(a)!, careers.get(b)!, evidence);

  it('AI vs ML: interest in applying AI tools points to AI Engineer; interest in training models to ML Engineer', () => {
    const ai = pair('ai-engineer', 'ml-engineer', evidenceFor(full, { ai_applications: 'top' }, 'middle'));
    expect(ai.outcome).toBe('points_to_first');
    expect(ai.distinguishing.find((d) => d.targetId === 'ai_applications')).toMatchObject({ firstLevel: 'P', secondLevel: 'S', lean: 'toward', favours: 'ai-engineer' });
    expect(pair('ai-engineer', 'ml-engineer', evidenceFor(full, { ml_modeling: 'top' }, 'middle')).outcome).toBe('points_to_second');
  });

  it('does not treat leaning away from one career\'s area as interest in the other', () => {
    const away = pair('ai-engineer', 'ml-engineer', evidenceFor(full, { ai_applications: 'bottom' }, 'middle'));
    expect(away.outcome).toBe('not_separated');
  });

  it('Frontend vs Mobile: mixed when both areas appeal, not separated when neither shows a lean', () => {
    expect(pair('frontend-engineer', 'mobile-engineering', evidenceFor(full, { ui_frontend: 'top', mobile_apps: 'top' }, 'middle')).outcome).toBe('mixed');
    const neutral = pair('frontend-engineer', 'mobile-engineering', evidenceFor(full, {}, 'middle'));
    expect(neutral.outcome).toBe('not_separated');
    // Identical facet rows: no facet distinguishes them.
    expect(neutral.distinguishing.some((d) => d.channel === 'facet')).toBe(false);
  });

  it('uses facet poles: Systems Architect (scope H) vs Systems Programmer (scope L)', () => {
    const broad = evidenceFor(full, { scope: 'top' }, 'middle');
    // scope high-pole statement "top" and low-pole statement "top" cancel out; use only the high-pole one.
    const highOnly = buildEvidenceProfile(full, completedSession(full, (q) => {
      if (q.type !== 'rating') return 'top';
      if (q.id === 'wrk_scope_high') return 'top';
      if (q.id === 'wrk_scope_low') return 'bottom';
      return 'middle';
    }));
    expect(highOnly.careerFit.facets.find((f) => f.targetId === 'scope')!.lean).toBe('high_pole');
    const result = pair('systems-programmer', 'systems-architect', highOnly);
    expect(result.distinguishing.find((d) => d.targetId === 'scope')).toMatchObject({ firstLevel: 'L', secondLevel: 'H', favours: 'systems-architect' });
    expect(result.outcome).toBe('points_to_second');
    expect(broad.careerFit.facets.find((f) => f.targetId === 'scope')!.lean).toBe('mixed');
  });

  it('reports each related group, separated only when every pair points one way', () => {
    const result = explore(evidenceFor(full, {}, 'middle'));
    expect(result.groups.map((g) => g.groupId)).toEqual(RELATED_CAREER_GROUPS.map((g) => g.groupId));
    expect(result.groups.every((g) => !g.separatedByAnswers)).toBe(true);
    expect(result.groups.find((g) => g.groupId === 'web-stack')!.pairs).toHaveLength(3);
    const separated = explore(evidenceFor(full, { cloud_infrastructure: 'top', automation_reliability: 'bottom' }, 'middle'));
    expect(separated.groups.find((g) => g.groupId === 'cloud-devops')).toMatchObject({ separatedByAnswers: true });
    expect(result.pairs).toHaveLength(COMPARISON_PAIRS.length);
  });
});

describe('exploreCareers — trust, immutability, determinism', () => {
  const evidence = evidenceFor(full, { ui_frontend: 'top' }, 'bottom');

  it('throws for evidence from another configuration or unknown careers in groups and pairs', () => {
    expect(() => exploreCareers({ ...full.config, schemaVersion: 'other' }, evidence, OPTIONS)).toThrow(TypeError);
    expect(() => exploreCareers(full.config, evidence, { groups: [{ groupId: 'g', title: 'g', reason: 'r', careerIds: ['frontend-engineer', 'astronaut'] }], pairs: [] })).toThrow(/astronaut/);
    expect(() => exploreCareers(full.config, evidence, { groups: [], pairs: [['frontend-engineer', 'nope']] })).toThrow(TypeError);
  });

  it('is deeply frozen and identical for identical input', () => {
    const a = explore(evidence);
    expect(a).toEqual(explore(evidence));
    expect(() => { (a.careers as unknown as Mutable[]).pop(); }).toThrow(TypeError);
    expect(() => { (a.byConnection.connected as unknown as string[]).push('x'); }).toThrow(TypeError);
  });
});
