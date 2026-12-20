/**
 * Career recommendation evidence: every direction the report SUGGESTS must rest on interest answers
 * the student actually gave, and the report must name competing careers that share those answers.
 * Synthetic respondents only; this checks the software, not whether the career links are valid.
 */
import { describe, expect, it } from 'vitest';
import { interestRespondent, randomRespondent, runSynthetic, syntheticProfiles, type Respondent } from '../../../src/v2/adaptive/simulation.ts';
import { renderAdaptiveReport } from '../../../src/v2/adaptive/report.ts';
import { engineFor } from './helpers.ts';
import { CONFIG_B, devDraftPolicy } from '../../../src/v2/adaptive/policy.ts';

const RESPONDENTS: readonly (readonly [string, Respondent])[] = [
  ...syntheticProfiles().map((p) => [p.id, p.respondent] as const),
  ...Array.from({ length: 30 }, (_, i) => [`random-${i}`, randomRespondent(`ev${i}`, 0.15, 0.1)] as const),
  ['split', interestRespondent({ ui_frontend: 5, server_apis: 1, ai_applications: 4, ml_modeling: 2 }, 2, 3)],
];

describe('suggested careers rest only on answers the student gave', () => {
  for (const [label, policy] of [['A', undefined], ['B', devDraftPolicy(CONFIG_B)]] as const) {
    it(`configuration ${label}: every suggested direction has answered, supportive core-area evidence`, () => {
      const engine = engineFor('evidence', policy);
      for (const [id, r] of RESPONDENTS) {
        const { report, snapshot } = runSynthetic(engine, id, r);
        if (!report.quality.mayShowLeadingDirections) continue;
        const answeredItems = new Set(snapshot.log.filter((x) => x.status === 'answered').map((x) => x.itemId));
        for (const c of report.careers.filter((x) => x.band === 'stronger' || x.band === 'promising' || x.band === 'possible_alternative')) {
          for (const core of c.coreEvidence) {
            expect(core.answered, `${id}: ${c.name} / ${core.name}`).toBeGreaterThan(0);
            expect(['high', 'leaning_high', 'mixed'], `${id}: ${c.name} / ${core.name}`).toContain(core.status);
            // The answers counted for this core area are real answers in the log, about that area.
            const fromLog = [...answeredItems].filter((itemId) => { const it = engine.model.byId.get(itemId); return it?.kind === 'rating' && it.channel === 'domain' && it.targetId === core.targetId; }).length;
            expect(fromLog, `${id}: ${core.name}`).toBe(core.answered);
          }
          expect(c.missingEvidence, `${id}: ${c.name}`).toEqual([]);
        }
      }
    });
  }

  it('each suggested direction names the competing careers that share its answers', () => {
    const engine = engineFor('evidence');
    const { report } = runSynthetic(engine, 'fs', interestRespondent({ ui_frontend: 5, server_apis: 5 }));
    const fe = report.careers.find((c) => c.careerId === 'frontend-engineer')!;
    expect(fe.sharesEvidenceWith).toContain('Full Stack Engineer');
    const text = renderAdaptiveReport(report).replace(/\s+/g, ' ');
    expect(text).toContain('are in the leading group together because they use the same answers');
  });

  it('a career with no answers in a core area is never suggested', () => {
    const engine = engineFor('evidence');
    const onlyFrontend: Respondent = (item, position, allow) =>
      item.channel === 'domain' && item.targetId !== 'ui_frontend' ? { itemId: item.id, status: 'skipped' } : interestRespondent({ ui_frontend: 5 })(item, position, allow);
    const { report } = runSynthetic(engine, 'fe', onlyFrontend);
    for (const c of report.careers) {
      if (c.coreEvidence.some((e) => e.answered === 0)) expect(['insufficient_evidence', 'less_reflected'], c.name).toContain(c.band);
    }
  });
});
