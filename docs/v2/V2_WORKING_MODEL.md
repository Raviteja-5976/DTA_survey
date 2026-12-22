# DevTrack V2: adaptive working model

**For:** the project owner, Anna and the engineers continuing V2
**Date:** 2026-12-19
**Branch:** `v2/development`, HEAD `11c503088cf6d99c8624c3b189e847bf4f7e9803` (nothing staged or committed)
**Status:** a working, tested terminal prototype. **Not validated, not expert-reviewed, and no decision in it is owner-approved.**

This document describes what the code does today, as verified by the tests and runs in [V2_TEST_RESULTS.md](../archive/V2_TEST_RESULTS.md). It does not describe planned work.

---

## 1. What works

A student can take an adaptive career-exploration assessment in the terminal:

| Capability | Status |
|---|---|
| Asks questions one at a time and accepts typed answers (number, `n` = not tried yet, `s` = skip, `?` = why this question, `q` = stop) | Works |
| Five stages, **Configuration A (10 × 5)** by default; Configuration B (15/14/7/7/7) available as an option only | Works |
| At most 50 questions per session (47 scored + 3 report-only); sessions can be shorter when no evidence need remains | Works; enforced twice and tested |
| Selects later questions from earlier answers (R2.1 D2 priority classes, D3 contrast pairs) | Works |
| No item twice; no two items from one similarity group | Works; tested over 1,000 random sessions |
| Skips and "Not tried yet" never become numbers or negative evidence; one retry per area, never immediately; an area closes after two non-evidence responses | Works |
| Pool exhaustion (`SIMILARITY_BLOCKED`, `STAGE_INELIGIBLE`, `POOL_EXHAUSTED`) logged, never an infinite loop | Works; tested with fixture banks |
| Early stop with an honest report (missing areas shown as missing, never negative) | Works |
| Deterministic replay: same bank, policy, seed and answers always give the same questions | Works |
| Report for all 16 directions and all 15 areas: leading directions, reasons, evidence counts, missing and conflicting evidence, alternatives, areas to explore, disclaimer | Works |
| Each career shows a plain definition, how it differs from close careers and a "Try this" step (reused from `content/careerGuide.ts`, provisional); a summary note when careers that share answers lead together | Works; every evidence count is checked against the session log (`demoReadiness.test.ts`) |
| 320-slot master-bank model with a coverage report by tier | Works |
| Synthetic respondents and an invariant sweep | Works |
| Two modes from one engine: **student release** (default; policy `student-r21`, `expert_reviewed` only, so no question qualifies today) and **development demonstration** (`--dev-demo`; policy `dev-draft`; every question labelled `[DRAFT]`, banners on screen and in the report) | Works; the engine rejects any policy that would admit drafts as the student policy or under a non-`dev-` name (`releaseGate.test.ts`) |

How to run it: [V2_DEMONSTRATION_GUIDE.md](./V2_DEMONSTRATION_GUIDE.md).

## 2. How it works

```
careerConfig.ts ─┐                        ┌─► profiles.ts (16 careers, P1–P8, V1–V8, Stage 1 order)
sampleQuestionBank.ts ─► existing validators ─► items.ts (adaptive item model)
                                          └─► masterBank.ts (320 slots, tiers, gaps)
policy.ts (D0 settings, hashes) ─► engine.ts (stages, D2 selector, replay) ─► scoring.ts (D1, D5, D6, D4)
                                                   │                               │
                         cli/adaptiveRunner.ts ◄───┘                 report.ts ◄───┘
```

### 2.1 Session structure (Configuration A)

| Stage | Size | What it asks |
|---|---|---|
| 1 | 10 | One fixed question for each of 10 interest areas |
| 2 | 10 | One fixed question for each of the 6 work-style facets and 4 of the 8 thinking constructs |
| 3 | 10 + carry | First the 5 interest areas deferred from Stage 1; then skip retries, "second look" discovery (2 reserved), depth for single high answers, tie-breaks for leaning answers, discovery overflow |
| 4 | 10 + carry | Evidence needed to tell apart contested career pairs (P1–P8), then explanatory facet contrasts, fallback retries/depth/tie-breaks, second facet answers for leading careers |
| 5 | 7 + carry, then 3 | Domain retries, depth for leading careers' core areas, the 4 deferred constructs, construct/facet retries, remaining discovery; then the report-only block: 2 learning-willingness ratings and 1 experience question |

