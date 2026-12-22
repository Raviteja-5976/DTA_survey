# DevTrack V2: Verification of the Final Engineering Changes

**Date:** 2026-12-20
**Branch:** `v2/development`
**Subject:** the claims in `docs/v2/V2_REMAINING_WORK_COMPLETION_REPORT.md`, checked by reproducing them.

> **This is not an independent audit.** The agent that wrote the verified code also wrote this verification. To limit that bias:
> - every claim was re-run from scratch;
> - the end-to-end security checks used a new test file written for this verification (with test-only reviewers, registrar and ledger), not the project's own tests;
> - findings are reported even where they contradict the completion report.
>
> A genuinely independent reviewer should still repeat the checks in §2 and §3.

**Constraints honoured:**
- no source, test, question-bank, reviewer-setting or release-decision file was modified;
- nothing was staged, committed or pushed;
- all probes ran from the session scratchpad.

The only repository change is this document (see §10).

---

## 1. Summary

| Area | Report claim | Verified result |
|---|---|---|
| Tests | 40 files, 1,253 passed | **Reproduced:** 40 files, 1,253 / 1,253, exit 0 |
| V1 tests | unchanged | **Reproduced:** 51 / 51; no V1 file modified |
| Typecheck, lint, build | exit 0; bundle `index-BCVbyWC6.js` 406.75 kB | **Reproduced** exactly |
| Security tests | 4 files, 148 / 148 | **Reproduced** |
| Career evidence | 56 synthetic respondents, every suggestion supported | **Reproduced:** 25 profiles + 30 random + 1 split = 56; 0 violations in a separate probe |
| Random respondents | "about 85–96% tentative or inconclusive" | **Numerically reproduced, but misleading.** "Tentative" still names careers (F-1) |
| Consistent respondents | never inconclusive | **True for the simulated profiles. False** for a realistic selective-interest pattern (F-2) |
| Review integrity | deletion, substitution, back-dating, bank swap and wording change are blocked | **Reproduced** with an independent positive and negative suite (8 / 8) |
| Mutation testing ("10 rules killed") | claimed | **Not reproduced.** Reproducing it would require changing source, which this brief forbids |
| Bank counts | 220 questions, all draft, 0 reviews | **Reproduced** |

**Severity counts:**
- High: 1
- Medium: 2
- Low: 5
- Governance and residual notes: 6

The engineering work is sound and honestly tested. The main gap is assessment quality: the response-quality check is a reasonable first guard, but it neither suppresses random answering as fully as the report implies nor avoids suppressing some legitimate answer patterns.

---

## 2. Response quality (`src/v2/adaptive/responseQuality.ts`)

### 2.1 Calibration reproduced

The probe ran 200 synthetic sessions per profile, under configurations A and B.

| Synthetic profile | Config A | Config B |
|---|---|---|
| Random, with skips | adequate 30 / limited 70 / inconclusive 100 | 28 / 63 / 109 |
| Random, no skips | 7 / 86 / 107 | 8 / 90 / 102 |
| Consistent, ±1 noise | adequate 193 / limited 7 | 185 / 15 |
| Two clear likes | adequate 200 | 200 |
| Unusual but consistent | limited 200 | limited 200 |

These figures match `docs/v2/V2_RESPONSE_QUALITY.md` exactly. They are synthetic. **They are not a detection rate for real students**, and this verification treats them only as evidence that the code does what its documentation says.

### 2.2 Checks that work as described

- **Identical answers.** An all-high session gives `no_clear_preference`, with no directions named. One area answered 5 and everything else 2 is correctly *not* flagged: it is adequate, with a 96% share of one value but a clear preference.
- **Many skipped questions.** An 85%-skipped session gives `inconclusive_insufficient`, and every career is moved to "Not suggested".
- **Insufficient and contradictory are kept separate,** in both the verdict and the wording.
- **Neutral wording.** Explanations describe the answers, never the student, and the report never changes a band or the question sequence. A diff against HEAD confirmed that selection is unchanged.
- **Determinism.** Rules are frozen and versioned (`v2-response-quality-0.1-provisional`).

