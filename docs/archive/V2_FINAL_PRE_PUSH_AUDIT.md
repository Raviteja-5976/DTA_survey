# DevTrack V2: final pre-push independent audit

**Audit date:** 2026-12-20  
**Branch:** `v2/development`  
**HEAD:** `b87669a374549c943fb474c1550acc470c0de4ca`

## Executive verdict

**READY TO PUSH WITH DOCUMENTED LIMITATIONS.**

The V2 development prototype passes the reported full regression, typecheck,
lint and build checks. The current student-release path remains fail-closed.
This verdict permits pushing a clearly labelled development prototype; it is
**not** approval for a student pilot or production release. The question bank
has no expert-reviewed or pilot-tested questions, response-quality thresholds
are provisional, owner decisions remain open, and no psychometric validation
has been performed.

This is an independent verification pass by the same AI session that has
reviewed the supplied reports, not an independent human security or assessment
specialist review. The report distinguishes directly rerun checks from
previously captured command results and report-derived facts.

## 1. Git integrity

Read-only inspection before creating this report found:

| Item | Observed |
|---|---|
| Branch | `v2/development` |
| HEAD | `b87669a374549c943fb474c1550acc470c0de4ca` |
| Staged entries | 0 |
| Tracked worktree modifications | 21 |
| Untracked status entries | 41 |
| Deleted paths | 0 |
| Changed paths outside `src/v2/`, `tests/v2/`, and `docs/V2_*` | 0 |

The pre-existing tracked modifications are:

- `docs/v2/V2_ANNA_DEMO_CHECKLIST.md`
- `docs/archive/V2_IMPLEMENTATION_STATUS.md`
- `docs/archive/V2_OVERNIGHT_HANDOVER.md`
- `docs/archive/V2_TEST_RESULTS.md`
- `src/v2/adaptive/engine.ts`
- `src/v2/adaptive/items.ts`
- `src/v2/adaptive/masterBank.ts`
- `src/v2/adaptive/policy.ts`
- `src/v2/adaptive/report.ts`
- `src/v2/cli/main.ts`
- `src/v2/config/questionBankValidator.ts`
- `src/v2/contract/questionTypes.ts`
- `src/v2/contract/sessionTypes.ts`
- `src/v2/session/administration.ts`
- `tests/v2/adaptive/explain.test.ts`
- `tests/v2/adaptive/releaseSafetyAndHonesty.test.ts`
- `tests/v2/adaptive/stagesAndUniform.test.ts`
- `tests/v2/calculations.test.ts`
- `tests/v2/contractImmutability.test.ts`
- `tests/v2/evidenceProfile.test.ts`
- `tests/v2/fixtures/sampleAdministration.ts`

The pre-existing untracked entries are:

- `docs/v2/V2_ADAPTIVE_DESIGN_COMPARISON.md`
- `docs/v2/V2_CAREER_PROFILE_REVIEW_SHEET.md`
- `docs/archive/V2_COPILOT_INDEPENDENT_FINAL_AUDIT.md`
- `docs/v2/V2_EVIDENCE_AND_RESEARCH_REGISTER.md`
- `docs/v2/V2_EXPERT_QUESTION_REVIEW_SHEET.md`
- `docs/v2/V2_EXPERT_REVIEW_GUIDE.md`
- `docs/v2/V2_EXPERT_REVIEW_WORKFLOW.md`
- `docs/archive/V2_FINAL_ASSESSMENT_QUALITY_CORRECTION_REPORT.md`
- `docs/v2/V2_FINAL_COMPLETION_ROADMAP.md`
- `docs/archive/V2_FINAL_INDEPENDENT_VERIFICATION.md`
- `docs/archive/V2_FINAL_STATUS_AND_HANDOVER.md`
- `docs/v2/V2_PSYCHOMETRIC_REVIEW_SHEET.md`
- `docs/v2/V2_PSYCHOMETRIC_VALIDATION_PLAN.md`
- `docs/v2/V2_QUESTION_BANK_COMPLETION_PLAN.md`
- `docs/v2/V2_QUESTION_BANK_FINAL_STATUS.md`
- `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`
- `docs/v2/V2_QUESTION_QUALITY_AUDIT.md`
- `docs/v2/V2_QUESTION_RECORD_SCHEMA_PROPOSAL.md`
- `docs/v2/V2_REMAINING_WORK_COMPLETION_REPORT.md`
- `docs/v2/V2_RESPONSE_QUALITY.md`
- `docs/v2/V2_REVIEW_INTEGRITY.md`
- `docs/archive/V2_REVIEW_INTEGRITY_HARDENING_SPRINT_2.md`
- `docs/archive/V2_REVIEW_INTEGRITY_INDEPENDENT_AUDIT.md`
- `docs/v2/V2_STUDENT_PILOT_PROTOCOL.md`
- `docs/v2/V2_VALIDATION_METRICS.md`
- `src/v2/adaptive/responseQuality.ts`
- `src/v2/analysis/designComparison.ts`
- `src/v2/analysis/pilotMetrics.ts`
- `src/v2/analysis/questionQualityAudit.ts`
- `src/v2/analysis/reviewSheets.ts`
- `src/v2/cli/designComparison.ts`
- `src/v2/cli/questionQualityAudit.ts`
- `src/v2/cli/reviewSheets.ts`
- `src/v2/review/` (untracked directory)
- `tests/v2/adaptive/careerEvidenceSupport.test.ts`
- `tests/v2/adaptive/responseQuality.test.ts`
- `tests/v2/analysisTools.test.ts`
- `tests/v2/pilotMetrics.test.ts`
- `tests/v2/releaseHardening.test.ts`
- `tests/v2/reviewIntegrity.test.ts`
- `tests/v2/reviewedReleaseE2E.test.ts`

