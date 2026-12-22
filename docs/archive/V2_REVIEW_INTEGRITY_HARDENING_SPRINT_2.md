# DevTrack V2: review-integrity hardening, sprint 2

**Date:** 2026-12-20. **Branch:** `v2/development`. **HEAD:** `b87669a374549c943fb474c1550acc470c0de4ca` (unchanged; nothing staged, committed or pushed).

**Audience:** Anna and the next developer.

**Input:** `docs/archive/V2_REVIEW_INTEGRITY_INDEPENDENT_AUDIT.md`. This sprint fixes the two confirmed application-level vulnerabilities (V-1 and V-2) and the main test gaps (T-1 to T-3), and investigates the intermittent test failure (T-6). Everything that needs an owner decision is left alone and listed in section 5.

**Summary:**
- Both release paths now apply one shared student-release rule, and neither accepts a hand-built, copied or later-mutated object.
- A new end-to-end test proves, under a **test-only** rule and test-only reviewers, that a properly approved question really reaches a complete student session and that nothing else does.
- Production still has no rule, no reviewers and no expert-review status, so **student release remains blocked**.

---

## 1. Vulnerabilities fixed

### V-1: the fixed-form path had no release gate (fixed)

**Before:** `createAssessmentForm` → `loadAdministration` → `startSession` started a session of 34 draft questions without any review check. Only the `--dev-demo` flag in `main.ts` protected it.

**Now:**
- **Student is the default.** `loadAdministration` loads at **student** level by default. Every form question must pass `studentReleaseProblems`, the same rule the adaptive engine uses (section 1.3). Otherwise the load fails with one `RELEASE_BLOCKED` issue per question, naming it and the first reason.
- **Development needs an explicit token.** It requires passing the exported `DEVELOPMENT_RELEASE` token as the new fifth argument. The token is matched **by identity**: the string `"development"`, `true`, a look-alike object, or a `release` field in the policy object do not work. The policy object is still validated strictly and rejects unknown fields.
- **Every context records its level.** `AdministrationContext.release` is `'student'` or `'development'`. A context created by `loadAdministration` is recorded in a module-private `WeakMap` together with its level.
- **Session functions refuse unsealed student contexts.** `startSession` throws, and `recordResponse`, `skipQuestion` (through `recordResponse`), `completeSession` and `restoreSession` return `RELEASE_BLOCKED`, for any student context that `loadAdministration` did not create: hand-built, spread-copied, or with fields removed.
- **The development demo is unchanged.** `main.ts` already requires `--dev-demo` and now passes `DEVELOPMENT_RELEASE` explicitly. Its output is byte-identical to HEAD, apart from the random session ID.
- **No question status changed.** A test checks that loading leaves every question's metadata untouched.

### V-2: the engine kept a mutable, caller-owned policy (fixed)

**Before:** the frozen engine held a reference to the caller's policy object. Changing it after `createAdaptiveEngine` switched a student engine into the draft demo, while `sessionRecord` still reported the student policy's hash.

**Now:**
- **Snapshot at creation.** `createAdaptiveEngine` stores `snapshotPolicy(policy)`, a deep, deeply frozen copy (stage sizes, caps, the report-only block and channel lists included). The hash is computed from that snapshot, and the caller's object is never kept.
- **Identity check on every run.** Every session run (`replaySession`, `explainSession`, `submitResponse` through replay) checks that `currentPolicyHash(engine.policy) === engine.policyHash`. An engine object rebuilt with a different policy, or with a policy object changed between runs, is refused.
- **Hashes and records unchanged.** The snapshot has the same content as the original, so policy hashes and session records are unchanged for unmodified policies. The 10 scenarios, the scripted demo and the interactive `--explain` demo are byte-identical to HEAD.

### 1.3 One shared release rule

`src/v2/review/releaseGate.ts` now holds the single rule used by both paths:
- `bankStatusLifecycle`: the status mapping, moved here from `items.ts` with unchanged behaviour;
- `expertReviewOf`: evaluation with the repository registry and the approved rule;
- `studentReleaseProblems`.

The two owner decisions the gate depends on are now together in `src/v2/review/releaseDecisions.ts`:
- `APPROVED_EXPERT_REVIEW_RULE = null` (re-exported from `reviewIntegrity.ts` as before);
- `EXPERT_REVIEW_BANK_STATUS = null`, which is new. It makes explicit the RD-6 decision about which bank status means "expert reviewed". Today none does, so behaviour is unchanged.

