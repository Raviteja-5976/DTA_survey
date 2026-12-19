/**
 * Task 8 — results report and plain-text rendering.
 */
import { describe, expect, it } from 'vitest';
import { CAREER_GUIDE, COMPARISON_PAIRS, RELATED_CAREER_GROUPS } from '../../src/v2/content/careerGuide.ts';
import type { EvidenceProfile } from '../../src/v2/contract/evidenceTypes.ts';
import type { Question } from '../../src/v2/contract/questionTypes.ts';
import type { AdministrationContext, AssessmentSession } from '../../src/v2/contract/sessionTypes.ts';
import { buildEvidenceProfile } from '../../src/v2/evidence/evidenceProfile.ts';
import { exploreCareers } from '../../src/v2/matching/careerExploration.ts';
import { buildAssessmentReport } from '../../src/v2/reporting/report.ts';
import { renderReportText, wrapText } from '../../src/v2/reporting/renderText.ts';
import { abandonSession, recordResponse, startSession } from '../../src/v2/session/administration.ts';
import { answerFor, completedSession, sampleContext, type Pick } from './fixtures/sampleAdministration.ts';

const OPTIONS = { groups: RELATED_CAREER_GROUPS, pairs: COMPARISON_PAIRS };
const GUIDE = { careers: CAREER_GUIDE };
const short = sampleContext('short');
const full = sampleContext('full');

function sessionFor(context: AdministrationContext, picks: Record<string, Pick>, rest: Pick, other: (q: Question) => Pick | 'skip' = () => 'top'): AssessmentSession {
  return completedSession(context, (q) => (q.type === 'rating' ? (picks[q.measures.targetId] ?? rest) : other(q)));
}

function reportFor(context: AdministrationContext, session: AssessmentSession) {
  const evidence = buildEvidenceProfile(context, session);
  return { evidence, report: buildAssessmentReport(evidence, exploreCareers(context.config, evidence, OPTIONS), GUIDE) };
}

const frontendLike = { ui_frontend: 'top', visual_interaction_design: 'top', user_empathy: 'top', creative_thinking: 'top', output_visibility: 'top' } as const;
const frontend = reportFor(short, sessionFor(short, frontendLike, 'bottom'));

