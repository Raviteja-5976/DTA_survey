/**
 * The expanded PROVISIONAL sample bank and the bank coverage analysis
 * (src/v2/analysis/bankCoverage.ts). Counts are engineering coverage checks,
 * not measurement-quality thresholds.
 */
import { describe, expect, it } from 'vitest';
import {
  analyseFormCoverage,
  analyseQuestionBank,
  compareMappings,
  findContentFlags,
  findDuplicateCandidates,
  renderBankCoverageReport,
} from '../../src/v2/analysis/bankCoverage.ts';
import { sampleCoverageText } from '../../src/v2/cli/coverage.ts';
import { createAssessmentForm } from '../../src/v2/config/formValidator.ts';
import { validateQuestionBank } from '../../src/v2/config/questionBankValidator.ts';
import { assertValidV2Config } from '../../src/v2/config/validator.ts';
import { createCareerConfig } from '../../src/v2/content/careerConfig.ts';
import { createSampleFormRequest, SAMPLE_FORM_KINDS } from '../../src/v2/content/sampleForms.ts';
import { createSampleQuestionBank } from '../../src/v2/content/sampleQuestionBank.ts';
import type { Question, QuestionBank } from '../../src/v2/contract/questionTypes.ts';

const config = assertValidV2Config(createCareerConfig());
const report = analyseQuestionBank(config, createSampleQuestionBank());

function validBank(raw: unknown = createSampleQuestionBank()): QuestionBank {
  const result = validateQuestionBank(raw, config);
  if (!result.ok) throw new Error(JSON.stringify(result.issues.slice(0, 5)));
  return result.bank;
}
const bank = validBank();
const question = (id: string): Question => bank.questions.find((q) => q.id === id)!;
const rawQuestions = (): Record<string, unknown>[] => (createSampleQuestionBank() as { questions: Record<string, unknown>[] }).questions;

/** The 72 questions of the earlier sample bank, kept unchanged by the expansion. */
const ORIGINAL_NON_RATING_IDS = [
  'pick_activities', 'cmp_ai_vs_ml', 'cmp_cloud_vs_devops', 'cmp_web_vs_mobile', 'scn_timetable_problem', 'scn_project_role',
  'lrn_rating_1', 'lrn_rating_2', 'scn_learning_stuck', 'exp_ui_frontend', 'exp_visual_interaction_design',
  'exp_data_pipelines', 'exp_embedded_hardware', 'exp_product_strategy',
];
const ORIGINAL_IDS = [
  ...config.domains.flatMap((d) => [`int_${d.id}_1`, `int_${d.id}_2`]),
  ...config.constructs.filter((c) => c.id !== 'learning_willingness').flatMap((c) => [`thk_${c.id}_1`, `thk_${c.id}_2`]),
  ...config.facets.flatMap((f) => [`wrk_${f.id}_high`, `wrk_${f.id}_low`]),
  ...ORIGINAL_NON_RATING_IDS,
];