Unused stage budget carries forward. There is no "serve anything" fallback (R2.1 B7).

### 2.2 Scoring and recommendations

- **Evidence:** each answered rating updates only its one target, as high / middle / low (categories 1–2 / 3 / 4–5 after keying). The R2.1 D1 rule turns counts into a status: high, leaning_high, mixed, middle, leaning_low, low, or, with no answers, unfamiliar / skipped / unavailable / none.
- **Career bands (R2.1 D6):** decided only by each career's **core** interest areas:
  - stronger, promising, possible alternative, worth exploring, less reflected;
  - insufficient evidence, shown separately.
- **Full Stack** is conjunctive: both areas count, and the least supportive one decides. It can never be placed above Frontend or Backend. An answered low area rules it out even when the other area is missing (CL-42).
- **Thinking constructs and work-style facets** produce notes only. Learning willingness and experience are report-only or descriptive. A test changes all of these answers and confirms every band stays the same.
- **No numbers are shown:** no scores, percentages or rankings. Careers are listed alphabetically within each band. Uncertainty appears as answer counts, the D5 "depends on one answer" label and the D4 flags (`MIXED`, `LOW_DIFFERENTIATION`).
- **"Why was I asked this?":** every presented question has a trace entry (stage, priority class, target, contrast pair, sort key). The report can print a plain reason for each question (`--trace`).

### 2.3 What was reused

- `validateV2Config` and `validateQuestionBank`. Every item the engine uses has passed the existing validators.
- `careerConfig.ts`, the single source of truth for careers, domains, constructs and facets.
- The 220 existing questions, with wording unchanged.
- The `TerminalIO` interface and `wrapText` text wrapping.
- The same Node type-stripping run style as the existing CLI.

**Not reused:** the fixed-form session layer (`session/administration.ts`). It administers a fixed list of questions and cannot accept "Not tried yet" on ratings. Changing it would have changed existing contracts and tests. The adaptive engine keeps its own replayable response log instead.

The existing fixed-form terminal, its report and the experimental 0–100 mode are unchanged, except that `node src/v2/cli/main.ts` now refuses to start without `--dev-demo` (release safety, D-14).

## 3. Files

**Created (all untracked; no existing file was modified):**

| File | Purpose |
|---|---|
| `src/v2/adaptive/policy.ts` | D0 settings, Configurations A/B, student vs development policy, FNV-1a hashing |
| `src/v2/adaptive/items.ts` | Adaptive item model built from the validated bank; proposed similarity clusters |
| `src/v2/adaptive/profiles.ts` | Career profiles derived from `careerConfig.ts`; contrast pairs P1–P8; V1–V8; Stage 1 screening cycle |
| `src/v2/adaptive/scoring.ts` | D1 statuses, D6 bands, D5 sensitivity, D4 low-differentiation flag |
| `src/v2/adaptive/engine.ts` | Stage controller, D2 selector, exhaustion codes, replay, session record |
| `src/v2/adaptive/report.ts` | Structured report and text rendering; trace reasons |
| `src/v2/adaptive/masterBank.ts` | 320-slot master bank model and coverage report |
| `src/v2/adaptive/simulation.ts` | Synthetic respondents |
| `src/v2/cli/adaptive.ts` | Terminal entry point |
| `src/v2/cli/adaptiveRunner.ts` | Adaptive terminal journey |
| `src/v2/cli/demoSession.ts` | Repeatable demonstration with a synthetic student typing answers |
| `src/v2/cli/simulate.ts` | Synthetic simulation and invariant sweep |
| `src/v2/cli/masterBank.ts` | Prints the master-bank coverage report |
| `tests/v2/adaptive/*.ts` | 76 tests in 6 files, plus a helper |
| `docs/v2/V2_WORKING_MODEL.md`, `docs/v2/V2_DEMONSTRATION_GUIDE.md`, `docs/archive/V2_TEST_RESULTS.md` | These documents |

V1, `package.json`, `tsconfig.json`, the question bank and every existing V2 file are byte-identical to before; this was checked by SHA-256 hashes. No dependency was added.

## 4. Question bank: actual counts

From `node src/v2/cli/masterBank.ts`:

| Tier | Count |
|---|---|
| 1. Authored (in the repository) | **220** |
| 2. Structurally valid (current V2 validator) | 220 |
| Complete R2.1 item records (C9 fields + C11 lifecycle) | 0 |
| 3. Content-reviewed | 0 |
| Expert-reviewed | **0** |
| 4. Pilot-tested | **0** |
| 5. Gaps against 320 slots | **134** missing (157 if every pool must use distinct similarity groups) |

