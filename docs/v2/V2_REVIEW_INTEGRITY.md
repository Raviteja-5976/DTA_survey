# DevTrack V2: review integrity and the student release gate

**Date:** 2026-12-20. **Status:** implemented on `v2/development` and not committed. HEAD is still `b87669a`.

**Audience:** Anna, the next developer, and anyone who will record expert reviews.

**Summary:** a question can now reach students only if its own bank record holds verifiable expert-review evidence that meets an **approved** rule. No rule is approved and no reviewer is registered, so **no question qualifies**. Student mode still shows 0 questions. No question was marked as reviewed and no review was invented.

---

## 1. What was wrong (confirmed at runtime before the fix)

| # | Gap | Result before the fix |
|---|---|---|
| G1 | The validator accepted `status: "reviewed"` or `"active"` with no review record | `validateQuestionBank` returned `ok: true` |
| G2 | A hand-built or copied item model, with items set to `expert_reviewed` and an empty `unauditedPromotions`, was accepted by the student policy | The student engine **presented a draft question** (`int_data_pipelines_1`) |
| G3 | The lookup maps inside a "frozen" item model (`byId`, `ratingsByTarget` and its lists) could be changed | 171 entries replaced. Presentation was still stopped by a separate check, but the model was not actually immutable |
| G4 | An engine object rebuilt by hand skipped the checks in `createAdaptiveEngine` | Not checked when a session ran |
| G5 | Review records had no rationale, question version, expertise, revision status or history link, so nothing could tell a real expert review from an empty one | Not representable |

The existing `lifecycleOverrides` path was already refused for student release, and still is.

## 2. How the gate works now

A question is shown under any policy at student level (`minReleaseStatus` at or above `expert_reviewed`) only when **all** of the following hold. They are checked in `src/v2/adaptive/items.ts` (`admissibleUnder` and `releaseEvidence`) and in `engine.ts`:

1. **Provenance.** The item and the model were created by `buildItemModel` from the question bank. A module-private `WeakMap`/`WeakSet` seal records them, so a copied, hand-built or substituted item is never admissible. A model that is not sealed is refused when the engine is created **and** again every time a session runs.
2. **Bank status.** The status in use is the bank's own status, not a caller override.
3. **Review evidence.** `evaluateExpertReview` in `src/v2/review/reviewIntegrity.ts` passes on the item's bank record, using the repository's reviewer registry and the approved rule. Both are module constants; no caller can pass a weaker registry or rule.
4. **Status level.** The status meets the policy minimum. No bank status maps to `expert_reviewed` today (RD-6).

A development policy that admits drafts (`dev-…`) keeps its current behaviour: status only, and every question labelled DRAFT. Master-bank counts of "expert-reviewed" and "pilot-tested" items now also require evidence.

## 3. The review record

These optional fields were added to `metadata.reviews[]`. Records without them stay valid in the bank, but they can never count as expert evidence.

| Field | Meaning | Validator (always, when present) | Expert evidence (all required) |
|---|---|---|---|
| `recordId` | Unique ID in this question's history | Valid ID, not duplicated | Required |
| `reviewerId`, `role`, `decision`, `date` | Existing fields | As before; reviewer ≠ author | Reviewer must be registered for that role, and registered on or before the date |
| `questionId` | The question reviewed | Must equal the enclosing question | Required |
| `questionVersion` | The version reviewed | Positive integer, not above the current version | Must equal the current version to count |
| `expertise` | The reviewer's relevant expertise | Non-empty | Required |
| `rationale` | Written reasons | Non-empty | At least 40 characters and 6 different words; no placeholders such as TODO, TBD or lorem ipsum (thresholds are **[PROPOSED]**) |
| `revisionStatus` | `none_required`, `required` or `completed` | Must agree with the decision | An unresolved `required` blocks qualification |
| `supersedes` | The reviewer's own earlier record that this one follows | Must name an **earlier** record by the **same** reviewer | A reviewer's later record must supersede their previous one, and may not be for an older version |
| `contentHash` (added 2026-12-20) | SHA-256 of the question's content (`questionContentHash`: every field except `metadata`) | 64 lowercase hex characters | Required; for the current version it must equal the hash of the current content, so a wording change voids approvals even without a version bump |

**History is append-only.**
- Records are kept oldest first, and a decision is changed by adding a superseding record, never by editing an old one.
- A record that silently replaces an earlier one blocks qualification.
- `reviewHistoryViolations(before, after)` detects deleted, edited or reordered records, and removed questions, between two versions of a bank. It is a tooling function.
- **Since 2026-12-20 the release gate enforces history with the review ledger** (`src/v2/review/reviewLedger.ts`, empty). Every record must appear in the ledger with the same hash, and a ledger record missing from the history blocks the question. See §8.

