# DevTrack V2: Final Assessment-Quality Correction Report

**Date:** 2026-12-20
**Branch:** `v2/development`, HEAD `b87669a` (unchanged)
**Input:** findings F-1 to F-8 in `docs/archive/V2_FINAL_INDEPENDENT_VERIFICATION.md`

**Status:**
- **Provisional.** Nothing here is psychometric validation.
- **No student pilot** has been run. DevTrack V2 is **not** pilot-ready or production-ready.
- **Nothing was committed or pushed.**

> **Who did this work.** The same agent wrote the original code, the verification and these corrections. Every claim below was measured by re-running code, and each "before" figure comes from a copy of the start-of-sprint code whose SHA-256 matches the hash recorded at the start. That is still not independent review.

---

## 1. Summary

| Finding | Severity | Result |
|---|---|---|
| F-1 Random answering still names careers | High | **Reduced, not removed.** Named in 98 → 58 (A) and 112 → 55 (B) of 200 sessions. Random-looking sessions now name nothing. A residual remains that these answers cannot distinguish from a student's (§3.1) |
| F-2 "A little" vs "Very much" counted as a contradiction | Medium | **Fixed.** Contradiction now means "Not at all" against "Quite a lot" or higher. Mixed interest and normal variation are reported, not penalised |
| F-3 Liking both work-style sides counted as a contradiction | Medium | **Fixed.** The two sides are compared separately, and the report describes a mixed preference. Was tentative in 10 of 15 sessions; now 0 of 15 |
| F-4 Explanations quoted the wrong scale | Low | **Fixed.** The wording comes from the items actually answered |
| F-5 The early-sign path was untested | Low | **Fixed.** The mis-titled test was retitled, and a positive test checks the rendered report |
| F-6 Comparison count said four, listed five | Low | **Fixed** in the documents. The two impossible comparisons are named |
| F-7 Expertise is checked for consistency only | Low | **Documented**; not solvable in code |
| F-8 Validator accepts old-style records | Low | **Documented and pinned by tests.** Not removed, because doing so would mean inventing review data (§3.6) |
| §4 Forged consistent history (bank and ledger) | Governance | **Documented** with the external controls it would need. Not solved, and not claimed to be |

**Checks after the changes:**

| Check | Result |
|---|---|
| Full suite | 40 files, **1,278 / 1,278** (was 1,253) |
| V1 tests | 51 / 51 |
| Typecheck, lint and build | exit 0; bundle unchanged (`index-BCVbyWC6.js`, 406.75 kB) |
| Selection and bands | traces, career bands and area statuses for 350 sessions byte-identical before and after |

---

## 2. Reproduction of the reported defects (before any change)

The verification probe was re-run with the same seeds and configurations: engine seed `verify`, profile `r`, respondents `randomRespondent('v' + i)` for i < 200, development policy, configurations A and B.

| Defect | Reported | Reproduced |
|---|---|---|
| F-1 Random sessions naming a leading direction | A 98/200, B 112/200 | **A 98, B 112** (exactly one career named: A 6, B 10) |
| F-2 Selective interest (5 vs 2 by item hash) in 2 / 4 / 6 / 15 areas | limited, limited, inconclusive, inconclusive | **Same** (conflicts 2/15, 4/15, 6/15, 9–10/18) |
| F-3 One clear interest plus both work-style sides endorsed | limited in 10/15 | **10/15 in A and in B** |
| F-4 Contradiction example | always "Not at all" / "Quite a lot" | **Confirmed:** a fixed string in `assessResponseQuality` |
| F-5 Positive early-sign line | untested, still reachable | **Confirmed:** no test asserted it; a probe rendered it in 66/200 random sessions |

## 3. Root causes and changes

### 3.1 F-1: random answering (`src/v2/adaptive/responseQuality.ts`)

**Root cause.** Version 0.1 had one inconsistency signal: two answers about a topic at least 3 points apart (rule Q2). It needed 3 such topics and 30% of topics for "inconclusive". Fewer conflicts gave `limited`, and `limited` still names careers, marked "tentative". Random sessions get only about two answers per topic, so most fell into `limited` and named careers.