### 2.3 Thresholds

`RESPONSE_QUALITY_RULES`:

| Rule | Value |
|---|---|
| conflictSpread | 3 |
| minConflictingTopics | 3 |
| minConflictShare | 0.3 |
| minConflictsForTentative | 2 |
| identicalShare | 0.9 |
| minAnswersForIdenticalCheck | 12 |
| manySkippedShare | 0.4 |
| minShareOfAreasAnswered | 0.5 |
| maxLeadingGroup | 5 |

- These values have **no research basis**. They are engineering choices, and the code and documentation say so (RQ-1, "provisional").
- That is acceptable for a prototype, **provided** they are not described as validated. The documents comply.
- F-1 and F-2 show that the values materially change what students see, so RQ-1 is not a cosmetic decision.

---

## 3. Findings

### F-1 (High): random answering still produces named career suggestions in about half of sessions

- **Location:**
  - `src/v2/adaptive/responseQuality.ts`, `assessResponseQuality`: `mayShowLeadingDirections` is true for both `adequate` and `limited`;
  - `src/v2/adaptive/report.ts`, the "Leading directions" line.
- **Reproduction:** 200 sessions of `randomRespondent(seed, pSkip, 0.05)` per configuration; count reports that name at least one leading direction.
- **Evidence:**
  - named directions appear in **98 / 200 (A)** and **112 / 200 (B)** random sessions;
  - in 6 (A) and 10 (B) of them, *exactly one* career is named, which reads as a specific recommendation;
  - "limited" adds the suffix "(tentative – see the overall summary)", but the careers are still named in the summary line.
  - The report's phrase "85–96% tentative or inconclusive" is arithmetically correct, but it counts named-but-tentative results as caught.
- **Impact:**
  - H-1 from the previous audit is only **partly** fixed;
  - a student who clicks through at random can still receive a named, single-career direction;
  - the completion report's wording overstates the fix.
- **Correction:** owner decision, with no code change made here:
  - **(a)** report the split explicitly ("about 50% of random sessions still name directions, marked tentative");
  - **(b)** consider not naming careers under `limited` when the only reason is contradiction;
  - **(c)** collect M-RQ data in the pilot before choosing.

  Update the report's §3.1 wording in any case.

### F-2 (Medium): legitimate selective interest within an area is classed as contradictory

- **Location:** `responseQuality.ts`: `keyedAnswersByTarget` and the `conflictSpread: 3` rule (line 152).
- **Reproduction:**
  - in N of the 15 areas, the student answers each domain item 5 or 2, chosen deterministically by `fnv1a32(itemId) % 2`, meaning they like some activities in an area and only a little others;
  - other areas are answered 1; other channels 3.
- **Evidence:**

  | Areas with selective interest | Verdict |
  |---|---|
  | 2 or 4 | `limited` |
  | 6 | `inconclusive_contradictory` (6 of 15 topics "conflict"; 7 directions withheld) |
  | 15 | inconclusive |

  "A little" (2) vs "Very much" (5) has a spread of 3 and therefore counts as a contradiction.
- **Impact:** a coherent, discriminating student can be told the report cannot suggest anything, which is unfair suppression. The documentation's claim that "consistent synthetic sessions are never inconclusive" holds only for the simulator's profiles, which never produce within-area selectivity.
- **Correction:** owner and specialist decision (RQ-1):
  - count only opposite poles (1 vs 5) as conflicting; **or**
  - exclude domain items, which are deliberately varied activities, from the contradiction check; **or**
  - require conflicts across several channels.

  Pilot data (M-RQ, with facilitator notes) should inform the choice. Add this pattern to `responseQuality.test.ts` as a regression case.

### F-3 (Medium): work-style poles are treated as opposites, contradicting the project's own model

