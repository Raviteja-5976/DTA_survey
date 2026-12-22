# DevTrack V2 — Final Project Audit

**Date:** 2026-12-20
**Branch:** `v2/development`
**HEAD:** `b87669a`. All V2 work since that checkpoint is uncommitted.
**Scope:** integrity, question bank, security, assessment quality, tests, documentation.

> **This audit is not independent.** It was produced by the same AI agent that wrote most of the V2 code under review. I re-ran every check against the current code rather than relying on earlier reports, and I record failures before any correction. Even so, I may share blind spots with the implementation. Treat this report as a structured self-audit. Before any pilot or release, a person or tool with no part in building V2 should repeat at least the security probes in §3 and the bank review in §2.

This audit changes no code, no assessment decisions, no approvals and no release gate. Nothing was staged, committed or pushed.

> **Post-audit status (added 2026-12-20, later the same day).** This report is kept as written. Several findings were then worked on:
> - **H-1** (random answers) and **M-4** (uniform headings): addressed by the response-quality check (`docs/v2/V2_RESPONSE_QUALITY.md`). Its thresholds are provisional.
> - **H-3, H-4, M-1, M-2** (latent review-integrity weaknesses, except C2 boilerplate rationale): fixed (`docs/v2/V2_REVIEW_INTEGRITY.md` §8).
> - **L-1:** the ledger replaces the unwired history check in the gate.
> - **M-6** (stale docs): updated.
> - **Still open:** H-2 (bank incomplete, blocked on owner decisions), M-3, M-5 (#22), M-7 (RD-11), L-2, L-3 and L-4.
>
> See `docs/v2/V2_REMAINING_WORK_COMPLETION_REPORT.md`.


---

## 0. Verdicts

| # | Area | Verdict |
|---|---|---|
| 1 | Software engineering completion | **Largely complete as a development demonstration.** The fixed-form and adaptive engines, replay, reporting, release gates and review-integrity checks are implemented and tested. Careless-response detection is not implemented. |
| 2 | Security readiness | **Adequate for the current state; not ready for a real approval rule.** No attack route reaches a student with a draft question. Several review-integrity weaknesses are confirmed but dormant: they become exploitable the moment an approval rule is set (H-3, H-4, M-1, M-2). |
| 3 | Question-bank completeness | **Incomplete.** 186 of the planned 320 adaptive placements are filled; 134 are missing; 0 of 16 careers have contrastive items. |
| 4 | Expert-review readiness | **Materials ready; process blocked.** The review sheets, guide and workflow exist. There are no registered reviewers, no approval rule and no review records. |
| 5 | Student pilot readiness | **Not ready.** No question is cleared for students, so the student path correctly presents nothing. Random answering produces confident recommendations (H-1). |
| 6 | Psychometric validation | **None.** No reliability, validity, fairness or norming evidence exists. The repository makes no such claim, and none should be made. |
| 7 | Production release readiness | **Not ready.** All of 2–6 block it. |

**No Critical findings.** Every route by which an unreviewed question could reach a student was tested and refused (§3).

---

## 1. Integrity

| Check | Result |
|---|---|
| Branch and HEAD | `v2/development` at `b87669a` |
| Staged changes | none |
| Uncommitted files | 40 entries: 14 modified tracked files, 26 untracked files or directories, all under `src/v2/`, `tests/v2/` or `docs/` |
| Files changed outside V2 | `git diff --name-only HEAD` lists nothing outside `src/v2/` and `tests/v2/` |
| V1 code | untouched |
| V1 tests | 5 files, **51 / 51 passing** |
| Line-ending warnings | the `LF will be replaced by CRLF` warnings are noise: CR counts were checked and equal the line counts |

**Not implemented:**
- careless-response detection (deliberately out of scope);
- binding approvals to question wording (`it.todo` in `tests/v2/reviewedReleaseE2E.test.ts`);
- wiring `reviewHistoryViolations` into any production path (L-1).

**Unused content:** the adaptive engine uses no single-select, multi-select or scenario items (M-7).

**Undocumented assumptions:**
- **Trusted callers.** The development token is an in-process identity object, so the design assumes every caller is trusted (L-2).
- **Trusted bank.** The adaptive model seal proves only that `buildItemModel` produced the model, not which bank it came from (H-4).

---

## 2. Question bank

Every count below was taken independently from `createSampleQuestionBank()`, `buildItemModel()` and `analyseMasterBank()`.

| Measure | Count |
|---|---|
| Questions written | 220. All IDs are unique and every question passes `validateQuestionBank`. |
| By type | rating 171, experience 15, single-select 14, multi-select 4, scenario 16 |
| By lifecycle status | draft **220**, reviewed 0, active 0 |
| Questions with any review record | **0** |
| Questions eligible for students (`releaseEvidence(...).admissible`) | **0** |
| Used in the adaptive bank | **186** (90 interest, 40 construct, 36 facet, 5 learning, 15 experience) |
| Not used by the adaptive engine | **34**: exactly the 14 single-select, 4 multi-select and 16 scenario items |
| Planned adaptive placements still missing | **134** of 320 |
| Interest ratings per domain | 6 each. The plan is 12. |
| Careers with contrastive items | **0 of 16** |
| Near-duplicate groups | 22, covering 45 questions |
| Confirmed wording defects | 13 questions. Double-barrelled 7, jargon 1, leading 1, scale fit 2, construct fit 2. |
| Wording concerns | 70 questions |
| Need expert judgement | 29 questions |
| `enemyGroup` set | 0 |

### Can a draft be shown as approved?

**No.** Tests and probes confirmed four protections:
- The validator refuses `reviewed` or `active` status without an approval record (`REVIEW_RECORD_REQUIRED`).
- Under the current null rule, `evaluateExpertReview` approves nothing.
- `studentReleaseProblems` blocks every question in fixed-form administrations.
- `admissibleUnder` blocks every question in adaptive administrations.

The report states the number of draft questions shown in every development run.

### Wording, from the read-only audit (`src/v2/analysis/questionQualityAudit.ts`)

- **Response bias.** All 90 interest ratings and all 40 construct ratings are keyed in the high direction. Every interest stem begins "How much would you enjoy…". Students who tend to agree with everything will therefore score high everywhere, as the uniform-answer runs in §4 show (M-4).
- **Jargon.** For example, "trade-offs" in `int_system_design_2`.
- **Overlapping constructs.** `analytical_thinking`, `logical_thinking` and `systematic_thinking` may measure the same thing.
- **Mirror pairs.** For example, `wrk_scope_high_2` / `wrk_scope_low_2`.
- **Weak career differentiation.** Each career except full-stack depends on exactly one core domain, and no contrastive items exist. Careers that share a domain therefore cannot be separated; the report states this honestly ("Shares answers with…").

---

## 3. Security

Probe scripts were run against the current working tree (`audit.ts`, `d9.ts`, CLI runs).

| Attack | Result |
|---|---|
| Fixed-form bypass: `loadAdministration` without the token | **Refused.** Every draft question gets `RELEASE_BLOCKED`. |
| Fixed-form with a copied token `{ ...DEVELOPMENT_RELEASE }` | **Refused** (`RELEASE_BLOCKED`) |
| Fixed-form CLI without `--dev-demo` | **Refused.** Exits with an explanation. |
| Changing the policy after the engine is created (formerly V-2) | **Refused.** The policy is snapshotted, and its hash is checked on every run. |
| Copied model or hand-built model (D1, D2) | **Refused** |
| Changing the lookup tables or item lifecycle (D3, D7) | **TypeError** (frozen or read-only) |
| Moving sealed items between models (D4b) | **Refused** |
| Policy with a forged student ID (D5) | **Refused** |
| Forged snapshot or rebuilt engine (D8) | **Refused** (`LogMismatchError`) |
| `--student-policy` together with `--dev-demo` | **Refused**, exit 2 |
| `--student-policy` with `--config B`, `--trace` or `--offer-finish-after` | Student mode; "No questions are available" |
| Adding reviewers without authorisation | The registry is an empty, frozen module constant with no writer (B5) |
| Deleting a dissenting review record (A1) | **Confirmed, dormant** (H-3) |
| Changing wording without a version bump (A2) | **Confirmed, dormant** (H-3) |
| Lowering the version to reuse old approvals (A3) | **Confirmed, dormant** (H-3) |
| Raising the version to escape an objection (A4) | **Confirmed, dormant** (H-3) |
| Copying records from another question (A5) | **Confirmed, dormant** (M-1) |
| Future-dated approvals (C1) | **Confirmed, dormant** (H-4) |
| Substituting an arbitrary bank (D4a) | **Confirmed, dormant** (H-4) |
| Registry provenance and self-registration (B1–B4) | **Confirmed, dormant** (M-1) |
| Misusing the development override | Available only by importing `DEVELOPMENT_RELEASE` (L-2) |

"Dormant" means the weakness is real, but nothing can be approved while `APPROVED_EXPERT_REVIEW_RULE` and `EXPERT_REVIEW_BANK_STATUS` are `null` and the registry is empty. Each one becomes live the moment the owner sets a rule.

---

## 4. Assessment quality

Measured with `final_quality.ts`, which runs synthetic respondents through `runSynthetic` under the development policy with seed `final-audit`.

| Respondent | Config | Questions shown | Low-differentiation flag | Career bands |
|---|---|---|---|---|
| Skips every question | A / B | 50 / 50 | no | 16 insufficient evidence |
| "Not tried yet" for every question | A / B | 50 / 50 | no | 16 worth exploring |
| Every answer 1 | A / B | 47 / 47 | yes (low) | 16 less reflected |
| Every answer 3 | A / B | 47 / 47 | yes (middle) | 16 worth exploring |
| Every answer 5 | A / B | 48 / 47 | yes (high) | 16 stronger |
| Random, 20 seeds | A | 50 each | n/a | top band holds 2–6 careers |
| Random, 20 seeds | B | 50 each | n/a | top band holds **1**–8 careers; three seeds give a single leading career |

- **Restoring a session.** Replaying the saved log reproduced an identical trace and question count for configs A and B. The determinism tests also pass.
- **Skipping every question.** Handled honestly ("Leading directions: none", "Not enough answers to say (not a negative result)"). However, the student still has to sit through 50 questions (M-5).
- **Random answers.** These produce confident leading careers with no warning (H-1).
- **Explanations.** `--explain` traces every selection reason. Each career entry names the domain answers it rests on. When careers share a domain, the report says they cannot be separated.

---

## 5. Tests

| Command | Result |
|---|---|
| `npm.cmd test` | 37 files, **1,215 passed, 1 todo, 0 failed** (1,216 in total) |
| `npx.cmd tsc --noEmit` (this is both typecheck and `lint`) | exit 0, no output |
| `npx.cmd vite build --outDir <scratchpad>/build` | exit 0; bundle 406.75 kB |
| V1 tests (`tests/{adaptive,engine,questionBank,scoring,validation}.test.ts`) | 5 files, **51 / 51** |

**Mutation checks from earlier sprints.**
- M2 survived at first: an early exit shadowed the item gate. Fixed by extracting `admissibleUnder` and testing it directly.
- M13 survived at first: there was no test that an approved question is admitted. Fixed by `tests/v2/reviewedReleaseE2E.test.ts`.

**Helper-only and mocked tests.** The reviewed-release test replaces the production `releaseDecisions.ts` and `reviewerRegistry.ts` with `vi.mock`. It proves the whole path works, but it never runs with the real decisions. That is unavoidable while the decisions are null.

**Flaky tests.**
- `explain.test.ts` once hit the 5 s default timeout during a recorded machine stall. Its limit was raised to 10 s, and this was disclosed.
- `adaptiveEngine.test.ts` "never exceeds 50 questions…" took 2.75 s against the same 5 s default, so it is at similar risk (L-4).

**Hidden or incorrect results.** No skipped tests, no `.only`, and no failures hidden behind try/catch were found. Expected outputs spot-checked against fresh runs of the engine matched.

---

## 6. Documentation

| Document | Problem |
|---|---|
| `docs/archive/V2_FINAL_STATUS_AND_HANDOVER.md` §12 | Says 1,099 tests; there are 1,215 + 1 todo. Does not mention the review-integrity work, the release gates or the owner decisions. |
| `docs/v2/V2_FINAL_COMPLETION_ROADMAP.md` | Says 1,090 / 1,090 in 33 files |
| `docs/v2/V2_ANNA_DEMO_CHECKLIST.md` | Says to expect 1,090 passing tests |
| `docs/archive/V2_TEST_RESULTS.md` | Says 1,057 in 31 files |
| `docs/archive/V2_IMPLEMENTATION_STATUS.md`, `docs/archive/V2_OVERNIGHT_HANDOVER.md` | Say 924 in 21 files |
| `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`, `docs/archive/V2_REVIEW_INTEGRITY_INDEPENDENT_AUDIT.md` | Older counts, but correct for their dates |

**No false claims found.** No document says questions are validated, approved, expert-reviewed or ready for production. The phrases found ("if a pilot is approved", "once editing is approved") are conditional.

**Commands.** All V2 commands in the docs include `--dev-demo` where it is needed. The `assess:terminal` commands are V1 and still correct.

**Citations.** Source S24 (Willis) was checked earlier. S01–S23 in `docs/v2/V2_EVIDENCE_AND_RESEARCH_REGISTER.md` were **not** re-checked in this audit.

---

## 7. Findings

### High

**H-1 — Random answers produce confident recommendations.**
- **Where:** `src/v2/adaptive/report.ts` → `buildAdaptiveReport` (line 193) and `renderAdaptiveReport` (line 480, "Leading directions"). Root cause: no careless-response detection anywhere in `src/v2/adaptive`.
- **Reproduce:** run `randomRespondent('seed0')` through config B and render the report.
- **Evidence:** the report says `Leading directions: ML Engineer` with no warning. Over 20 random seeds on config B, the top band held 1–8 careers.
- **Impact:** a student who answers without reading gets a specific career recommendation that their answers do not support.
- **Fix:** an owner-approved response-quality check, such as consistency between mirror items, response-time floors or flagging a uniform pattern. When it fires, suppress or caveat the leading directions. Deferred by brief; required before a pilot.

**H-2 — The question bank is incomplete and nothing is reviewed.**
- **Where:** `src/v2/content/sampleQuestionBank.ts` and `src/v2/content/bankExpansion.ts`; reported by `analyseMasterBank` in `src/v2/adaptive/masterBank.ts`.
- **Reproduce:** `node src/v2/cli/masterBank.ts`.
- **Evidence:** 186 of 320 placements filled; 0 contrastive items; 220 of 220 questions draft; 0 eligible for students.
- **Impact:** no student administration is possible, and careers that share a domain cannot be told apart.
- **Fix:** follow `docs/v2/V2_QUESTION_BANK_COMPLETION_PLAN.md`, then expert review.

**H-3 — Approvals are not tied to review history or question content (dormant).**
- **Where:** `src/v2/review/reviewIntegrity.ts` → `evaluateExpertReview` (line 165). `reviewHistoryViolations` (line 212) exists but is never called by `buildItemModel` (`src/v2/adaptive/items.ts:263`) or `studentReleaseProblems` (`src/v2/review/releaseGate.ts:59`).
- **Reproduce:** `audit.ts` probes A1–A4.
- **Evidence:**
  - Deleting a dissenting record turns `qualifies` from false to true.
  - Wording can change while the version stays the same.
  - Lowering the version back restores old approvals.
  - Raising the version leaves an unresolved objection behind.
- **Impact:** once an approval rule exists, anyone who can edit the bank can approve, or keep approved, content that experts never approved.
- **Fix:** before setting the rule:
  - store a content hash in each review record and compare it;
  - keep review history append-only, checked against a committed baseline with `reviewHistoryViolations`;
  - forbid lowering a version;
  - carry unresolved objections forward to later versions.

**H-4 — Future-dated approvals count, and any caller-supplied bank can be sealed (dormant).**
- **Where:** `src/v2/adaptive/items.ts` → `buildItemModel` (line 203), via `expertReviewOf` (`src/v2/review/releaseGate.ts:48`).
- **Reproduce:** `audit.ts` probes C1 and D4a.
- **Evidence:**
  - The `asOf` option (`reviewIntegrity.ts:97`, check at line 137) is never passed, so an approval dated 2099 counts.
  - `buildItemModel(config, anyBank)` returns a sealed model. The seal proves which function built the model, not which bank it came from.
- **Impact:** once a rule is set, a crafted bank with crafted records would pass the adaptive gate.
- **Fix:** pass `asOf` as the current date; and, in the student path, pin the bank by identity or hash to the repository bank.

### Medium

**M-1 — Reviewer registry and record provenance are not verified (dormant).**
- **Where:** `src/v2/review/reviewIntegrity.ts` → `registryProblems` (around line 89) and `recordProblems` (line 129).
- **Evidence:**
  - `registeredBy` is free text, so two reviewers can register each other (B1, B2).
  - The author check is an exact string comparison, so `"syn-a "` with a trailing space is treated as a different person (B3).
  - The expertise field is not checked against the registry (B4).
  - Records can be copied from another question by editing `questionId` (A5).
- **Fix:** a list of owners who may register reviewers; normalised IDs; expertise drawn from the registry; record IDs bound to the question and content hash.

**M-2 — The validator is weaker than the release evaluator.**
- **Where:** `src/v2/config/questionBankValidator.ts`, review section (lines 322–379).
- **Evidence:**
  - Accepts the rationale "ok", which the evaluator would reject (C3).
  - Accepts `reviewed` status backed by an approval of an older version (C4).
  - Accepts `reviewed` status when the approver later requested changes (C5).
  - The rationale check is length only, so boilerplate text passes (C2).
- **Impact:** `reviewed` status can overstate review quality. This does not affect student release, which uses the evaluator.
- **Fix:** have the validator call the same record checks as the evaluator.

**M-3 — Leftover wording defects.** The quality audit found 13 confirmed defects, 70 concerns and 22 near-duplicate groups (details in `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`). Question wording was outside this work's scope.

**M-4 — Bias toward agreeing, and contradictory headings when every answer is the same.**
- **Where:** question keying in the bank; headings in `src/v2/adaptive/report.ts` → `renderAdaptiveReport` (line 546).
- **Evidence:** when every answer is 5, the report correctly opens with "NO CLEAR PREFERENCE YET". It then lists all 16 careers under "YOUR LEADING DIRECTIONS / STRONGER CURRENT EVIDENCE".
- **Fix:**
  - add reverse-keyed items (a decision for the owner and the experts);
  - change the headings when the same answer is given everywhere.

**M-5 — Students who don't engage still get a long session and a broad result.**
- Skipping every question still takes 50 questions.
- Answering "not tried yet" every time takes 50 questions and puts all 16 careers under "Worth exploring". That reads as encouragement, but no answer supports it.
- **Fix:** a rule, decided by the owner, for stopping when the student is not engaging.

**M-6 — Current-state documents are out of date.** See §6. The handover, roadmap, demo checklist and test-results docs give old test counts and leave out the review-integrity work, the release gates and the two pending owner decisions.
- **Fix:** update those four documents.

**M-7 — 34 written items are never used adaptively.** The single-select, multi-select and scenario items appear only in fixed forms, so the adaptive bank cannot use their content.
- **Fix:** either map them to adaptive slots (a design decision), or record them as fixed-form-only.

### Low

- **L-1 — `reviewHistoryViolations` is dead code.** It is implemented and tested but not wired in. The fix is part of H-3.
- **L-2 — Any module can use the development override.**
  - `DEVELOPMENT_RELEASE` (`src/v2/session/administration.ts:55`) is exported, and any code that imports it can load drafts. This relies on in-process trust; a copied token is refused.
  - Today only `src/v2/cli/main.ts` uses it, after its `--dev-demo` check.
  - **Fix:** a lint or test rule limiting which modules may import it.
- **L-3 — The fixed-form report does not record whether it was a development run.** The report object does not carry `context.release`. The development label lives only in the CLI banner and the generic "EXPERIMENTAL PROTOTYPE" notice, so a report saved from a development run cannot be distinguished from a student run.
- **L-4 — Timing margins.**
  - Replay is 8–15% slower than at HEAD, which is acceptable.
  - One test (`adaptiveEngine.test.ts`) runs in 2.75 s against a 5 s limit, a flakiness risk on slow machines.
- **L-5 — Wording-to-version binding is an `it.todo`.** This is an honest placeholder for H-3, not a hidden failure.

### Informational

- **I-1 — Not independent.** See the opening note.
- **I-2 — Citations S01–S23 were not re-checked** in this audit.
- **I-3 — V1 is untouched**, and its 51 tests pass.
- **I-4 — The two owner decisions are still null and the registry is empty.** This is by design: nothing has been approved, and nothing can be until the owner acts.

---

## 8. What was not done

- **No code changes.** Every finding above is documented, not fixed.
- **No changes to `releaseDecisions.ts` or `reviewerRegistry.ts`**, or to any question, the allocation, scoring or selection.
- **No commit and no push.**
- **Not checked:** the citations (I-2), and a human cognitive review of question wording.
