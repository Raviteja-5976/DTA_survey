/**
 * DevTrack V2 — T3 expert review sheet generator (read-only).
 *
 * Renders the question review sheet (all authored questions) and the career
 * profile review sheet directly from the repository content, so the sheets
 * always match the real bank and profiles. Decision columns are left EMPTY:
 * nothing here pre-fills an approval. Developer-audit flags are labelled as
 * such and are not expert conclusions.
 */
import { buildItemModel, type ItemModel } from '../adaptive/items.ts';
import { buildCareerProfiles, buildContrastPairs } from '../adaptive/profiles.ts';
import { validateV2Config } from '../config/validator.ts';
import { validateQuestionBank } from '../config/questionBankValidator.ts';
import type { Question } from '../contract/questionTypes.ts';
import { CAREER_GUIDE } from '../content/careerGuide.ts';
import { runQualityAudit, type QualityAuditResult } from './questionQualityAudit.ts';

export type ReviewPriority = 'P1' | 'P2' | 'P3' | 'P4' | 'P5';

export const PRIORITY_MEANING: Readonly<Record<ReviewPriority, string>> = Object.freeze({
  P1: 'Developer audit found a confirmed wording/design defect',
  P2: 'Developer audit could not decide: needs expert judgement',
  P3: 'Developer audit raised a potential concern',
  P4: 'In a developer-proposed near-duplicate group only',
  P5: 'No developer-audit finding (still needs full review)',
});

export interface QuestionSheetRow {
  readonly n: number;
  readonly id: string;
  readonly channel: string;
  readonly evidenceTypeId: string;
  readonly type: string;
  readonly target: string;
  readonly shownText: string;
  readonly placement: 'slotted' | 'unplaced';
  readonly priority: ReviewPriority;
  readonly auditCodes: string;
  readonly auditNotes: readonly string[];
}

function shownText(q: Question): string {
  const parts: string[] = [];
  if (q.type === 'scenario') parts.push(`[Situation] ${q.scenarioContext}`);
  parts.push(q.text);
  if (q.type === 'rating') parts.push(`Scale: ${q.scale.anchors.join(' / ')}`);
  if (q.type === 'experience') parts.push(`Options: ${q.options.map((o) => o.label).join(' / ')}`);
  if (q.type === 'single_select' || q.type === 'scenario' || q.type === 'multi_select') {
    parts.push(`Options: ${q.options.map((o) => `${o.label}${o.measures === undefined ? '' : ` {${o.measures.targetId}/${o.measures.pole}}`}`).join(' / ')}`);
    if (q.type === 'multi_select') parts.push(`(choose up to ${q.maxSelections})`);
  }
  return parts.join(' — ');
}

function targetOf(q: Question): string {
  if (q.type === 'rating') return `${q.measures.targetId} (${q.measures.pole} pole)`;
  if (q.type === 'experience') return `${q.subjectDomainId} (experience)`;
  return 'per option (see options)';
}

export function questionSheetRows(model: ItemModel, bank: readonly Question[], audit: QualityAuditResult, channelOf: ReadonlyMap<string, string>): readonly QuestionSheetRow[] {
  const groupOf = new Map<string, number>();
  audit.nearDuplicateGroups.forEach((g, i) => {
    for (const id of g) groupOf.set(id, i + 1);
  });
  return bank.map((q, i) => {
    const fs = audit.findings.filter((f) => f.ids.includes(q.id));
    const levels = new Set(fs.map((f) => f.level));
    const group = groupOf.get(q.id);
    const priority: ReviewPriority = levels.has('defect') ? 'P1' : levels.has('expert') ? 'P2' : levels.has('concern') ? 'P3' : group !== undefined ? 'P4' : 'P5';
    const codes = fs.map((f) => `${f.category}-${f.level}`);
    if (group !== undefined) codes.push(`C6-G${String(group).padStart(2, '0')}`);
    const notes = fs.map((f) => `${f.category} (${f.level}): ${f.reason}`);
    if (group !== undefined) notes.push(`C6: possible near-duplicate group G${String(group).padStart(2, '0')} (${(audit.nearDuplicateGroups[group - 1] ?? []).join(', ')})`);
    const item = model.byId.get(q.id);
    return {
      n: i + 1,
      id: q.id,
      channel: channelOf.get(q.evidenceTypeId) ?? '?',
      evidenceTypeId: q.evidenceTypeId,
      type: q.type,
      target: targetOf(q),
      shownText: shownText(q),
      placement: item !== undefined && item.kind !== 'unused' ? 'slotted' : 'unplaced',
      priority,
      auditCodes: codes.join(' ') || '—',
      auditNotes: notes,
    };
  });
}