| Slot type | Required | Filled | Missing |
|---|---|---|---|
| Interest ratings (15 × 12) | 180 | 90 | 90 |
| Interest reserve (unassigned) | 17 | 0 | 17 |
| Contrastive scenarios (8 pairs × 2) | 16 | 0 | 16 |
| Thinking ratings (8 × 6) | 48 | 40 | 8 |
| Work-style ratings (6 × 6) | 36 | 36 | 0 |
| Learning-willingness ratings | 6 | 5 | 1 |
| Experience single-select | 15 | 15 | 0 |
| Experience checklist | 2 | 0 | 2 |
| **Total** | **320** | **186** | **134** |

- **Unslotted:** 34 authored items fit no slot. Eleven are pair comparisons, which wait for RD-9. The other 23 have no R2.1 slot (RD-11). The engine never presents these.
- **No question was written** to fill a slot. The 36 facet items "fill" their slots only structurally: they use a self-description scale, not the bipolar S-BIP scale R2.1 proposes (decision #6).
- **The adaptive engine can present 186 items:** 166 scored ratings, 5 learning ratings and the 15 experience single-selects (one per session, in the report-only block). Today's pool depth (6 per interest area) produced no exhaustion in 1,000 random sessions (500 per configuration).

## 5. Provisional choices the code makes

Each choice is isolated in one place and can be changed without touching the rest:

| Topic | Decision status | What the code does | Where to change it |
|---|---|---|---|
| D1 status and D6 band rules | #25 PROPOSED | Implements R2.1 D1/D6 exactly | `adaptive/scoring.ts` |
| Stage sizes | #1 PROPOSED; CL-39 says A is the requirement | Configuration A by default; B with `--config B` | `adaptive/policy.ts` |
| Which areas Configuration A defers | #23 UNRESOLVED | Seeded rotation of a contiguous window of 5 domains and 4 constructs (the simulation's choice); `deferral: 'fixed'` also supported | `policy.ts` (`CONFIG_A.deferral`) |
| Release gate | #14 PROPOSED | Student policy requires `expert_reviewed`, so **no question qualifies today**; it is the CLI default. The demonstration needs the explicit `--dev-demo` flag and uses the separately named `dev-draft` policy, with a mode line, a banner on screen and in the report, and a `[DRAFT]` label on every draft question. `assertValidPolicy` rejects `student-r21` below `expert_reviewed`, any draft-admitting policy whose ID does not start with `dev-`, and unknown release statuses. The `expert_reviewed` threshold itself is still #14 PROPOSED | `policy.ts` |
| "Not tried yet" | RD-7 PROPOSED, option (a) | Offered on interest ratings only | `policy.ts` (`notTriedYetChannels`) |
| Constructs and facets | #5 PROPOSED | Notes only; never affect bands | `scoring.ts`, `report.ts` |
| Career profile source | RD-5 PROPOSED | Derived from `careerConfig.ts`. Core areas equal R2.1 E2; supporting areas differ for 6 careers; facet tendencies come from the config's L/H targets (denser than E2's sparse list) | `adaptive/profiles.ts` |
| Contrast pairs | RD-9 / #11 PROPOSED | P1–P8 from E3. P8 is expanded against the 13 proposed implementation careers. P9–P14 are not used | `profiles.ts` |
| Similarity groups | C12 (reviewers assign) | The 24 clusters proposed by the reconciliation audit; every other item is its own group | `items.ts` |
| Foundation items | C7 (experts designate) | The first item per target in bank order | `items.ts` |
| Discovery re-check of single low/middle answers | #20 UNRESOLVED | On (`lowSingleAnswerRecheck: true`) | `policy.ts` |
| Offer to finish after repeated skips | #22 threshold UNRESOLVED | Off by default; `--offer-finish-after N` turns it on | `cli/adaptiveRunner.ts` |
| Going back to change answers | RD-4 PROPOSED | Not offered in adaptive sessions | `cli/adaptiveRunner.ts` |
| Report-only block | #13 PROPOSED | 2 learning ratings + 1 existing experience single-select, used as a stand-in because the R2.1 checklist does not exist and cannot be expressed in the current schema | `engine.ts` (`reportOnlyExperience`) |
| Band headings | #7 PROPOSED; #24 UNRESOLVED | R2.1 draft headings and the D4 draft note, used as placeholders | `scoring.ts`, `report.ts` |
| `LOW_DIFFERENTIATION` | D4 | Added guard: raised only when all 15 areas have at least one answer | `scoring.ts` |
| Contrastive scenarios | #16 PROPOSED (off) | Not implemented | — |
| Lifecycle mapping | RD-6 PROPOSED | draft → draft; reviewed and active → content_reviewed (expert review is never inferred); retired → retired | `items.ts` |

