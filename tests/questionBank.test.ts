import { describe, expect, it } from 'vitest';
import { loadStage1Config } from '../src/index.ts';
import type { CareerFamilyId, DimensionId, EvidenceCategoryId } from '../src/types/contract.ts';

describe('Stage 2A Question Bank Quality Control', () => {
  const config = loadStage1Config();
  const { questions, quotas, status } = config.questions;
  const validDimensionIds = new Set(config.dimensions.dimensions.map((d) => d.id));
  const validCareerIds = new Set(config.careers.careers.map((c) => c.id));
  const validEvidenceIds = new Set(config.evidenceCategories.categories.map((e) => e.id));

  it('marks questions.json as ready and matches exact quotas (14 common + 16 adaptive = 30)', () => {
    expect(status).toBe('ready');
    expect(quotas.COMMON_QUESTIONS_COUNT).toBe(14);
    expect(quotas.ADAPTIVE_BANK_COUNT).toBe(16);
    expect(quotas.ADAPTIVE_SELECTED_COUNT).toBe(6);
    expect(quotas.TOTAL_QUESTIONS_PER_STUDENT).toBe(20);
    expect(quotas.TOTAL_QUESTION_BANK_SIZE).toBe(30);
    expect(quotas.OPTIONS_PER_QUESTION).toBe(4);

    const common = questions.filter((q) => q.stage === 'common');
    const adaptive = questions.filter((q) => q.stage === 'adaptive');

    expect(questions).toHaveLength(30);
    expect(common).toHaveLength(14);
    expect(adaptive).toHaveLength(16);
    expect(common.map((q) => q.orderIndex)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14,
    ]);
  });

  it('has unique question IDs, unique prompts, and 4 unique balanced options per question', () => {
    const questionIds = new Set<string>();
    const normalizedPrompts = new Set<string>();

    for (const q of questions) {
      expect(questionIds.has(q.id)).toBe(false);
      questionIds.add(q.id);

      const cleanPrompt = q.prompt.trim().toLowerCase();
      expect(cleanPrompt.length).toBeGreaterThan(20);
      expect(normalizedPrompts.has(cleanPrompt)).toBe(false);
      normalizedPrompts.add(cleanPrompt);

      expect(q.options).toHaveLength(4);
      const optionIds = new Set<string>();
      const optionLabels = new Set<string>();

      for (const opt of q.options) {
        expect(['A', 'B', 'C', 'D']).toContain(opt.id);
        expect(optionIds.has(opt.id)).toBe(false);
        optionIds.add(opt.id);

        const cleanLabel = opt.label.trim().toLowerCase();
        expect(cleanLabel.length).toBeGreaterThan(10);
        expect(optionLabels.has(cleanLabel)).toBe(false);
        optionLabels.add(cleanLabel);

        expect(opt.scoringRationale?.trim().length ?? 0).toBeGreaterThan(10);
        expect(Object.keys(opt.dimensionSignals).length).toBeGreaterThanOrEqual(1);
        expect(Object.keys(opt.evidenceContributions ?? {}).length).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('uses only valid dimension IDs, career IDs, and evidence category IDs with scores in [0, 1]', () => {
    const assertUnitRange = (value: number | undefined, context: string) => {
      expect(value, context).toBeTypeOf('number');
      expect(Number.isFinite(value), context).toBe(true);
      expect(value!, context).toBeGreaterThanOrEqual(0);
      expect(value!, context).toBeLessThanOrEqual(1);
    };

    for (const q of questions) {
      expect(validEvidenceIds.has(q.evidenceCategory)).toBe(true);
      for (const sec of q.secondaryEvidenceCategories ?? []) {
        expect(validEvidenceIds.has(sec)).toBe(true);
      }

      expect(q.targetDimensions.length).toBeGreaterThan(0);
      for (const dimId of q.targetDimensions) {
        expect(validDimensionIds.has(dimId)).toBe(true);
      }

      expect(q.targetCareers.length).toBeGreaterThan(0);
      for (const careerId of q.targetCareers) {
        expect(validCareerIds.has(careerId)).toBe(true);
      }

      for (const opt of q.options) {
        for (const [dimId, score] of Object.entries(opt.dimensionSignals)) {
          expect(validDimensionIds.has(dimId as DimensionId)).toBe(true);
          assertUnitRange(score, `${q.id}.${opt.id}.dimensionSignals.${dimId}`);
        }
        for (const [careerId, score] of Object.entries(opt.careerAffinityHints ?? {})) {
          expect(validCareerIds.has(careerId as CareerFamilyId)).toBe(true);
          assertUnitRange(score, `${q.id}.${opt.id}.careerAffinityHints.${careerId}`);
        }
        for (const [evId, score] of Object.entries(opt.evidenceContributions ?? {})) {
          expect(validEvidenceIds.has(evId as EvidenceCategoryId)).toBe(true);
          assertUnitRange(score, `${q.id}.${opt.id}.evidenceContributions.${evId}`);
        }
      }
    }
  });

  it('covers all 5 evidence categories in both common questions and the full bank', () => {
    const commonCategories = new Set(
      questions.filter((q) => q.stage === 'common').map((q) => q.evidenceCategory)
    );
    const allCategories = new Set(questions.map((q) => q.evidenceCategory));

    for (const categoryId of validEvidenceIds) {
      expect(commonCategories.has(categoryId), `common missing ${categoryId}`).toBe(true);
      expect(allCategories.has(categoryId), `bank missing ${categoryId}`).toBe(true);
    }
  });

  it('provides meaningful coverage for all 12 dimensions and all 10 career families without AI/Software dominance', () => {
    const dimensionSignalCounts = new Map<DimensionId, number>();
    const careerAffinityCounts = new Map<CareerFamilyId, number>();

    for (const dimId of validDimensionIds) dimensionSignalCounts.set(dimId, 0);
    for (const careerId of validCareerIds) careerAffinityCounts.set(careerId, 0);

    for (const q of questions) {
      for (const opt of q.options) {
        for (const [dimId, val] of Object.entries(opt.dimensionSignals)) {
          if ((val ?? 0) > 0) {
            dimensionSignalCounts.set(
              dimId as DimensionId,
              (dimensionSignalCounts.get(dimId as DimensionId) ?? 0) + 1
            );
          }
        }
        for (const [careerId, val] of Object.entries(opt.careerAffinityHints ?? {})) {
          if ((val ?? 0) >= 0.5) {
            careerAffinityCounts.set(
              careerId as CareerFamilyId,
              (careerAffinityCounts.get(careerId as CareerFamilyId) ?? 0) + 1
            );
          }
        }
      }
    }

    for (const [dimId, count] of dimensionSignalCounts.entries()) {
      expect(count, `Dimension ${dimId} option coverage`).toBeGreaterThanOrEqual(8);
    }

    for (const [careerId, count] of careerAffinityCounts.entries()) {
      expect(count, `Career ${careerId} strong option coverage`).toBeGreaterThanOrEqual(8);
    }

    // Ensure non-coding/hardware/trust tracks are well represented alongside AI & Software Dev
    expect(careerAffinityCounts.get('robotics-iot')!).toBeGreaterThanOrEqual(10);
    expect(careerAffinityCounts.get('blockchain-web3')!).toBeGreaterThanOrEqual(10);
    expect(careerAffinityCounts.get('cybersecurity')!).toBeGreaterThanOrEqual(12);
    expect(careerAffinityCounts.get('systems-os-engineering')!).toBeGreaterThanOrEqual(10);
    expect(careerAffinityCounts.get('ui-ux-product-design')!).toBeGreaterThanOrEqual(12);
  });

  it('equips every adaptive question with valid adaptiveMetadata for Stage 2B selector use', () => {
    const adaptive = questions.filter((q) => q.stage === 'adaptive');

    for (const q of adaptive) {
      expect(q.adaptiveMetadata, `${q.id} missing adaptiveMetadata`).toBeDefined();
      const meta = q.adaptiveMetadata!;

      expect(meta.distinguishesCareerPairs.length).toBeGreaterThanOrEqual(1);
      for (const [c1, c2] of meta.distinguishesCareerPairs) {
        expect(validCareerIds.has(c1)).toBe(true);
        expect(validCareerIds.has(c2)).toBe(true);
        expect(c1).not.toBe(c2);
      }

      expect(meta.clarifiesDimensions.length).toBeGreaterThanOrEqual(1);
      for (const dimId of meta.clarifiesDimensions) {
        expect(validDimensionIds.has(dimId)).toBe(true);
      }

      expect(meta.clarifiesEvidenceCategories.length).toBeGreaterThanOrEqual(1);
      for (const evId of meta.clarifiesEvidenceCategories) {
        expect(validEvidenceIds.has(evId)).toBe(true);
      }

      expect(meta.clarificationFocus.trim().length).toBeGreaterThan(15);
    }
  });
});