**What did not work.** Agreement alone does not separate the groups: random sessions reached 0.77 agreement at the 95th percentile, while noisy-but-consistent respondents were at 0.72 at the 5th percentile, with a minimum of 0.58. And a student who is selective in every area looks the same as random answering on interest items (agreement 0.20–0.25 on interest pairs). Tightening the old threshold would also have suppressed those students. That is exactly F-2.

**Change: two signals, two tiers.**
1. **Genuine contradiction** (`classifyTopicAnswers`): the scale's bottom answer together with an answer above the middle, on the same side of the same topic. No legitimate synthetic respondent produced one (0 in 200 noisy, 23 profiles, 50 selective).
2. **Agreement against chance:** the share of same-topic pairs within one step of each other, compared with what unconnected answers reach by chance. That is (3k − 2)/k², or 13/25 on a 5-point scale; scale arithmetic, not research.
   - **Inconclusive** (new verdict `inconclusive_inconsistent`, rule Q6): at least 6 comparisons, agreement ≤ chance + 0.15, **and** at least one contradiction. Nothing is named, and no early sign is shown.
   - **Tentative** (rule Q6b): low agreement but **no** contradiction, which is how selective interest looks. Directions are shown with a caveat; nothing is withheld.
   - **Tentative** (rule Q7): fewer than 6 comparisons, so consistency could not be checked.

**Why this was chosen.** Three variants were simulated on the same seeds before choosing. This one removed the most names from random sessions without making any consistent, selective or both-sides respondent inconclusive. The margin of 0.15 and the minimum of 6 are provisional developer choices (RQ-1).

**Functions and types changed:**
- `RESPONSE_QUALITY_RULES`: removed `conflictSpread`; added `minComparisonsForAgreementCheck: 6` and `agreementMarginOverChance: 0.15`.
- `ResponseQualityVerdict`: added `inconclusive_inconsistent`.
- `ResponseQualitySignal`: added `answers_do_not_agree`, `answers_vary_within_topics` and `consistency_not_checkable`.
- `ResponseQualityMeasures`: added `mixedTopics`, `variedTopics`, `comparisons`, `agreeingComparisons` and `chanceAgreement`.
- New: `classifyTopicAnswers`, `chanceAgreementFor`, `statementGroups` (replaces `keyedAnswersByTarget`) and `oppositeExample`.
- Changed: `assessResponseQuality`.
- `RESPONSE_QUALITY_VERSION` is now `v2-response-quality-0.2-provisional`.

**Elsewhere:**
- `src/v2/adaptive/report.ts`, `QUALITY_HEADLINE`: a headline for the new verdict. It describes the answers, not the student.
- `src/v2/analysis/pilotMetrics.ts`, `EMPTY_VERDICTS`: the new verdict is counted (M-RQ).

**Not changed:** career bands, target statuses, question selection and the scoring module. Traces, bands and area statuses for 350 sessions are byte-identical before and after (§5).

### 3.2 F-2: mixed interest vs contradiction

**Root cause.** "Not at all" (1) and "A little" (2) were treated alike. A spread of 3 such as 2 vs 5 counted as opposite answers, although "A little" still expresses interest.

**Change.** `classifyTopicAnswers` gives each topic one of four classes:

| Class | Example |
|---|---|
| consistent | within one step |
| varied | e.g. 3 and 5 |
| mixed | e.g. 2 and 5: below and above the middle, without the bottom answer |
| contradictory | 1 together with 4 or 5 |

Only the contradictory class counts as a conflict. Insufficient evidence stays a separate, session-level verdict; single answers are never compared.

**Report (`report.ts`):**
- In `renderAdaptiveReport`, the area line now says either "you rated some activities here much higher than others (mixed interest, not a contradiction)" or "your answers about this area pointed in opposite directions". Before, both cases said "pointed in different directions".
- In `buildAdaptiveReport`, the "explore next" line now makes the same distinction. The response-quality check is computed earlier in that function so the line can use it; its result is unchanged.