- **Location:** `responseQuality.ts`, `keyedAnswersByTarget`: facet items are reverse-keyed onto a single target.
- **Reproduction:** agree with both poles of the work-style facets, for example "I like working alone" and "I like working with others"; give one clear interest; run 15 seeds.
- **Evidence:** 10 / 15 sessions in both A and B become `limited` (tentative). That contradicts `docs/v2/V2_RESPONSE_QUALITY.md` and the item notes, which say work-style items describe one side only and that liking both is coherent.
- **Impact:** flexible students get a tentative report. The impact is low per student, but it is systematic.
- **Correction:** exclude the `facet` channel from the contradiction check, or treat each pole as a separate target.

### F-4 (Low): the contradiction explanation quotes the wrong scale

- **Location:** `responseQuality.ts`, the contradictory finding text (line 194).
- **Evidence:**
  - the example "Not at all" and "Quite a lot" is the interest-scale wording;
  - it is shown even when every conflicting topic is a thinking or work-style item, which uses agreement labels.
- **Impact:** the explanation may not match what the student saw.
- **Correction:** use the item's own labels, or phrase it without labels ("the lowest and highest answers").

### F-5 (Low): the positive "early sign" rendering is no longer tested

- **Location:**
  - `tests/v2/adaptive/releaseSafetyAndHonesty.test.ts`, the test titled "a career supported by one answer is an 'early sign'…";
  - `report.ts` lines 504 and 577.
- **Evidence:**
  - The changed test now asserts the *absence* of "Early signs" and the 85%-skip inconclusive path, so its title no longer describes it.
  - No test in `tests/` now asserts that the "Early signs…" summary line or the `EARLY SIGNS -` heading renders.
  - `explain.test.ts:79` checks only a label function.
  - A probe shows the path is still live: **66 / 200** random sessions render early signs, under `limited` (53) or `adequate` (13).
- **Impact:** a regression in a student-visible honesty statement would go unnoticed.
- **Correction:**
  - add a positive test with an adequate or limited session that has a single-answer core area;
  - rename the changed test.

**Other modified tests: not weakened.**
- `stagesAndUniform` adds three assertions.
- `explain` raises one timeout from 5 s to 10 s, with a documented reason.
- `calculations` and `evidenceProfile` add `DEVELOPMENT_RELEASE` to draft fixtures. This is needed because the release gate now rejects draft content, which is itself tested.
- `contractImmutability` adds one export to the inventory.
- Across all test diffs, 3 `expect` lines were removed and 8 added. Each removal is replaced by a stricter or equivalent assertion, except the loss described in F-5.

### F-6 (Low): the completion report miscounts the unmatched comparisons

- **Location:** `docs/v2/V2_REMAINING_WORK_COMPLETION_REPORT.md` §2.
- **Evidence:**
  - the report says "four do not match … CP-1 to CP-5", which is five identifiers;
  - 4 + 1 + 4 = 9 matches the nine requested comparisons only if the last group is four;
  - `V2_QUESTION_BANK_FINAL_STATUS.md` §2.5 lists five.
- **Correction:** reconcile the count, and say which requested comparison CP-5 replaces or adds.

### F-7 (Low): the expertise check confirms consistency only

- **Location:** `src/v2/review/reviewIntegrity.ts`.
- **Evidence:** a record's `expertise` must match the registry entry, but nothing verifies that the registry entry is true.
- **Impact:** none in code; this is a governance dependency (RD-14).
- **Correction:** document that registrars attest expertise. Already partly stated in `V2_REVIEW_INTEGRITY.md` §8.

### F-8 (Low): the validator still has a legacy exception for content-review status

- **Location:** `src/v2/config/questionBankValidator.ts`, around line 356: `legacy = no questionVersion && no rationale`, so `rationaleOk` is true.
- **Evidence:**
  - a record without version and rationale still counts toward content-review status in the *validator*;
  - the student release gate (`releaseGate.ts`, `expertReviewOf`) does **not** accept such records, so student delivery is safe.
- **Impact:** the validator can report a status that the release gate would refuse.
- **Correction:** set an end date for the legacy exception, or flag it as a warning.

---

## 4. Review-integrity security (§2 of the brief)

The check used a new suite written for this verification (scratchpad `verify/e2e/indep.test.ts`). It mocked the registry, the authorisers, the ledger and the released-bank hash with test-only values; none are real people.

