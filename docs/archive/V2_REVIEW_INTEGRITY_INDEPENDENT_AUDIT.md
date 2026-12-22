# DevTrack V2: independent audit of the review-integrity mechanism

**Date:** 2026-12-20. **Branch:** `v2/development`. **HEAD:** `b87669a374549c943fb474c1550acc470c0de4ca`. The work under audit is uncommitted.

**Audience:** Anna (product owner) and the developer who will act on the findings.

**Method:** I read the code, then probed every path at runtime with scripts kept outside the repository. Every reviewer, registry entry and rule used in the probes was synthetic and existed only in memory. I also ran 7 more deliberate code mutations to check that the tests detect them, restoring each file afterwards (checked by hash). **No repository code was changed by this audit.** The only new file is this document.

**Note on independence:** the same assistant session that built the mechanism carried out this audit. Read it as a rigorous self-audit backed by reproducible probes, not as review by a separate person. A human security reviewer should still check it before any release.

---

## 1. Executive verdict

| Question | Verdict |
|---|---|
| Can a draft or unapproved question reach a student session through the **adaptive engine** today? | **No.** Every application-level route I tried was refused or presented 0 questions (section 2.3) |
| Can it reach a session through **any V2 path**? | **Yes, at library level.** The older fixed-form administration API starts sessions of draft questions without any review check (V-1). No student-facing entry point uses it: its only caller, `main.ts`, requires `--dev-demo` |
| Is the mechanism ready to approve real reviews? | **No.** It has six weaknesses (L-1 to L-6) that are harmless only because no approval rule exists. Above all, approvals are tied to a version **number**, not to the question **content**, and review history can be deleted without detection in the build path. These must be fixed **before** an approval rule is set |
| Do the tests catch removal of the critical protections? | **Mostly.** 12 of 13 mutations were caught (6 in the original task, 6 here). One survived: nothing tests that a properly reviewed question is actually **admitted** (T-1) |
| Safe to keep as an uncommitted checkpoint? | **Yes** (section 7) |
| Does student release remain blocked? | **Yes** (section 8) |

## 2. Confirmed findings

### 2.1 Confirmed vulnerabilities in current application paths

#### V-1 (Medium): the fixed-form administration path has no release gate

- **Files and functions:**
  - `src/v2/config/formValidator.ts`: `createAssessmentForm`
  - `src/v2/session/administration.ts`: `loadAdministration`, `startSession`
- **Problem:** the review-integrity mechanism protects only the adaptive engine. The fixed-form API never consults `releaseEvidence` or `admissibleUnder`, or any status check.
- **Reproduction:** `createAssessmentForm(createSampleFormRequest('short'), createCareerConfig(), createSampleQuestionBank())`, then `loadAdministration(...)`, then `startSession(context)`.
  - **Result:** state `in_progress`; 34 form questions, all 34 with status `draft`.
- **Current exposure:** none for students. The only caller is `src/v2/cli/main.ts`, which exits with code 3 without `--dev-demo` (re-checked in this audit). Any future UI or script that calls the library directly would bypass review entirely.

#### V-2 (Medium): the release decision reads a mutable policy object, and the session record misreports it

- **Files and functions:** `src/v2/adaptive/engine.ts`: `createAdaptiveEngine`, `Run` constructor, `sessionRecord`.
- **Problem:** the engine object is frozen, but it keeps a **reference** to the caller's policy, and nothing requires that policy to be frozen. `createAdaptiveEngine` computes `policyHash` once. `Run` re-checks only that the live policy is internally consistent.
- **Reproduction:**
  1. `const pol = { ...studentPolicy() }` and `const eng = createAdaptiveEngine(model, pol, 's')`.
  2. Then `pol.policyId = 'dev-sneaky'` and `pol.minReleaseStatus = 'draft'`.
  3. Then `replaySession(eng, [])`.
- **Result:**
  - the next step presents draft item `int_security_defense_1`;
  - `sessionRecord(...).policyId` is `dev-sneaky`;
  - `sessionRecord(...).policyHash` is still the **student** policy's hash.
- **Impact:** a session created as a student session can be switched to the draft demo after creation. Its reproducibility record then names a policy hash it did not run under. The live policy now allows drafts, so the questions are treated as drafts rather than passed off as reviewed. I inferred that from `allowsDraftQuestions`; I did not check the rendered report. This needs in-process code that holds an unfrozen policy. The shipped CLIs use frozen policies from `studentPolicy()` and `devDraftPolicy()`.

### 2.2 Confirmed latent weaknesses