const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
const csv = (s: string): string => `"${s.replace(/"/g, '""')}"`;

const CHANNEL_TITLES: readonly (readonly [string, string])[] = [
  ['domain', 'Interest areas (career evidence: the only answers that decide career groups)'],
  ['construct', 'Thinking preferences (descriptive notes only; never change a career group)'],
  ['facet', 'Work-style preferences (descriptive notes only; never change a career group)'],
  ['learning', 'Learning willingness (reported separately; never used for career fit)'],
  ['experience', 'Experience (information only; never used for career fit)'],
];

export interface SheetInputs {
  readonly model: ItemModel;
  readonly bank: readonly Question[];
  readonly audit: QualityAuditResult;
  readonly config: ReturnType<typeof loadConfig>;
}

function loadConfig(configInput: unknown) {
  const r = validateV2Config(configInput);
  if (!r.ok) throw new Error('Invalid configuration');
  return r.config;
}

export function loadSheetInputs(configInput: unknown, bankInput: unknown): SheetInputs {
  const config = loadConfig(configInput);
  const b = validateQuestionBank(bankInput, config);
  if (!b.ok) throw new Error('Invalid bank');
  const built = buildItemModel(configInput, bankInput);
  if (!built.ok) throw new Error(built.message);
  return { model: built.model, bank: b.bank.questions, audit: runQualityAudit(configInput, bankInput), config };
}

