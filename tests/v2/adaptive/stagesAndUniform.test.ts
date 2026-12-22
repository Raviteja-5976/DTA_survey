/**
 * Terminal output audit: every stage is shown in order (with a reason when a
 * stage has nothing to ask), the question counts add up, and sessions where
 * every area got the same rating say "no clear preference" instead of implying
 * that answers "point elsewhere". Synthetic respondents; software checks only.
 */
import { describe, expect, it } from 'vitest';
import { interestRespondent, type Respondent } from '../../../src/v2/adaptive/simulation.ts';
import { syntheticTypist } from '../../../src/v2/cli/demoSession.ts';
import { runAdaptiveAssessment, type AdaptiveRunOutcome } from '../../../src/v2/cli/adaptiveRunner.ts';
import { defaultModel, engineFor } from './helpers.ts';
import { questionMix } from '../../../src/v2/adaptive/report.ts';

const allSkip: Respondent = (item) => ({ itemId: item.id, status: 'skipped' });
const stopAfter = (n: number, r: Respondent): Respondent => (item, position, allow) => (position >= n ? 'quit' : r(item, position, allow));

const PROFILES: Readonly<Record<string, Respondent>> = {
  'all-low': interestRespondent({}, 1, 1),
  'all-high': interestRespondent({}, 5, 5),
  'all-skip': allSkip,
  mixed: interestRespondent({ ui_frontend: 5, data_pipelines: 4, security_defense: 1, product_strategy: 4 }, 2, 3),
  'early-stop': stopAfter(12, interestRespondent({ ui_frontend: 5 })),
};

async function session(profile: string, seed = 'demo-1'): Promise<{ out: string; outcome: AdaptiveRunOutcome; flat: string }> {
  const engine = engineFor(seed);
  let out = '';
  const outcome = await runAdaptiveAssessment(syntheticTypist(engine, PROFILES[profile]!, (t) => (out += t)), { engine });
  return { out, outcome, flat: out.replace(/\s+/g, ' ') };
}

const stageHeaders = (out: string): string[] => out.split('\n').filter((l) => l.startsWith('--- '));

describe('stage progression in the terminal', () => {
  for (const profile of ['all-low', 'all-high', 'all-skip', 'mixed']) {
    it(`${profile}: all five stages appear once, in order, before the report-only block`, async () => {
      for (const seed of ['demo-1', 'demo-2']) {
        const { out, outcome } = await session(profile, seed);
        const headers = stageHeaders(out);
        expect(headers.map((h) => h.match(/Stage (\d) of 5/)?.[1] ?? 'R'), `${profile}/${seed}`).toEqual(['1', '2', '3', '4', '5', 'R']);
        // Every header announcing questions is followed by questions from that stage, and the counts add up.
        const perStage = outcome.snapshot!.trace.reduce<Record<string, number>>((m, t) => ((m[String(t.stage)] = (m[String(t.stage)] ?? 0) + 1), m), {});
        for (const h of headers) {
          const n = h.match(/Stage (\d) of 5/)?.[1];
          if (n === undefined) continue;
          if (h.includes('no questions needed')) expect(perStage[n] ?? 0, `${profile}/${seed} stage ${n}`).toBe(0);
          else expect(perStage[n] ?? 0, `${profile}/${seed} stage ${n}`).toBeGreaterThan(0);
        }
      }
    });
  }

  it('all-low (seed demo-1) reproduces the owner-observed session: Stage 4 empty and explained, 47 questions', async () => {
    const { out, outcome, flat } = await session('all-low');
    expect(stageHeaders(out)).toContain('--- Stage 4 of 5: no questions needed ---');
    expect(flat).toContain('Your answers so far left nothing for it to compare, so its question allowance moves to Stage 5.');
    const s = outcome.snapshot!;
    const perStage = s.trace.reduce<Record<string, number>>((m, t) => ((m[String(t.stage)] = (m[String(t.stage)] ?? 0) + 1), m), {});
    expect(perStage).toEqual({ '1': 10, '2': 10, '3': 10, '5': 14, report_only: 3 });
    expect(s.presentedCount).toBe(47);
  });

  it('an early stop does not print stages that were never reached', async () => {
    const { out } = await session('early-stop');
    expect(stageHeaders(out).every((h) => !h.includes('no questions needed'))).toBe(true);
    expect(stageHeaders(out).map((h) => h.match(/Stage (\d)/)?.[1])).toEqual(['1', '2']);
  });
});

