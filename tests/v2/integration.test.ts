/**
 * End-to-end: content → form → session → evidence → exploration → report.
 * Checks the cross-cutting rules on the whole pipeline rather than one module.
 */
import { describe, expect, it } from 'vitest';
import { assertValidV2Config, validateV2Config } from '../../src/v2/config/validator.ts';
import { validateQuestionBank } from '../../src/v2/config/questionBankValidator.ts';
import { verifyAssessmentForm } from '../../src/v2/config/formValidator.ts';
import { createCareerConfig } from '../../src/v2/content/careerConfig.ts';
import { CAREER_GUIDE, COMPARISON_PAIRS, RELATED_CAREER_GROUPS } from '../../src/v2/content/careerGuide.ts';
import { createSampleQuestionBank } from '../../src/v2/content/sampleQuestionBank.ts';
import { SAMPLE_FORM_KINDS } from '../../src/v2/content/sampleForms.ts';
import type { Question } from '../../src/v2/contract/questionTypes.ts';
import type { AdministrationContext } from '../../src/v2/contract/sessionTypes.ts';
import { calculateCareerResults } from '../../src/v2/calculation/careerCalculations.ts';
import { buildEvidenceProfile } from '../../src/v2/evidence/evidenceProfile.ts';
import { exploreCareers } from '../../src/v2/matching/careerExploration.ts';
import { buildAssessmentReport } from '../../src/v2/reporting/report.ts';
import { renderReportText } from '../../src/v2/reporting/renderText.ts';
import { completedSession, sampleContext, sampleForm, type Pick } from './fixtures/sampleAdministration.ts';

const OPTIONS = { groups: RELATED_CAREER_GROUPS, pairs: COMPARISON_PAIRS };

function pipeline(context: AdministrationContext, chooser: (q: Question) => Pick | 'skip') {
  const evidence = buildEvidenceProfile(context, completedSession(context, chooser));
  const exploration = exploreCareers(context.config, evidence, OPTIONS);
  const report = buildAssessmentReport(evidence, exploration, { careers: CAREER_GUIDE });
  return { evidence, exploration, report, text: renderReportText(report) };
}

const ratingPick = (picks: Record<string, Pick>, rest: Pick) => (q: Question): Pick | 'skip' =>
  q.type === 'rating' ? (picks[q.measures.targetId] ?? rest) : 'top';

describe('sample content passes every earlier validator', () => {
  it('config, bank and both forms are valid', () => {
    expect(validateV2Config(createCareerConfig()).ok).toBe(true);
    const config = assertValidV2Config(createCareerConfig());
    expect(validateQuestionBank(createSampleQuestionBank(), config).ok).toBe(true);
    for (const kind of SAMPLE_FORM_KINDS) expect(verifyAssessmentForm(sampleForm(kind), config, createSampleQuestionBank()).ok).toBe(true);
  });

  it('marks every sample question as a draft needing human review', () => {
    for (const q of sampleContext('full').bank.questions) {
      expect(q.metadata.status).toBe('draft');
      expect(q.rubric.purpose + JSON.stringify(q.rubric)).toMatch(/PROVISIONAL/);
    }
  });
});

