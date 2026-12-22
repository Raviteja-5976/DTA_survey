# DevTrack V2: question bank audit against R2.1 (read-only)

**Date:** 2026-12-19
**Repository:** `devtrack-career-intelligence-engine (5)`, branch `v2/development`, HEAD `11c5030`
**Method:** read-only probes, run from a scratch folder, that import the repository's own bank builders and JSON files. They write nothing to the repository. Before and after the audit: `git status` lists the same 56 untracked files, there is no diff and HEAD is unchanged.
**Comparison sources:** the R2.1 blueprint (sections C2–C4 and E3) and the R2.1 Audit and Simulation Report.

---

## 1. Exact count of unique authored questions

| Source | Role | Items | Unique IDs | Unique full items* | Unique stems |
|---|---|---|---|---|---|
| `data/questions.json` | **V1** live bank | 30 | 30 | 30 | 30 |
| `src/v2/content/sampleQuestionBank.ts` (first 72) and `bankExpansion.ts` (148 more) | **V2** sample bank | 220 | 220 | 220 | 209 |
| `tests/v2/fixtures/syntheticQuestionBank.ts` | Test fixture, not student content | 10 | 10 | 10 | 10 |

\* A full item is the scenario, stem and option labels together.

- **Total unique authored questions for students: 250** (30 in V1 + 220 in V2).
  - No question text appears in both V1 and V2.
  - Counted by stem only, there are 239 unique questions. The difference is 11 V2 items that reuse a generic stem with different options, for example 7 items asking "Which of these sounds more interesting to you?" (see section 4).
  - The 10 synthetic fixture items are test data and are not counted.
- **No other question source exists.**
  - `docs/archive/QUESTION_REDESIGN_PROPOSAL.md` contains reworded versions of the same 30 V1 questions. It is not a separate bank.
  - The repository has no `question.json`. The file is `data/questions.json`.
- **V2 breakdown** by evidence type and format:

| Evidence type | Rating | Single-select | Multi-select | Scenario | Experience | Total |
|---|---|---|---|---|---|---|
| Interest (domain) | 90 | 14 | 3 | 2 | – | 109 |
| Thinking (construct) | 40 | – | 1 | 5 | – | 46 |
| Work preference (facet) | 36 | – | – | 6 | – | 42 |
| Learning willingness | 5 | – | – | 3 | – | 8 |
| Experience | – | – | – | – | 15 | 15 |
| **Total** | **171** | **14** | **4** | **16** | **15** | **220** |

All 220 V2 items are `status: draft`, `pool: core`, `version: 1`. None has been reviewed by a person; each rubric starts "PROVISIONAL sample item".

## 2. Why `data/questions.json` contains only 30 questions

It holds only 30 because it is the **V1** bank, built and frozen to a fixed V1 design. It is not part of the V2 or R2.1 effort.

- **The size is part of the V1 design.** V1 asks 14 common questions, then picks 6 of 16 adaptive questions, so each student answers 20 from a bank of 30. The constants are in `src/types/contract.ts:92-99` (`ASSESSMENT_QUOTAS`), and the JSON file repeats them in its `quotas` block.
- **Code and tests require exactly 30.**
  - The engine refuses to start if the count differs (`src/engine/assessmentEngine.ts:288-293`).
  - `tests/questionBank.test.ts:12-24` asserts a length of 30.
  - Adding questions to V1 would therefore break V1, and V1 must not be modified.
- **It has never changed.** The file dates from the initial commit (`60012c5`) and has not been edited since.
- **V2 content is stored elsewhere.** It lives in TypeScript under `src/v2/content/`, and nothing in V2 reads `data/questions.json`.
- **The two banks use different models.**
  - V1 has 4 weighted options per question, 12 dimensions and 10 careers.
  - V2 has 15 domains, 8 constructs, 6 facets and 16 careers.
  - V1 questions cannot be moved into V2 without being rewritten.

## 3. Repository against the R2.1 320-item target (blueprint section C4)

