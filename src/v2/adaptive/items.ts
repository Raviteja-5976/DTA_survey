/**
 * DevTrack V2 adaptive engine — item model.
 *
 * Reads the existing V2 configuration and question bank through the existing
 * validators (validateV2Config, validateQuestionBank) and derives the extra
 * per-item facts the R2.1 selector needs (C9) WITHOUT changing any question
 * wording or the bank files:
 *
 * - similarity group: the proposed clusters from
 *   docs/V2_QUESTION_BANK_RECONCILIATION.md §3.5 (assignedBy "audit-proposal",
 *   not reviewer-confirmed); every other item is its own group. A bank item's
 *   own `enemyGroup` wins when present.
 * - lifecycle: mapped from metadata.status (draft → draft, reviewed →
 *   content_reviewed, active → content_reviewed [conservative: expert review
 *   cannot be inferred], retired → retired).
 * - foundation item: the first rating item per target in bank order
 *   (PROVISIONAL; C7 says experts choose foundation items).
 * - stage eligibility: every stage (no stage metadata exists yet).
 * - "Not tried yet": allowed on rating items whose channel the policy lists
 *   (RD-7 option (a) = domain ratings).
 *
 * Items that are neither ratings nor experience single-selects (the 34
 * scenario / single-select / multi-select drafts) are kept in the model as
 * "unused" and never presented by the adaptive engine: they have no R2.1 slot
 * in a session (descriptive or decision-dependent; reconciliation §6).
 */
import { validateV2Config } from '../config/validator.ts';
import { validateQuestionBank, formatQuestionBankIssues } from '../config/questionBankValidator.ts';
import type { Question } from '../contract/questionTypes.ts';
import type { ScoringChannel, V2Config } from '../contract/types.ts';
import { hashData, LIFECYCLE_ORDER, type LifecycleStatus, type StageId } from './policy.ts';

/** Position in the release order; -1 for revision_needed and retired. */
function rank(status: LifecycleStatus): number {
  return (LIFECYCLE_ORDER as readonly string[]).indexOf(status);
}

export type ItemKind = 'rating' | 'experience' | 'unused';

export interface AdaptiveItem {
  readonly id: string;
  readonly version: number;
  readonly kind: ItemKind;
  readonly channel: ScoringChannel;
  readonly text: string;
  /** Rating: the one primary target. Experience: the subject domain (descriptive only). */
  readonly targetId: string | null;
  /** Rating keying: true when agreeing points toward the target's high pole. */
  readonly keyedHigh: boolean;
  /** Rating anchors, or experience option labels. Empty for unused items. */
  readonly labels: readonly string[];
  /** Experience option IDs, aligned with labels. */
  readonly optionIds: readonly string[];
  readonly similarityGroup: string;
  readonly similarityGroupSource: 'bank' | 'audit-proposal' | 'own';
  readonly stages: readonly StageId[];
  /** Status the engine selects on: the bank status, or a caller override (development/simulation only). */
  readonly lifecycle: LifecycleStatus;
  /** Status recorded in the question bank. The only status that counts as a real review. */
  readonly bankLifecycle: LifecycleStatus;
  /** 'unaudited-override' when a caller replaced the bank status; overrides carry no review record. */
  readonly lifecycleSource: 'bank' | 'unaudited-override';
  readonly foundation: boolean;
}

export interface ItemModel {
  readonly config: V2Config;
  readonly items: readonly AdaptiveItem[];
  readonly byId: ReadonlyMap<string, AdaptiveItem>;
  /** Rating items per primary target, in bank order. */
  readonly ratingsByTarget: ReadonlyMap<string, readonly AdaptiveItem[]>;
  readonly domainIds: readonly string[];
  /** Constructs that are screened (excludes report-only constructs such as learning_willingness). */
  readonly constructIds: readonly string[];
  readonly facetIds: readonly string[];
  readonly learningItems: readonly AdaptiveItem[];
  readonly experienceItems: readonly AdaptiveItem[];
  readonly bankHash: string;
  readonly bankSchemaVersion: string;
  /** Items whose status a caller override raised above the bank status (no review record exists for these). */
  readonly unauditedPromotions: readonly string[];
}