## 6. Known defects and limitations

1. **An all-skip student still sees 50 questions.** This is correct under the R2.1 rules. The fix (an offer to finish) waits for the #22 threshold and exists only as an option.
2. **Full Stack, Frontend and Backend can share the "Stronger" band.** When both areas are high, the bands cannot separate them. This is a structural consequence of the profiles (R2.1 E2.2); the summary note ("lead together because they use the same answers"), each career's "How it differs" line and the shared-evidence note explain the difference.
3. **Configuration A deferral affects early leavers.** A student who stops before Stage 3 is never asked about the 5 deferred areas. Synthetic "stops after 12": Frontend is "Insufficient evidence" under A and "Promising" under B. This is the trade-off behind #23.
4. **Facet items are not bipolar.** A low rating on "I would like visible work" is read as leaning towards "behind the scenes" (D1 reverse keying), but the items were written as unipolar self-descriptions (#6).
5. **The experience stand-in depends on results.** Its topic follows the leading career, and it is asked last. It never affects results.
6. **Similarity groups are not reviewer-confirmed,** and no comprehension classes exist, so discovery cannot prefer introductory items.
7. **Exhaustion has not been observed with the real bank.** No exhaustion event occurred in 1,000 random sessions. The exhaustion paths are verified only with fixture banks.
8. **Early finish is rare.** Random answers always produce 50-question sessions; early finish happened only for uniform answers (47 questions).
9. **Small duplication:** `cli/adaptive.ts` repeats the 25-line stdin reader from `cli/main.ts`, because `main.ts` does not export it and was left unmodified.
10. **Nothing is persisted:** no file output, no resume and no export. The session record (seed, hashes, log, trace) exists in memory only, pending the privacy decisions (research doc §20.3).
11. **Adaptivity is weak with consistent answers (D-12).** Profiles A and B share 48 of 50 questions; R2.1 closure asks for a confirming answer in every area. More authored items and the #23/#25 decisions are needed before selection can differ more.
12. **One answer cannot be presented as strong evidence (D-13, fixed in presentation).** The band rule (#25 PROPOSED) is unchanged; the report lists such careers as "early signs", not leading directions.
13. **Work-style questions are one-sided (#6).** The report now warns that low ratings are read as a lean they were not written to measure.
14. **Release safety (D-14, fixed).** Every V2 entry point that shows questions needs `--dev-demo` for drafts; review status raised by a caller override is never treated as a review.

## 7. What still requires Anna's or the owner's approval

Before anything here is shown to real students, at minimum:

- **#25:** D1/D6 rules.
- **#1 and #23:** stage configuration and deferral.
- **#14:** the release gate and the `dev-draft` policy.
- **RD-7:** "Not tried yet" scope.
- **#5:** constructs and facets as notes only.
- **#6:** scales.
- **RD-5 and #10:** profile source and facet poles, including the reversed `output_visibility` orientation.
- **RD-9 and #11:** the pair table and P8 composition.
- **#13:** the report-only block and the missing checklist.
- **#7 and #24:** student-facing headings.
- **#20 and #22:** selector defaults.
- **RD-4:** going back.
- **RD-2:** whether the adaptive session replaces the 72- and 86-question fixed forms for students.
- **Expert work:** confirmation of similarity groups and foundation items.
- **#2:** the 320 allocation.
- **#15:** feasibility thresholds before implementation sign-off.

Full register: [V2_R2.1_DECISION_FREEZE_SPEC.md](./V2_R2.1_DECISION_FREEZE_SPEC.md).

## 8. What cannot be claimed

- Nothing about prediction accuracy, validity or reliability. No student has taken this assessment, and no outcome data exists.
- The synthetic results show only that the software follows its rules. For example, a respondent built to like one area gets that area's career; this is by construction, not evidence.
- The questions are draft sample content, not reviewed by experts or tested with students.
- "320 questions" has not been reached: 220 are authored, 186 fit a slot, and 0 are reviewed.