| R2.1 slot | R2.1 target | In V2 now (fits the slot) | Gap |
|---|---|---|---|
| Domain ratings (12 × 15) | 180 | 90 (6 × 15) | **−90** |
| Domain reserve ratings | 17 | 0 | −17 (assigned only after cognitive interviews) |
| Contrastive scenario single-select (P1–P8 × 2 wordings) | 16 | 0 that meet the specification† | **−16** |
| Construct ratings (6 × 8) | 48 | 40 (5 × 8) | **−8** |
| Facet ratings (6 × 6) | 36 | 36 | 0 by count‡ |
| Learning-willingness ratings | 6 | 5 | −1 |
| Experience single-select (one per domain) | 15 | 15 | 0 by count§ |
| Experience multi-select checklists | 2 | 0 | −2 |
| **Total** | **320** | **186** | **−134** |

**Items outside the R2.1 allocation:** 34 V2 items have no R2.1 slot (186 + 34 = 220):
- 17 domain choice items (14 single-select, 3 multi-select) and 2 domain scenarios;
- 6 construct choice and scenario items;
- 6 facet scenarios;
- 3 learning scenarios.

R2.1 allocates no scenario or choice items to constructs, facets or learning, and these 34 items feed no career result.

**Notes to the table:**
- † **Contrastive scenarios.** The `cmp_*` items are early drafts for some contrast pairs:
  - one wording each for P1, P2, P3, P4 and P7;
  - one shared item (`cmp_app_layer`) for P5 and P6;
  - P8 only partly covered (`cmp_ai_use_vs_decide` covers 1 of the 13 implementation careers);
  - drafts also exist for the proposed pairs P9, P10, P11, P13 and P14.

  None of them has the second wording, the scenario framing, the contrast targets or the attestations that R2.1 requires.
- ‡ **Facet ratings.** The count matches, but the items use the self-description scale, not the S-BIP scale, and the pole orientation of `output_visibility` is reversed (see the earlier compatibility audit).
- § **Experience items.** The count matches, but V2 uses a separate `experience` question type with 4 levels, not a single-select.

**Current V2 rating counts per target:**
- every domain has 6 (R2.1 needs 12);
- every construct has 5 (needs 6);
- every facet has 6, 3 per pole (matches);
- learning has 5 (needs 6).

**Fields R2.1 requires on every item that the repository has nowhere** (blueprint C9):
- `similarityGroup`, `evidenceEligible`, `bandInput`, `stageEligibility`;
- `foundationDesignated`, `comprehensionClass`, `contrastAttestations`;
- `notTriedYetAllowed`, `scaleId`, `stemStyle`;
- an R2.1 lifecycle state.

The repository's question schema is closed, so it currently **rejects** these fields as `UNKNOWN_FIELD`.

## 4. Missing mappings, placeholders, duplicates and incomplete questions

| Check | V1 (30) | V2 (220) |
|---|---|---|
| Duplicate IDs | 0 | 0 |
| Duplicate full items (scenario, stem and options) | 0 | 0 |
| Duplicate option labels | 0 | 0 |
| Placeholder text (TODO, TBD, lorem, "...", "??") | 0 | 0 |
| Empty or very short stems; choice options without a target | 0 | 0 |
| Choice items without a "None of these" option | n/a | 0 |
| References to unknown targets or careers | 0 | 0 |
| Every domain covered by an experience item | n/a | 15 of 15 |
| Every domain used by at least one career | n/a | 15 of 15 |

### Mapping gaps

- **Similarity group:** 0 of 220 V2 items have one (the optional `enemyGroup` field is never filled in). This is the largest metadata gap: R2.1 requires every item to have a group and each domain to have at least 4 distinct groups.
- **Other R2.1 item fields:** none of the C9 fields (section 3) is present.
- **V1:** in 103 of 120 options, `dimensionSignals` names dimensions outside the question's `targetDimensions`. This is documented V1 behaviour, not a defect, but it means `targetDimensions` is not a complete list.

### Repeated stems (11 items; not duplicates because the options differ)