These are reproduced with `evaluateExpertReview` under a **test-only** rule and registry. They cannot affect students today, because `APPROVED_EXPERT_REVIEW_RULE` is `null`, `REVIEWER_REGISTRY` is empty, and no bank status maps to `expert_reviewed`. Each becomes a real bypass the moment a rule is approved.

| ID | Severity once a rule exists | Finding | Reproduction | Location |
|---|---|---|---|---|
| **L-1** | **High** | **History can be deleted undetected.** `reviewHistoryViolations` is never called outside tests, so the build path checks only that the *current* history is internally consistent. Deleting a dissenting reviewer's whole record leaves a valid-looking history | Approvals by A (content) and B (language), plus a change request by C: blocked. Delete C's record: **qualifies** | `reviewIntegrity.ts`: `reviewHistoryViolations` (no caller); `items.ts`: `buildItemModel` |
| **L-2** | **High** | **Approvals are tied to the version number, not the content.** Wording can change without a version bump and keep its approvals. A version can also be **lowered** back to the number the old approvals name; the validator accepts any positive integer, and nothing compares versions to a baseline | Same records, changed `text`: **qualifies**. Version 2 with v1 approvals is blocked; set version back to 1 with the new wording: **qualifies** | `reviewIntegrity.ts`: `evaluateExpertReview`; `questionBankValidator.ts`: `validateMetadata` |
| **L-3** | Medium | **A version bump leaves objections behind.** Only records for the current version count, so a change request on v1 disappears once others approve v2 | C requests changes on v1; v2 approved by A and B: **qualifies** | `evaluateExpertReview` (current-version filter) |
| **L-4** | Medium | **Future-dated reviews count.** `buildItemModel` never passes `asOf`, so the future-date check never runs in the production path | Two approvals dated 2099-12-31: **qualify** | `items.ts`: `buildItemModel`; `recordProblems` (`asOf` optional) |
| **L-5** | Medium | **Registry provenance is unverified.** `registeredBy` is free text. Only `registeredBy === reviewerId` is refused, so two reviewers can register each other, or any made-up name can be the registrar | Mutual registration: 0 registry problems and **qualifies**; `registeredBy: 'anyone-at-all'` is accepted | `registryProblems` |
| **L-6** | Low | **The seal does not tie a model to the repository bank.** `buildItemModel` seals a model built from **any** bank the caller supplies. Once a rule exists, a supplied bank with forged records naming registered reviewers (whose IDs are public in code) would qualify | A bank with edited wording and status builds a sealed model (`isSealedItemModel` is true) | `items.ts`: seal design |

**Lower-severity confirmed inconsistencies:**

| ID | Finding | Reproduction |
|---|---|---|
| L-7 | **The author check compares exact strings.** An author of `"syn-a "` (trailing space) can be reviewed by `syn-a` | Qualifies |
| L-8 | **The validator's "reviewed needs a record" rule is weaker than the evaluator.** It counts **any** approval: of an old version, one later withdrawn by the same reviewer, or one with the rationale `"ok"` | All three validate. This affects only the `content_reviewed` status, which is not a release level |
| L-9 | **Expertise is not checked against the registry.** A record's `expertise` can be any non-empty text | Qualifies |

### 2.3 Attempted bypasses that were NOT reproduced (the protections hold)

| Route | Result |
|---|---|
| Copied model (`{ ...model }`) | Refused: "not produced by buildItemModel" |
| Hand-built model with `expert_reviewed` items | Refused |
| `byId.set`, `delete` and `clear`, and assigning into `ratingsByTarget` lists | `TypeError`; lists frozen |
| Substituting sealed items from a second, caller-built model via `Map.prototype.set.call` | 0 questions; foreign item not admissible |
| Policy ID games: student ID with draft level; `student-r21-v2` with draft level; `DEV-x` | All refused |
| Changing `lifecycle` on a built item | `TypeError` (frozen) |
| `lifecycleOverrides` to `expert_reviewed` | Refused |
| Engine object rebuilt with a fake model | Refused when the session runs |
| A dev-engine snapshot forged into `submitResponse` on a student engine | Rejected. **Robustness note:** it throws `LogMismatchError` instead of returning `{ ok: false }` |
| Self-registration through code | Impossible today: `REVIEWER_REGISTRY` is an empty, frozen module constant with no writer, and the rule is a non-parameter constant |
| Empty, placeholder, incomplete, malformed, impossible-date, wrong-question, future-version, reused-ID, out-of-order, wrong-role and pre-registration records | Each blocks qualification (verified by tests and by mutations M5, M6 and M11) |

## 3. Potential risks (not confirmed as vulnerabilities)