The V1 integrity check found no changed paths outside the V2 source, test and
documentation areas. The V1 test files also passed (51/51). No files were
staged, committed, pushed, stashed, reset or discarded during this audit.
This report is the only file created by this audit.

## 2. Assessment-quality corrections

### Directly rerun

- `npm.cmd test -- tests/v2/adaptive/responseQuality.test.ts tests/v2/adaptive/careerEvidenceSupport.test.ts`
  — **2 files passed; 42 tests passed**.
- An inline, read-only replay of the report's seeded random-response protocol
  (`engineFor("verify")`, configurations A and B, profile `r`, respondents
  `randomRespondent("v" + i)`, 200 per configuration) independently produced:
  - **A: 58/200** sessions with a named leading direction.
  - **B: 55/200** sessions with a named leading direction.

These are synthetic simulation results, not estimates of real-student behavior.
They confirm the reported post-correction counts. The residual is real: some
random answer sequences happen to agree sufficiently to retain a named
direction. The passing tests also verify that sessions classified by the
random-looking signal do not show a leading direction or an early sign.

The targeted tests exercise selective/mixed interest, actual contradiction,
mixed work-style preferences, contradiction wording using the presented
scales, insufficient-evidence reports, seeded random cases, and career-support
evidence. The test diffs inspected restore a positive early-sign case and
separately assert that an insufficient-evidence session withholds early signs;
the uniform-high test adds explicit no-leading-direction assertions. No
assertion weakening was found in the inspected changes.

### Reconciled results and limitations

- The correction report records pre-correction counts of **98/200 (A)** and
  **112/200 (B)**, falling to **58/200** and **55/200**. The independent replay
  above confirms the latter values.
- Mixed-interest answers such as “A little” versus “Very much” are represented
  as mixed/varied, not contradictory; a bottom-pole answer opposed to an
  above-middle answer on the same topic remains a contradiction.
- Endorsing both work-style sides is represented as a mixed preference, not a
  contradiction. The tests cover this and the corresponding report wording.
- Contradiction explanations identify the scale shown for interest versus
  “like me” statements. The positive early-sign wording remains tested.
- Career-support tests exercise 56 synthetic respondents and require each
  recommendation to have answered, supportive core-interest evidence. This
  verifies the implementation's evidence rule, not the validity of the career
  mappings.
- The test enforces an upper bound of 60 named sessions per configuration;
  the exact observed 58/55 values were independently reproduced above. These
  thresholds and the broader response-quality rules remain provisional and
  require owner and specialist review.

The older `V2_FINAL_INDEPENDENT_VERIFICATION.md` describes the pre-correction
random-answer behavior and older verification counts. It should be read as a
historical finding; the later assessment-quality correction report supersedes
those specific results.

## 3. Security and release controls

Source inspection confirmed that the production release decisions remain
unset: the approved review rule, expert-reviewed status mapping and released
bank hash are `null`; reviewer registry and registrar authorisers are empty;
the review ledger is empty. The student adaptive CLI was run and reported
**“No questions are available”** under the current student release policy.
The bank command also reports zero expert-reviewed questions. No production
release setting was changed.

The inspected release path binds review records to question content and the
ledger, checks reviewer registration/authorisation and review dates, and pins
the released bank by hash when that owner decision is set. Test-only positive
controls use mocked synthetic rules/reviewers; they do not populate production
settings. Development/demo paths are explicitly labelled and are not student
release approval. The fixed-form terminal requires `--dev-demo`; tests cover
that guard and the development-release token cannot be replaced with a
look-alike value.

