/**
 * Demonstration readiness: career definitions in the report, honest notes when
 * careers share evidence, explanations that match the actual answers, and the
 * multi-interest / skip / early-stop profiles (synthetic data, software checks only).
 */
import { describe, expect, it } from 'vitest';
import type { AdaptiveResponse } from '../../../src/v2/adaptive/engine.ts';
import type { AdaptiveItem } from '../../../src/v2/adaptive/items.ts';
import { renderAdaptiveReport, sharedLeadingGroups, targetNames, type CareerEntry } from '../../../src/v2/adaptive/report.ts';
import { interestRespondent, randomRespondent, runSynthetic, type Respondent } from '../../../src/v2/adaptive/simulation.ts';
import { CAREER_GUIDE } from '../../../src/v2/content/careerGuide.ts';
import { defaultModel, engineFor } from './helpers.ts';

const leading = (careers: readonly CareerEntry[]): string[] => careers.filter((c) => c.band === 'stronger' || c.band === 'promising').map((c) => c.careerId).sort();

const PROFILES: readonly { id: string; respondent: Respondent; leads: readonly string[] }[] = [
  { id: 'A frontend + user experience', respondent: interestRespondent({ ui_frontend: 5, visual_interaction_design: 5 }), leads: ['frontend-engineer', 'ui-ux-design'] },
  { id: 'B backend + system logic', respondent: interestRespondent({ server_apis: 5, system_design: 4 }), leads: ['backend-engineer', 'systems-architect'] },
  { id: 'C AI + machine learning', respondent: interestRespondent({ ai_applications: 5, ml_modeling: 5 }), leads: ['ai-engineer', 'ml-engineer'] },
  { id: 'D cloud + DevOps + security', respondent: interestRespondent({ cloud_infrastructure: 5, automation_reliability: 5, security_defense: 5 }), leads: ['cloud-engineer', 'cybersecurity', 'devops-platform'] },
  { id: 'E data engineering + analytical', respondent: interestRespondent({ data_pipelines: 5 }, 2, 4), leads: ['data-engineer'] },
  { id: 'F mixed', respondent: interestRespondent({ ui_frontend: 4, data_pipelines: 4, security_defense: 4, product_strategy: 4 }), leads: ['cybersecurity', 'data-engineer', 'frontend-engineer', 'product-management'] },
];

describe('career definitions in the adaptive report', () => {
  it('every one of the 16 careers carries its definition, distinction and exploration step', () => {
    const { report } = runSynthetic(engineFor('defs'), 'all-middle', interestRespondent({}, 3, 3));
    expect(report.careers).toHaveLength(16);
    for (const c of report.careers) {
      const guide = CAREER_GUIDE.find((g) => g.careerId === c.careerId);
      expect(guide, c.careerId).toBeDefined();
      expect(c.description).toBe(guide!.description);
      expect(c.distinction).toBe(guide!.distinction);
      expect(c.tryThis).toBe(guide!.tryThis);
    }
    const text = renderAdaptiveReport(report, { width: 1000 });
    for (const c of report.careers) expect(text).toContain(`What this work involves: ${c.description}`);
  });
});

describe('careers that share evidence', () => {
  it('says so when Frontend, Backend and Full Stack lead together, and not when only Frontend leads', () => {
    const both = runSynthetic(engineFor('fs'), 'fs', interestRespondent({ ui_frontend: 5, server_apis: 5 })).report;
    expect(sharedLeadingGroups(both.careers)).toEqual([['Backend Engineer', 'Frontend Engineer', 'Full Stack Engineer']]);
    expect(renderAdaptiveReport(both, { width: 1000 })).toContain('Backend Engineer, Frontend Engineer, Full Stack Engineer are in the leading group together because they use the same answers.');
    const frontOnly = runSynthetic(engineFor('fs'), 'fe', interestRespondent({ ui_frontend: 5, server_apis: 1 })).report;
    expect(leading(frontOnly.careers)).toEqual(['frontend-engineer']);
    expect(sharedLeadingGroups(frontOnly.careers)).toEqual([]);
    const backOnly = runSynthetic(engineFor('fs'), 'be', interestRespondent({ server_apis: 5, ui_frontend: 1 })).report;
    expect(leading(backOnly.careers)).toEqual(['backend-engineer']);
  });

  it('keeps Full Stack out of the leading group when backend interest is only middling', () => {
    const report = runSynthetic(engineFor('fs'), 'fe5be3', interestRespondent({ ui_frontend: 5, server_apis: 3 })).report;
    expect(leading(report.careers)).toEqual(['frontend-engineer']);
    expect(report.careers.find((c) => c.careerId === 'full-stack-engineer')!.band).not.toBe('stronger');
  });
});

