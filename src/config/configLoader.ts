import careersJson from '../../data/careers.json';
import careerWeightsJson from '../../data/careerWeights.json';
import dimensionsJson from '../../data/dimensions.json';
import evidenceCategoriesJson from '../../data/evidenceCategories.json';
import questionsJson from '../../data/questions.json';
import {
  CAREER_FAMILY_IDS,
  type CareersConfig,
  type CareerWeightsConfig,
  DIMENSION_IDS,
  type DimensionsConfig,
  EVIDENCE_CATEGORY_IDS,
  type EvidenceCategoriesConfig,
  type QuestionsConfig,
} from '../types/contract.ts';

/**
 * Aggregated configuration bundle loaded from JSON data files.
 * Keeping configuration in JSON ensures domain weights, career copy,
 * and dimensions can evolve without altering TypeScript engine code.
 */
export interface EngineConfigBundle {
  careers: CareersConfig;
  dimensions: DimensionsConfig;
  evidenceCategories: EvidenceCategoriesConfig;
  questions: QuestionsConfig;
  careerWeights: CareerWeightsConfig;
}

/**
 * Loads and validates the Stage 1 JSON configuration files.
 * Throws a descriptive error if canonical career families, dimensions,
 * or evidence categories drift out of sync with contract.ts.
 */
export function loadStage1Config(): EngineConfigBundle {
  const careers = careersJson as CareersConfig;
  const dimensions = dimensionsJson as DimensionsConfig;
  const evidenceCategories = evidenceCategoriesJson as EvidenceCategoriesConfig;
  const questions = questionsJson as QuestionsConfig;
  const careerWeights = careerWeightsJson as CareerWeightsConfig;

  const careerIds = new Set(careers.careers.map((career) => career.id));
  for (const expectedId of CAREER_FAMILY_IDS) {
    if (!careerIds.has(expectedId)) {
      throw new Error(`Missing required career family in data/careers.json: ${expectedId}`);
    }
  }
  if (careers.careers.length !== CAREER_FAMILY_IDS.length) {
    throw new Error(
      `Expected exactly ${CAREER_FAMILY_IDS.length} careers in data/careers.json, found ${careers.careers.length}.`
    );
  }

  const dimensionIds = new Set(dimensions.dimensions.map((dimension) => dimension.id));
  for (const expectedId of DIMENSION_IDS) {
    if (!dimensionIds.has(expectedId)) {
      throw new Error(`Missing required dimension in data/dimensions.json: ${expectedId}`);
    }
  }

  const categoryIds = new Set(evidenceCategories.categories.map((category) => category.id));
  for (const expectedId of EVIDENCE_CATEGORY_IDS) {
    if (!categoryIds.has(expectedId)) {
      throw new Error(
        `Missing required evidence category in data/evidenceCategories.json: ${expectedId}`
      );
    }
  }

  if (careerWeights.status === 'ready') {
    const profileIds = new Set(careerWeights.profiles.map((p) => p.careerId));
    for (const expectedId of CAREER_FAMILY_IDS) {
      if (!profileIds.has(expectedId)) {
        throw new Error(`Missing career weight profile in data/careerWeights.json: ${expectedId}`);
      }
    }
    for (const profile of careerWeights.profiles) {
      if (profile.evidenceCategoryMultipliers.existing_knowledge !== 0) {
        throw new Error(
          `existing_knowledge multiplier must be 0 in data/careerWeights.json for beginner fairness (${profile.careerId}).`
        );
      }
    }
  }

  return {
    careers,
    dimensions,
    evidenceCategories,
    questions,
    careerWeights,
  };
}