describe('pipeline rules (U-07 and related)', () => {
  const full = sampleContext('full');
  const picks = { data_pipelines: 'top', analytical_thinking: 'top', systematic_thinking: 'top', attention_to_detail: 'top' } as const;

  it('career categories depend only on rating answers', () => {
    const base = pipeline(full, ratingPick(picks, 'bottom'));
    expect(base.exploration.byConnection.connected).toContain('data-engineer');
    const otherChoices = pipeline(full, (q) => (q.type === 'rating' ? (picks[q.measures.targetId as keyof typeof picks] ?? 'bottom') : 'skip'));
    expect(otherChoices.exploration.byConnection).toEqual(base.exploration.byConnection);
    expect(otherChoices.report.careers).toEqual(base.report.careers);
  });

  it('learning and experience never change career categories', () => {
    const low = pipeline(full, (q) => (q.type === 'rating' && q.measures.targetId === 'learning_willingness' ? 'bottom' : ratingPick(picks, 'bottom')(q)));
    const high = pipeline(full, (q) => {
      if (q.type === 'experience') return 'skip';
      return q.type === 'rating' && q.measures.targetId === 'learning_willingness' ? 'top' : ratingPick(picks, 'bottom')(q);
    });
    expect(high.exploration.byConnection).toEqual(low.exploration.byConnection);
  });

  it('a skipped interest is no information, never "away"', () => {
    const skipped = pipeline(full, (q) => (q.type === 'rating' && q.measures.targetId === 'data_pipelines' ? 'skip' : ratingPick({}, 'middle')(q)));
    const domain = skipped.evidence.careerFit.domains.find((d) => d.targetId === 'data_pipelines')!;
    expect(domain.lean).toBe('no_evidence');
    expect(domain.availability).toBe('skipped');
    expect(skipped.report.interests.leaningAway.map((l) => l.id)).not.toContain('data_pipelines');
  });

  it('lists all 16 directions in configuration order with no numbers attached', () => {
    const { exploration, text } = pipeline(full, ratingPick(picks, 'bottom'));
    expect(exploration.careers.map((c) => c.careerId)).toEqual(full.config.careers.map((c) => c.id));
    expect(text).not.toMatch(/%/);
    expect(text.slice(0, text.indexOf('Reference:'))).not.toMatch(/\d\.\d/);
  });

  it('keeps the documented career distinctions in the guide', () => {
    const guide = (id: string) => CAREER_GUIDE.find((g) => g.careerId === id)!;
    expect(guide('product-management').description + guide('product-management').distinction + guide('product-management').notes.join(' ')).toMatch(/does not necessarily require programming/);
    expect(JSON.stringify(guide('systems-architect'))).toMatch(/later-career direction/);
    expect(JSON.stringify(guide('full-stack-engineer'))).toMatch(/not an average/i);
    for (const [a, b] of [['ai-engineer', 'ml-engineer'], ['cloud-engineer', 'devops-platform'], ['systems-programmer', 'systems-architect']] as const) {
      expect(guide(a).distinction).not.toBe(guide(b).distinction);
    }
  });

  it('is deterministic from end to end', () => {
    expect(pipeline(full, ratingPick(picks, 'bottom')).text).toBe(pipeline(full, ratingPick(picks, 'bottom')).text);
  });
});

describe('journeys with the experimental calculations', () => {
  const picks = { ml_modeling: 'top', ai_applications: 4, analytical_thinking: 'top', problem_shape: 'top' } as const;
  for (const kind of SAMPLE_FORM_KINDS) {
    it(`${kind} form: content to report, with every area and direction calculated`, () => {
      const context = sampleContext(kind);
      const evidence = buildEvidenceProfile(context, completedSession(context, ratingPick(picks, 'bottom')));
      const exploration = exploreCareers(context.config, evidence, OPTIONS);
      const calculations = calculateCareerResults(context.config, evidence, OPTIONS);
      const report = buildAssessmentReport(evidence, exploration, { careers: CAREER_GUIDE }, calculations);
      const text = renderReportText(report);
      expect(calculations.domains.every((d) => d.index !== null)).toBe(true);
      expect(calculations.careers).toHaveLength(16);
      expect(calculations.careers.every((c) => c.status === 'calculated')).toBe(true);
      expect(calculations.comparison.leading.map((g) => g.careerIds)).toEqual([['ml-engineer'], ['ai-engineer']]);
      expect(report.mode).toBe('experimental_calculation');
      expect(text).toContain('ALL 16 CAREER DIRECTIONS');
      expect(text).toContain('HOW THE NUMBERS WERE CALCULATED');
      expect(text).not.toMatch(/%/);
      // The descriptive categories are the same whether or not the calculations are shown.
      expect(report.careers).toEqual(buildAssessmentReport(evidence, exploration, { careers: CAREER_GUIDE }).careers);
    });
  }

  it('a domain value moves in steps of 25 (short), 12.5 (full) or about 8.3 (extended)', () => {
    const varied = (q: Question): Pick | 'skip' => (q.type === 'rating' ? (q.id.length % 5) + 1 : 'top');
    const steps = { short: 4, full: 8, extended: 12 } as const;
    for (const kind of SAMPLE_FORM_KINDS) {
      const context = sampleContext(kind);
      const calculations = calculateCareerResults(context.config, buildEvidenceProfile(context, completedSession(context, varied)), OPTIONS);
      for (const d of calculations.domains) expect(steps[kind] % d.exact!.denominator, `${kind} ${d.targetId}`).toBe(0);
    }
  });
});