### 3.3 F-3: work-style mixed preferences

**Root cause.** Statements on the two sides of a work-style dimension were reverse-keyed onto one scale. Agreeing with both sides (5 and 5) became 5 and 1, which the check read as a contradiction.

**Change (`responseQuality.ts`).** `statementGroups` compares answers only within the same target **and side**. A contradiction on one side (for example "Very much like me" and "Not like me at all" for two "working alone" statements) is still detected.

**Report (`report.ts`), presentation only:**
- new `facetSides`;
- `facetLeanText` gains the `sides` argument: "both … sound like you (a mixed preference, which is common; not a contradiction)" or "neither … clearly sounds like you";
- new `WorkStyleRelation` value `both_sides`, with the text "you described both sides as like you".

Work-style notes still never change a career group.

### 3.4 F-4: explanation wording

**Change.** `oppositeExample` quotes the labels of the items in the contradictory topics:
- interest questions: "Not at all" and "Quite a lot" or higher;
- statements about the student: "Not like me at all" and "Quite like me" or higher;
- when both scales are involved, each is named with its kind of question.

The report forbids percentages, so the finding texts use counts ("within one step in 7 of 15 comparisons"). An existing test caught the first draft, which used percentages.

### 3.5 F-5: early-sign coverage

`releaseSafetyAndHonesty.test.ts`:
- the test that had become "insufficient evidence ⇒ withheld" is **retitled**; its assertions are unchanged;
- a **new positive test** builds a consistent session in which Mobile apps gets one answer and its later questions are skipped. It asserts on the rendered report:
  - the "Early signs…: Mobile Engineering" line;
  - the `EARLY SIGNS -` group and its placement after "OTHER CAREER DIRECTIONS";
  - that the career is absent from "YOUR LEADING DIRECTIONS";
  - the "How firm" sentence.

### 3.6 F-6 to F-8: documentation and validation corrections

- **F-6 comparison count.** `V2_REMAINING_WORK_COMPLETION_REPORT.md` §2 and `V2_QUESTION_BANK_FINAL_STATUS.md` §2.5 now say:
  - nine requested comparisons: three configured (P1, P2, P6), one needing no item, and five unmatched (CP-1 to CP-5);
  - "P7 partly" was wrong and has been removed.
- **Impossible comparisons.**
  - **CP-1:** there is no Data Scientist or Analytics career.
  - **CP-5:** "Software Development" is not a career.

  Both are recorded as owner decisions (add, redefine or drop). No career was added.
- **F-7 expertise.** `V2_REVIEW_INTEGRITY.md` §9.2 and `V2_EXPERT_REVIEW_GUIDE.md` say that the match between a record and the registry is a consistency check only. The registrar attests to expertise and keeps any evidence outside the repository. No credentials were created.
- **F-8 old-style records.**
  - **What the validator does.** Records without a version or rationale still support the content status `reviewed`. The student gate rejects them, and `reviewed` maps to `content_reviewed`, which is below the student release level.
  - **Tests.** Three new tests in `reviewIntegrity.test.ts` pin all of this, including a case where registered test reviewers, a test rule and a test ledger are all present and old-style records still do not qualify.
  - **Why the exception stays.** Removing it in a trial made 418 tests fail, because the shared synthetic fixture uses old-style records. Fixing the fixture would mean inventing review versions and rationales, so the exception was kept and the decision belongs to RD-6.
- **§7 threat model.** `V2_REVIEW_INTEGRITY.md` §9.1 states that someone who can edit both the bank and the review ledger (and the registry and release decisions) can forge a consistent history, and that application-level hashing cannot prevent it. It lists the external controls stronger tamper evidence would need:
  - a protected branch with independent review of the governance files;
  - signed commits;
  - separate custody of the ledger and the released-bank hash;
  - reviewer-signed records;
  - an append-only external log;
  - a release record outside the repository.

  None is implemented. The choice is the proposed decision **RD-16**.