| Attack or control | Result | Message (abridged) |
|---|---|---|
| **Positive control:** a correctly registered, approved and ledgered question in a full student session | **Delivered**; trace shows the item | — |
| Objection deleted from history | Blocked | "missing from the question's history" |
| Record edited after ledgering (substitution) | Blocked | "differs from the copy in the review ledger" |
| Reviewer registered by a non-authoriser | Blocked | registry problem; fail-closed |
| Approval dated in the future | Blocked | dated after the evaluation date |
| Wording changed without a version bump | Blocked | "contentHash does not match" |
| Arbitrary bank substituted | Blocked | "not the released bank" |
| Rogue registry entry | **All** reviewers blocked | fail-closed by design |

The positive control matters: it shows the negative results come from the integrity rules, not from a gate that rejects everything.

**Residual risks** (governance, not defects):
1. **Bank and ledger together.** Anyone with write access to both the bank and `reviewLedger.ts` can forge a consistent history. Hashes detect accidental or one-sided edits, not an insider with both. Mitigation: code review and signed commits.
2. **Registrar identity** is a string. Nothing authenticates who added an authoriser (RD-14).
3. **Availability.** One malformed registry entry blocks every reviewer. This is safe, but it is a denial-of-service lever for anyone who can edit the registry.
4. **Dates.** `asOf` is the UTC date (`releaseGate.ts:52`). An approval dated "today" in a timezone ahead of UTC is refused until UTC catches up. This is benign but may confuse reviewers.
5. **Development override.** `DEVELOPMENT_RELEASE` and `devDraftPolicy` are importable from production modules. Today they are used only by development entry points (`cli/main.ts`, development mode in `cli/adaptive.ts`, `demoSession`, `explainScenarios`, `simulate`, `designComparison`), and the student CLI path requires `--dev-demo`. Nothing *structurally* prevents a future caller from passing them. A lint rule or a separate module boundary would help.
6. **Mutation testing.** The claim that the integrity rules were mutation-tested (10 rules) was **not reproduced**, because that would require editing source. Treat it as unverified.

---

## 5. Career evidence (§3 of the brief)

The probe used `scratchpad/verify/ev.ts`, configuration B, seed `ev`. It checked every displayed direction against the answers in the session log.

| Case | Violations |
|---|---|
| Strong (two clear interests) | 0 |
| Weak (stopped after 9 questions) | 0 |
| Contradictory | 0 |
| All skipped | 0; nothing suggested |
| Random | 0 |
| Similar careers (frontend and backend) | 0; Backend, Frontend and Full Stack, as the shared-area design implies |
| No preference | 0 |

Every named career rests on answered, supportive core-area evidence. The software keeps its own promise here. It does **not** show that the career links are correct; that needs expert review (CD items) and validation.

---

## 6. Question bank (§4 of the brief)

- **Questions:** 220, which is 171 rating + 15 experience + 14 single-select + 4 multi-select + 16 scenario.
- **Status:** all 220 are `draft`; 0 have review records.
- **Constructs:** 8, each with 5 ratings.
- **Careers:** 16; interest areas: 15.
- **Configured pairs:**
  - P1–P7;
  - P8: Product Manager vs 13 implementation careers, excluding UI/UX Design and Systems Architect.

**Comparisons that cannot be configured as requested:**

| ID | Requested comparison | Problem |
|---|---|---|
| CP-1 | Data Engineer vs Data Scientist / Analytics | **Impossible:** no such career exists |
| CP-2 | Embedded / IoT vs Systems Programming | Not a configured pair |
| CP-3 | System Architecture vs Backend | Not a configured pair |
| CP-4 | Product vs UI/UX | Not a pair; P8 excludes UI/UX and is blocked |
| CP-5 | QA vs "software development" | **Impossible:** no generic software-development career exists |

The decision register in `V2_QUESTION_BANK_FINAL_STATUS.md` §2.5 records all five correctly as owner decisions. The count error is F-6.

---

## 7. Documentation (§6 of the brief)