**Fail-closed.** One invalid record anywhere in a question's history, an invalid registry or a missing rule blocks the question.

**Status "reviewed" or "active"** needs a *standing* approval (`REVIEW_RECORD_REQUIRED`). Since 2026-12-20 that means the approving reviewer's latest record approves the current version, any rationale passes the gate's rationale rule, and no reviewer's latest record asks for changes. A legacy record with neither `questionVersion` nor `rationale` still supports this content-review status, and the gate still rejects it. Neither status reaches students; both map to `content_reviewed`.

## 4. What is BLOCKED (human input required)

| Item | Where | Who |
|---|---|---|
| The sufficiency rule: which roles, how many distinct approvers, and how disagreement is resolved | `APPROVED_EXPERT_REVIEW_RULE = null` in `releaseDecisions.ts`; agreement rule in `V2_EXPERT_REVIEW_WORKFLOW.md` | Anna (decision #14 / RD-6), with the psychometrician |
| Which bank status means "expert reviewed" (the status list has none) | `QUESTION_STATUSES` and `mapLifecycle`; RD-6 | Anna |
| Registering real reviewers | `src/v2/review/reviewerRegistry.ts` (empty) | Anna or her delegate, when reviewers are engaged |
| Rationale thresholds (40 characters, 6 words) | `MIN_RATIONALE_CHARS` and `MIN_RATIONALE_WORDS` | Anna / expert panel (currently [PROPOSED]) |
| Who may register reviewers (RD-14, new) | `REGISTRY_AUTHORISERS = []` in `releaseDecisions.ts` | Anna |
| Which exact bank is released to students (RD-15, new) | `RELEASED_BANK_HASH = null` in `releaseDecisions.ts` | Anna, after review is complete |
| Entering accepted records in the ledger | `src/v2/review/reviewLedger.ts` (empty) | Whoever is allowed to change the bank, at the same time as the record |

Until all of these exist, no question can be expert-reviewed, whatever its records say. This is intended.

## 5. Bypass attempts covered by regression tests

`tests/v2/reviewIntegrity.test.ts` (83 tests at the time; 87 after the 2026-12-20 hardening):

| Attempt | Result |
|---|---|
| B1: `lifecycleOverrides` to `expert_reviewed` | Refused |
| B2: a hand-built or spread-copied model | Refused at engine creation |
| B3: an engine object rebuilt with a fake model | Refused when the session runs (replay and explain) |
| B4: an engine object with the student policy ID but a draft release level | Refused when the session runs |
| B5: changing `byId` or `ratingsByTarget`, or their lists | Throws `TypeError`; lists are frozen |
| B6: low-level substitution past the lookup guard | Substituted items are unsealed; 0 questions presented |
| B7: a bank question with well-formed synthetic review records | Not admissible (no registry entry, no rule) |
| B8: a `dev-` policy at expert level | Same item-level gate as the student policy |
| Item-level gate | An expert-level status without evidence is refused at student level, and allowed only in the draft demo |
| Empty, incomplete, placeholder, unregistered, self-registered, wrong-role, author-as-reviewer, pre-registration, future-dated, stale-version, silent-overwrite, reused-ID, out-of-order and single-reviewer-two-roles records | Each one blocks qualification |
| A positive control under a **test-only** registry and rule | Qualifies, which proves the negative tests can fail |

**Mutation check.** Six deliberate breakages of the fix were each caught by at least one test:
- removing the model seal check;
- making the item gate ignore evidence;
- removing the "reviewed needs a record" rule;
- making the lookups writable;
- turning off the rationale check;
- ignoring the registry.

## 6. Remaining risks (honest)

- **Fabrication by someone with write access.** The checks cannot prove that a well-formed record describes a review that really happened. Someone who can edit both the bank and the registry could forge both. The control is human: changes to `reviewerRegistry.ts`, the rule, and any `reviews[]` entry should be reviewed by someone other than the author. There are no signatures or external identity checks. See §9.1 for the full threat model and the external controls stronger tamper evidence would need.
- **In-process code is trusted.** The seal is a `WeakMap`/`WeakSet` inside one Node process. It stops accidental and casual bypasses (copies, hand-built models, rebuilt engine objects, dev options). It does not stop deliberately malicious code running in the same process.
- **History (since 2026-12-20).** The ledger makes deleting or editing a record visible, because the change must touch two files. Someone who can edit both files can still edit both; the ledger supports human review and is not cryptographic proof.
- **Future dates (since 2026-12-20).** The production gate passes today's UTC date, so a future-dated record never counts. The cost is that whether a question qualifies can change when the date passes a record's date. That is intended: a review that has not happened yet cannot count.
- **The item-level gate is shadowed today.** No bank status reaches `expert_reviewed`, so the engine's early "nothing eligible" check stops student sessions before the item gate is reached. That gate is unit-tested directly and becomes the active control once RD-6 maps a status to expert review.
- **Content review (`reviewed`) needs one standing approval.** It is not a release level; whether it needs more is part of RD-6.
- **Boilerplate rationale (C2) is still possible.** A long generic rationale reused on every question passes the length and word rules. Judging rationale quality is left to human review.

## 7. Files changed

**Modified (tracked):**
- `src/v2/contract/questionTypes.ts`: optional review fields, `REVISION_STATUSES`, and two issue codes.
- `src/v2/config/questionBankValidator.ts`: validation of the new fields, and the "reviewed needs a record" rule.
- `src/v2/adaptive/items.ts`: the seal, `releaseEvidence`, `admissibleUnder`, `isSealedItemModel`, and read-only lookups.
- `src/v2/adaptive/engine.ts`: `assertReleaseIntegrity` at engine creation and at every session run; the item gate in `eligible`.
- `src/v2/adaptive/masterBank.ts`: the expert and pilot tiers require evidence.
- `tests/v2/contractImmutability.test.ts`: one line, adding the new frozen `REVISION_STATUSES` to the export inventory guard. The guard verified that it is frozen.

**New:**
- `src/v2/review/reviewIntegrity.ts`
- `src/v2/review/reviewerRegistry.ts` (empty)
- `tests/v2/reviewIntegrity.test.ts`
- this document

**Unchanged:** V1, the 220 questions and their statuses, career scoring, adaptive selection, bands and thresholds. The 10 scenarios and the scripted demo produce byte-identical output to HEAD.

## 8. Hardening before any real review (2026-12-20)

The final audit (`docs/archive/V2_COPILOT_INDEPENDENT_FINAL_AUDIT.md`, H-3, H-4, M-1, M-2) confirmed weaknesses that were dormant only because nothing can be approved yet. All but C2 are now fixed. No real reviewer, record, approval, registrar or released bank was created. Every new governance value is empty or null.

| Weakness (audit) | Fix | Where | Test |
|---|---|---|---|
| A1 deleted dissenting record | Review ledger: every record must be in it with the same hash, and a ledger record missing from the history blocks the question | `reviewLedger.ts`; `evaluateExpertReview` | E2E "deleting a dissenting review record…"; unit "a deleted record that is still in the ledger…" |
| A2 wording change without a version bump | `contentHash` on each record must match the current content | `questionContentHash`; `recordProblems` | E2E and unit "wording change without a version bump" |
| A3 version rolled back | Same content binding; a reviewer's later record may not be for an older version | `recordProblems` | E2E "lowering the version back…" |
| A4 objection escaped by a version bump | A reviewer whose latest record (any version) requests changes blocks the question until they record a later decision | `evaluateExpertReview` | unit "objection … carried forward", with a positive control; E2E (validator layer) |
| A5 records copied from another question | The content hash belongs to the original question; the ledger entry is keyed by question | as above | E2E "records copied from another question" |
| B1/B2 registry provenance | `registeredBy` must be an authorised registrar (`REGISTRY_AUTHORISERS`, empty) | `registryProblems` | unit "registry entries need an authorised registrar" |
| B3 exact-string author check | IDs compared trimmed and case-insensitive; record `reviewerId` must be a plain ID | `normalisedId` | unit (author " TEST-Content-Reviewer ") |
| B4 expertise unchecked | The record's expertise must match the registry entry | `recordProblems` | unit |
| C1 future-dated approval | The production gate passes `asOf` = today (UTC) | `releaseGate.expertReviewOf` | E2E "a review dated in the future…" |
| C3–C5 validator weaker than the gate | The validator applies the gate's rationale rule and requires a standing approval with no outstanding objection | `questionBankValidator.ts` | E2E "the bank validator now rejects…" |
| D4a arbitrary bank substitution | Student release accepts only the bank whose SHA-256 equals `RELEASED_BANK_HASH` (null) | `releasedBankProblem`; `buildItemModel`; `loadAdministration` | E2E (adaptive and fixed-form) |
| C2 boilerplate rationale | **Not fixed**: needs human judgement | — | — |

**Fail-closed.** `evaluateExpertReview` called without `ledger` or `authorisers` accepts nothing. `expertReviewOf` without a bank hash accepts nothing.

**Mutation check.** Disabling each of the ten new rules makes at least one test fail.

**Selection unchanged.** Adaptive traces and bands for 270 synthetic sessions are byte-identical to HEAD.

**Test-only governance.** `tests/v2/reviewedReleaseE2E.test.ts` replaces `releaseDecisions.ts`, `reviewerRegistry.ts` and `reviewLedger.ts` with `vi.mock` in that file only. A test checks that the production files still hold the null and empty values.

## 9. Threat model and known limits (clarified 2026-12-20)

Added after `docs/archive/V2_FINAL_INDEPENDENT_VERIFICATION.md` (F-7, F-8 and §4). Nothing in this section is implemented as code. It states what the application-level checks can and cannot show.

### 9.1 Someone who can change both the question bank and the review ledger can forge a consistent history

**What the checks do.** The checks guarantee that the bank, the ledger, the registry and the release decisions are **consistent with each other**:
- every review record matches its ledger hash;
- every record is bound to the question's content hash;
- the registry entries were registered by a listed registrar;
- the bank's hash equals `RELEASED_BANK_HASH`.

That detects accidental edits, and one-sided edits where someone changes one file but not the other.

**What the checks cannot do.** They cannot show that a record describes a review that really happened. The bank, `reviewLedger.ts`, `reviewerRegistry.ts` and `releaseDecisions.ts` are all ordinary files in the same repository. Someone with write access to them can:
1. write a record;
2. compute its hash with the project's own functions;
3. add the matching ledger entry;
4. register the reviewer under a listed registrar;
5. set the released-bank hash.

Every check then passes. Hashes computed and checked by the same application, from files the same person can edit, are **not tamper-proof**. No amount of application-level validation changes that. This limit is not solved, and no document should say it is.

**External controls that stronger tamper evidence would need** (none exists today; each is a decision for the owner, not something the code can supply):

| Control | What it adds |
|---|---|
| Protected branch, with required independent review (e.g. code owners) for the bank, `reviewLedger.ts`, `reviewerRegistry.ts` and `releaseDecisions.ts` | A second person must approve every change to the governance files. It does not stop a dishonest approver. |
| Signed commits from verified keys | Each change is tied to an identity, so it is attributable. |
| Separation of duties: the ledger and the released-bank hash kept by a custodian who cannot edit the bank, ideally outside this repository | Forging a history then needs two people working together. |
| Review records signed by each reviewer with a personal key, with public keys held by the registrar outside the repository | A record can no longer be written by someone other than the named reviewer. |
| An append-only external log (write-once storage or a transparency log) of ledger entries and of each released-bank hash, published outside the repository | Later rewriting becomes visible, even to someone who controls the repository. |
| The release decision (bank hash, date, approvers) recorded in a change ticket outside the repository | A second, independent record of what was released. |

**Recorded as a new owner decision, not decided here:** **RD-16 (proposed)**: which of these controls are required before real reviews or a pilot. Until then, the review-integrity checks are evidence of *consistency*, not of *authenticity*.

### 9.2 Reviewer expertise is checked for consistency only

`recordProblems` requires a record's `expertise` to match the reviewer's registry entry exactly. That stops a record from claiming different expertise from the one registered.

Nothing in the software verifies that the registry entry is **true**. Expertise is a statement made by the registrar (RD-14) when they register the reviewer.
- **What the process needs.** The registrar checks the reviewer's background before registering them and keeps the evidence outside the repository.
- **What the repository must not hold.** No credentials, CVs or personal documents belong in the repository (privacy).

No reviewer, credential or expertise statement has been created by this work.

### 9.3 Old-style review records: the validator and the release gate differ on purpose

An old-style review record has no `questionVersion`, no `rationale` and no `contentHash`; such records were written before those fields existed.
- **The bank validator** still lets these records support the content-review status `reviewed` (`questionBankValidator.ts`, the `legacy` flag).
- **The student release gate** never accepts them as expert review. It reports "questionVersion is missing or invalid".

**Why this cannot reach a student.** `reviewed` maps to `content_reviewed`, which is below `STUDENT_MIN_RELEASE_STATUS` (`expert_reviewed`). Three tests in `tests/v2/reviewIntegrity.test.ts` pin this ("old-style review records: validator and release gate differ on purpose").

**Why the exception was not removed.** Removing it makes 418 existing tests fail, because the shared synthetic test fixture (`tests/v2/fixtures/syntheticQuestionBank.ts`) uses old-style records. Updating that fixture would mean writing review versions and rationales that no reviewer gave. Whether content-review status should also require the audit fields is part of **RD-6** (status mapping).