describe('expanded sample bank', () => {
  it('has between 180 and 320 questions with unique IDs and passes the Task 2 validator', () => {
    expect(bank.questions.length).toBe(220);
    expect(bank.questions.length).toBeGreaterThanOrEqual(180);
    expect(bank.questions.length).toBeLessThanOrEqual(320);
    expect(new Set(bank.questions.map((q) => q.id)).size).toBe(bank.questions.length);
    expect(report.valid).toBe(true);
  });

  it('keeps every earlier question ID and the bank schema label', () => {
    expect(ORIGINAL_IDS).toHaveLength(72);
    for (const id of ORIGINAL_IDS) expect(question(id), id).toBeDefined();
    expect(bank.schemaVersion).toBe('v2-sample-bank-0.1');
  });

  it('marks every question as a draft that needs human review', () => {
    expect(report.byStatus).toEqual({ draft: 220, reviewed: 0, active: 0, retired: 0 });
    for (const q of bank.questions) expect(q.rubric?.purpose, q.id).toMatch(/^PROVISIONAL sample item: requires human content, language and fairness review/);
  });

  it('counts questions by type and by channel', () => {
    expect(report.byType).toEqual({ rating: 171, single_select: 14, multi_select: 4, scenario: 16, experience: 15 });
    expect(report.byChannel).toEqual({ domain: 109, construct: 46, facet: 42, learning: 8, experience: 15 });
  });

  it('covers all 15 domains with at least six interest statements and one experience question each', () => {
    expect(report.domains).toHaveLength(15);
    for (const d of report.domains) {
      expect(d.ratings, d.id).toBeGreaterThanOrEqual(6);
      expect(d.experienceQuestions, d.id).toBeGreaterThanOrEqual(1);
      expect(d.descriptiveQuestions, d.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('covers all 8 thinking preferences, both poles of all 6 work facets and learning separately', () => {
    expect(report.constructs).toHaveLength(8);
    for (const c of report.constructs) expect(c.ratings, c.id).toBeGreaterThanOrEqual(5);
    expect(report.facets).toHaveLength(6);
    for (const f of report.facets) {
      expect(f.highPoleRatings, f.id).toBeGreaterThanOrEqual(3);
      expect(f.lowPoleRatings, f.id).toBeGreaterThanOrEqual(3);
    }
    expect(report.learning.map((l) => [l.id, l.ratings, l.descriptiveQuestions])).toEqual([['learning_willingness', 5, 3]]);
  });

  it('maps all 16 careers with rating questions for every part of every mapping', () => {
    expect(report.careers).toHaveLength(16);
    for (const c of report.careers) {
      expect(c.gaps, c.careerId).toEqual([]);
      expect(c.ratings.primaryDomains, c.careerId).toBeGreaterThanOrEqual(6);
    }
    expect(report.mappingIssues).toEqual([]);
  });

  it('gives every pair of careers a different mapping, beyond interest alone', () => {
    expect(report.careerPairs.total).toBe(120);
    expect(report.careerPairs.identical).toEqual([]);
    expect(report.careerPairs.samePrimaryDomains).toEqual([]);
    expect(report.careerPairs.interestOnly).toEqual([]);
  });

  it('keeps the required career distinctions in the mapping', () => {
    const career = (id: string) => config.careers.find((c) => c.id === id)!;
    const pairs: [string, string][] = [
      ['ai-engineer', 'ml-engineer'],
      ['cloud-engineer', 'devops-platform'],
      ['systems-programmer', 'systems-architect'],
      ['frontend-engineer', 'mobile-engineering'],
      ['full-stack-engineer', 'frontend-engineer'],
      ['full-stack-engineer', 'backend-engineer'],
      ['product-management', 'ui-ux-design'],
      ['product-management', 'frontend-engineer'],
      ['qa-testing', 'devops-platform'],
    ];
    for (const [a, b] of pairs) {
      const parts = compareMappings(career(a), career(b)).differsIn;
      expect(parts, `${a} vs ${b}`).toContain('primary_domains');
      expect(parts.length, `${a} vs ${b}`).toBeGreaterThanOrEqual(2);
    }
    // Full Stack needs both main areas, not one of them.
    expect(report.careers.find((c) => c.careerId === 'full-stack-engineer')!.primaryDomains).toEqual(['ui_frontend', 'server_apis']);
  });

  it('has no duplicate candidates and no automatic wording flags', () => {
    expect(report.duplicates).toEqual([]);
    expect(report.contentFlags).toEqual([]);
  });

  it('gives every scenario and choice question a "none of these" option or at least two measuring options', () => {
    for (const q of bank.questions) {
      if (q.type === 'rating' || q.type === 'experience') continue;
      expect(q.options.filter((o) => o.isNoneOption !== true).length, q.id).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('sample forms', () => {
  const forms = Object.fromEntries(
    SAMPLE_FORM_KINDS.map((kind) => {
      const result = createAssessmentForm(createSampleFormRequest(kind), config, bank);
      if (!result.ok) throw new Error(`${kind}: ${JSON.stringify(result.issues)}`);
      return [kind, analyseFormCoverage(result.form, bank, config)];
    })
  );

  it('keeps the short (34) and full (72) lengths and adds an 86-question extended form', () => {
    expect(SAMPLE_FORM_KINDS).toEqual(['short', 'full', 'extended']);
    expect(forms.short!.total).toBe(34);
    expect(forms.full!.total).toBe(72);
    expect(forms.extended!.total).toBe(86);
  });

  it('keeps the full form as exactly the earlier 72 questions', () => {
    expect([...(createSampleFormRequest('full') as { questionIds: string[] }).questionIds].sort()).toEqual([...ORIGINAL_IDS].sort());
  });

  it('gives the extended form three interest statements per domain and two per thinking preference', () => {
    expect(forms.extended!.domains.map((d) => d.ratings)).toEqual(Array(15).fill(3));
    expect(forms.extended!.constructs.map((c) => c.ratings)).toEqual(Array(8).fill(2));
    expect(forms.extended!.facets.every((f) => f.highPoleRatings === 1 && f.lowPoleRatings === 1)).toBe(true);
    expect(forms.full!.domains.map((d) => d.ratings)).toEqual(Array(15).fill(2));
    expect(forms.short!.domains.map((d) => d.ratings)).toEqual(Array(15).fill(1));
  });

  it('includes the four pair comparisons in the extended form', () => {
    const ids = (createSampleFormRequest('extended') as { questionIds: string[] }).questionIds;
    for (const id of ['cmp_ai_vs_ml', 'cmp_cloud_vs_devops', 'cmp_web_vs_mobile', 'cmp_sysprog_vs_sysarch']) expect(ids).toContain(id);
  });
});

describe('bank coverage analysis', () => {
  it('catches an exact copy and a close paraphrase of the same type', () => {
    const original = question('int_ui_frontend_1');
    if (original.type !== 'rating') throw new Error('expected rating');
    const copy: Question = { ...original, id: 'copy_exact' };
    const paraphrase: Question = { ...original, id: 'copy_near', text: 'How much would you enjoy building the menus, buttons and pages people click on a site?' };
    const found = findDuplicateCandidates([original, copy, paraphrase]);
    expect(found).toContainEqual({ firstQuestionId: 'int_ui_frontend_1', secondQuestionId: 'copy_exact', kind: 'exact', similarity: 1 });
    expect(found.some((d) => d.secondQuestionId === 'copy_near' && d.kind === 'near' && d.similarity >= 0.5)).toBe(true);
  });

  it('does not compare questions of different types', () => {
    const rating = question('int_ui_frontend_1');
    const experience = question('exp_ui_frontend');
    expect(findDuplicateCandidates([rating, { ...experience, text: rating.text } as Question])).toEqual([]);
  });

  it('flags technical terms, academic records, negated statements, double negatives and long wording', () => {
    const base = question('int_ui_frontend_1');
    const make = (id: string, text: string): Question => ({ ...base, id, text }) as Question;
    const flags = findContentFlags([
      make('j', 'How much would you enjoy writing an API for a database?'),
      make('a', 'How much would you enjoy getting good marks in an exam?'),
      make('n', 'I do not enjoy drawing screens.'),
      make('d', 'How much would you enjoy never having no plan?'),
      make('l', Array(31).fill('word').join(' ')),
    ]);
    expect(flags.map((f) => [f.questionId, f.flag])).toEqual([
      ['j', 'jargon'],
      ['a', 'academic_record'],
      ['n', 'negated_statement'],
      ['d', 'double_negative'],
      ['l', 'too_long'],
    ]);
    expect(flags[0]!.detail).toContain('api');
    expect(flags[0]!.detail).toContain('database');
  });

  it('reports an invalid bank as invalid, naming the questions, instead of counting it', () => {
    const questions = rawQuestions();
    (questions[0]!.metadata as Record<string, unknown>).status = 'approved_by_nobody';
    questions[1] = { ...questions[1]!, type: 'ranking' };
    const invalid = analyseQuestionBank(config, { schemaVersion: 'v2-sample-bank-0.1', questions });
    expect(invalid.valid).toBe(false);
    expect(invalid.total).toBe(0);
    expect(invalid.validationIssues.length).toBeGreaterThan(0);
    expect(invalid.invalidQuestions).toEqual([questions[0]!.id, questions[1]!.id]);
    expect(analyseQuestionBank(config, 'not a bank').valid).toBe(false);
  });

  it('throws on an invalid configuration, which is a trusted dependency', () => {
    expect(() => analyseQuestionBank({ schemaVersion: 'nope' }, createSampleQuestionBank())).toThrow(TypeError);
  });

  it('reports a domain, and the careers that need it, when its rating statements are removed', () => {
    const questions = rawQuestions().filter((q) => !(typeof q.id === 'string' && q.id.startsWith('int_mobile_apps_')));
    const thin = analyseQuestionBank(config, { schemaVersion: 'v2-sample-bank-0.1', questions });
    expect(thin.valid).toBe(true);
    expect(thin.mappingIssues).toContainEqual({ subject: 'domain mobile_apps', problem: 'No rating question measures it, so it cannot be calculated.' });
    expect(thin.mappingIssues).toContainEqual({ subject: 'career mobile-engineering', problem: 'No rating question for main interest area "mobile_apps".' });
  });

  it('reports a facet with statements for only one pole', () => {
    const questions = rawQuestions().filter((q) => !(typeof q.id === 'string' && q.id.startsWith('wrk_scope_low')));
    const oneSided = analyseQuestionBank(config, { schemaVersion: 'v2-sample-bank-0.1', questions });
    expect(oneSided.mappingIssues).toContainEqual({ subject: 'facet scope', problem: 'Statements exist for only one of its two poles.' });
  });

  it('renders the counts it calculated, and the coverage command prints the sample bank and all three forms', () => {
    const text = renderBankCoverageReport(report);
    expect(text).toContain('Total questions: 220');
    expect(text).toContain('By channel: domain 109, construct 46, facet 42, learning 8, experience 15');
    expect(text).toContain('Career pairs: 120. Identical mappings: 0. Same main interest areas: 0.');
    const cli = sampleCoverageText();
    expect(cli.startsWith(text)).toBe(true);
    for (const form of ['sample-short v1: 34 questions', 'sample-full v1: 72 questions', 'sample-extended v1: 86 questions']) expect(cli).toContain(form);
  });

  it('is deterministic and does not change its input', () => {
    const raw = createSampleQuestionBank();
    const before = JSON.stringify(raw);
    expect(analyseQuestionBank(config, raw)).toEqual(analyseQuestionBank(config, raw));
    expect(JSON.stringify(raw)).toBe(before);
  });
});
