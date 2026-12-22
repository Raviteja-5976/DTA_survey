# DevTrack V2: remaining-work completion report

**Date:** 2026-12-20. **Branch:** `v2/development`. **HEAD:** `b87669a` (unchanged).
**Starting state:** 41 uncommitted entries, 0 staged.
**Ending state:** 0 staged. Nothing was committed or pushed.

> **Note on independence.** This work was done by the same AI agent that built V2 and wrote the final audit. Every figure below comes from a command run on this date; §5 lists them.

> **Bottom line.**
> - **Engineering:** the remaining work that did not need an owner decision is done and tested:
>   - a response-quality check;
>   - review-integrity hardening;
>   - evidence-support tests;
>   - descriptive pilot metrics;
>   - pilot and validation frameworks;
>   - document reconciliation.
> - **Question bank:** **not** completed, because every remaining slot depends on an owner decision that has not been made.
> - **Not done:** no expert review, no pilot and no validation has taken place, and the production release stays blocked.
> - **Passing tests do not make DevTrack ready for students.**

---

## 1. Baseline (re-measured before any change)

Every count in the brief matched the repository:
- 220 questions written;
- 186 of 320 slots placed;
- 34 unplaced;
- 0 expert-reviewed;
- 0 contrastive items;
- no careless-response detection;
- no pilot and no validation;
- release blocked.

Tests at the start: 1,215 passed, plus 1 todo.

## 2. Question bank (Phase 1)

| Measure | Final |
|---|---|
| Questions written / structurally valid | 220 / 220 |
| Draft / content-reviewed / expert-reviewed / pilot-tested | 220 / 0 / 0 / 0 |
| Placed / unplaced / empty slots | 186 / 34 / 134 (157 if similarity groups must be separate) |
| Unique questions vs placements | 186 = 186 (one question per slot; no reuse) |
| Contrastive (career-comparison) items | 0 of 16 |
| Near-duplicate groups | 22, covering 45 questions; none deleted |
| Questions needing expert judgement | 29, listed in `docs/v2/V2_QUESTION_BANK_FINAL_STATUS.md` §5 |

**Career coverage.**
- Every career has core interest evidence: 6 ratings, and 12 for Full Stack.
- Careers that share a core area cannot be separated without contrastive items. The report says so.

**Contrastive coverage.** 0 of 16. Of the nine comparisons the brief requested (count corrected 2026-12-20; the earlier text said "four" here and listed five, and counted P7 as a partial match, which it is not):
- three map onto configured pairs: P1 (AI vs ML), P2 (Cloud vs DevOps), P6 (Backend vs Full Stack). P5 (Frontend vs Full Stack) also exists, but was not requested;
- one needs no item (Frontend and Backend have different core areas);
- **five** do not match the current 16 careers or pairs: CP-1 to CP-5 in the bank status document. Two of them, **CP-1** (Data Scientist / Analytics) and **CP-5** ("Software Development"), name careers that do not exist among the 16, so they cannot be configured as worded. The other three (CP-2, CP-3, CP-4) are pairs of existing careers that are not configured. All five are owner decisions; no career was added.

**Why the bank is unchanged.** Every missing slot depends on an open decision:
- #2 / #14 (allocation);
- #11, #16, RD-9 and #9 / RD-3 (contrastive items, which also need a new engine item kind and so a change to selection);
- #6 (scales);
- #3 (scenario-framed ratings);
- #13 (checklists);
- RD-11 (the unplaced questions).

The brief allowed completion only where approved requirements support it, and none do. The 117 DRAFT proposals remain in `docs/v2/V2_QUESTION_BANK_COMPLETION_PLAN.md`, outside the bank.

**Bias toward agreeing.** All interest and thinking items are worded in the high direction. Handled by:
- detection: the identical-answer rule;
- a proposal, AQ-1: contrastive forced choices first, then at most one low-pole thinking item per construct after cognitive interviews.

No reverse-worded items were added. Details are in `docs/v2/V2_QUESTION_QUALITY_AUDIT.md`.

## 3. New functionality

### 3.1 Response quality (Phase 2): `src/v2/adaptive/responseQuality.ts`

