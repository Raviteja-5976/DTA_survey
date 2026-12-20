/**
 * DevTrack V2 — 320-slot master bank model and coverage report (R2.1 C3/C4).
 *
 * The target is a 320-question MASTER bank (not 320 questions per student).
 * This module defines the 320 slots from the R2.1 base allocation (C4,
 * decision #2 PROPOSED) and places each existing question in at most one slot
 * whose purpose genuinely matches. It never invents questions: empty slots are
 * reported as gaps.
 *
 * Slots (320):
 *   interest ratings   15 domains × 12 = 180, plus 17 unassigned reserve
 *   contrastive scenario single-select   8 designated pairs × 2 = 16
 *   construct ratings  8 × 6 = 48
 *   facet ratings      6 × 6 = 36
 *   learning ratings   6
 *   experience single-select  15 (one per domain)
 *   experience checklist (multi-select)  2
 *
 * Placement rules (counts never inflated, freeze spec §5.7):
 *   - a rating counts for its own primary target's pool only, up to the pool size;
 *   - an experience single-select counts for its subject domain's slot;
 *   - scenario / single-select / multi-select drafts are NOT slotted: the 11
 *     pair-comparison drafts are not yet scenario-framed two-sided items
 *     (RD-9), and the other 23 have no R2.1 slot (RD-11);
 *   - reserve slots stay empty until assigned to a domain (C3).
 *
 * Tiers reported separately (freeze spec §5.1): authored, structurally valid
 * (current V2 validator), R2.1-complete record, content-reviewed,
 * expert-reviewed, pilot-tested. "Approved" is never inferred.
 */
import { releaseEvidence, type ItemModel } from './items.ts';
import { meetsReleaseStatus } from './policy.ts';

export type SlotKind =
  | 'interest_rating'
  | 'interest_reserve'
  | 'contrastive_scenario'
  | 'construct_rating'
  | 'facet_rating'
  | 'learning_rating'
  | 'experience_single_select'
  | 'experience_checklist';

export interface SlotGroup {
  readonly kind: SlotKind;
  /** Domain, construct, facet or pair ID; 'all' for unassigned groups. */
  readonly targetId: string;
  readonly required: number;
  readonly filledBy: readonly string[];
  /** Distinct similarity groups among the filling items (C6 "all distinct" pool rule). */
  readonly distinctGroups: number;
}

export interface MasterBankCoverage {
  readonly totalSlots: number;
  readonly groups: readonly SlotGroup[];
  readonly tiers: {
    readonly authored: number;
    readonly structurallyValid: number;
    readonly r21CompleteRecords: number;
    readonly contentReviewed: number;
    readonly expertReviewed: number;
    readonly pilotTested: number;
    /** Questions whose status a caller override raised; never counted in any review tier. */
    readonly unauditedOverrides: number;
  };
  readonly slotted: number;
  readonly unslotted: readonly string[];
  readonly missingItems: number;
  /** Missing if every pool must be filled with distinct similarity groups (uses the PROPOSED clusters). */
  readonly missingDistinctGroups: number;
  readonly byKind: readonly { readonly kind: SlotKind; readonly required: number; readonly filled: number; readonly missing: number }[];
}