Keeping both decisions in their own module also lets tests replace them with `vi.mock` without changing these production values.

## 2. Files changed in this sprint

| File | Status | Change |
|---|---|---|
| `src/v2/session/administration.ts` | modified (tracked) | Student-level default; `DEVELOPMENT_RELEASE` token; context seal; gate in load, start, record, complete and restore |
| `src/v2/contract/sessionTypes.ts` | modified (tracked) | `AdministrationRelease`; `AdministrationContext.release`; `RELEASE_BLOCKED` for both load and session issues |
| `src/v2/adaptive/policy.ts` | modified (tracked) | `snapshotPolicy`, `currentPolicyHash` |
| `src/v2/adaptive/engine.ts` | modified (tracked; already modified before this sprint) | Stores the snapshot; `assertPolicyIdentity` on every run |
| `src/v2/adaptive/items.ts` | modified (tracked; already modified before this sprint) | Uses the shared `bankStatusLifecycle` and `expertReviewOf` |
| `src/v2/cli/main.ts` | modified (tracked) | Passes `DEVELOPMENT_RELEASE` (after its existing `--dev-demo` check) |
| `src/v2/review/releaseGate.ts` | **new** | The shared release rule |
| `src/v2/review/releaseDecisions.ts` | **new** | The two BLOCKED owner decisions (both `null`) |
| `src/v2/review/reviewIntegrity.ts` | untracked, edited | `APPROVED_EXPERT_REVIEW_RULE` is now re-exported from `releaseDecisions.ts` |
| `tests/v2/fixtures/sampleAdministration.ts`, `tests/v2/calculations.test.ts`, `tests/v2/evidenceProfile.test.ts` | modified (tracked) | **Disclosed test changes:** they load the all-draft sample bank, so they now pass `DEVELOPMENT_RELEASE` explicitly. No assertion was changed |
| `tests/v2/adaptive/explain.test.ts` | modified (tracked) | **Disclosed test change:** explicit 10 s timeout on one heavy test (section 4.3). Assertions unchanged |
| `tests/v2/releaseHardening.test.ts` | **new** | 19 tests (V-1, V-2) |
| `tests/v2/reviewedReleaseE2E.test.ts` | **new** | 14 tests and 1 `todo` (positive end-to-end control) |
| this document | **new** | — |