/**
 * Proposed similarity clusters (reconciliation §3.5). Items in one cluster
 * appear to ask the same thing and are never shown in the same session.
 * PROPOSED by the audit; reviewers must confirm them (C12).
 */
export const PROPOSED_SIMILARITY_CLUSTERS: readonly (readonly string[])[] = Object.freeze([
  ['int_visual_interaction_design_2', 'int_visual_interaction_design_5'],
  ['int_cloud_infrastructure_2', 'int_cloud_infrastructure_6'],
  ['int_automation_reliability_2', 'int_automation_reliability_4', 'int_automation_reliability_6'],
  ['int_security_defense_1', 'int_security_defense_3'],
  ['int_quality_testing_2', 'int_quality_testing_6'],
  ['int_embedded_hardware_1', 'int_embedded_hardware_3'],
  ['int_low_level_systems_2', 'int_low_level_systems_4'],
  ['int_data_pipelines_1', 'int_data_pipelines_3'],
  ['int_ml_modeling_1', 'int_ml_modeling_6'],
  ['int_product_strategy_1', 'int_product_strategy_4'],
  ['int_server_apis_1', 'int_server_apis_3'],
  ['thk_attention_to_detail_1', 'thk_attention_to_detail_4'],
  ['thk_attention_to_detail_2', 'thk_attention_to_detail_5'],
  ['thk_technical_curiosity_1', 'thk_technical_curiosity_3'],
  ['thk_collaboration_communication_1', 'thk_collaboration_communication_4'],
  ['wrk_scope_high_2', 'wrk_scope_low_2'],
  ['wrk_feedback_horizon_high', 'wrk_feedback_horizon_high_3'],
  ['wrk_feedback_horizon_low', 'wrk_feedback_horizon_low_2'],
  ['wrk_role_focus_low', 'wrk_role_focus_low_3'],
  ['wrk_work_rhythm_low', 'wrk_work_rhythm_low_2'],
  ['wrk_work_rhythm_high', 'wrk_work_rhythm_high_3'],
  ['wrk_problem_shape_low', 'wrk_problem_shape_low_2'],
  ['lrn_rating_1', 'lrn_rating_5'],
  ['lrn_rating_2', 'lrn_rating_4'],
].map((c) => Object.freeze([...c])));

const ALL_STAGES: readonly StageId[] = Object.freeze([1, 2, 3, 4, 5] as StageId[]);

export interface ItemModelOptions {
  /** Replaces the proposed clusters (tests use small fixture groupings). */
  readonly similarityClusters?: readonly (readonly string[])[];
  /** Per-item stage eligibility overrides (tests of STAGE_INELIGIBLE). */
  readonly stageOverrides?: Readonly<Record<string, readonly StageId[]>>;
  /** Per-item lifecycle overrides (tests of the release gate). */
  readonly lifecycleOverrides?: Readonly<Record<string, LifecycleStatus>>;
}

export type ItemModelResult = { readonly ok: true; readonly model: ItemModel } | { readonly ok: false; readonly message: string };

function mapLifecycle(status: string): LifecycleStatus {
  switch (status) {
    case 'draft':
      return 'draft';
    case 'reviewed':
    case 'active':
      return 'content_reviewed';
    case 'retired':
      return 'retired';
    default:
      return 'draft';
  }
}