| Repeated stem | Items |
|---|---|
| "Which of these sounds more interesting to you?" | 7 (`cmp_ai_vs_ml`, `cmp_cloud_vs_devops`, `cmp_qa_vs_devops`, `cmp_design_vs_product`, `cmp_security_vs_testing`, `cmp_device_vs_computer`, `cmp_capacity_vs_protection`) |
| "What would you most likely do? There is no right answer." | 4 (`scn_learning_*`, `scn_group_disagree`) |
| Shared scenario stem | 2 (`scn_timetable_problem`, `scn_slow_app`) |
| Shared stem | 2 (`cmp_build_vs_design`, `cmp_learning_vs_data`) |

Each of these is a single item with distinct options. Under R2.1 rule C12 they still need a reviewer to decide whether they are acceptable.

### Near-duplicates (word overlap)

- Comparing whole items, only one pair reaches 0.5 overlap: `exp_ui_frontend` / `exp_mobile_apps` (0.53).
- Comparing rating statements with the shared "How much would you enjoy" stem removed, only one pair reaches 0.4 overlap: `wrk_scope_high_2` / `wrk_scope_low_2` (0.40, deliberately opposite poles).
- A word-overlap check is only a screen. A reviewer still has to check for items that mean the same thing in different words (C12 step 3).

### Placeholders by design

These are not stray placeholder text; the decisions behind them are still open:
- every V2 item is labelled a provisional draft;
- scale length, keying and counts per target are marked "placeholders" in the file header (`sampleQuestionBank.ts:11-16`).

### Incomplete for R2.1 use

- The 72-question (`full`) and 86-question (`extended`) sample forms exceed the 50-question session maximum.
- 132 of the 220 items appear in none of the three sample forms.

## 5. Next 5 implementation tasks (priority order)

The order assumes the owner first records decisions on: the bank allocation (R2.1 decision 2 / item 17), the stage configuration (1, 23), the status and band rule (25), contrast pairs (9, 11), and repository decisions RD-2 (what happens to the 72- and 86-question forms), RD-5 (which career profile is authoritative), RD-6 (lifecycle states and release gate) and RD-7 (which rating items offer "not tried yet"). None of these decisions is assumed here.

1. **Migrate the item contract and validator to R2.1 metadata.**
   - Add the C9 fields, make `similarityGroup` required, map lifecycle states, and allow `not_tried_yet` on rating items.
   - Backfill this metadata onto the existing 220 items from a mapping table, without changing any question wording.
   - This unblocks everything below and fixes the "0 similarity groups" gap.
2. **Add an R2.1 allocation coverage report to `bankCoverage.ts`.**
   - Report per-target rating counts against 12 / 6 / 6 / 6, distinct similarity groups per domain (at least 4), contrastive-pair wordings (2 per pair), and the 34 items outside the allocation.
   - This makes the 134-item gap visible and testable before any authoring starts.
3. **Write the missing content as reviewable drafts, in this order:**
   1. 90 domain ratings (6 more per domain, spread across distinct similarity groups);
   2. 16 contrastive scenarios for P1–P8 (after decisions 9 and 11, and the P8 career set);
   3. 8 construct ratings, 1 learning rating and 2 experience checklists.

   Separately, the owner decides whether to keep the 34 items outside the allocation as pilot or descriptive items, or to retire them. All new content then goes to expert review and cognitive interviews; the 17 reserve items wait for those results.
4. **Implement the D1 status rule, D6 bands (including the CL-42 rule for Full Stack) and D5 as pure functions with exhaustive tests.**
   - Replace the current lean rule and categories only after decision 25.
   - Two existing tests encode the conflicting Full Stack behaviour: `careerExploration.test.ts:37` and `calculations.test.ts:262`. Changing them needs explicit approval.
5. **Enforce the 50-question maximum, then build the stage controller and the D2 selector with a session trace and deterministic replay** (after decisions 1 and 23).
   - Port the 12 invariants and 11 mutation checks as TypeScript tests.
   - Fix the simulator's P8 adjacency and exhaustion-logging defects in the port rather than copying them.

---

*Limits:* all counts were produced by executing the repository's own content builders. The bank passes the repository's own validator (`ok: true`). That shows the structure is valid. It does not show that any question is valid as a measure, reliable or ready for students. Every question remains an unreviewed draft.