- **Verdicts:** five, from adequate to inconclusive. A session can be inconclusive for **insufficient** evidence or for **contradictory** evidence, and the two are kept separate. (Version 0.2, 2026-12-20, adds a sixth, `inconclusive_inconsistent`; see `docs/archive/V2_FINAL_ASSESSMENT_QUALITY_CORRECTION_REPORT.md`.)
- **Thresholds:** deterministic and documented, but provisional (RQ-1).
- **Effect on the report:** it never changes a band or a question. It only decides whether the report suggests directions confidently, tentatively or not at all, and it explains why in words that describe the answers, never the student.
- **Synthetic random sessions:** about 85–96% are now tentative or inconclusive. *Correction (2026-12-20):* "tentative" still names careers. In the verification seeds, 98 of 200 (A) and 112 of 200 (B) random sessions still named a leading direction (`docs/archive/V2_FINAL_INDEPENDENT_VERIFICATION.md`, F-1). After the version 0.2 correction: 58 and 55.
- **Consistent synthetic sessions, including unusual-but-consistent ones:** never inconclusive.

See `docs/v2/V2_RESPONSE_QUALITY.md`.

### 3.2 Adaptive quality (Phase 3): verified, not changed

- **Stages:** all five ran in both configurations over 130 synthetic sessions.
- **Comparison stage (4):** reachable (`contrast_domain` and `contrast_facet`).
- **Repeats:** none.
- **Restoration:** every replayed log reproduced the same trace.
- **Determinism:** 16 determinism, 4 replay and 5 restore tests pass.
- **Selection unchanged:** traces and bands for 270 sessions are **byte-identical to HEAD**.
- **All-skip sessions:** still 50 questions. The finish offer exists but its default is decision #22. The report now states clearly that there were not enough answers.

### 3.3 Career recommendations (Phase 4): new tests in `tests/v2/adaptive/careerEvidenceSupport.test.ts`

- Every suggested direction has answered, supportive core-area evidence.
- The counted answers match the response log, across 56 synthetic respondents in both configurations.
- Careers with no answers in a core area are never suggested.
- Shared-evidence competitors are named.

### 3.4 Security hardening (Phase 5)

Every dormant weakness from the final audit was fixed except C2, which needs human judgement:

| Weakness | Fix |
|---|---|
| Deleted objections | review ledger |
| Wording changes without a version bump | content hash |
| Future-dated approvals | `asOf` = today |
| Arbitrary bank substitution | `RELEASED_BANK_HASH`, null |
| Unverified reviewer registration | `REGISTRY_AUTHORISERS`, empty; normalised IDs; expertise must match the registry |
| Record substitution | content hash and ledger |
| Validator weaker than the gate | the validator now uses the gate's rules |

- **Production gate:** preserved. Every new governance value is null or empty, so nothing can be released.
- **Tests:** the end-to-end tests use test-only reviewers, rules, a ledger and a released-bank hash through `vi.mock`, in one file only.
- **Mutation check:** all 10 new rules are caught.

See `docs/v2/V2_REVIEW_INTEGRITY.md` §8.

### 3.5 Pilot and validation infrastructure (Phase 6)

- **Code:** `src/v2/analysis/pilotMetrics.ts`, descriptive only. It has no identity fields, holds no data and produces no reliability or validity figures.
- **Documents (drafts):**
  - `docs/v2/V2_STUDENT_PILOT_PROTOCOL.md`;
  - `docs/v2/V2_PSYCHOMETRIC_VALIDATION_PLAN.md`;
  - `docs/v2/V2_VALIDATION_METRICS.md`;
  - `docs/v2/V2_EXPERT_REVIEW_GUIDE.md` (updated with how records are now bound).
- **Not set:** no sample sizes, no thresholds and no fake data.

## 4. Test changes (disclosed)