| Document | Result |
|---|---|
| `V2_REMAINING_WORK_COMPLETION_REPORT.md` | Figures reproduced. The random-response wording overstates the fix (F-1); one miscount (F-6) |
| `V2_RESPONSE_QUALITY.md` | Matches the code and the calibration. It states that about 15% of random sessions look adequate, which is honest, but it does not say that "limited" still names careers (F-1). Its claim that consistent sessions are never inconclusive is limited to the simulator's profiles (F-2) |
| `V2_STUDENT_PILOT_PROTOCOL.md` | Every prerequisite is marked BLOCKED. Consent, guardian consent and data minimisation are deferred to the institution. No sample size is invented (§8). A stop rule is present (§9). No overclaims found |
| `V2_PSYCHOMETRIC_VALIDATION_PLAN.md` | States "No validation has been carried out". Correctly notes that alpha on adaptive data does not apply. Claims are scoped to interests, not ability. Matches the report's disclaimer (`report.ts:310`) |
| `V2_VALIDATION_METRICS.md` | Every metric marked as computed (M-COMP, M-ABAN, M-LEN, M-RQ, M-DIFF, item metrics) exists in `pilotMetrics.ts` with the stated definition. Mismatched bank or policy records are excluded. No demographic field exists, as stated. The caveat that the `ended` flag must be supplied by the facilitator is present in the code comment and should also be in the metrics document |
| Decision register (report §8; bank status §2.5) | Consistent across documents: RD-14, RD-15, RQ-1 and CP-1 to CP-5 are listed as owner decisions. No decision has been made on the owner's behalf |

---

## 8. Commands run

All commands were run from the repository on `v2/development`.

| Command | Exit | Result |
|---|---|---|
| `npm.cmd test` | 0 | 40 files, 1,253 passed, 0 failed, 0 skipped |
| `npx.cmd vitest run` on the five V1 test files | 0 | 51 passed |
| `npx.cmd tsc --noEmit` | 0 | no output |
| `npm.cmd run lint` | 0 | — |
| `npx.cmd vite build --outDir <scratchpad>/build --emptyOutDir` | 0 | `index-BCVbyWC6.js` 406.75 kB |
| `npx.cmd vitest run` on the four security test files | 0 | 148 passed |
| Independent end-to-end suite (scratchpad) | 0 | 8 / 8 |
| Early-sign reachability probe (scratchpad) | 0 | 66 / 200 render early signs |

---

## 9. Verdicts

| Dimension | Verdict | Reason |
|---|---|---|
| **Engineering** | **Pass** | All checks are green. Changes are small and deterministic, and selection is unchanged. One coverage gap (F-5) |
| **Security (review integrity)** | **Pass for its threat model** | Every listed attack is blocked and the positive control is delivered. The design fails closed. Residual risks are governance matters (§4). Mutation claims are unverified |
| **Assessment quality** | **Not ready; improved** | Random answering is only partly contained (F-1). Valid selective-interest and work-style patterns can be suppressed or marked tentative (F-2, F-3). Thresholds have no evidential basis (RQ-1) |
| **Expert-review readiness** | **Ready to start, once RD-14 and RD-6 are decided** | The review pipeline works end to end. No reviewers are registered, by design |
| **Pilot readiness** | **Blocked** | 0 reviewed questions. Ethics and consent are not arranged. RQ-1, F-1 and F-2 should be decided before students see reports |
| **Production readiness** | **Not ready** | No validation evidence, no reviewed content and no pilot. The documents say the same |

---

## 10. Git state

| | Start | End |
|---|---|---|
| HEAD | `b87669a374549c943fb474c1550acc470c0de4ca` | `b87669a374549c943fb474c1550acc470c0de4ca` |
| Branch | `v2/development` | `v2/development` |
| Staged files | 0 | 0 |
| `git status --short` entries | 60 | 61 (this document added) |
| Hash comparison of tracked and untracked V2 files | baseline (`scratchpad/verify/hashes-start.txt`, 64 files) | **64 / 64 identical** (`sha256sum -c`); the only status change is this new document |

Nothing was staged, committed, pushed, reset or stashed.