describe('question counts are internally consistent', () => {
  for (const profile of Object.keys(PROFILES)) {
    it(`${profile}: shown = used for results + information only; used = answered + skipped + not tried yet`, async () => {
      const { outcome, flat } = await session(profile);
      const r = outcome.report!;
      const infoOnly = outcome.snapshot!.trace.filter((t) => t.stage === 'report_only').length;
      expect(r.questionsPresented).toBe(outcome.snapshot!.presentedCount);
      expect(r.scoredPresented + infoOnly).toBe(r.questionsPresented);
      expect(r.answered + r.skipped + r.notTriedYet).toBe(r.scoredPresented);
      // Independent recount by question type from the trace: only interest-area questions feed career groups.
      const shown = outcome.snapshot!.trace.filter((t) => t.stage !== 'report_only').map((t) => defaultModel().byId.get(t.itemId)!);
      const interest = shown.filter((i) => i.channel === 'domain').length;
      const style = shown.filter((i) => i.channel === 'construct' || i.channel === 'facet').length;
      expect(interest + style).toBe(r.scoredPresented);
      const mix = questionMix(r);
      expect([mix.interest, mix.style, mix.infoOnly]).toEqual([interest, style, infoOnly]);
      expect(mix.interestAnswered + mix.interestSkipped + mix.interestNotTried + mix.styleAnswered + mix.styleSkipped).toBe(r.answered + r.skipped + r.notTriedYet);
      expect(flat).toContain(`${interest} about interest areas. Only these decide the career groups below. You answered ${mix.interestAnswered}, skipped ${mix.interestSkipped} and marked ${mix.interestNotTried} as "not tried yet".`);
      if (style > 0) expect(flat).toContain(`${style} about how you think and like to work (${mix.styleAnswered} answered, ${mix.styleSkipped} skipped). These add notes only; they never change a career group.`);
      if (infoOnly > 0) expect(flat).toContain(`${infoOnly} about learning and experience, for your information only.`);
      // The old wording counted thinking and work-style questions as "used for your career results"; it must not return.
      expect(flat).not.toContain('used for your career results');
    });
  }
});

describe('uniform answers give an explicit "no clear preference" outcome', () => {
  it('all-low: no preference stated, no "point elsewhere", no unsuitability or ability judgement', async () => {
    const { outcome, flat } = await session('all-low');
    expect(outcome.report!.uniformPattern).toBe('low');
    expect(outcome.report!.careers.every((c) => c.band === 'less_reflected')).toBe(true); // bands unchanged (R2.1 D6)
    expect(flat).toContain('OVERALL: NO CLEAR PREFERENCE YET. You gave every one of the 15 interest areas the same lower rating');
    expect(flat).toContain('This does not mean any career is unsuitable for you, and it says nothing about your ability.');
    expect(flat).toContain('LESS REFLECTED IN YOUR CURRENT ANSWERS - Lower current interest, the same as every other area - this is not a comparison between careers');
    expect(flat).not.toContain('point elsewhere -');
    expect(flat).not.toContain('Your current answers point elsewhere.');
    // Stated once for the whole group (it was repeated under each of the 16 careers), directly under its heading.
    expect(flat.split('your answers do not point elsewhere either').length - 1).toBe(1);
    expect(flat).toMatch(/LESS REFLECTED IN YOUR CURRENT ANSWERS - Lower current interest, the same as every other area - this is not a comparison between careers What this group means: [\s\S]*?Next step: Every area received the same lower rating, so your answers do not point elsewhere either\./);
    const group = flat.slice(flat.indexOf('LESS REFLECTED IN YOUR CURRENT ANSWERS - Lower'));
    for (const c of outcome.report!.careers) expect(group, c.name).toContain(`${c.name} What this work involves:`);
  });

  it('all-high: says the report cannot tell which area is preferred', async () => {
    const { outcome, flat } = await session('all-high');
    expect(outcome.report!.uniformPattern).toBe('high');
    // Changed 2026-12-20 (response-quality check): the uniform-high report no longer lists careers as
    // leading (audit finding M-4), so the sentence now ends by saying no direction is suggested.
    expect(flat).toContain('the same high rating, so this report cannot tell which of them you prefer most and suggests no direction.');
    expect(outcome.report!.quality.verdict).toBe('no_clear_preference');
    expect(flat).toContain('Leading directions: none suggested');
    expect(flat).not.toContain('These directions are where your current answers point');
  });

  it('mixed and all-skip sessions get no uniform outcome; insufficient evidence stays separate from lower interest', async () => {
    const mixed = await session('mixed');
    expect(mixed.outcome.report!.uniformPattern).toBeNull();
    expect(mixed.flat).not.toContain('NO CLEAR PREFERENCE');
    expect(mixed.flat).toContain('Your current answers point elsewhere.');
    const skip = await session('all-skip');
    expect(skip.outcome.report!.uniformPattern).toBeNull();
    expect(skip.flat).not.toContain('NO CLEAR PREFERENCE');
    expect(skip.outcome.report!.careers.every((c) => c.band === 'insufficient_evidence')).toBe(true);
    expect(skip.flat).toContain('Less reflected in your current answers: none');
  });

  it('draft labels are preserved in every profile', async () => {
    for (const profile of Object.keys(PROFILES)) {
      const { out, outcome } = await session(profile);
      // A student who stops sees one more question (the one they typed q at); it is not counted as presented.
      const stoppedAtShownQuestion = outcome.end === 'stopped_early' ? 1 : 0;
      expect(out.split('[DRAFT - not reviewed by experts]').length - 1, profile).toBe(outcome.snapshot!.presentedCount + stoppedAtShownQuestion);
    }
  });
});
