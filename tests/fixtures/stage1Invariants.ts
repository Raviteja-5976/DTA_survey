import type { CareerFamilyId, DimensionId, EvidenceCategoryId } from '../../src/types/contract.ts';

/**
 * Stage 1 fixture invariants used to verify JSON dictionary consistency
 * before Stage 2 question authoring begins.
 */
export const EXPECTED_CAREER_IDS: readonly CareerFamilyId[] = [
  'ai-ml',
  'blockchain-web3',
  'software-development',
  'data-science-analytics',
  'cybersecurity',
  'cloud-devops',
  'ui-ux-product-design',
  'robotics-iot',
  'systems-os-engineering',
  'mobile-game-development',
];

export const EXPECTED_EVIDENCE_CATEGORY_IDS: readonly EvidenceCategoryId[] = [
  'interest',
  'existing_knowledge',
  'reasoning',
  'motivation',
  'aspiration',
];

export const EXPECTED_DIMENSION_IDS: readonly DimensionId[] = [
  'logical_thinking',
  'analytical_thinking',
  'creative_expression',
  'design_thinking',
  'attention_to_detail',
  'problem_solving',
  'technical_curiosity',
  'systems_and_infrastructure',
  'quantitative_and_pattern',
  'physical_and_spatial',
  'security_and_risk_mindset',
  'interactive_experience_focus',
];
