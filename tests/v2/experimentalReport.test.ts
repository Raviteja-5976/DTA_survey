/**
 * Report rules 0.2: all 15 areas and all 16 directions in both modes, and the
 * opt-in experimental calculation mode (report sections A–I of the mission brief).
 */
import { describe, expect, it } from 'vitest';
import { calculateCareerResults, CALCULATION_METHOD } from '../../src/v2/calculation/careerCalculations.ts';
import { CAREER_GUIDE, COMPARISON_PAIRS, RELATED_CAREER_GROUPS } from '../../src/v2/content/careerGuide.ts';
import type { CareerCalculationResult } from '../../src/v2/contract/calculationTypes.ts';
import type { Question } from '../../src/v2/contract/questionTypes.ts';
import { REPORT_RULES_VERSION } from '../../src/v2/contract/reportTypes.ts';
import type { AdministrationContext } from '../../src/v2/contract/sessionTypes.ts';
import { buildEvidenceProfile } from '../../src/v2/evidence/evidenceProfile.ts';
import { exploreCareers } from '../../src/v2/matching/careerExploration.ts';
import { buildAssessmentReport } from '../../src/v2/reporting/report.ts';
import { renderReportText } from '../../src/v2/reporting/renderText.ts';
import { completedSession, sampleContext, type Pick } from './fixtures/sampleAdministration.ts';

const OPTIONS = { groups: RELATED_CAREER_GROUPS, pairs: COMPARISON_PAIRS };
const GUIDE = { careers: CAREER_GUIDE };
const full = sampleContext('full');
const extended = sampleContext('extended');
const short = sampleContext('short');

function build(context: AdministrationContext, picks: Record<string, Pick | 'skip'>, rest: Pick | 'skip', experimental: boolean, other: Pick | 'skip' = 'top') {
  const session = completedSession(context, (q: Question) => (q.type === 'rating' ? (picks[q.measures.targetId] ?? rest) : other));
  const evidence = buildEvidenceProfile(context, session);
  const exploration = exploreCareers(context.config, evidence, OPTIONS);
  const calculations = experimental ? calculateCareerResults(context.config, evidence, OPTIONS) : undefined;
  const report = buildAssessmentReport(evidence, exploration, GUIDE, calculations);
  return { evidence, exploration, calculations, report, text: renderReportText(report) };
}

const frontendLike = { ui_frontend: 'top', visual_interaction_design: 4, user_empathy: 'top', output_visibility: 4 } as const;
const exp = build(full, frontendLike, 2, true);
const plain = build(full, frontendLike, 2, false);

const flat = (text: string): string => text.replace(/\s+/g, ' ');

const section = (text: string, heading: string): string => {
  const start = text.indexOf(`\n${heading}\n`);
  if (start < 0) throw new Error(`missing section ${heading}`);
  const rest = text.slice(start + heading.length + 2);
  const next = rest.search(/\n[A-Z][A-Z0-9 ()/,-]+\n-{3,}\n/);
  return next < 0 ? rest : rest.slice(0, next);
};