/** Builds the adaptive item model from raw configuration and bank data (both validated first). */
export function buildItemModel(configInput: unknown, bankInput: unknown, options: ItemModelOptions = {}): ItemModelResult {
  const configResult = validateV2Config(configInput);
  if (!configResult.ok) {
    return { ok: false, message: `Invalid configuration: ${configResult.issues.map((i) => `[${i.code}] ${i.path}: ${i.message}`).join('; ')}` };
  }
  const config = configResult.config;
  const bankResult = validateQuestionBank(bankInput, config);
  if (!bankResult.ok) return { ok: false, message: `Invalid question bank:\n${formatQuestionBankIssues(bankResult.issues)}` };
  const bank = bankResult.bank;

  const channelOf = new Map(config.evidenceTypes.map((e) => [e.id, e.channel] as const));
  const reportOnlyConstructs = new Set(config.evidenceTypes.flatMap((e) => (e.reportedConstructId === undefined ? [] : [e.reportedConstructId])));
  const clusterOf = new Map<string, string>();
  for (const cluster of options.similarityClusters ?? PROPOSED_SIMILARITY_CLUSTERS) {
    const groupId = `sg:${cluster[0]}`;
    for (const id of cluster) clusterOf.set(id, groupId);
  }

  const seenTargets = new Set<string>();
  const items: AdaptiveItem[] = bank.questions.map((q: Question) => {
    const channel = channelOf.get(q.evidenceTypeId) ?? 'experience';
    let kind: ItemKind = 'unused';
    let targetId: string | null = null;
    let keyedHigh = true;
    let labels: readonly string[] = [];
    let optionIds: readonly string[] = [];
    if (q.type === 'rating') {
      kind = 'rating';
      targetId = q.measures.targetId;
      keyedHigh = q.measures.pole === 'high';
      labels = [...q.scale.anchors];
    } else if (q.type === 'experience') {
      kind = 'experience';
      targetId = q.subjectDomainId;
      labels = q.options.map((o) => o.label);
      optionIds = q.options.map((o) => o.id);
    }
    const foundation = kind === 'rating' && targetId !== null && !seenTargets.has(targetId);
    if (foundation && targetId !== null) seenTargets.add(targetId);
    const fromBank = q.metadata.enemyGroup;
    const proposed = clusterOf.get(q.id);
    return Object.freeze({
      id: q.id,
      version: q.metadata.version,
      kind,
      channel,
      text: q.type === 'scenario' ? `${q.scenarioContext} ${q.text}` : q.text,
      targetId,
      keyedHigh,
      labels: Object.freeze(labels),
      optionIds: Object.freeze(optionIds),
      similarityGroup: fromBank !== undefined ? `eg:${fromBank}` : proposed ?? `own:${q.id}`,
      similarityGroupSource: fromBank !== undefined ? 'bank' : proposed !== undefined ? 'audit-proposal' : 'own',
      stages: Object.freeze([...(options.stageOverrides?.[q.id] ?? ALL_STAGES)]),
      lifecycle: options.lifecycleOverrides?.[q.id] ?? mapLifecycle(q.metadata.status),
      bankLifecycle: mapLifecycle(q.metadata.status),
      lifecycleSource: options.lifecycleOverrides?.[q.id] !== undefined && options.lifecycleOverrides[q.id] !== mapLifecycle(q.metadata.status) ? 'unaudited-override' : 'bank',
      foundation,
    } satisfies AdaptiveItem);
  });

  const byId = new Map(items.map((i) => [i.id, i] as const));
  const ratingsByTarget = new Map<string, AdaptiveItem[]>();
  for (const item of items) {
    if (item.kind !== 'rating' || item.targetId === null) continue;
    const list = ratingsByTarget.get(item.targetId) ?? [];
    list.push(item);
    ratingsByTarget.set(item.targetId, list);
  }
  const model: ItemModel = Object.freeze({
    config,
    items: Object.freeze(items),
    byId,
    ratingsByTarget,
    domainIds: Object.freeze(config.domains.map((d) => d.id)),
    constructIds: Object.freeze(config.constructs.map((c) => c.id).filter((id) => !reportOnlyConstructs.has(id))),
    facetIds: Object.freeze(config.facets.map((f) => f.id)),
    learningItems: Object.freeze(items.filter((i) => i.kind === 'rating' && i.channel === 'learning')),
    experienceItems: Object.freeze(items.filter((i) => i.kind === 'experience')),
    bankHash: hashData(items.map((i) => [i.id, i.version, i.text, i.labels, i.similarityGroup, i.stages, i.lifecycle, i.lifecycleSource])),
    unauditedPromotions: Object.freeze(items.filter((i) => i.lifecycleSource === 'unaudited-override' && rank(i.lifecycle) > rank(i.bankLifecycle)).map((i) => i.id)),
    bankSchemaVersion: bank.schemaVersion,
  });
  return { ok: true, model };
}

/** The channel a target belongs to, or undefined when it is not a scored target. */
export function targetChannel(model: ItemModel, targetId: string): 'domain' | 'construct' | 'facet' | undefined {
  if (model.domainIds.includes(targetId)) return 'domain';
  if (model.constructIds.includes(targetId)) return 'construct';
  if (model.facetIds.includes(targetId)) return 'facet';
  return undefined;
}