Unchanged:
- V1 (no tracked change outside `src/v2` and `tests/v2`; the web build's JavaScript bundle hash, `index-BCVbyWC6.js`, is identical);
- scoring, career bands, adaptive selection, question wording, the bank allocation and every question status;
- the production registry (empty) and both decisions (`null`).

## 3. Tests added

### `tests/v2/releaseHardening.test.ts` (19 tests, real production decisions)

**V-1:**
- the default student load refuses the draft short form with 34 `RELEASE_BLOCKED` issues;
- four look-alike authorisations are refused (an object, a string, `true`, a policy field), and a `release` field in the policy object is rejected as `INVALID_POLICY`;
- content-reviewed questions (`active` with approved legacy records) are still blocked;
- development contexts work, are labelled, and change no status;
- a forged or copied student context is refused by `startSession`, `recordResponse`, `skipQuestion`, `completeSession` and `restoreSession`, including a copy with the `release` field removed.

**V-2:**
- the engine does not keep the caller's object, and the snapshot is deeply frozen;
- the audit's attack (mutating the original to a draft dev policy after construction) still presents 0 questions, and the record keeps `student-r21` with a hash matching the effective policy;
- nested mutations (stage sizes, caps, channel lists, report-only block) don't reach the engine;
- a development engine selects exactly as a fresh engine after its original is mutated;
- an engine rebuilt with a different policy is refused, and so is a rebuilt engine whose policy object changes between runs;
- invalid policies are still refused.

### `tests/v2/reviewedReleaseE2E.test.ts` (14 tests and 1 `todo`; positive control)

**What is mocked, and how far it reaches.** This file alone uses `vi.mock` to replace `releaseDecisions.ts` and `reviewerRegistry.ts`:
- a test-only rule: roles `content` and `language_fairness`, with 2 distinct approvers;
- the test-only mapping "`active` means expert reviewed";
- two synthetic `test-` reviewers.

No production file changes; the last test reads the source files and asserts that they still hold `null` decisions and an empty registry.

**Adaptive path.** A **complete student session** (`runSynthetic` with the student policy) presents only the three fully approved questions, with 0 draft questions shown. It never presents:
- an unreviewed (draft) question;
- a question whose status says expert-reviewed but whose record has a token rationale;
- a question with only one of the two required approvals;
- a question changed to version 2 that still carries version-1 approvals.

Each of these is blocked for its stated reason.

**Fixed-form path.** A form in which every question is approved loads at student level, starts, has every question answered and **completes**. A form is blocked as a whole, with the question named, if any one question is:
- left unreviewed;
- carrying an invalid review record;
- modified after approval.

A copy of an approved student context cannot start a session.

**`todo`:** "a wording change WITHOUT a version bump loses its approval". This is BLOCKED on the content-hash decision (audit L-2) and is recorded rather than hidden.

### Mutation check (each file restored and checked by hash)

| Mutation | V2 tests failed |
|---|---|
| M13: student gate blocks everything (**survived in the audit; now caught**) | 1 |
| M14: no fixed-form load gate | 9 |
| M15: any truthy value authorises development | 4 |
| M16: `startSession` unchecked | 3 |
| M17: unsealed student contexts accepted | 5 |
| M18: engine keeps the caller's policy | 4 |
| M19: no per-run policy identity check | 2 |
| M20: status mapping ignored | 10 |
| M21: fixed-form ignores review evidence | 2 |

## 4. Actual results

### 4.1 Full verification

| Check | Result |
|---|---|
| `npm.cmd test`, run 1 | 37 files; **1,215 passed, 1 todo** (1,216) |
| `npm.cmd test`, run 2 | 37 files; **1,215 passed, 1 todo** |
| `npx.cmd tsc --noEmit` | Clean |
| `npm.cmd run lint` | Clean |
| `npx.cmd vite build --outDir <scratch>/build` | Built; bundle hash unchanged |
| Review and release test files* | **162 passed, 1 todo** |
| Student CLI `node src/v2/cli/adaptive.ts` | "No questions are available under the current release policy" |
| `node src/v2/cli/main.ts` without `--dev-demo` | Exit 3 |
| Outputs compared with HEAD | 10 scenarios, scripted demo and interactive `--explain` demo byte-identical; fixed-form dev demo identical apart from its random session ID |

\* The files are `reviewIntegrity`, `releaseHardening`, `reviewedReleaseE2E`, `administration` and `adaptive/releaseSafetyAndHonesty`.

The 1,215 is the previous 1,182 plus 19 plus 14. The `todo` is the deferred content-hash case.

### 4.2 Performance

60 explained sessions, three runs each:
- pristine HEAD: 512–524 ms;
- this working tree: 564–592 ms.

That is about 8–15% slower, from the per-run integrity and policy-identity checks. Policy hashes are cached for snapshots, so the identity check does not re-hash.

### 4.3 The intermittent `explain.test.ts` failure (investigated)

**Runs:**
- **Alone, 10 runs:** all passed, 763–818 ms.
- **Full suite, 6 runs:** all passed; this test took 2,533–2,970 ms against the 5,000 ms default.
- **Full suite under extra CPU load** (two simulation jobs alongside), 2 runs:
  - **Run 1:** passed (2,774 ms).
  - **Run 2:** the machine stalled. The run took **1,888 s**, and 11 tests across unrelated files failed with **`TestTimeoutError: Test timed out in 5000ms`**, this test among them. The others included trivial tests such as "rejects an array at the root"; each failure showed about 1,874,000 ms elapsed.
- **After the fix, full suite, 2 runs:** both passed.

**Conclusion, from that evidence.** The failure is a per-test **timeout** caused by environmental stalls or heavy load, not an assertion failure or a logic defect. This test is the most exposed because it is the heaviest (60 full sessions, each replayed twice). The original failure from the audit run was not captured, so its exact message is unknown; the reproduced failure mode is the timeout.

**Correction.**
- **What changed:** an explicit `10_000` ms timeout on this one test, with a comment recording the measured timings. The assertions are unchanged.
- **Why 10 s:** it keeps the test meaningful, since it still fails on a slowdown of more than about 3× its suite time.
- **Regression tracking:** a real performance regression is recorded by the HEAD-versus-current benchmark in section 4.2, not hidden by the timeout.
- **What it does not fix:** a stall like run 2 would still fail many tests; that is an environment problem.

## 5. Remaining policy-dependent risks (deferred; BLOCKED, human input required)

None of these was implemented. Each needs Anna's decision first. Until then, the null rule, the empty registry and the null expert-review status keep them harmless.

| Audit ID | Risk | Decision needed |
|---|---|---|
| L-2 | Approvals are tied to the version **number**, not the content; a wording change without a version bump, or a lowered version, keeps old approvals (`todo` test recorded) | Content-hash field in review records (schema change) |
| L-1 | Deleted or edited review history is not detected in the build path (`reviewHistoryViolations` exists but is not wired in) | Tamper-evidence design: committed baseline, CI check, or signatures |
| L-3 | A version bump leaves an unresolved objection behind | How objections carry across revisions and how disagreement is resolved |
| L-5 | `registeredBy` is unverified free text; mutual registration is possible | Who has authority to register reviewers |
| — | Which roles must approve, and how many | `APPROVED_EXPERT_REVIEW_RULE` (null) |
| RD-6 | Which bank status means "expert reviewed" | `EXPERT_REVIEW_BANK_STATUS` (null) |
| L-4, L-6 to L-9 | Future-dated reviews in the build path; no bank-hash pinning for release; exact-string author check; the validator's "reviewed" rule weaker than the evaluator; expertise not matched to the registry | Lower severity; several depend on the decisions above. Not addressed in this sprint |

Also still true:
- **Fabrication by someone with write access:** someone who can edit both the bank and the registry can forge records.
- **Code in the same process:** malicious code running in the same Node process can defeat in-process seals.

Both are governance limits, not code defects.

## 6. Does student release remain blocked?

**Yes.** Each of these is sufficient on its own:
1. `EXPERT_REVIEW_BANK_STATUS` is `null`, so no question's status reaches `expert_reviewed`.
2. `APPROVED_EXPERT_REVIEW_RULE` is `null`, so no review history can qualify.
3. `REVIEWER_REGISTRY` is empty, so no reviewer is registered.
4. Both paths now enforce it:
   - the adaptive student CLI presents 0 questions;
   - the fixed-form library refuses to load any draft form at student level;
   - the fixed-form CLI has no student mode (it exits with code 3 without `--dev-demo`).

The positive end-to-end test shows the gate **can** admit a properly approved question once these decisions and reviewers exist. That test uses only test-only values confined to its own file.

## 7. Final Git status

- **Branch:** `v2/development`. **HEAD:** `b87669a`. **Staged:** nothing. Nothing committed or pushed.
- **Modified (tracked), 14 files:**
  - `src/v2/adaptive/engine.ts`
  - `src/v2/adaptive/items.ts`
  - `src/v2/adaptive/masterBank.ts`
  - `src/v2/adaptive/policy.ts`
  - `src/v2/cli/main.ts`
  - `src/v2/config/questionBankValidator.ts`
  - `src/v2/contract/questionTypes.ts`
  - `src/v2/contract/sessionTypes.ts`
  - `src/v2/session/administration.ts`
  - `tests/v2/adaptive/explain.test.ts`
  - `tests/v2/calculations.test.ts`
  - `tests/v2/contractImmutability.test.ts`
  - `tests/v2/evidenceProfile.test.ts`
  - `tests/v2/fixtures/sampleAdministration.ts`
- **Untracked:**
  - **docs:** 14 earlier `docs/V2_*` files and this document;
  - **analysis:** `src/v2/analysis/{designComparison,questionQualityAudit,reviewSheets}.ts`;
  - **CLI:** `src/v2/cli/{designComparison,questionQualityAudit,reviewSheets}.ts`;
  - **review modules:** `src/v2/review/` (`releaseDecisions.ts`, `releaseGate.ts`, `reviewIntegrity.ts`, `reviewerRegistry.ts`);
  - **tests:** `tests/v2/{analysisTools,releaseHardening,reviewIntegrity,reviewedReleaseE2E}.test.ts`.
- **Outside V2:** no tracked change; V1 is unchanged.
