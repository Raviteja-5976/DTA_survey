/**
 * 320-slot master bank model: slot totals, honest gap counts, no double counting.
 */
import { describe, expect, it } from 'vitest';
import { analyseMasterBank, renderMasterBankCoverage } from '../../../src/v2/adaptive/masterBank.ts';
import { defaultModel, sampleModel } from './helpers.ts';

describe('320-slot master bank', () => {
  const coverage = analyseMasterBank(defaultModel());

  it('defines exactly 320 slots with the R2.1 C4 allocation', () => {
    expect(coverage.totalSlots).toBe(320);
    const req = Object.fromEntries(coverage.byKind.map((k) => [k.kind, k.required]));
    expect(req).toEqual({ interest_rating: 180, interest_reserve: 17, contrastive_scenario: 16, construct_rating: 48, facet_rating: 36, learning_rating: 6, experience_single_select: 15, experience_checklist: 2 });
  });

  it('reports actual counts: 220 authored, 186 slotted, 134 missing, 0 reviewed', () => {
    expect(coverage.tiers.authored).toBe(220);
    expect(coverage.tiers.structurallyValid).toBe(220);
    expect(coverage.tiers.r21CompleteRecords).toBe(0);
    expect(coverage.tiers.contentReviewed).toBe(0);
    expect(coverage.tiers.expertReviewed).toBe(0);
    expect(coverage.tiers.pilotTested).toBe(0);
    expect(coverage.slotted).toBe(186);
    expect(coverage.unslotted).toHaveLength(34);
    expect(coverage.missingItems).toBe(134);
    expect(coverage.missingDistinctGroups).toBe(157);
  });

  it('places every item in at most one slot and only in a slot of its own target', () => {
    const all = coverage.groups.flatMap((g) => g.filledBy);
    expect(new Set(all).size).toBe(all.length);
    const model = defaultModel();
    for (const g of coverage.groups) {
      for (const id of g.filledBy) {
        const item = model.byId.get(id)!;
        if (g.kind !== 'learning_rating') expect(item.targetId).toBe(g.targetId);
      }
      expect(g.filledBy.length).toBeLessThanOrEqual(g.required);
    }
    expect(coverage.groups.filter((g) => g.kind === 'contrastive_scenario' || g.kind === 'experience_checklist' || g.kind === 'interest_reserve').every((g) => g.filledBy.length === 0)).toBe(true);
  });

  it('counts a removed question as a new gap and never fills slots with invented items', () => {
    const fewer = analyseMasterBank(sampleModel({}, (bank) => {
      bank.questions = bank.questions.filter((q) => q.id !== 'int_ui_frontend_6');
    }));
    expect(fewer.missingItems).toBe(coverage.missingItems + 1);
    expect(fewer.tiers.authored).toBe(219);
  });

  it('has unique question IDs and no duplicate wording among the questions the engine can present', () => {
    const items = defaultModel().items;
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    const presentable = items.filter((i) => i.kind !== 'unused');
    const norm = presentable.map((i) => i.text.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim());
    expect(new Set(norm).size).toBe(norm.length);
    // The unused comparison drafts share generic stems ("Which of these sounds more interesting to you?")
    // but differ in their options; the existing bank tests check option-level uniqueness.
    expect(items.filter((i) => i.kind === 'unused')).toHaveLength(34);
  });

  it('renders the tiers and gaps without calling anything approved', () => {
    const text = renderMasterBankCoverage(coverage);
    expect(text).toContain('Authored (in the repository):                 220');
    expect(text).toContain('Remaining gaps (5): 134 items');
    expect(text).toContain('No question was generated');
    expect(text).not.toMatch(/\b220 approved\b/i);
  });
});