| File | Change | Reason |
|---|---|---|
| `tests/v2/adaptive/stagesAndUniform.test.ts` | One expected sentence changed; stronger assertions added | Deliberate report change (audit M-4) |
| `tests/v2/adaptive/releaseSafetyAndHonesty.test.ts` | An 85%-skipped session now expects "none suggested" instead of an "early sign" | Deliberate: insufficient evidence is now inconclusive |
| `tests/v2/reviewIntegrity.test.ts` | The shared helper now supplies test-only content hashes, a ledger, a registrar and registry-matched expertise; 4 tests added | Required by the stronger evaluator; no assertion was weakened |
| `tests/v2/reviewedReleaseE2E.test.ts` | Test-only ledger, registrar and released-bank mocks; synthetic dates moved from 2027 into the past (the future-date check rightly rejected them); cases now caught earlier by the validator are asserted there; the `it.todo` replaced by real tests; 10 tests added | Stronger gate |
| New | `responseQuality.test.ts` (17), `careerEvidenceSupport.test.ts` (4), `pilotMetrics.test.ts` (3) | — |

Backups of every edited test and source file from before this round are in the session scratchpad.

## 5. Verification (Phase 8)

| Command | Exit | Result |
|---|---|---|
| `npm.cmd test` | 0 | **40 files, 1,253 passed, 0 failed, 0 skipped, 0 todo** |
| `npx.cmd tsc --noEmit` | 0 | no output |
| `npm.cmd run lint` (`tsc --noEmit`) | 0 | clean |
| `npx.cmd vite build --outDir <scratchpad>/build --emptyOutDir` | 0 | built; bundle `index-BCVbyWC6.js` 406.75 kB, the same as before this round (V2 is not in the browser bundle) |
| V1 tests (`tests/{adaptive,engine,questionBank,scoring,validation}.test.ts`) | 0 | 5 files, **51 / 51** |
| Security tests (reviewIntegrity, reviewedReleaseE2E, releaseHardening, adaptive/releaseGate) | 0 | 4 files, **148 / 148** |
| `vitest -t replay` / `-t determinis` / `-t restor` | 0 / 0 / 0 | 4 / 16 / 5 passed. A first attempt using `-t "replay\|deterministic\|restore"` exited 255 because `cmd.exe` split the `\|`; it was a quoting error, not a test failure |
| `node src/v2/cli/masterBank.ts` (bank validation and coverage) | 0 | 220 valid, 186 placed, 0 expert-reviewed |
| `node src/v2/cli/adaptive.ts` (student terminal) | 0 | `Mode: STUDENT RELEASE`, "No questions are available" (correct) |
| `node src/v2/cli/demoSession.ts <profile> --seed demo-1` | 0 each | likes-ml_modeling → "Leading directions: ML Engineer"; contradictory and random-noisy → "THESE ANSWERS CANNOT SUPPORT A SUGGESTION"; all-skip → "NOT ENOUGH ANSWERS"; all-high → "NO CLEAR PREFERENCE YET", none suggested |
| `node src/v2/cli/main.ts` without / with `--dev-demo` | 3 / 0 | refused / labelled development demonstration |

**V1 integrity.** `git diff --name-only HEAD` lists nothing outside `src/v2/`, `tests/v2/` and `docs/V2_*`. V1 code and V1 docs are unchanged, and the V1 tests pass.

## 6. Files

**Created (this round):**
- source: `src/v2/adaptive/responseQuality.ts`, `src/v2/analysis/pilotMetrics.ts`, `src/v2/review/reviewLedger.ts`;
- tests: `tests/v2/adaptive/responseQuality.test.ts`, `tests/v2/adaptive/careerEvidenceSupport.test.ts`, `tests/v2/pilotMetrics.test.ts`;
- docs: `docs/v2/V2_QUESTION_BANK_FINAL_STATUS.md`, `docs/v2/V2_QUESTION_QUALITY_AUDIT.md`, `docs/v2/V2_RESPONSE_QUALITY.md`, `docs/v2/V2_STUDENT_PILOT_PROTOCOL.md`, `docs/v2/V2_PSYCHOMETRIC_VALIDATION_PLAN.md`, `docs/v2/V2_VALIDATION_METRICS.md`, and this report.

