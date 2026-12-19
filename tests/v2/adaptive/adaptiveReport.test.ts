/**
 * Adaptive report: completeness, ordering, wording rules, report-only sections.
 */
import { describe, expect, it } from 'vitest';
import { LIMITATIONS_PARAGRAPH, PROVISIONAL_NOTICE, renderAdaptiveReport, targetNames, traceReason } from '../../../src/v2/adaptive/report.ts';
import { BAND_ORDER } from '../../../src/v2/adaptive/scoring.ts';
import { interestRespondent, randomRespondent, runSynthetic, syntheticProfiles } from '../../../src/v2/adaptive/simulation.ts';
import { engineFor } from './helpers.ts';

/** Fixed disclaimer sentences may contain negated claim words; everything else may not. */
function stripApprovedDisclaimers(text: string): string {
  const flat = (t: string): string => t.replace(/\s+/g, ' ');
  // "not ranked" is the D7-required note; the other two are the fixed disclaimers.
  const allowed = [LIMITATIONS_PARAGRAPH, PROVISIONAL_NOTICE, 'listed alphabetically within each group, not ranked'];
  return allowed.reduce((t, phrase) => t.split(flat(phrase)).join(''), flat(text));
}

const FORBIDDEN = [/%/, /\bpercent/i, /\bscore/i, /probabilit/i, /\baccura/i, /your career is/i, /\bpredict/i, /\bvalidated\b/i, /guarantee/i, /best career/i, /\bmatch\b/i, /\brank(ed|ing)?\b(?! *$)/i];

describe('adaptive report', () => {
  const engine = engineFor('report');
  const names = targetNames(engine);

  it('always lists all 16 careers and all 15 areas, grouped by band in D6 order and alphabetical within a band', () => {
    for (const profile of syntheticProfiles()) {
      const r = runSynthetic(engine, profile.id, profile.respondent);
      expect(r.report.careers).toHaveLength(16);
      expect(r.report.domains).toHaveLength(15);
      for (let i = 1; i < r.report.careers.length; i += 1) {
        const a = r.report.careers[i - 1]!;
        const b = r.report.careers[i]!;
        const order = BAND_ORDER.indexOf(a.band) - BAND_ORDER.indexOf(b.band);
        expect(order).toBeLessThanOrEqual(0);
        if (order === 0) expect(a.name.localeCompare(b.name)).toBeLessThan(0);
      }
      const text = renderAdaptiveReport(r.report, { names });
      for (const c of r.report.careers) expect(text).toContain(c.name);
      for (const d of r.report.domains) expect(text).toContain(d.name);
    }
  });

  it('contains no scores, percentages, probabilities or verdict wording outside the fixed disclaimers', () => {
    for (let s = 0; s < 10; s += 1) {
      const r = runSynthetic(engineFor(`w-${s}`), 'random', randomRespondent(`w-${s}`, 0.2, 0.2));
      const text = stripApprovedDisclaimers(renderAdaptiveReport(r.report, { names, includeTrace: true }));
      for (const pattern of FORBIDDEN) expect(text, String(pattern)).not.toMatch(pattern);
    }
  });

  it('includes the limitations paragraph, the provisional notice and the alphabetical-order note', () => {
    const r = runSynthetic(engine, 'ui', interestRespondent({ ui_frontend: 5 }));
    const text = renderAdaptiveReport(r.report, { names });
    expect(text).toContain(LIMITATIONS_PARAGRAPH.slice(0, 40));
    expect(text).toContain('PROVISIONAL PROTOTYPE');
    expect(text).toContain('listed alphabetically within each group, not ranked');
    expect(text).toContain('Development policy "dev-draft" is active');
  });

  it('explains leading directions with evidence, sensitivity and a suggestion', () => {
    const r = runSynthetic(engine, 'ui', interestRespondent({ ui_frontend: 5 }));
    const fe = r.report.careers.find((c) => c.careerId === 'frontend-engineer')!;
    expect(fe.band).toBe('stronger');
    expect(fe.reasons.join(' ')).toMatch(/Building web pages and apps.*higher interest.*answers/);
    expect(fe.sensitivity).toBeDefined();
    expect(fe.suggestion.length).toBeGreaterThan(10);
    expect(fe.sharesEvidenceWith).toContain('Full Stack Engineer');
    const fs = r.report.careers.find((c) => c.careerId === 'full-stack-engineer')!;
    expect(fs.reasons.join(' ')).toContain('needs interest in all of its 2 core areas');
  });

  it('labels learning and experience as not used for career results', () => {
    const r = runSynthetic(engine, 'ui', interestRespondent({ ui_frontend: 5 }));
    expect(r.report.learning).toHaveLength(2);
    expect(r.report.experience).toHaveLength(1);
    const text = renderAdaptiveReport(r.report, { names });
    expect(text).toContain('LEARNING (for your information only; not used for any career result)');
    expect(text).toContain('describes experience only, not ability');
  });

  it('shows insufficient evidence separately and states an early stop honestly', () => {
    const r = runSynthetic(engine, 'stop', (item, p, allow) => (p >= 8 ? 'quit' : interestRespondent({ ui_frontend: 5 })(item, p, allow)));
    const text = renderAdaptiveReport(r.report, { names });
    expect(text).toContain('You stopped early, after 8 questions');
    expect(text).toContain('INSUFFICIENT EVIDENCE - Not enough answers to say');
    expect(text).toContain('never as a negative');
  });

  it('flags uniform answers with the D4 low-differentiation note and mixed areas', () => {
    const middle = runSynthetic(engine, 'middle', interestRespondent({}, 3, 3));
    expect(middle.report.flags.lowDifferentiation).toBe(true);
    // The redundant "You rated most areas the same way" line was replaced by the exact statement (all 15 areas).
    const flat = renderAdaptiveReport(middle.report, { names }).replace(/\s+/g, ' ');
    expect(flat).toContain('OVERALL: NO CLEAR PREFERENCE YET. You gave every one of the 15 interest areas the same middle rating');
    expect(flat).not.toContain('most areas');
    const contradictory = syntheticProfiles().find((p) => p.id === 'contradictory')!;
    const mixed = runSynthetic(engine, 'c', contradictory.respondent);
    expect(mixed.report.flags.mixedDomains.length).toBeGreaterThan(0);
  });

  it('names the two careers, not internal pair codes, when explaining a contrast question', () => {
    const r = runSynthetic(engine, 'fs', interestRespondent({ ui_frontend: 5, server_apis: 5 }));
    const contrast = r.report.trace.filter((t) => t.priorityClass === 'contrast_domain' || t.priorityClass === 'contrast_facet');
    expect(contrast.length).toBeGreaterThan(0);
    for (const t of contrast) {
      const reason = traceReason(t, names);
      expect(reason).not.toMatch(/\bP\d/);
      expect(reason).toMatch(/Full Stack Engineer/);
    }
  });

  it('gives a plain reason for every question in the trace', () => {
    const r = runSynthetic(engine, 'random', randomRespondent('trace', 0.2, 0.2));
    for (const t of r.report.trace) expect(traceReason(t, names).length).toBeGreaterThan(10);
  });
});