## 4. Before and after: simulation results

**Method.**
- **Before:** version 0.1, re-run from a scratchpad copy of the start-of-sprint `responseQuality.ts` and `report.ts`. Both copies match the recorded start hashes (`3f9d33a3…` and `26856e3e…`), and the copy reproduced the documented 0.1 calibration exactly.
- **After:** the working tree.
- **Data:** all synthetic, with the same seeds before and after.

**F-1 scenarios (complete rendered reports):**

| Measure | A before | A after | B before | B after |
|---|---|---|---|---|
| Any leading direction named | 98 | **58** | 112 | **55** |
| Named without a tentative mark | 32 | 24 | 25 | 19 |
| Named with a tentative mark | 66 | 34 | 87 | 36 |
| Exactly one career named | 6 | 6 | 10 | 4 |
| Early-sign line shown | 29 | 18 | 37 | 18 |
| Inconclusive | 102 | 142 | 84 | 145 |

**Random answers with no skips** (respondents `w0`–`w199`):

| Measure | A before | A after | B before | B after |
|---|---|---|---|---|
| Any leading direction named | 104 | 24 | 115 | 32 |
| Named without a tentative mark | 4 | 4 | 2 | **10** |

**Calibration set** (`calib`, 200 per type): adequate / limited / inconclusive.

| Respondent | A before | A after | B before | B after |
|---|---|---|---|---|
| Random, skips | 30 / 70 / 100 | 19 / 38 / 143 | 28 / 63 / 109 | 18 / 32 / 150 |
| Random, no skips | 7 / 86 / 107 | **10** / 23 / 167 | 8 / 90 / 102 | **17** / 23 / 160 |
| Consistent, ±1 noise | 193 / 7 / 0 | 191 / 9 / 0 | 185 / 15 / 0 | 182 / 18 / 0 |
| Two liked areas, ±1 noise | 200 / 0 / 0 | 196 / 4 / 0 | 200 / 0 / 0 | 195 / 5 / 0 |
| Unusual but consistent | 0 / 200 / 0 | 0 / 200 / 0 | 0 / 200 / 0 | 0 / 200 / 0 |

**Mixed-interest scenarios:** the verification's hash-based respondent, interest 5 or 2 within N areas.

| N areas | Before (A and B) | After (A and B) |
|---|---|---|
| 2 | limited (2 "conflicts") | **adequate**, 0 conflicts |
| 4 | limited (4) | **adequate**, 0 |
| 6 | **inconclusive_contradictory** (6) | limited (answers vary within topics), 0 |
| 15 | inconclusive_contradictory | limited, 0 |

**Picky student:** "Not at all" vs "Very much" inside two areas, consistent elsewhere. Now `limited`, with two genuine contradictions; never inconclusive.

**Mixed work-style scenarios:** one clear interest, both sides of every work-style dimension endorsed.

| | A | B |
|---|---|---|
| Before | adequate 5, limited 10 | adequate 5, limited 10 |
| After | **adequate 15** | **adequate 15** |

Rating both sides low is shown as "neither", with no conflict.

**One opposite answer added to ±1-noise respondents** (200 per configuration):
- Before: adequate 200 in both configurations.
- After: adequate 195 / inconclusive 5 (A) and adequate 193 / inconclusive 7 (B).
- No career is named in any of these, before or after, because the opposite answer already makes the liked area "mixed".

**Reading the results:**
- Random-looking sessions no longer name careers, and names in random sessions fell by about half (with skips) and about three-quarters (without skips).
- **A residual remains.** In 58 and 55 F-1 sessions the answers about each topic happen to agree, and with about two questions per topic they are indistinguishable from a student's. No rule over these answers can remove that residual without also suppressing legitimate students.
- **The F-2 correction raises the "adequate" count for random sessions without skips** (A 7 → 10, B 8 → 17). Sessions whose only differences were "A little" vs "Very much" were tentative before and are adequate now. This trade-off is disclosed, not hidden.