describe('experimental calculation mode', () => {
  it('is labelled as experimental and records the calculation rules version', () => {
    expect(exp.report.rulesVersion).toBe(REPORT_RULES_VERSION);
    expect(exp.report.mode).toBe('experimental_calculation');
    expect(exp.report.notice.at(-1)).toMatch(/^EXPERIMENTAL CALCULATION MODE: .*not chances of success, percentages of suitability or measures of ability/);
    expect(exp.report.provenance.calculationRulesVersion).toBe('v2-calculation-experimental-0.1');
    expect(exp.text).toContain('v2-calculation-experimental-0.1');
  });

  it('B: shows every one of the 15 interest areas with its value, formula and coverage', () => {
    expect(exp.report.areas.interests).toHaveLength(15);
    for (const area of exp.report.areas.interests) {
      expect(area.value, area.id).toMatch(/^\d+(\.\d)?$/);
      expect(area.calculation, area.id).toMatch(/= \d+(\.\d)?$/);
      expect(area.coverage, area.id).toMatch(/^2 of 2 statements answered\.$/);
    }
    const ui = exp.report.areas.interests.find((a) => a.id === 'ui_frontend')!;
    expect(ui).toMatchObject({ value: '100', calculation: '(100 + 100) / 2 = 100' });
    const enjoy = section(exp.text, 'WHAT YOU MIGHT ENJOY');
    for (const d of full.config.domains) expect(enjoy).toContain(`${d.name}: `);
    expect(enjoy).toContain('Calculated values (experimental), in a fixed order:');
  });

  it('E and F: shows all 8 thinking preferences and all 6 work preferences with values', () => {
    expect(exp.report.areas.thinking).toHaveLength(8);
    expect(exp.report.areas.work).toHaveLength(6);
    // Agreeing (4 of 5) with both opposite statements is turned into 75 and 25, which average to the middle.
    const visibility = exp.report.areas.work.find((a) => a.id === 'output_visibility')!;
    expect(visibility).toMatchObject({ value: '50', calculation: '(75 + (100 - 75)) / 2 = 50' });
    expect(section(exp.text, 'HOW YOU LIKE TO THINK')).toContain('Calculated values (experimental)');
    expect(flat(section(exp.text, 'HOW YOU LIKE TO WORK'))).toContain('Visibility of your work: 50 out of 100. (75 + (100 - 75)) / 2 = 50. 2 of 2 statements answered.');
  });

  it('C: lists all 16 directions, each with a position and five explained values', () => {
    expect(exp.report.allCareers.map((c) => c.careerId)).toEqual(full.config.careers.map((c) => c.id));
    const all = section(exp.text, 'ALL 16 CAREER DIRECTIONS');
    for (const c of full.config.careers) expect(all).toContain(`* ${c.name} - `);
    for (const c of exp.report.allCareers) {
      expect(c.calculation!.position, c.careerId).toMatch(/^(Leading exploratory direction|Closely related to a leading direction|Other possible direction|Insufficient evidence)/);
      expect(c.calculation!.lines, c.careerId).toHaveLength(5);
      for (const line of c.calculation!.lines) expect(line, c.careerId).toMatch(/out of 100\. .*= \d+(\.\d)?\.|: no result\. /);
    }
    const fe = exp.report.allCareers.find((c) => c.careerId === 'frontend-engineer')!;
    expect(fe.calculation!.position).toBe('Leading exploratory direction (main interest above 50). Order by main interest: 1 of 16.');
    expect(fe.calculation!.lines[0]).toBe('Main interest: 100 out of 100. Building web pages and apps 100 = 100.');
    const fs = exp.report.allCareers.find((c) => c.careerId === 'full-stack-engineer')!;
    expect(fs.calculation!.lines[0]).toBe('Main interest: 25 out of 100. Lowest of Building web pages and apps 100 and Behind-the-scenes app logic 25 = 25.');
  });

  it('D: separates leading, related, other and insufficient directions and shows ties', () => {
    const c = exp.report.comparison!;
    expect(c.leading).toEqual(['100 out of 100: Frontend Engineer', '75 out of 100: UI/UX Design']);
    expect(c.relatedAlternatives).toEqual([
      'Backend Engineer (main interest 25)',
      'Full Stack Engineer (main interest 25)',
      'Product Management (main interest 25)',
      'Mobile Engineering (main interest 25)',
    ]);
    expect(c.otherDirections).toHaveLength(1);
    expect(c.otherDirections[0]).toMatch(/^25 out of 100: AI Engineer, .*\(tied\)$/);
    expect(c.insufficientEvidence).toEqual([]);
    const text = section(exp.text, 'CAREER COMPARISON (EXPERIMENTAL CALCULATION)');
    expect(text).toContain('Leading exploratory directions:');
    expect(text).toContain('Not enough answers to calculate:');
    expect(text).toContain('Frontend Engineer vs Mobile Engineering: main interest 100 vs 25;');
  });

  it('says that no direction is leading when none is above 50, without forcing a winner', () => {
    const middle = build(full, {}, 'middle', true);
    expect(middle.report.comparison!.leading).toEqual([]);
    expect(middle.report.comparison!.note).toMatch(/none is called leading/);
    expect(middle.report.comparison!.otherDirections).toEqual([`50 out of 100: ${full.config.careers.map((c) => c.name).join(', ')} (tied)`]);
    expect(middle.text).toContain('none is called leading');
  });

  it('lists directions without a main-interest result as insufficient evidence', () => {
    const skipped = build(full, { ...frontendLike, server_apis: 'skip' }, 2, true);
    expect(skipped.report.comparison!.insufficientEvidence).toEqual(['Backend Engineer']);
    const be = skipped.report.allCareers.find((c) => c.careerId === 'backend-engineer')!;
    expect(be.calculation!.position).toBe('Insufficient evidence (no main-interest result).');
    expect(be.calculation!.lines[0]).toMatch(/^Main interest: no result\. No answers for /);
    const fs = skipped.report.allCareers.find((c) => c.careerId === 'full-stack-engineer')!;
    expect(fs.calculation!.lines[0]).toContain('Left out because unanswered (not counted as 0)');
  });

  it('G and H: keeps learning and experience separate, with "not tried yet" described as normal', () => {
    const notTried = build(full, frontendLike, 2, true, 'top');
    expect(notTried.report.experience.every((e) => e.detail.startsWith('Not tried yet. That is completely normal'))).toBe(true);
    expect(section(notTried.text, 'LEARNING (SHOWN SEPARATELY)')).toContain('never changes which careers are suggested');
    const lowLearning = build(full, { ...frontendLike, learning_willingness: 'bottom' }, 2, true);
    const highLearning = build(full, { ...frontendLike, learning_willingness: 'top' }, 2, true);
    expect(highLearning.report.allCareers).toEqual(lowLearning.report.allCareers);
    expect(highLearning.report.comparison).toEqual(lowLearning.report.comparison);
  });

  it('I: states the calculation limitations and explains the method, without contradicting itself', () => {
    expect(exp.report.method).toEqual([...CALCULATION_METHOD]);
    const keep = flat(section(exp.text, 'PLEASE KEEP IN MIND'));
    expect(keep).toContain('not percentages, probabilities or scores of ability');
    expect(keep).toContain('No tested scoring method exists yet.');
    expect(keep).not.toContain('No scores, percentages or rankings are shown');
    expect(keep).toContain('have not been reviewed by experts, tried with students in a pilot, or checked for reliability and validity');
    const how = section(exp.text, 'HOW THE NUMBERS WERE CALCULATED');
    expect(how).toContain('  1. Each rating answer is rescaled to 0-100');
    expect(how).toContain('  10. These numbers summarise your answers.');
    expect(how).not.toMatch(/- \d+\./);
  });

  it('never shows a percentage sign or calls a value a probability or a best match', () => {
    for (const r of [exp, build(extended, frontendLike, 2, true), build(short, {}, 'top', true)]) {
      expect(r.text).not.toMatch(/%/);
      expect(r.text).not.toMatch(/\b(best match|top match|#1|chance of success)\b/i);
      expect(r.text).not.toMatch(/probability of/i);
    }
  });

  it('keeps the section order and the line width, in plain ASCII', () => {
    const headings = [
      'DIRECTIONS TO EXPLORE',
      'CAREER COMPARISON (EXPERIMENTAL CALCULATION)',
      'DIRECTIONS THAT ARE EASY TO CONFUSE',
      'ALL 16 CAREER DIRECTIONS',
      'WHAT YOU MIGHT ENJOY',
      'HOW YOU LIKE TO THINK',
      'HOW YOU LIKE TO WORK',
      'LEARNING (SHOWN SEPARATELY)',
      'WHAT YOU HAVE TRIED (SHOWN SEPARATELY)',
      'PLEASE KEEP IN MIND',
      'HOW THE NUMBERS WERE CALCULATED',
      'NEXT STEPS',
    ];
    const positions = headings.map((h) => exp.text.indexOf(`\n${h}\n`));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    for (const width of [60, 80]) {
      for (const line of renderReportText(exp.report, width).split('\n')) {
        expect(line.length).toBeLessThanOrEqual(width);
        expect(line).toMatch(/^[\x20-\x7e]*$/);
      }
    }
  });

  it('refuses calculations built from another session, evidence rules or configuration', () => {
    const calc = exp.calculations!;
    for (const change of [{ sessionId: 'sess_other' }, { evidenceRulesVersion: 'other' }, { configSchemaVersion: 'other' }]) {
      const other = { ...calc, ...change } as CareerCalculationResult;
      expect(() => buildAssessmentReport(exp.evidence, exp.exploration, GUIDE, other)).toThrow(TypeError);
    }
  });

  it('returns frozen, deterministic output', () => {
    expect(Object.isFrozen(exp.report)).toBe(true);
    expect(Object.isFrozen(exp.report.allCareers[0]!.calculation!.lines)).toBe(true);
    expect(build(full, frontendLike, 2, true).text).toBe(exp.text);
  });
});

describe('descriptive mode (default)', () => {
  it('lists all 15 areas, 8 thinking preferences, 6 work preferences and 16 directions without numbers', () => {
    expect(plain.report.mode).toBe('descriptive');
    expect(plain.report.areas.interests).toHaveLength(15);
    expect(plain.report.areas.thinking).toHaveLength(8);
    expect(plain.report.areas.work).toHaveLength(6);
    expect(plain.report.allCareers).toHaveLength(16);
    for (const area of [...plain.report.areas.interests, ...plain.report.areas.thinking, ...plain.report.areas.work]) {
      expect(area.value).toBeUndefined();
      expect(area.calculation).toBeUndefined();
    }
    expect(plain.report.allCareers.every((c) => c.calculation === undefined)).toBe(true);
    expect(plain.report.comparison).toBeUndefined();
    expect(plain.report.method).toBeUndefined();
    expect(plain.report.provenance.calculationRulesVersion).toBeUndefined();
  });

  it('renders no values, no calculation sections and the no-scores limitation', () => {
    expect(plain.text).not.toMatch(/out of 100|EXPERIMENTAL CALCULATION|HOW THE NUMBERS WERE CALCULATED|Calculated values/);
    expect(plain.text.slice(0, plain.text.indexOf('Reference:'))).not.toMatch(/\d\.\d/);
    expect(plain.text).toContain('No scores, percentages or rankings are shown');
    expect(plain.report.limitations).toContain(
      'The questions and the links between answers and directions are provisional. They have not been reviewed by experts, tried with students in a pilot, or checked for reliability and validity, so nothing here guarantees that a direction suits you.'
    );
    const all = section(plain.text, 'ALL 16 CAREER DIRECTIONS');
    for (const c of full.config.careers) expect(all).toContain(`* ${c.name} - `);
  });

  it('describes the same answers in the same categories as the experimental mode', () => {
    expect(exp.report.careers).toEqual(plain.report.careers);
    expect(exp.report.interests).toEqual(plain.report.interests);
    expect(exp.report.allCareers.map(({ calculation: _c, ...rest }) => rest)).toEqual(plain.report.allCareers);
  });
});
