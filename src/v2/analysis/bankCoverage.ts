/**
 * DevTrack V2 — question-bank coverage and mapping analysis.
 *
 * Calculates, from the actual bank and configuration, what the bank covers:
 * counts by type, channel and target; rating coverage for every career's
 * mapping; which career pairs the mapping can tell apart; duplicate and
 * near-duplicate candidates; and automatable content flags. It is a REVIEW
 * AID. It never changes the bank, and a clean result does not replace expert
 * content review (V-01) or cognitive interviews (V-02).
 *
 * Two screening limits are engineering choices for flagging items for a
 * human to look at, not measurement thresholds: NEAR_DUPLICATE_SIMILARITY and
 * MAX_QUESTION_WORDS. Changing them changes only what is flagged.
 */
import { validateQuestionBank } from '../config/questionBankValidator.ts';
import { assertValidV2Config } from '../config/validator.ts';
import type { AssessmentForm } from '../contract/formTypes.ts';
import {
  QUESTION_STATUSES,
  QUESTION_TYPES,
  type Question,
  type QuestionBank,
  type QuestionBankIssue,
  type QuestionStatus,
  type QuestionType,
} from '../contract/questionTypes.ts';
import { SCORING_CHANNELS, type CareerDefinition, type ScoringChannel, type V2Config } from '../contract/types.ts';

export const BANK_ANALYSIS_VERSION = 'v2-bank-analysis-0.1';
/** Word-set similarity at or above which two questions are listed for a human to compare. Screening only. */
export const NEAR_DUPLICATE_SIMILARITY = 0.5;
/** Question texts longer than this many words are flagged for a readability check. Screening only. */
export const MAX_QUESTION_WORDS = 30;

export interface TargetCoverage {
  readonly id: string;
  readonly name: string;
  /** Rating questions measuring this target (career-fit evidence, or learning for the reported construct). */
  readonly ratings: number;
  readonly highPoleRatings: number;
  readonly lowPoleRatings: number;
  /** Choice or scenario questions with at least one option measuring this target (descriptive only). */
  readonly descriptiveQuestions: number;
  /** Experience questions about this domain (descriptive only; 0 for non-domains). */
  readonly experienceQuestions: number;
}

export interface CareerCoverage {
  readonly careerId: string;
  readonly name: string;
  readonly primaryDomains: readonly string[];
  readonly secondaryDomains: readonly string[];
  readonly primaryConstructs: readonly string[];
  readonly secondaryConstructs: readonly string[];
  /** Facets whose target is L or H (an M target has no direction). */
  readonly directionalFacets: readonly string[];
  /** Rating questions available in the bank for each part of the mapping. */
  readonly ratings: {
    readonly primaryDomains: number;
    readonly secondaryDomains: number;
    readonly primaryConstructs: number;
    readonly secondaryConstructs: number;
    readonly directionalFacets: number;
  };
  /** Plain statements of anything in the mapping with no rating question. */
  readonly gaps: readonly string[];
}

export type MappingPart = 'primary_domains' | 'secondary_domains' | 'primary_constructs' | 'secondary_constructs' | 'facets';
export const MAPPING_PARTS: readonly MappingPart[] = Object.freeze(['primary_domains', 'secondary_domains', 'primary_constructs', 'secondary_constructs', 'facets'] as const);

export interface CareerPairDistinction {
  readonly firstCareerId: string;
  readonly secondCareerId: string;
  /** Parts of the mapping that differ between the two careers. Empty means identical mappings. */
  readonly differsIn: readonly MappingPart[];
}

export interface DuplicateCandidate {
  readonly firstQuestionId: string;
  readonly secondQuestionId: string;
  readonly kind: 'exact' | 'near';
  /** Shared content words divided by all content words of the two questions (0 to 1). */
  readonly similarity: number;
}

export type ContentFlagKind = 'jargon' | 'academic_record' | 'negated_statement' | 'double_negative' | 'too_long';

export interface ContentFlag {
  readonly questionId: string;
  readonly flag: ContentFlagKind;
  readonly detail: string;
}

export interface MappingIssue {
  readonly subject: string;
  readonly problem: string;
}