## 5. Verification run

| Command | Exit | Result |
|---|---|---|
| `npm.cmd test` | 0 | 40 files, **1,278 passed**, 0 failed, 0 skipped |
| `npx.cmd vitest run` on the five V1 test files | 0 | 51 passed |
| `npx.cmd tsc --noEmit` | 0 | no output |
| `npm.cmd run lint` | 0 | — |
| `npx.cmd vite build --outDir <scratchpad>/build --emptyOutDir` | 0 | `index-BCVbyWC6.js` 406.75 kB, unchanged (V2 is not in the bundle) |
| Original F-1 probe (same seeds and configurations) | — | §4 |
| Mixed-interest and mixed work-style probes | — | §4 |
| Complete terminal student-report tests (`runAdaptiveAssessment`) | — | existing 3, plus a new random-looking session test |
| Selection and bands, before vs after, 350 sessions | — | SHA-256 of traces, bands and area statuses identical |

**Do the new tests catch the defects?** Each defect was temporarily put back into the source and the relevant tests re-run; then the file was restored and its hash re-checked.

| Defect put back | Tests that failed |
|---|---|
| Spread ≥ 3 counts as a contradiction (old F-2) | 3 |
| The two work-style sides merged and reverse-keyed (old F-3) | 3 |
| Agreement rule disabled (old F-1) | 3 |
| Interest labels always quoted (old F-4) | 3 |
| Early-sign summary line removed (F-5) | 1 |
| Inconclusive verdicts allowed to show names | 5 |

One trial mutation (merging the two work-style sides **without** reverse-keying) passed. That is correct behaviour: on raw answers, "5 and 5" is consistent. The faithful reproduction of the old bug (merging *and* reverse-keying) failed 3 tests.

## 6. Tests added and modified

**Added (25):**
- `tests/v2/adaptive/responseQuality.test.ts`: **21**.
  - Topic classification (7): including mixed vs contradictory, the chance arithmetic, selective interest in 2/4/6/15 areas, mixed-interest report wording, the picky student and insufficient evidence.
  - Work style (4): both sides in A and B, report wording and relation, "neither", and a same-side contradiction.
  - Explanation wording (5): interest scale, statement scale, both scales, and one real session for each scale.
  - Random-looking evidence (5):
    - all 400 F-1 sessions rendered;
    - named careers always rest on two or more supportive core answers;
    - a regression bound of at most 60 named sessions per configuration (measured 58 and 55);
    - consistent respondents never withheld;
    - a complete terminal session.
- `tests/v2/adaptive/releaseSafetyAndHonesty.test.ts`: **1**, the positive early-sign test.
- `tests/v2/reviewIntegrity.test.ts`: **3**, the old-style records tests.

**Modified (1):** `releaseSafetyAndHonesty.test.ts`, the test previously titled "a career supported by one answer is an 'early sign'…". **Title only**; every assertion is unchanged.

**Not weakened.** None of the 17 existing response-quality tests was changed, and they all pass under 0.2. That includes "random-looking answers are mostly marked tentative or inconclusive" (at least 48 of 60), "consistent answers are never flagged as contradictory or insufficient" and "one unusual answer never changes the verdict". No assertion was relaxed and no expected value was edited to match new behaviour.

## 7. Files changed in this sprint

**Source:**
- `src/v2/adaptive/responseQuality.ts`
- `src/v2/adaptive/report.ts`
- `src/v2/analysis/pilotMetrics.ts` (one line)

**Tests:**
- `tests/v2/adaptive/responseQuality.test.ts`
- `tests/v2/adaptive/releaseSafetyAndHonesty.test.ts`
- `tests/v2/reviewIntegrity.test.ts`

