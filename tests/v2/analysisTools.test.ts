import { describe, expect, it } from 'vitest';
import { buildItemModel } from '../../src/v2/adaptive/items.ts';
import { CONFIG_A, devDraftPolicy, studentPolicy } from '../../src/v2/adaptive/policy.ts';
import { compareDesigns, comparisonProfiles, designVariants } from '../../src/v2/analysis/designComparison.ts';
import { runQualityAudit } from '../../src/v2/analysis/questionQualityAudit.ts';
import { loadSheetInputs, renderCareerProfileSheet, renderQuestionSheet } from '../../src/v2/analysis/reviewSheets.ts';
import { createCareerConfig } from '../../src/v2/content/careerConfig.ts';
import { createSampleQuestionBank } from '../../src/v2/content/sampleQuestionBank.ts';

type Bank = { questions: Array<Record<string, unknown>> };

describe('question quality audit (T2)', () => {
  it('inspects every authored question and has no integrity gaps', () => {
    const r = runQualityAudit(createCareerConfig(), createSampleQuestionBank());
    expect(r.total).toBe(220);
    expect(r.uniqueIds).toBe(220);
    expect(r.auditGaps).toEqual([]);
    expect(r.flaggedIds.length + r.noChangeIds.length).toBe(220);
  });

  it('reports an unreviewed new question instead of passing silently', () => {
    const bank = createSampleQuestionBank() as unknown as Bank;
    const base = bank.questions.find((q) => q.id === 'int_ui_frontend_1')!;
    bank.questions.push({ ...structuredClone(base), id: 'int_ui_frontend_99', text: 'How much would you enjoy designing servers and testing them?' });
    const r = runQualityAudit(createCareerConfig(), bank);
    expect(r.auditGaps.some((g) => g.includes('int_ui_frontend_99'))).toBe(true);
  });

  it('does not change the bank it reads', () => {
    const bank = createSampleQuestionBank();
    const before = JSON.stringify(bank);
    runQualityAudit(createCareerConfig(), bank);
    expect(JSON.stringify(bank)).toBe(before);
  });
});

describe('expert review sheets (T3)', () => {
  const inputs = loadSheetInputs(createCareerConfig(), createSampleQuestionBank());

  it('lists every authored question exactly once, with empty decision columns', () => {
    const md = renderQuestionSheet(inputs, 'markdown');
    const rows = md.split('\n').filter((l) => /^\| \d+ \| `/.test(l));
    expect(rows).toHaveLength(220);
    const ids = rows.map((l) => /`([^`]+)`/.exec(l)?.[1]);
    expect(new Set(ids).size).toBe(220);
    // The last four columns (Rel., Clar., Dec., Rationale) are always blank.
    for (const row of rows) expect(row.endsWith('|  |  |  |  |')).toBe(true);
  });

  it('CSV has one row per question and blank decision fields', () => {
    const lines = renderQuestionSheet(inputs, 'csv').trim().split('\n');
    expect(lines).toHaveLength(221);
    for (const line of lines.slice(1)) expect(line.endsWith(',"","","","","","","","","","",""')).toBe(true);
  });

  it('covers all 16 career profiles and never claims a review took place', () => {
    const md = renderCareerProfileSheet(inputs);
    expect(md.match(/^## .+ \(`[a-z-]+`\)$/gm)).toHaveLength(16);
    expect(md).toMatch(/No practitioner has reviewed them/);
  });
});

describe('adaptive design comparison (T4)', () => {
  const built = buildItemModel(createCareerConfig(), createSampleQuestionBank());
  if (!built.ok) throw new Error(built.message);

  it('is deterministic and leaves the production policy unchanged', () => {
    const before = JSON.stringify([devDraftPolicy(), studentPolicy()]);
    const a = compareDesigns(built.model, 2);
    const b = compareDesigns(built.model, 2);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify([devDraftPolicy(), studentPolicy()])).toBe(before);
    expect(devDraftPolicy().stageConfig).toBe(CONFIG_A);
    expect(devDraftPolicy().lowSingleAnswerRecheck).toBe(true);
  }, 60_000); // two full comparison runs; exceeds vitest's 5 s default under a parallel full-suite run

  it('only builds development (draft-labelled) variants, never the student policy', () => {
    for (const v of designVariants()) expect(v.policy.policyId.startsWith('dev-')).toBe(true);
    expect(comparisonProfiles().length).toBeGreaterThanOrEqual(15);
  });

  it('never exceeds 50 questions in any simulated session', () => {
    for (const v of compareDesigns(built.model, 2)) for (const p of v.profiles) expect(p.questionsMax).toBeLessThanOrEqual(50);
  });
});