export interface BankCoverageReport {
  readonly analysisVersion: string;
  readonly bankSchemaVersion: string | undefined;
  readonly configSchemaVersion: string;
  /** Whether the bank passes the Task 2 validator. When false, only the validation issues are filled in. */
  readonly valid: boolean;
  readonly validationIssues: readonly QuestionBankIssue[];
  /** IDs (or "questions[i]" when no usable ID) of questions with validation issues. */
  readonly invalidQuestions: readonly string[];
  readonly total: number;
  readonly byType: Readonly<Record<QuestionType, number>>;
  readonly byChannel: Readonly<Record<ScoringChannel, number>>;
  readonly byStatus: Readonly<Record<QuestionStatus, number>>;
  readonly domains: readonly TargetCoverage[];
  readonly constructs: readonly TargetCoverage[];
  readonly facets: readonly TargetCoverage[];
  readonly learning: readonly TargetCoverage[];
  readonly careers: readonly CareerCoverage[];
  readonly careerPairs: {
    readonly total: number;
    /** Pairs whose mappings are identical in every part (cannot be told apart by any evidence). */
    readonly identical: readonly CareerPairDistinction[];
    /** Pairs that differ only in interest domains (same thinking and work profile). */
    readonly interestOnly: readonly CareerPairDistinction[];
    /** Pairs with the same primary domains (the main-interest comparison cannot separate them). */
    readonly samePrimaryDomains: readonly CareerPairDistinction[];
    readonly all: readonly CareerPairDistinction[];
  };
  readonly mappingIssues: readonly MappingIssue[];
  readonly duplicates: readonly DuplicateCandidate[];
  readonly contentFlags: readonly ContentFlag[];
}

export interface FormCoverage {
  readonly formId: string;
  readonly formVersion: number;
  readonly total: number;
  readonly byType: Readonly<Record<QuestionType, number>>;
  readonly byChannel: Readonly<Record<ScoringChannel, number>>;
  readonly domains: readonly { readonly id: string; readonly name: string; readonly ratings: number }[];
  readonly constructs: readonly { readonly id: string; readonly name: string; readonly ratings: number }[];
  readonly facets: readonly { readonly id: string; readonly name: string; readonly highPoleRatings: number; readonly lowPoleRatings: number }[];
  readonly learningRatings: number;
  readonly experienceQuestions: number;
  readonly descriptiveQuestions: number;
}

const JARGON = new Set([
  'api', 'apis', 'sql', 'json', 'http', 'https', 'html', 'css', 'javascript', 'python', 'java', 'kubernetes', 'docker',
  'devops', 'backend', 'frontend', 'fullstack', 'database', 'databases', 'algorithm', 'algorithms', 'compiler', 'compile',
  'kernel', 'latency', 'throughput', 'microservice', 'microservices', 'repository', 'git', 'github', 'deploy', 'deployment',
  'pipeline', 'pipelines', 'framework', 'frameworks', 'server', 'servers', 'cpu', 'gpu', 'ram', 'neural', 'regression',
  'classifier', 'tensor', 'cache', 'encryption', 'firewall', 'protocol', 'runtime', 'debugging', 'endpoint', 'endpoints',
  'saas', 'cicd', 'iot', 'ml',
]);
const ACADEMIC = new Set(['marks', 'grade', 'grades', 'gpa', 'cgpa', 'exam', 'exams', 'examination', 'degree', 'degrees', 'qualification', 'qualifications', 'transcript', 'percentile']);
const NEGATED_STEM = /^(i|you)\s+(do not|don't|never|am not|would not|wouldn't|cannot|can't|will not|won't|dislike|hate)\b|\benjoy not\b/i;
const NEGATION = /\b(not|never|no|nobody|nothing|none|neither|nor)\b|n't\b/gi;