**Documents:**
- `docs/v2/V2_RESPONSE_QUALITY.md` (rewritten for 0.2)
- `docs/v2/V2_REVIEW_INTEGRITY.md` (§6 pointer; new §9)
- `docs/v2/V2_EXPERT_REVIEW_GUIDE.md` (one sentence)
- `docs/v2/V2_VALIDATION_METRICS.md` (verdict list)
- `docs/v2/V2_REMAINING_WORK_COMPLETION_REPORT.md` (three marked corrections)
- `docs/v2/V2_QUESTION_BANK_FINAL_STATUS.md` (§2.5 summary)
- this report

**Not changed:**
- V1;
- `package.json` and `tsconfig.json`;
- the question bank and its data;
- reviewer settings (`reviewerRegistry.ts`, `reviewLedger.ts`);
- release decisions (`releaseDecisions.ts`: rule null, no authorisers, no released bank);
- the production release gate;
- the scoring module, selection, bands and thresholds outside the response-quality check;
- `docs/archive/V2_FINAL_INDEPENDENT_VERIFICATION.md`, kept as the audit record.

## 8. Remaining limitations

1. **Random answering is reduced, not eliminated** (§4). A random respondent whose answers happen to agree cannot be told apart from a student with these answers. Removing more needs either more questions per topic or not naming careers under `limited` (RQ-2).
2. **The F-1 and F-2 corrections pull in opposite directions.** Being fair to selective interest lets some random sessions through as adequate. Where to set that balance is a judgement for the owner and the specialist (RQ-1).
3. **Every threshold is provisional:** the contradiction definition, the 0.15 margin, the 6-comparison minimum and the 0.1 thresholds. They were set on synthetic data and have no research basis.
4. **A small cost for legitimate respondents.**
   - 4–5 of 200 consistent "two liked areas" respondents are now tentative.
   - 5–7 of 200 consistent respondents with one opposite answer are now inconclusive. They named no career before either.
5. **Real behaviour is unknown.** Synthetic respondents are not students. Only a consented pilot can show verdict rates, and how students read them (M-RQ).
6. **Review integrity proves consistency, not authenticity** (§3.6 and `V2_REVIEW_INTEGRITY.md` §9.1). The boilerplate-rationale weakness (C2) is still open.
7. **The fixed-form report has no response-quality check.** It makes no leading suggestion; whether it should have the check is an existing open question.

## 9. Decisions still needed from Anna

**Yes, decisions are still needed.** None was made in this sprint.

**Open from earlier work:**
- **RQ-1:** response-quality thresholds, now including Q6, Q6b, Q7 and the contradiction definition.
- **RD-6:** status mapping; this now includes whether content review should require the audit fields (F-8).
- **RD-14:** who registers reviewers, and how the registrar checks expertise (F-7).
- **RD-15:** which bank is released.
- **CP-1 to CP-5:** comparisons. CP-1 and CP-5 name careers that do not exist; CP-2 to CP-4 are unconfigured pairs.
- **#22:** finish-early default.
- Whether the fixed-form report gets the response-quality check.

**New from this sprint (proposed, not decided):**
- **RQ-2:** whether `limited` (tentative) results should name careers.
- **RD-16:** which external tamper-evidence controls are required before real reviews or a pilot.

**Not claimed:** psychometric validation, reliability, validity, fairness, pilot readiness or production readiness. The release gate still admits no student content, because no reviewer, rule, registrar or released bank exists.

## 10. Git state

| | Start | End |
|---|---|---|
| HEAD | `b87669a374549c943fb474c1550acc470c0de4ca` | `b87669a374549c943fb474c1550acc470c0de4ca` |
| Branch | `v2/development` | `v2/development` |
| Staged files | 0 | 0 |
| `git status --short` | 61 entries | 62 entries (this report added) |

**Files changed this sprint.** These are the only files whose SHA-256 differs from the start-of-sprint record (65 files): the 12 listed in §7, plus this new report.

**Files confirmed unchanged:**
- `reviewerRegistry.ts`
- `reviewLedger.ts`
- `releaseDecisions.ts`
- `releaseGate.ts`
- `engine.ts`
- `scoring.ts`
- `package.json`
- `tsconfig.json`
- every V1 file

Nothing was staged, committed, pushed, reset or stashed.