No new exploitable release bypass was identified in this pass. Remaining
security limitations are governance/in-process limitations: repository
contributors able to change both code/data and release decisions can alter
the trust base, and in-process seals are not protection against malicious
code running in the same process. This audit did not rerun the documented
mutation campaign; mutation counts in prior reports are not presented here as
newly reproduced.

## 4. Question bank and documentation

The `node src/v2/cli/masterBank.ts` command was rerun. It reported:

| Measure | Current result |
|---|---:|
| Authored / structurally valid questions | 220 / 220 |
| Complete R2.1 item records | 0 |
| Content-reviewed / expert-reviewed / pilot-tested | 0 / 0 / 0 |
| Placed / unplaced | 186 / 34 |
| Filled / planned slots | 186 / 320 |
| Missing slots | 134 (157 if every pool needs separate similarity groups) |
| Career-comparison questions | 0 of 16 |

Coverage output reports 15 interest domains at 6/12 each, eight constructs at
5/6 each, six work-style facets at 6/6 each, learning willingness at 5/6,
experience single-select at 15/15, and experience checklists at 0/2. Every
career has some core-interest evidence in the configured data; this does not
establish that those career mappings are correct.

The five unmatched comparison decisions are CP-1 through CP-5. CP-1 names
Data Scientist/Analytics, which is not one of the configured careers;
CP-5 uses the undefined category “Software Development.” CP-2, CP-3 and CP-4
refer to unconfigured pairs. The bank-status document reconciles this as five
unmatched decisions; older wording in completion material was corrected.

Anna's outstanding decisions remain, at minimum: slot allocation and the
meaning of “approved” (#2/#14); review sufficiency/status mapping (RD-6);
contrastive pairs, format and scoring (#11/#16/RD-9/#9/RD-3); CP-1–CP-5;
scales (#6); scenario framing (#3); experience checklists (#13); disposition
of unplaced questions (RD-11); career profiles (#10/RD-5); band rule (#25);
stage configuration (#23); headings (#7); finish offer/default (#22); D-12;
balanced keying (AQ-1); response-quality thresholds (RQ-1); reviewer
registration (RD-14); released-bank identity (RD-15); validation methods and
specialist (PV-1–PV-4); wording/near-duplicate edits; rationale thresholds;
and whether fixed-form reports should use the response-quality check.

Documentation is consistent on the material release blocker: no expert
review, no pilot, no validation, and no production release. Older reports
contain earlier test totals (for example 1,253 full-suite tests and 148
security tests); the more recent captured runs below supersede those counts.

## 5. Regression results

The following full checks were completed earlier in this audit session and
their observed outputs were captured before this continuation:

| Command/check | Result |
|---|---|
| `npm.cmd test` | **40 files; 1,278 passed** |
| V1 test files | **5 files; 51 passed** |
| Security/release test files | **4 files; 151 passed** |
| `npm.cmd run typecheck` | Passed |
| `npm.cmd run lint` | Passed (`tsc --noEmit`) |
| `npm.cmd run build` | Passed; Vite emitted a non-fatal existing `__dirname` config-loader warning |
| Targeted response-quality and career-evidence tests (rerun during continuation) | **2 files; 42 passed** |
| `node src/v2/cli/masterBank.ts` (rerun) | Completed; counts above |
| `node src/v2/cli/adaptive.ts` (rerun) | Student mode; no questions available |

The exact full-suite/test commands and results are also recorded in the session's
captured audit output; they were not rerun solely to reproduce a result already
observed. The direct V2 CLI and targeted test invocations made during this
continuation did not modify repository files.

## 6. Human validation blockers and final decision

Before any real-student pilot or production use:

1. Anna must resolve the listed content, allocation, release and quality
   decisions.
2. The bank needs genuine expert review under an approved reviewer and
   sufficiency policy.
3. Pilot protocol, ethics, consent, privacy and operational safeguards need
   institutional approval.
4. A measurement specialist must design and conduct psychometric validation.
5. Response-quality thresholds and residual random-response behavior must be
   reviewed against appropriate evidence.

**Final verdict: READY TO PUSH WITH DOCUMENTED LIMITATIONS.** This is an
engineering/prototype verdict only. It must not be represented as psychometric
validation, student-administration approval or production readiness.

## Audit file change

Created by this audit: `docs/archive/V2_FINAL_PRE_PUSH_AUDIT.md`.

No source, test, configuration, question-bank or release-setting file was
modified. No Git reference or index operation was performed.