describe('buildAssessmentReport — content', () => {
  it('marks the report as experimental and accounts for every question', () => {
    const { report, evidence } = frontend;
    expect(report.experimental).toBe(true);
    expect(report.status).toBe('complete');
    expect(report.notice.join(' ')).toMatch(/EXPERIMENTAL PROTOTYPE/);
    expect(report.summary.total).toBe(short.questions.length);
    expect(report.summary.answered + report.summary.skipped + report.summary.unanswered).toBe(report.summary.total);
    expect(report.provenance.sessionId).toBe(evidence.provenance.sessionId);
    expect(report.provenance.formId).toBe('sample-short');
  });

  it('lists connected directions with explanations taken from the evidence', () => {
    const names = frontend.report.careers.connected.map((c) => c.careerId);
    expect(names).toContain('frontend-engineer');
    const fe = frontend.report.careers.connected.find((c) => c.careerId === 'frontend-engineer')!;
    expect(fe.whyItAppears.some((t) => t.includes('building web pages and apps'))).toBe(true);
    expect(fe.whatDiffers.length).toBeGreaterThan(0);
    expect(fe.tryThis.length).toBeGreaterThan(0);
    expect(fe.distinction.length).toBeGreaterThan(0);
  });

  it('lists every one of the 16 directions in exactly one category', () => {
    const c = frontend.report.careers;
    const all = [...c.connected.map((s) => s.name), ...c.mixedSignals.map((s) => s.name), ...c.notConnected, ...c.insufficientEvidence];
    expect(all).toHaveLength(16);
    expect(new Set(all).size).toBe(16);
  });

  it('never shows scores, percentages or ranks in the rendered text', () => {
    const text = renderReportText(frontend.report);
    expect(text).not.toMatch(/%/);
    expect(text).not.toMatch(/\b\d+\s*\/\s*\d+\b/);
    // Version labels in the reference line are the only decimals allowed.
    expect(text.slice(0, text.indexOf('Reference:'))).not.toMatch(/\d\.\d/);
    expect(text).not.toMatch(/score\s*[:=]/i);
    expect(text).not.toMatch(/\b(rank(ed)?|#1|best match|top match)\b/i);
    expect(text).toMatch(/not best first/);
  });

  it('keeps learning and experience separate and never treats "not tried yet" as negative', () => {
    const { report } = frontend;
    expect(report.learning).toHaveLength(1);
    expect(report.learning[0]!.detail).toMatch(/never changes which careers are suggested/);
    expect(report.experience).toHaveLength(2);
    // answerFor picks the first experience option, which is "not_tried_yet".
    for (const line of report.experience) expect(line.detail).toMatch(/never counted against you/);
    const text = renderReportText(report);
    expect(text).toMatch(/LEARNING \(SHOWN SEPARATELY\)/);
    expect(text).toMatch(/WHAT YOU HAVE TRIED \(SHOWN SEPARATELY\)/);
  });

  it('gives the same career categories whatever the learning and experience answers', () => {
    const low = reportFor(full, sessionFor(full, { ...frontendLike, learning_willingness: 'bottom' }, 'bottom', () => 'top'));
    const high = reportFor(full, sessionFor(full, { ...frontendLike, learning_willingness: 'top' }, 'bottom', (q) => (q.type === 'experience' ? 'skip' : 'top')));
    expect(high.report.careers).toEqual(low.report.careers);
    expect(high.report.learning[0]!.detail).not.toEqual(low.report.learning[0]!.detail);
  });

  it('adds the single-statement limitation only when an area rests on one statement', () => {
    expect(frontend.report.limitations.some((l) => l.includes('only one statement'))).toBe(true);
    const fullReport = reportFor(full, sessionFor(full, frontendLike, 'bottom')).report;
    expect(fullReport.limitations.some((l) => l.includes('only one statement'))).toBe(false);
  });

  it('reports skipped areas as missing information, not as low interest', () => {
    const picks: Record<string, Pick> = frontendLike;
    const skipped = completedSession(short, (q) => {
      if (q.type !== 'rating') return 'top';
      return q.measures.targetId === 'ai_applications' ? 'skip' : (picks[q.measures.targetId] ?? 'bottom');
    });
    const { report } = reportFor(short, skipped);
    expect(report.missingInformation).toContain('Building with existing AI tools: You skipped the question(s) about this.');
    expect(report.interests.noInformation.some((l) => l.id === 'ai_applications')).toBe(true);
    expect(report.interests.leaningAway.some((l) => l.id === 'ai_applications')).toBe(false);
    expect(frontend.report.interests.leaningAway.some((l) => l.id === 'ai_applications')).toBe(true);
    expect(report.limitations.some((l) => l.includes('not treated as low interest'))).toBe(true);
  });

  it('says plainly when no direction is suggested', () => {
    const { report } = reportFor(short, sessionFor(short, {}, 'middle'));
    expect(report.careers.connected).toHaveLength(0);
    expect(report.careers.mixedSignals).toHaveLength(0);
    expect(report.nextSteps.some((s) => s.includes('did not point clearly toward any direction'))).toBe(true);
    expect(report.related).toHaveLength(0);
  });

  it('shows related groups and pairs only when one of their members is suggested', () => {
    const relevant = new Set([...frontend.report.careers.connected, ...frontend.report.careers.mixedSignals].map((c) => c.name));
    expect(frontend.report.related.length).toBeGreaterThan(0);
    for (const section of frontend.report.related) {
      expect([...relevant].some((name) => section.title.includes(name.split(' ')[0]!))).toBe(true);
      expect(section.statement.startsWith('These ')).toBe(true);
      expect(section.details.length).toBeGreaterThan(0);
    }
  });

  it('describes Product Management without requiring programming', () => {
    const pm = CAREER_GUIDE.find((g) => g.careerId === 'product-management')!;
    expect(pm.description + pm.distinction + pm.notes.join(' ')).toMatch(/does not necessarily require programming/);
  });
});

describe('buildAssessmentReport — status and safety', () => {
  it('reports an abandoned session as abandoned using only given answers', () => {
    let session = startSession(short, 'sess_abandon');
    const recorded = recordResponse(short, session, answerFor(short.questions[0]!, 'top'));
    if (!recorded.ok) throw new Error('record failed');
    session = recorded.session;
    const abandoned = abandonSession(short, session);
    if (!abandoned.ok) throw new Error('abandon failed');
    const { report } = reportFor(short, abandoned.session);
    expect(report.status).toBe('abandoned');
    expect(report.summary.answered).toBe(1);
    expect(report.summary.unanswered).toBe(short.questions.length - 1);
    expect(report.summary.statusText).toMatch(/stopped before the end/);
  });

  it('reports an in-progress session as incomplete', () => {
    const session = startSession(short, 'sess_open');
    const { report } = reportFor(short, session);
    expect(report.status).toBe('incomplete');
    expect(report.careers.connected).toHaveLength(0);
    expect(report.careers.insufficientEvidence).toHaveLength(16);
  });

  it('rejects an exploration built from a different session', () => {
    const other = buildEvidenceProfile(short, completedSession(short, () => 'middle'));
    const otherSession = { ...other, provenance: { ...other.provenance, sessionId: 'sess_other' } } as EvidenceProfile;
    const exploration = exploreCareers(short.config, otherSession, OPTIONS);
    expect(() => buildAssessmentReport(frontend.evidence, exploration, GUIDE)).toThrow(TypeError);
  });

  it('rejects a guide that lacks a suggested career', () => {
    const exploration = exploreCareers(short.config, frontend.evidence, OPTIONS);
    expect(() => buildAssessmentReport(frontend.evidence, exploration, { careers: [] })).toThrow(TypeError);
  });

  it('returns frozen, deterministic output', () => {
    const again = reportFor(short, sessionFor(short, frontendLike, 'bottom')).report;
    expect(again).toEqual(frontend.report);
    expect(Object.isFrozen(frontend.report)).toBe(true);
    expect(Object.isFrozen(frontend.report.careers.connected)).toBe(true);
    expect(Object.isFrozen(frontend.report.careers.connected[0]!.whyItAppears)).toBe(true);
    expect(renderReportText(again)).toBe(renderReportText(frontend.report));
  });
});

describe('renderReportText and wrapText', () => {
  it('wraps to the requested width with indentation', () => {
    const lines = wrapText('one two three four five six seven eight nine ten', 20, '  ', '  ');
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(20);
    expect(lines[0]!.startsWith('  one')).toBe(true);
    expect(lines.slice(1).every((l) => l.startsWith('    '))).toBe(true);
    expect(wrapText('', 20)).toEqual([]);
  });

  it('keeps every rendered line within the width and uses plain ASCII', () => {
    for (const width of [60, 78]) {
      const text = renderReportText(frontend.report, width);
      for (const line of text.split('\n')) expect(line.length).toBeLessThanOrEqual(width);
    }
    expect(renderReportText(frontend.report)).toMatch(/^[\x09\x0a\x20-\x7e]*$/);
  });

  it('renders the sections in the documented order', () => {
    const text = renderReportText(frontend.report);
    const order = ['EXPERIMENTAL PROTOTYPE', 'DIRECTIONS TO EXPLORE', 'DIRECTIONS THAT ARE EASY TO CONFUSE', 'WHAT YOU MIGHT ENJOY', 'HOW YOU LIKE TO THINK', 'HOW YOU LIKE TO WORK', 'LEARNING (SHOWN SEPARATELY)', 'WHAT YOU HAVE TRIED (SHOWN SEPARATELY)', 'PLEASE KEEP IN MIND', 'NEXT STEPS'];
    const positions = order.map((h) => text.indexOf(h));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});