export function renderQuestionSheet(inp: SheetInputs, format: 'markdown' | 'csv'): string {
  const channelOf = new Map(inp.config.evidenceTypes.map((e) => [e.id, e.channel as string] as const));
  const rows = questionSheetRows(inp.model, inp.bank, inp.audit, channelOf);
  if (format === 'csv') {
    const head = ['n', 'id', 'channel', 'type', 'target', 'question_as_shown', 'placement', 'review_priority', 'developer_audit_codes', 'developer_audit_notes', 'relevance_1to4', 'clarity_1to4', 'beginner_level_ok_Y_N', 'single_construct_Y_N', 'fairness_concern_Y_N', 'similarity_group', 'decision_accept_revise_retire_unsure', 'rationale', 'suggested_wording', 'reviewer_id', 'review_date'];
    return `${[head.join(','), ...rows.map((r) => [String(r.n), r.id, r.channel, r.type, r.target, r.shownText, r.placement, r.priority, r.auditCodes, r.auditNotes.join(' || '), '', '', '', '', '', '', '', '', '', '', ''].map(csv).join(','))].join('\n')}\n`;
  }
  const L: string[] = [];
  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.priority] = (counts[r.priority] ?? 0) + 1;
  L.push('# DevTrack V2: expert question review sheet');
  L.push('');
  L.push('**For:** independent content, language and fairness reviewers (see `docs/v2/V2_EXPERT_REVIEW_GUIDE.md` first)');
  L.push('**Generated from the repository** by `node src/v2/cli/reviewSheets.ts questions` (`--csv` gives a spreadsheet version with the same rows).');
  L.push(`**Questions on this sheet:** ${rows.length} (every authored V2 question; all are DRAFT, none reviewed).`);
  L.push('');
  L.push('> The "Developer audit" column comes from a development-team read (`docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`). It is **not** an expert conclusion. It only sets the order of review. Please judge every question yourself, including P5 questions. All decision columns are deliberately empty.');
  L.push('');
  L.push('## Reviewer record (fill in once per sheet)');
  L.push('');
  L.push('| Field | Entry |');
  L.push('|---|---|');
  for (const f of ['Reviewer ID (code assigned by Anna; no names in shared copies)', 'Review role (content / language and accessibility / fairness / measurement)', 'Relevant expertise (one line)', 'Date(s) of review', 'Conflicts of interest (or "none")', 'Questions reviewed (all / range)', 'Sheet version (generator commit or date)']) L.push(`| ${f} | |`);
  L.push('');
  L.push('## Review priority');
  L.push('');
  L.push('| Priority | Meaning | Questions |');
  L.push('|---|---|---|');
  for (const p of ['P1', 'P2', 'P3', 'P4', 'P5'] as ReviewPriority[]) L.push(`| ${p} | ${PRIORITY_MEANING[p]} | ${counts[p] ?? 0} |`);
  L.push('');
  L.push('## Columns to complete');
  L.push('');
  L.push('- **Rel.** relevance of the question to its declared area/construct: 1 not relevant, 2 somewhat, 3 relevant, 4 highly relevant.');
  L.push('- **Clar.** clarity for a beginner college student: 1 unclear, 2 needs major change, 3 minor change, 4 clear.');
  L.push('- **Dec.** decision: **A** accept as is · **R** revise (give wording) · **X** retire · **?** unsure / needs discussion.');
  L.push('- **Rationale / suggested wording:** required for R, X and ?; optional for A.');
  L.push('- Also note, where relevant: double-barrelled, leading, jargon, fairness concern, or "similar to <ID>" (for similarity groups).');
  L.push('');
  for (const [channel, title] of CHANNEL_TITLES) {
    const group = rows.filter((r) => r.channel === channel);
    if (group.length === 0) continue;
    L.push(`## ${title} — ${group.length} questions`);
    L.push('');
    if (channel === 'domain') {
      L.push('Area definitions (provisional, from `careerConfig.ts`):');
      L.push('');
      for (const d of inp.config.domains) L.push(`- \`${d.id}\` **${d.name}**: ${d.description}`);
      L.push('');
    } else if (channel === 'construct' || channel === 'learning') {
      for (const c of inp.config.constructs.filter((c) => (channel === 'learning') === (c.id === 'learning_willingness'))) L.push(`- \`${c.id}\` **${c.name}**: ${c.definition}`);
      L.push('');
    } else if (channel === 'facet') {
      for (const f of inp.config.facets) L.push(`- \`${f.id}\` **${f.name}**: low pole "${f.lowPole}" ↔ high pole "${f.highPole}"`);
      L.push('');
    }
    L.push('| # | ID | Question as shown to the student | Measures | Placed | Developer audit | Rel. | Clar. | Dec. | Rationale / suggested wording |');
    L.push('|---|---|---|---|---|---|---|---|---|---|');
    for (const r of group) L.push(`| ${r.n} | \`${r.id}\` | ${cell(r.shownText)} | ${cell(r.target)} | ${r.placement === 'slotted' ? 'yes' : 'no'} | ${r.priority} ${cell(r.auditCodes)} |  |  |  |  |`);
    L.push('');
  }
  L.push('## Appendix: developer-audit notes for flagged questions');
  L.push('');
  L.push('These explain the codes above. They are a development-team reading, offered as prompts, not conclusions.');
  L.push('');
  for (const r of rows.filter((x) => x.auditNotes.length > 0)) {
    L.push(`- \`${r.id}\` (${r.priority})`);
    for (const n of r.auditNotes) L.push(`  - ${cell(n)}`);
  }
  L.push('');
  L.push('## Disagreements');
  L.push('');
  L.push('Record any question where you disagree with another reviewer or with the developer audit in the disagreement log (`docs/v2/V2_EXPERT_REVIEW_WORKFLOW.md` §5). Do not resolve disagreements by editing this sheet.');
  return `${L.join('\n')}\n`;
}