export const DESIGNATED_PAIR_IDS = Object.freeze(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8']);
export const POOL_SIZES = Object.freeze({ domain: 12, construct: 6, facet: 6, learning: 6, reserve: 17, scenarioPerPair: 2, checklist: 2 });

export function analyseMasterBank(model: ItemModel): MasterBankCoverage {
  const groups: SlotGroup[] = [];
  const slotted = new Set<string>();
  const ratingPool = (kind: SlotKind, targetId: string, required: number): void => {
    const items = (model.ratingsByTarget.get(targetId) ?? []).filter((i) => i.lifecycle !== 'retired').slice(0, required);
    for (const i of items) slotted.add(i.id);
    groups.push(Object.freeze({ kind, targetId, required, filledBy: Object.freeze(items.map((i) => i.id)), distinctGroups: new Set(items.map((i) => i.similarityGroup)).size }));
  };
  for (const d of model.domainIds) ratingPool('interest_rating', d, POOL_SIZES.domain);
  groups.push(Object.freeze({ kind: 'interest_reserve', targetId: 'all', required: POOL_SIZES.reserve, filledBy: Object.freeze([]), distinctGroups: 0 }));
  for (const p of DESIGNATED_PAIR_IDS) groups.push(Object.freeze({ kind: 'contrastive_scenario', targetId: p, required: POOL_SIZES.scenarioPerPair, filledBy: Object.freeze([]), distinctGroups: 0 }));
  for (const c of model.constructIds) ratingPool('construct_rating', c, POOL_SIZES.construct);
  for (const f of model.facetIds) ratingPool('facet_rating', f, POOL_SIZES.facet);
  const learning = model.learningItems.filter((i) => i.lifecycle !== 'retired').slice(0, POOL_SIZES.learning);
  for (const i of learning) slotted.add(i.id);
  groups.push(Object.freeze({ kind: 'learning_rating', targetId: 'learning_willingness', required: POOL_SIZES.learning, filledBy: Object.freeze(learning.map((i) => i.id)), distinctGroups: new Set(learning.map((i) => i.similarityGroup)).size }));
  for (const d of model.domainIds) {
    const item = model.experienceItems.find((i) => i.targetId === d && i.lifecycle !== 'retired');
    if (item !== undefined) slotted.add(item.id);
    groups.push(Object.freeze({ kind: 'experience_single_select', targetId: d, required: 1, filledBy: Object.freeze(item === undefined ? [] : [item.id]), distinctGroups: item === undefined ? 0 : 1 }));
  }
  groups.push(Object.freeze({ kind: 'experience_checklist', targetId: 'all', required: POOL_SIZES.checklist, filledBy: Object.freeze([]), distinctGroups: 0 }));

  const totalSlots = groups.reduce((n, g) => n + g.required, 0);
  const missingItems = groups.reduce((n, g) => n + Math.max(0, g.required - g.filledBy.length), 0);
  const poolRule = (g: SlotGroup): boolean => g.kind === 'interest_rating' || g.kind === 'construct_rating' || g.kind === 'facet_rating';
  const missingDistinctGroups = groups.reduce((n, g) => n + Math.max(0, g.required - (poolRule(g) ? g.distinctGroups : g.filledBy.length)), 0);
  const kinds: SlotKind[] = ['interest_rating', 'interest_reserve', 'contrastive_scenario', 'construct_rating', 'facet_rating', 'learning_rating', 'experience_single_select', 'experience_checklist'];
  const byKind = kinds.map((kind) => {
    const gs = groups.filter((g) => g.kind === kind);
    const required = gs.reduce((n, g) => n + g.required, 0);
    const filled = gs.reduce((n, g) => n + g.filledBy.length, 0);
    return Object.freeze({ kind, required, filled, missing: required - filled });
  });
  const authored = model.items.filter((i) => i.lifecycle !== 'retired');
  return Object.freeze({
    totalSlots,
    groups: Object.freeze(groups),
    tiers: Object.freeze({
      authored: authored.length,
      // Every item in the model passed the current V2 bank validator (buildItemModel refuses otherwise).
      structurallyValid: authored.length,
      // R2.1 C9 needs reviewed similarity groups, scale IDs, stage metadata and a C11 lifecycle history; no stored record has them.
      r21CompleteRecords: 0,
      // Review tiers count only the status recorded in the bank; caller overrides are never counted as reviews.
      contentReviewed: authored.filter((i) => meetsReleaseStatus(i.bankLifecycle, 'content_reviewed')).length,
      // Expert and pilot tiers also need verified expert-review evidence (src/v2/review/reviewIntegrity.ts).
      expertReviewed: authored.filter((i) => meetsReleaseStatus(i.bankLifecycle, 'expert_reviewed') && releaseEvidence(i).admissible).length,
      pilotTested: authored.filter((i) => meetsReleaseStatus(i.bankLifecycle, 'pilot_analyzed') && releaseEvidence(i).admissible).length,
      unauditedOverrides: model.unauditedPromotions.length,
    }),
    slotted: slotted.size,
    unslotted: Object.freeze(authored.filter((i) => !slotted.has(i.id)).map((i) => i.id)),
    missingItems,
    missingDistinctGroups,
    byKind: Object.freeze(byKind),
  });
}

const KIND_LABEL: Readonly<Record<SlotKind, string>> = Object.freeze({
  interest_rating: 'Interest ratings (15 domains x 12)',
  interest_reserve: 'Interest reserve (unassigned)',
  contrastive_scenario: 'Contrastive scenarios (8 pairs x 2)',
  construct_rating: 'Thinking ratings (8 constructs x 6)',
  facet_rating: 'Work-style ratings (6 facets x 6)',
  learning_rating: 'Learning-willingness ratings',
  experience_single_select: 'Experience single-select (1 per domain)',
  experience_checklist: 'Experience checklist (multi-select)',
});

export function renderMasterBankCoverage(c: MasterBankCoverage): string {
  const lines: string[] = [];
  lines.push('DevTrack V2 - 320-slot master bank coverage (R2.1 C4 base allocation; PROPOSED, decision #2)');
  lines.push('');
  lines.push('Question tiers (an item counts as "approved" only at the tier the owner chooses; none is approved today):');
  lines.push(`  1. Authored (in the repository):                 ${c.tiers.authored}`);
  lines.push(`  2. Structurally valid (current V2 validator):    ${c.tiers.structurallyValid}`);
  lines.push(`     Complete R2.1 item records (C9 + C11):       ${c.tiers.r21CompleteRecords}`);
  lines.push(`  3. Content-reviewed:                             ${c.tiers.contentReviewed}`);
  lines.push(`     Expert-reviewed:                              ${c.tiers.expertReviewed}`);
  lines.push(`  4. Pilot-tested:                                 ${c.tiers.pilotTested}`);
  if (c.tiers.unauditedOverrides > 0) lines.push(`  Status raised by unaudited override (NOT counted as reviewed): ${c.tiers.unauditedOverrides}`);
  lines.push('');
  lines.push('Summary (each count is separate; none implies another):');
  lines.push(`  Authored: ${c.tiers.authored} | structurally valid: ${c.tiers.structurallyValid} | matched to an R2.1 slot: ${c.slotted} | authored but unplaced: ${c.unslotted.length}`);
  lines.push(`  Incomplete R2.1 records: ${c.tiers.authored - c.tiers.r21CompleteRecords} of ${c.tiers.authored} | expert-reviewed: ${c.tiers.expertReviewed} | career-comparison questions written: ${c.byKind.find((k) => k.kind === 'contrastive_scenario')?.filled ?? 0} of ${c.byKind.find((k) => k.kind === 'contrastive_scenario')?.required ?? 0}`);
  lines.push(`  The 320-slot bank is NOT complete: ${c.missingItems} questions missing (${c.missingDistinctGroups} if separate similarity groups are mandatory). Placeholders and simulated items are never counted.`);
  lines.push('');
  lines.push(`Slots: ${c.totalSlots}. Filled by authored items with a matching purpose: ${c.slotted}. Remaining gaps (5): ${c.missingItems} items.`);
  lines.push(`If every pool must use distinct similarity groups (audit-proposed clusters, not reviewer-confirmed): ${c.missingDistinctGroups} items missing.`);
  lines.push(`Authored but not placed in any slot: ${c.unslotted.length} (pair comparisons awaiting RD-9 and items with no R2.1 slot, RD-11).`);
  lines.push('');
  lines.push('By slot type:                                     required  filled  missing');
  for (const k of c.byKind) lines.push(`  ${KIND_LABEL[k.kind].padEnd(46)} ${String(k.required).padStart(6)}  ${String(k.filled).padStart(6)}  ${String(k.missing).padStart(7)}`);
  lines.push('');
  lines.push('Per target (filled / required, distinct similarity groups):');
  for (const g of c.groups) {
    if (g.kind === 'interest_reserve' || g.kind === 'experience_checklist') continue;
    lines.push(`  ${g.kind.padEnd(26)} ${g.targetId.padEnd(28)} ${String(g.filledBy.length).padStart(2)}/${String(g.required).padEnd(2)}  groups ${g.distinctGroups}`);
  }
  lines.push('');
  lines.push('Unslotted items: ' + (c.unslotted.length === 0 ? 'none' : c.unslotted.join(', ')));
  lines.push('');
  lines.push('No question was generated to fill a slot. Gaps must be filled by human-written, reviewed questions.');
  return `${lines.join('\n')}\n`;
}