- **Fabrication by anyone who can edit the bank and the registry** (A5). Records copied from another question with an edited `questionId` qualify. No code can prove that a well-formed record describes a real review without signatures or an external identity source. The control is human review of changes.
- **Boilerplate rationales.** A rationale such as "This question is clear, appropriate and suitable for the intended students." passes and could be pasted onto every question. Only length, word count and placeholder words are checked.
- **Malicious code in the same process** can defeat any in-process seal (`WeakMap`/`WeakSet`). The design targets accidental and casual bypasses.
- **Future registry entries are not deep-frozen.** The registry array is frozen, but an entry's own `roles` array would be mutable unless frozen when it is added.
- **No revocation.** A registered reviewer cannot be marked as withdrawn; removing the entry would also invalidate their past records.
- **Performance.** The changes make session replay about 9–10% slower: 60 explained sessions took 1,006–1,134 ms against 925–1,025 ms on pristine HEAD. One full-suite run failed `tests/v2/adaptive/explain.test.ts` › "explainSession reproduces replaySession exactly…". It takes 1.7 s on its own; the next four full runs passed 1,182 of 1,182, and the failure message was not captured. The most likely cause is the 5 s per-test timeout under parallel load, which the extra cost brings closer.

## 4. Test coverage gaps

| ID | Gap | Evidence |
|---|---|---|
| **T-1** | **Admission is never tested.** No test shows a properly reviewed question being admitted by the student-level gate. A gate that wrongly blocks everything would go unnoticed | Mutation M13 (`admissibleUnder` returns `false` at student level): **all 1,131 V2 tests still passed** |
| T-2 | **Two end-to-end tests are shadowed.** B6 and B8 assert "0 presented", but the engine's early "no eligible scored item" check (reading the frozen `model.items`) stops the session before the item gate runs. They would pass without the item gate | Shown in the original task; only the direct `admissibleUnder` unit test catches mutation M2 |
| T-3 | **The positive control covers the pure function only.** No end-to-end positive control exists (correctly, since there is no rule), so the path from qualifying evidence to an eligible item has never run | No test has `admissible === true` |
| T-4 | **The history function is tested but unused.** `reviewHistoryViolations` has unit tests, but no test or CI check applies it to the real bank against a baseline | grep: callers are in tests only |
| T-5 | **No tests for V-1, V-2 or L-1 to L-6.** These behaviours are not prevented, so no test could assert they are | — |
| T-6 | **One test is timing-sensitive.** `explain.test.ts` (60 sessions) sits close to the 5 s default timeout under load | One intermittent failure |

**Mutations run in this audit:**

| Mutation | V2 tests failed |
|---|---|
| M7: remove the per-session integrity check | 3 |
| M8: remove the override-promotion check | 4 |
| M9: evidence ignores provenance and bank status | 2 |
| M10: a null rule no longer blocks | 103 |
| M11: allow future-version records | 2 |
| M12: count stale-version approvals | 3 |
| M13: gate always blocks at student level | **0 (survived)** |

All files were restored and checked by hash.

## 5. Files and functions involved

| File | Functions |
|---|---|
| `src/v2/review/reviewIntegrity.ts` | `evaluateExpertReview`, `recordProblems`, `registryProblems`, `rationaleProblem`, `reviewHistoryViolations`, `APPROVED_EXPERT_REVIEW_RULE` |
| `src/v2/review/reviewerRegistry.ts` | `REVIEWER_REGISTRY` |
| `src/v2/contract/questionTypes.ts` | `QuestionReview`, `REVISION_STATUSES`, issue codes |
| `src/v2/config/questionBankValidator.ts` | `validateMetadata` |
| `src/v2/adaptive/items.ts` | `buildItemModel`, `releaseEvidence`, `admissibleUnder`, `isSealedItemModel`, `ReadonlyLookup` |
| `src/v2/adaptive/engine.ts` | `createAdaptiveEngine`, `assertReleaseIntegrity`, `Run` constructor, `Run.eligible`, `Run.run` (early exit), `submitResponse`, `sessionRecord` |
| `src/v2/adaptive/policy.ts` | `assertValidPolicy`, `allowsDraftQuestions`, `withPolicy` |
| `src/v2/config/formValidator.ts`, `src/v2/session/administration.ts` | `createAssessmentForm`, `loadAdministration`, `startSession` (V-1) |
| `tests/v2/reviewIntegrity.test.ts` | All of the above |

## 6. Recommended fixes, by severity

None of these were applied. Each needs the usual repro → fix → regression test → full run.