**Changed (this round):**
- source: `src/v2/adaptive/report.ts`, `src/v2/adaptive/items.ts`, `src/v2/review/reviewIntegrity.ts`, `src/v2/review/releaseGate.ts`, `src/v2/review/releaseDecisions.ts` (two new **null / empty** decisions only), `src/v2/session/administration.ts`, `src/v2/config/questionBankValidator.ts`, `src/v2/contract/questionTypes.ts`;
- tests: the 4 test files in §4;
- docs: `docs/v2/V2_REVIEW_INTEGRITY.md`, `docs/v2/V2_EXPERT_REVIEW_GUIDE.md`, `docs/archive/V2_FINAL_STATUS_AND_HANDOVER.md`, `docs/v2/V2_FINAL_COMPLETION_ROADMAP.md`, `docs/v2/V2_ANNA_DEMO_CHECKLIST.md`, `docs/archive/V2_TEST_RESULTS.md`, `docs/archive/V2_IMPLEMENTATION_STATUS.md` and `docs/archive/V2_OVERNIGHT_HANDOVER.md` (historical banners), `docs/archive/V2_COPILOT_INDEPENDENT_FINAL_AUDIT.md` (post-audit note).

## 7. Status categories

| Category | Items |
|---|---|
| **Implemented and tested** | Adaptive engine, reports, replay and restore; fixed-form path; release gates; review integrity with ledger, content hash, registrars and released-bank pin; response-quality check; evidence-support checks; pilot metrics; analysis tools |
| **Draft** | All 220 questions; 117 proposals outside the bank; pilot protocol; validation plan; metrics definitions |
| **Awaiting expert review** | All 220 questions (29 flagged first); career profiles; contrastive drafts |
| **Awaiting Anna's decision** | See §8 |
| **Awaiting a student pilot** | Everything about real-student behaviour, including response-quality thresholds and report understanding |
| **Awaiting psychometric validation** | Reliability, construct validity, differentiation, fairness: none exists |
| **Blocked from release** | Everything: rule, status mapping, registrars and released bank are null or empty; registry and ledger are empty |

## 8. Decisions required from Anna

**Existing:**
- #2 / #14 (allocation; meaning of "approved"); RD-6 (status mapping and sufficiency rule);
- #11, #16, RD-9 and #9 / RD-3 (contrastive items);
- #6 (scales); #3 (scenario framing); #13 (checklists); RD-11 (unplaced questions);
- #10 / RD-5 (career profiles); #25 (band rule); #23 (stage configuration); #7 (headings);
- #22 (finish offer and its default); D-12;
- the rationale thresholds.

**New in this round:**
- **RQ-1:** the response-quality thresholds.
- **RD-14:** who may register reviewers.
- **RD-15:** which exact bank is released.
- **CP-1 to CP-5:** the requested comparisons that do not match the configured careers.
- **AQ-1:** the keying approach.
- **PV-1 to PV-4:** the validation methods, with the specialist.
- Whether the fixed-form report should also use the response-quality check.

## 9. Remaining blockers

1. Owner decisions (§8).
2. Real expert reviewers, registered by an authorised registrar, reviewing through the workflow.
3. Completing the bank after the decisions; drafts exist for most slots.
4. An approved pilot, with ethics, consent and privacy arrangements.
5. Validation studies designed and run by a measurement specialist.
6. Residual risks:
   - C2 boilerplate rationale;
   - in-process trust (L-2);
   - the fixed-form report does not record whether a session ran in development or student mode (L-3);
   - test timing margins (L-4).

## 10. Verdicts

| # | Area | Verdict |
|---|---|---|
| 1 | Engineering completeness | **Complete for everything that does not need an owner decision.** The demonstration and the release machinery are implemented and tested. Contrastive items and the bank expansion await decisions. |
| 2 | Question-bank completeness | **Incomplete:** 186 of 320 slots, 0 of 16 contrastive items, unchanged in this round, and blocked on decisions. |
| 3 | Security readiness | **Ready to begin real reviews, once Anna sets RD-14 and RD-6.** The known dormant weaknesses are fixed except C2, and the gate fails closed. It is not hardened against malicious code running in the same process or against people with write access to both the bank and the ledger. |
| 4 | Expert-review readiness | **Materials and record-keeping are ready; the process is blocked:** no reviewers, no registrar, no rule. |
| 5 | Student-pilot readiness | **Not ready:** no reviewed questions, protocol not approved, no ethics or consent arrangements. |
| 6 | Psychometric validation | **None.** The plan exists; there is no evidence. |
| 7 | Production release readiness | **Not ready.** Blocked by 2, 4, 5 and 6. |

**Staged, committed or pushed:** nothing.