export function renderCareerProfileSheet(inp: SheetInputs): string {
  const profiles = buildCareerProfiles(inp.config);
  const pairs = buildContrastPairs(profiles);
  const domainName = new Map(inp.config.domains.map((d) => [d.id, `${d.name} (\`${d.id}\`)`] as const));
  const constructName = new Map(inp.config.constructs.map((c) => [c.id, c.name] as const));
  const facet = new Map(inp.config.facets.map((f) => [f.id, f] as const));
  const L: string[] = [];
  L.push('# DevTrack V2: career profile review sheet');
  L.push('');
  L.push('**For:** practitioners in each career family and a careers-guidance professional (decisions #10, RD-5, #11)');
  L.push('**Generated from the repository** by `node src/v2/cli/reviewSheets.ts profiles`. Profiles come from `src/v2/content/careerConfig.ts`; descriptions from `src/v2/content/careerGuide.ts`.');
  L.push('');
  L.push('> These profiles are **provisional design hypotheses**. No practitioner has reviewed them. The R2.1 blueprint table E2 (held outside the repository, RD-10) may differ for some careers. Decision columns are deliberately empty.');
  L.push('');
  L.push('## Why profiles matter');
  L.push('');
  L.push('- A career\'s **core interest areas** are the only evidence that decides its group in the report (for example "promising"). A wrong core area changes results directly.');
  L.push('- **Supporting areas**, **work-style tendencies** and **thinking styles** only add notes; they never change a group.');
  L.push('- Full Stack is **conjunctive**: both core areas must show interest.');
  L.push('');
  L.push('## Reviewer record');
  L.push('');
  L.push('| Field | Entry |');
  L.push('|---|---|');
  for (const f of ['Reviewer ID', 'Role and years of practice', 'Career families you can judge', 'Date(s)', 'Conflicts of interest']) L.push(`| ${f} | |`);
  L.push('');
  L.push('For each item answer **Agree / Change / Unsure** and give a reason for Change or Unsure.');
  L.push('');
  for (const p of profiles) {
    const guide = CAREER_GUIDE.find((g) => g.careerId === p.id);
    L.push(`## ${p.name} (\`${p.id}\`)`);
    L.push('');
    L.push(`- **Description shown to students:** ${guide?.description ?? '(none)'}`);
    L.push(`- **How it differs from close directions:** ${guide?.distinction ?? '(none)'}`);
    L.push('');
    L.push('| Profile element | Current provisional value | Agree / Change / Unsure | Reason or proposed value |');
    L.push('|---|---|---|---|');
    L.push(`| Core interest area(s)${p.conjunctive ? ' — conjunctive (all required)' : ''} | ${p.coreDomains.map((d) => domainName.get(d) ?? d).join('; ')} | | |`);
    L.push(`| Supporting areas (notes only) | ${p.supportingDomains.map((d) => domainName.get(d) ?? d).join('; ') || '—'} | | |`);
    L.push(`| Typical work-style tendencies (notes only) | ${p.facetTendencies.map((t) => { const f = facet.get(t.facetId); return `${f?.name ?? t.facetId}: ${t.pole === 'high' ? f?.highPole : f?.lowPole}`; }).join('; ') || '—'} | | |`);
    L.push(`| Relevant thinking styles (notes only) | ${p.relevantConstructs.map((c) => constructName.get(c) ?? c).join('; ') || '—'} | | |`);
    L.push(`| Student-facing description is accurate and not off-putting | (text above) | | |`);
    L.push(`| "Differs from" text is accurate | (text above) | | |`);
    L.push(`| Anything missing that beginners should know | — | | |`);
    L.push('');
  }
  L.push('## Contrast pairs (careers the assessment must tell apart)');
  L.push('');
  L.push('| Pair | Careers | Interest areas the engine uses to contrast them | Is this the right contrast? | Two situations that would separate them (for scenario writing) |');
  L.push('|---|---|---|---|---|');
  const seenP8 = new Set<string>();
  for (const pr of pairs) {
    if (pr.id.startsWith('P8:')) {
      if (seenP8.has('P8')) continue;
      seenP8.add('P8');
      L.push(`| P8 | Product Management vs. each of 13 implementation careers | product_strategy vs. the career's core area | | (P8 cannot be covered by 2 two-sided scenarios as specified; please advise) |`);
      continue;
    }
    L.push(`| ${pr.id} | ${pr.careers.join(' vs. ')} | ${pr.domainTargets.join(', ')} | | |`);
  }
  L.push('');
  L.push('## Overall questions for practitioners');
  L.push('');
  L.push('1. Are any of the 16 directions too broad, too narrow or overlapping for beginners?');
  L.push('2. Is any important entry-level direction missing?');
  L.push('3. Which pairs are students most likely to confuse, beyond those listed?');
  L.push('4. Do any descriptions imply ability requirements, cost barriers or stereotypes?');
  return `${L.join('\n')}\n`;
}