**Priority 1: required before any approval rule or reviewer registration (L-1, L-2, L-3).**
1. **Tie each review to the content.** Add a `contentHash` to every review record: a stable hash of the stem, options, scale, target and pole. Treat a record as current only when its hash matches the question's present content. This closes L-2 whatever the version number says. It adds a field to the review record, so Anna should approve that schema addition.
2. **Make history checkable.** Commit a baseline snapshot of every question's review history and version. Run `reviewHistoryViolations`, plus "versions never decrease", as a test against it, so deletions, edits, reordering and version rollbacks fail CI (L-1, L-2).
3. **Carry objections forward.** Treat a reviewer's unresolved `changes_requested` as blocking across versions until that reviewer, or an approver-role record, explicitly closes it (L-3). How objections are closed is part of the approval-rule decision (Anna, #14 / RD-6).

**Priority 2: application paths (V-1, V-2).**

4. **Freeze the policy.** `createAdaptiveEngine` should store a frozen copy of the policy, and `Run` should recompute `policyHash` and compare it with `engine.policyHash` (V-2).
5. **Gate the fixed-form path.** `loadAdministration` and `startSession` should require either an explicit development flag or items that pass the same `releaseEvidence` gate. Alternatively, mark the API development-only with a runtime assertion (V-1).

**Priority 3: hardening (L-4 to L-9).**

6. **Future dates.** Reject review dates later than a recorded bank build date. Alternatively, have the student CLI pass a recorded session date as `asOf`; that keeps replay deterministic as long as the date is logged (L-4).
7. **Registrars.** Require `registeredBy` to appear in a separate, owner-maintained list of registrars, and refuse mutual registration (L-5).
8. **Bank hash.** Pin the approved bank hash for student release, and refuse a student engine whose `model.bankHash` differs (L-6).
9. **Normalise IDs.** Trim and lowercase author and reviewer IDs before comparing them (L-7).
10. **Align the validator.** For "reviewed", count only the latest record per reviewer for the current version, and apply the same rationale minimum (L-8).
11. **Expertise.** Require the record's expertise to match the registry entry, or drop the record field (L-9).
12. **Robustness.** Make `submitResponse` return `{ ok: false }` instead of throwing on a forged snapshot.

**Tests.**

13. **End-to-end positive control (T-1, T-3).** Use `vi.mock` on `reviewerRegistry.ts` and the rule constant **inside tests only** to show a fully reviewed synthetic question being admitted and presented. This adds no production seam.
14. **Regression tests for fixes 1–8** as each lands. Rewrite B6 and B8 so the early exit cannot mask the item gate (T-2).
15. **Timing.** Give `explain.test.ts` an explicit timeout, or reduce its session count (T-6).

## 7. Safe to keep as an uncommitted checkpoint?

**Yes.**
- **Stricter only.** Every change restricts behaviour. Nothing that was refused before is now allowed.
- **Outputs unchanged.** The 10 scenarios and the scripted demo produce byte-identical output to HEAD (checked in the original task), and student mode still shows 0 questions.
- **Tests pass.** 1,182 tests pass, apart from the one intermittent timeout described in section 3.
- **Main weaknesses are dormant.** The serious weaknesses (L-1, L-2, L-3) matter only once an approval rule exists. Until then they cannot release anything.

**Conditions:**
- do **not** set `APPROVED_EXPERT_REVIEW_RULE` or add registry entries before the Priority 1 fixes land;
- note the ~10% replay slowdown and the timing-sensitive test.

## 8. Is student release still blocked?

**Yes.** Four independent reasons, each sufficient on its own:
1. `APPROVED_EXPERT_REVIEW_RULE` is `null`, so `evaluateExpertReview` cannot qualify any question.
2. `REVIEWER_REGISTRY` is empty, so no record's reviewer is registered.
3. No bank status maps to `expert_reviewed` (`mapLifecycle`), so no item reaches the student policy minimum.
4. The student CLI (`node src/v2/cli/adaptive.ts`) reports "No questions are available under the current release policy", re-checked in this audit. The fixed-form CLI has no student mode and exits with code 3 without `--dev-demo`.

The fixed-form **library** path (V-1) is not a student release, but it is unprotected, and it must be gated before any student-facing use of that API.

## 9. Verification results (this audit)

| Check | Result |
|---|---|
| `npm.cmd test`, first run | 35 files: **1 failed, 1,181 passed** (`explain.test.ts`, intermittent; see section 3) |
| `npm.cmd test`, runs 2–5 | **1,182 passed** each time |
| `npx.cmd tsc --noEmit` | Clean |
| `npm.cmd run lint` | Clean |
| `vite build` (to the scratch folder) | Built |
| Student CLI | 0 questions |
| Tracked changes outside `src/v2` and `tests/v2` | 0 (V1 unchanged) |