describe('synthetic profiles A-H (software behaviour, not real students)', () => {
  for (const p of PROFILES) {
    it(`${p.id}: the careers built on the high-interest areas lead, and only those`, () => {
      for (const seed of ['demo-1', 'demo-2', 'demo-3']) {
        const { report } = runSynthetic(engineFor(seed), p.id, p.respondent);
        expect(leading(report.careers), `${p.id} / ${seed}`).toEqual([...p.leads].sort());
      }
    });
  }

  it('every evidence count in an explanation matches the answers actually given', () => {
    const model = defaultModel();
    for (const p of [...PROFILES.map((x) => x.respondent), randomRespondent('noisy'), randomRespondent('skippy', 0.6, 0.2)]) {
      const { report, snapshot } = runSynthetic(engineFor('counts'), 'counts', p);
      const tally = (target: string, status: string): number =>
        snapshot.log.filter((r: AdaptiveResponse) => {
          const item: AdaptiveItem | undefined = model.byId.get(r.itemId);
          return item?.channel === 'domain' && item.targetId === target && r.status === status;
        }).length;
      for (const c of report.careers) {
        for (const e of [...c.coreEvidence, ...c.supportingEvidence]) {
          expect(e.answered, `${c.careerId}/${e.targetId}`).toBe(tally(e.targetId, 'answered'));
          expect(e.skipped, `${c.careerId}/${e.targetId}`).toBe(tally(e.targetId, 'skipped'));
          expect(e.notTriedYet, `${c.careerId}/${e.targetId}`).toBe(tally(e.targetId, 'not_tried_yet'));
        }
      }
    }
  });

  it('G skips most questions: careers with no answered core area are "not enough answers", never "less reflected"', () => {
    for (const seed of ['g1', 'g2', 'g3']) {
      const { report } = runSynthetic(engineFor(seed), 'G', randomRespondent(seed, 0.85, 0.05));
      expect(report.skipped).toBeGreaterThan(30);
      for (const c of report.careers) {
        if (c.coreEvidence.every((e) => e.answered === 0)) {
          // No answers: "not enough answers", or "worth exploring" when the student said "not tried yet". Never a negative group.
          expect(['insufficient_evidence', 'worth_exploring'], c.careerId).toContain(c.band);
          if (c.band === 'worth_exploring') expect(c.coreEvidence.some((e) => e.notTriedYet > 0), c.careerId).toBe(true);
        }
        if (c.band === 'less_reflected') expect(c.coreEvidence.some((e) => e.answered > 0), c.careerId).toBe(true);
      }
      const text = renderAdaptiveReport(report, { names: targetNames(engineFor(seed)) });
      expect(text).toContain('You skipped quite a few questions');
    }
  });

  it('H insufficient evidence (stops after 6): areas never asked are missing, not negative', () => {
    const respondent = interestRespondent({ ui_frontend: 5 });
    const { report } = runSynthetic(engineFor('h'), 'H', (item, position, allow) => (position >= 6 ? 'quit' : respondent(item, position, allow)));
    expect(report.questionsPresented).toBe(6);
    const never = report.careers.filter((c) => c.coreEvidence.every((e) => e.answered + e.skipped + e.notTriedYet === 0));
    expect(never.length).toBeGreaterThan(0);
    for (const c of never) expect(c.band, c.careerId).toBe('insufficient_evidence');
    expect(leading(report.careers)).toEqual([]);
  });
});
