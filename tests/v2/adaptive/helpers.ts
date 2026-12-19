/**
 * Shared fixtures for the adaptive-engine tests.
 */
import { buildItemModel, type ItemModel, type ItemModelOptions } from '../../../src/v2/adaptive/items.ts';
import { createAdaptiveEngine, type AdaptiveEngine } from '../../../src/v2/adaptive/engine.ts';
import { CONFIG_A, devDraftPolicy, type SelectionPolicy } from '../../../src/v2/adaptive/policy.ts';
import { createCareerConfig } from '../../../src/v2/content/careerConfig.ts';
import { createSampleQuestionBank } from '../../../src/v2/content/sampleQuestionBank.ts';

export function sampleModel(options: ItemModelOptions = {}, editBank?: (bank: { questions: Record<string, unknown>[] } & Record<string, unknown>) => void): ItemModel {
  const bank = createSampleQuestionBank() as { questions: Record<string, unknown>[] } & Record<string, unknown>;
  editBank?.(bank);
  const built = buildItemModel(createCareerConfig(), bank, options);
  if (!built.ok) throw new Error(built.message);
  return built.model;
}

let cached: ItemModel | undefined;
export function defaultModel(): ItemModel {
  cached ??= sampleModel();
  return cached;
}

export function engineFor(seed = 'test-seed', policy: SelectionPolicy = devDraftPolicy(CONFIG_A), model: ItemModel = defaultModel()): AdaptiveEngine {
  return createAdaptiveEngine(model, policy, seed);
}