/** Words ignored when comparing questions: grammar words and the shared question stems. */
const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'as', 'at', 'by', 'from', 'that', 'this', 'these',
  'those', 'it', 'its', 'is', 'are', 'be', 'been', 'was', 'were', 'so', 'if', 'than', 'then', 'there', 'their', 'them',
  'they', 'what', 'which', 'who', 'how', 'much', 'would', 'you', 'your', 'i', 'me', 'my', 'we', 'our', 'do', 'does', 'did',
  'can', 'could', 'should', 'will', 'enjoy', 'like', 'more', 'most', 'some', 'any', 'all', 'each', 'every', 'other',
  'others', 'one', 'about', 'into', 'out', 'up', 'over', 'before', 'after', 'when', 'while', 'where', 'why', 'rather',
  'just', 'very', 'also', 'such', 'example', 'thing', 'things', 'something', 'someone', 'people', 'app', 'apps', 'not',
  'no', 'none', 'these', 'answer', 'right', 'there', 'choose', 'up', 'two', 'three',
]);

function words(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter((w) => w !== '');
}

function contentWords(text: string): Set<string> {
  return new Set(words(text).map((w) => w.replace(/'s$/, '')).filter((w) => w.length > 2 && !STOPWORDS.has(w)).map((w) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w)));
}

/**
 * What a student reads for a question: context, text and option labels.
 * Experience questions all share the same four answer labels, so only their
 * text is compared.
 */
function fullText(q: Question): string {
  const context = q.type === 'scenario' ? `${q.scenarioContext} ` : '';
  const labels = q.type === 'rating' || q.type === 'experience' ? '' : ` ${q.options.map((o) => o.label).join(' ')}`;
  return `${context}${q.text}${labels}`;
}

function jaccard(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let shared = 0;
  for (const w of a) if (b.has(w)) shared += 1;
  return shared / (a.size + b.size - shared);
}

/** Exact duplicates (same type and identical normalised wording) and near-duplicate candidates. */
export function findDuplicateCandidates(questions: readonly Question[], threshold = NEAR_DUPLICATE_SIMILARITY): DuplicateCandidate[] {
  const prepared = questions.map((q) => ({ q, normalised: words(fullText(q)).join(' '), content: contentWords(fullText(q)) }));
  const out: DuplicateCandidate[] = [];
  for (let i = 0; i < prepared.length; i += 1) {
    for (let j = i + 1; j < prepared.length; j += 1) {
      const a = prepared[i]!;
      const b = prepared[j]!;
      if (a.q.type !== b.q.type) continue;
      if (a.normalised === b.normalised) {
        out.push({ firstQuestionId: a.q.id, secondQuestionId: b.q.id, kind: 'exact', similarity: 1 });
        continue;
      }
      const similarity = jaccard(a.content, b.content);
      if (similarity >= threshold) out.push({ firstQuestionId: a.q.id, secondQuestionId: b.q.id, kind: 'near', similarity });
    }
  }
  return out;
}

/** Automatable beginner-wording checks. Double-barrelled wording and tone still need human review. */
export function findContentFlags(questions: readonly Question[], maxWords = MAX_QUESTION_WORDS): ContentFlag[] {
  const flags: ContentFlag[] = [];
  for (const q of questions) {
    const all = words(fullText(q));
    const jargon = [...new Set(all.filter((w) => JARGON.has(w)))];
    if (jargon.length > 0) flags.push({ questionId: q.id, flag: 'jargon', detail: `Technical term(s): ${jargon.join(', ')}.` });
    const academic = [...new Set(all.filter((w) => ACADEMIC.has(w)))];
    if (academic.length > 0) flags.push({ questionId: q.id, flag: 'academic_record', detail: `Mentions academic records: ${academic.join(', ')}.` });
    if (q.type === 'rating' && NEGATED_STEM.test(q.text)) flags.push({ questionId: q.id, flag: 'negated_statement', detail: 'The statement itself is negated, which can confuse agree/disagree answers.' });
    const negations = q.text.match(NEGATION)?.length ?? 0;
    if (negations >= 2) flags.push({ questionId: q.id, flag: 'double_negative', detail: `${negations} negative words in one question.` });
    const length = words(q.text).length;
    if (length > maxWords) flags.push({ questionId: q.id, flag: 'too_long', detail: `${length} words (screening limit ${maxWords}).` });
  }
  return flags;
}

function emptyCounts<K extends string>(keys: readonly K[]): Record<K, number> {
  return Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
}

function channelLookup(config: V2Config): (q: Question) => ScoringChannel {
  const channels = new Map(config.evidenceTypes.map((e) => [e.id, e.channel]));
  return (q) => channels.get(q.evidenceTypeId) as ScoringChannel;
}

function targetCoverage(id: string, name: string, channel: ScoringChannel, questions: readonly Question[], channelOf: (q: Question) => ScoringChannel): TargetCoverage {
  const ratings = questions.filter((q) => q.type === 'rating' && channelOf(q) === channel && q.measures.targetId === id);
  return {
    id,
    name,
    ratings: ratings.length,
    highPoleRatings: ratings.filter((q) => q.type === 'rating' && q.measures.pole === 'high').length,
    lowPoleRatings: ratings.filter((q) => q.type === 'rating' && q.measures.pole === 'low').length,
    descriptiveQuestions: questions.filter((q) => q.type !== 'rating' && q.type !== 'experience' && channelOf(q) === channel && q.options.some((o) => o.measures?.targetId === id)).length,
    experienceQuestions: channel === 'domain' ? questions.filter((q) => q.type === 'experience' && q.subjectDomainId === id).length : 0,
  };
}

function idsWith(map: Record<string, string>, level: string): string[] {
  return Object.keys(map).filter((k) => map[k] === level);
}

function careerCoverage(career: CareerDefinition, domains: readonly TargetCoverage[], constructs: readonly TargetCoverage[], facets: readonly TargetCoverage[]): CareerCoverage {
  const count = (list: readonly TargetCoverage[], ids: readonly string[]) => ids.reduce((sum, id) => sum + (list.find((t) => t.id === id)?.ratings ?? 0), 0);
  const primaryDomains = idsWith(career.domainTiers, 'P');
  const secondaryDomains = idsWith(career.domainTiers, 'S');
  const primaryConstructs = idsWith(career.constructTiers, 'P');
  const secondaryConstructs = idsWith(career.constructTiers, 'S');
  const directionalFacets = Object.keys(career.facetTargets).filter((f) => career.facetTargets[f] !== 'M');
  const gaps: string[] = [];
  for (const [label, list, ids] of [
    ['main interest area', domains, primaryDomains],
    ['related interest area', domains, secondaryDomains],
    ['main thinking preference', constructs, primaryConstructs],
    ['related thinking preference', constructs, secondaryConstructs],
    ['work preference', facets, directionalFacets],
  ] as const) {
    for (const id of ids) if ((list.find((t) => t.id === id)?.ratings ?? 0) === 0) gaps.push(`No rating question for ${label} "${id}".`);
  }
  return {
    careerId: career.id,
    name: career.name,
    primaryDomains,
    secondaryDomains,
    primaryConstructs,
    secondaryConstructs,
    directionalFacets,
    ratings: {
      primaryDomains: count(domains, primaryDomains),
      secondaryDomains: count(domains, secondaryDomains),
      primaryConstructs: count(constructs, primaryConstructs),
      secondaryConstructs: count(constructs, secondaryConstructs),
      directionalFacets: count(facets, directionalFacets),
    },
    gaps,
  };
}

const sameSet = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((x) => b.includes(x));

/** Which parts of two careers' mappings differ. */
export function compareMappings(a: CareerDefinition, b: CareerDefinition): CareerPairDistinction {
  const differsIn: MappingPart[] = [];
  if (!sameSet(idsWith(a.domainTiers, 'P'), idsWith(b.domainTiers, 'P'))) differsIn.push('primary_domains');
  if (!sameSet(idsWith(a.domainTiers, 'S'), idsWith(b.domainTiers, 'S'))) differsIn.push('secondary_domains');
  if (!sameSet(idsWith(a.constructTiers, 'P'), idsWith(b.constructTiers, 'P'))) differsIn.push('primary_constructs');
  if (!sameSet(idsWith(a.constructTiers, 'S'), idsWith(b.constructTiers, 'S'))) differsIn.push('secondary_constructs');
  if (Object.keys(a.facetTargets).some((f) => a.facetTargets[f] !== b.facetTargets[f])) differsIn.push('facets');
  return { firstCareerId: a.id, secondCareerId: b.id, differsIn };
}

function invalidQuestionLabels(issues: readonly QuestionBankIssue[], bankInput: unknown): string[] {
  const raw = typeof bankInput === 'object' && bankInput !== null && Array.isArray((bankInput as { questions?: unknown }).questions)
    ? (bankInput as { questions: unknown[] }).questions
    : [];
  const labels = new Set<string>();
  for (const issue of issues) {
    const match = /^questions\[(\d+)\]/.exec(issue.path);
    if (match === null) continue;
    const entry = raw[Number(match[1])];
    const id = typeof entry === 'object' && entry !== null ? (entry as { id?: unknown }).id : undefined;
    labels.add(typeof id === 'string' && id !== '' ? id : `questions[${match[1]}]`);
  }
  return [...labels];
}

/**
 * Analyses a question bank against a configuration. The configuration is a
 * trusted dependency (validated here; an invalid one throws a TypeError). The
 * bank is input: an invalid bank produces a report with valid: false and its
 * validation issues instead of counts.
 */
export function analyseQuestionBank(configInput: unknown, bankInput: unknown): BankCoverageReport {
  const config = assertValidV2Config(configInput);
  const validation = validateQuestionBank(bankInput, config);
  const base = {
    analysisVersion: BANK_ANALYSIS_VERSION,
    configSchemaVersion: config.schemaVersion,
    byType: emptyCounts(QUESTION_TYPES),
    byChannel: emptyCounts(SCORING_CHANNELS),
    byStatus: emptyCounts(QUESTION_STATUSES),
  };
  if (!validation.ok) {
    const schema = typeof bankInput === 'object' && bankInput !== null ? (bankInput as { schemaVersion?: unknown }).schemaVersion : undefined;
    return {
      ...base,
      bankSchemaVersion: typeof schema === 'string' ? schema : undefined,
      valid: false,
      validationIssues: validation.issues,
      invalidQuestions: invalidQuestionLabels(validation.issues, bankInput),
      total: 0,
      domains: [], constructs: [], facets: [], learning: [], careers: [],
      careerPairs: { total: 0, identical: [], interestOnly: [], samePrimaryDomains: [], all: [] },
      mappingIssues: [], duplicates: [], contentFlags: [],
    };
  }
  const bank: QuestionBank = validation.bank;
  const questions = bank.questions;
  const channelOf = channelLookup(config);
  const byType = { ...base.byType };
  const byChannel = { ...base.byChannel };
  const byStatus = { ...base.byStatus };
  for (const q of questions) {
    byType[q.type] += 1;
    byChannel[channelOf(q)] += 1;
    byStatus[q.metadata.status] += 1;
  }
  const reportedOnly = new Set(config.evidenceTypes.map((e) => e.reportedConstructId).filter((id): id is string => id !== undefined));
  const domains = config.domains.map((d) => targetCoverage(d.id, d.name, 'domain', questions, channelOf));
  const constructs = config.constructs.filter((c) => !reportedOnly.has(c.id)).map((c) => targetCoverage(c.id, c.name, 'construct', questions, channelOf));
  const facets = config.facets.map((f) => targetCoverage(f.id, f.name, 'facet', questions, channelOf));
  const learning = config.constructs.filter((c) => reportedOnly.has(c.id)).map((c) => targetCoverage(c.id, c.name, 'learning', questions, channelOf));
  const careers = config.careers.map((c) => careerCoverage(c, domains, constructs, facets));

  const all: CareerPairDistinction[] = [];
  for (let i = 0; i < config.careers.length; i += 1) {
    for (let j = i + 1; j < config.careers.length; j += 1) all.push(compareMappings(config.careers[i]!, config.careers[j]!));
  }
  const interestParts = new Set<MappingPart>(['primary_domains', 'secondary_domains']);

  const mappingIssues: MappingIssue[] = [];
  for (const [kind, list] of [['domain', domains], ['construct', constructs], ['facet', facets], ['learning construct', learning]] as const) {
    for (const t of list) if (t.ratings === 0) mappingIssues.push({ subject: `${kind} ${t.id}`, problem: 'No rating question measures it, so it cannot be calculated.' });
  }
  for (const f of facets) {
    if (f.ratings > 0 && (f.highPoleRatings === 0 || f.lowPoleRatings === 0)) mappingIssues.push({ subject: `facet ${f.id}`, problem: 'Statements exist for only one of its two poles.' });
  }
  for (const d of config.domains) {
    if (!config.careers.some((c) => c.domainTiers[d.id] !== undefined)) mappingIssues.push({ subject: `domain ${d.id}`, problem: 'No career maps to it.' });
  }
  for (const c of careers) for (const gap of c.gaps) mappingIssues.push({ subject: `career ${c.careerId}`, problem: gap });

  return {
    ...base,
    bankSchemaVersion: bank.schemaVersion,
    valid: true,
    validationIssues: [],
    invalidQuestions: [],
    total: questions.length,
    byType,
    byChannel,
    byStatus,
    domains,
    constructs,
    facets,
    learning,
    careers,
    careerPairs: {
      total: all.length,
      identical: all.filter((p) => p.differsIn.length === 0),
      interestOnly: all.filter((p) => p.differsIn.length > 0 && p.differsIn.every((part) => interestParts.has(part))),
      samePrimaryDomains: all.filter((p) => !p.differsIn.includes('primary_domains')),
      all,
    },
    mappingIssues,
    duplicates: findDuplicateCandidates(questions),
    contentFlags: findContentFlags(questions),
  };
}

/** Counts what one verified form administers. The form must come from verifyAssessmentForm against this bank. */
export function analyseFormCoverage(form: AssessmentForm, bank: QuestionBank, config: V2Config): FormCoverage {
  const byId = new Map(bank.questions.map((q) => [q.id, q]));
  const questions = form.questions.map((ref) => {
    const q = byId.get(ref.questionId);
    if (q === undefined) throw new TypeError(`analyseFormCoverage: form question "${ref.questionId}" is not in the bank.`);
    return q;
  });
  const channelOf = channelLookup(config);
  const byType = emptyCounts(QUESTION_TYPES);
  const byChannel = emptyCounts(SCORING_CHANNELS);
  for (const q of questions) {
    byType[q.type] += 1;
    byChannel[channelOf(q)] += 1;
  }
  const reportedOnly = new Set(config.evidenceTypes.map((e) => e.reportedConstructId).filter((id): id is string => id !== undefined));
  const ratingCount = (channel: ScoringChannel, id: string, pole?: 'high' | 'low') =>
    questions.filter((q) => q.type === 'rating' && channelOf(q) === channel && q.measures.targetId === id && (pole === undefined || q.measures.pole === pole)).length;
  return {
    formId: form.formId,
    formVersion: form.formVersion,
    total: questions.length,
    byType,
    byChannel,
    domains: config.domains.map((d) => ({ id: d.id, name: d.name, ratings: ratingCount('domain', d.id) })),
    constructs: config.constructs.filter((c) => !reportedOnly.has(c.id)).map((c) => ({ id: c.id, name: c.name, ratings: ratingCount('construct', c.id) })),
    facets: config.facets.map((f) => ({ id: f.id, name: f.name, highPoleRatings: ratingCount('facet', f.id, 'high'), lowPoleRatings: ratingCount('facet', f.id, 'low') })),
    learningRatings: questions.filter((q) => q.type === 'rating' && channelOf(q) === 'learning').length,
    experienceQuestions: byType.experience,
    descriptiveQuestions: questions.filter((q) => q.type !== 'rating' && q.type !== 'experience').length,
  };
}

function countLine(counts: Readonly<Record<string, number>>): string {
  return Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ');
}

/** Plain-text rendering of the bank report and, optionally, form coverage. */
export function renderBankCoverageReport(report: BankCoverageReport, forms: readonly FormCoverage[] = []): string {
  const lines: string[] = [];
  const push = (text = '') => lines.push(text);
  push(`DevTrack V2 question-bank coverage (${report.analysisVersion})`);
  push(`Bank ${report.bankSchemaVersion ?? '(unknown)'}; configuration ${report.configSchemaVersion}.`);
  push('PROVISIONAL: every question is a draft that needs human content, language and fairness review.');
  push();
  if (!report.valid) {
    push(`INVALID BANK: ${report.validationIssues.length} validation issue(s) in ${report.invalidQuestions.length} question(s).`);
    for (const issue of report.validationIssues.slice(0, 50)) push(`  [${issue.code}] ${issue.path}: ${issue.message}`);
    return `${lines.join('\n')}\n`;
  }
  push(`Total questions: ${report.total}`);
  push(`By type: ${countLine(report.byType)}`);
  push(`By channel: ${countLine(report.byChannel)}`);
  push(`By status: ${countLine(report.byStatus)}`);
  push();
  push('Interest domains (rating statements / descriptive questions / experience questions):');
  for (const d of report.domains) push(`  ${d.id.padEnd(26)} ${String(d.ratings).padStart(3)} / ${String(d.descriptiveQuestions).padStart(2)} / ${d.experienceQuestions}`);
  push('Thinking preferences (rating statements / descriptive questions):');
  for (const c of report.constructs) push(`  ${c.id.padEnd(28)} ${String(c.ratings).padStart(3)} / ${c.descriptiveQuestions}`);
  push('Work preferences (high-pole / low-pole statements / descriptive questions):');
  for (const f of report.facets) push(`  ${f.id.padEnd(18)} ${f.highPoleRatings} / ${f.lowPoleRatings} / ${f.descriptiveQuestions}`);
  for (const l of report.learning) push(`Learning (report only) ${l.id}: ${l.ratings} rating statements, ${l.descriptiveQuestions} scenarios.`);
  push();
  push('Career mappings (rating statements available: main areas / related areas / main thinking / related thinking / directional work facets):');
  for (const c of report.careers) {
    const r = c.ratings;
    push(`  ${c.name.padEnd(30)} ${r.primaryDomains} / ${r.secondaryDomains} / ${r.primaryConstructs} / ${r.secondaryConstructs} / ${r.directionalFacets}   main: ${c.primaryDomains.join(' + ')}`);
  }
  push();
  const name = (id: string) => report.careers.find((c) => c.careerId === id)?.name ?? id;
  const pair = (p: CareerPairDistinction) => `${name(p.firstCareerId)} / ${name(p.secondCareerId)}`;
  push(`Career pairs: ${report.careerPairs.total}. Identical mappings: ${report.careerPairs.identical.length}. Same main interest areas: ${report.careerPairs.samePrimaryDomains.length}.`);
  if (report.careerPairs.interestOnly.length > 0) {
    push('Pairs separated ONLY by interest areas (same thinking and work profile):');
    for (const p of report.careerPairs.interestOnly) push(`  ${pair(p)}`);
  }
  push();
  push(`Mapping issues: ${report.mappingIssues.length}`);
  for (const m of report.mappingIssues) push(`  ${m.subject}: ${m.problem}`);
  push(`Duplicate candidates (exact or word similarity >= ${NEAR_DUPLICATE_SIMILARITY}): ${report.duplicates.length}`);
  for (const d of report.duplicates) push(`  ${d.kind} ${d.firstQuestionId} ~ ${d.secondQuestionId} (${d.similarity.toFixed(2)})`);
  push(`Content flags: ${report.contentFlags.length}`);
  for (const f of report.contentFlags) push(`  ${f.questionId} [${f.flag}] ${f.detail}`);
  for (const form of forms) {
    push();
    push(`Form ${form.formId} v${form.formVersion}: ${form.total} questions (${countLine(form.byType)}).`);
    push(`  Interest statements per domain: ${form.domains.map((d) => d.ratings).join(' ')} (${form.domains.filter((d) => d.ratings === 1).length} domains rest on a single statement).`);
    push(`  Thinking statements per construct: ${form.constructs.map((c) => c.ratings).join(' ')}.`);
    push(`  Work statements per facet (high+low): ${form.facets.map((f) => `${f.highPoleRatings}+${f.lowPoleRatings}`).join(' ')}.`);
    push(`  Learning ratings ${form.learningRatings}; experience ${form.experienceQuestions}; descriptive ${form.descriptiveQuestions}.`);
  }
  return `${lines.join('\n')}\n`;
}
