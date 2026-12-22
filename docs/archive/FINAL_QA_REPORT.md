# Final QA Report — DevTrack Career Intelligence Engine

## Verdict

**PASS WITH LIMITATIONS.** The assessment flow and the checks listed below were
verified through direct TypeScript execution and source/configuration inspection.
The formal Vitest suite and production build could not start because Windows
Application Control blocked Rolldown's native binding. This report does not
claim that the Vitest suite or build passed.

## Verification status

| Item | Result | Evidence |
|---|---|---|
| Direct engine execution | **Verified** | A direct `tsx` run completed an assessment with 14 common and 6 adaptive answers (20 total), and returned all 10 career results. |
| Runtime scenario checks | **Copilot-reported: 26 passed** | Executed directly against the TypeScript engine and configuration. These are not Vitest tests. |
| Lint / TypeScript | **Passed** | `npm.cmd run lint` (`tsc --noEmit`) completed successfully. |
| Vitest | **Blocked at startup; 0 tests executed** | `npm.cmd test` could not load Rolldown's native binding. The nested error reports Windows Application Control blocked `rolldown-binding.win32-x64-msvc.node`. |
| Production build | **Blocked** | `npm.cmd run build` failed for the same Rolldown native-binding / Application Control restriction. |
| Source and test edits | **None during this QA pass** | The temporary `audit-scenarios.ts` harness was removed after execution. No engine, data, test, or configuration files were changed. |

The test suite is documented elsewhere as containing 51 Vitest tests, but **0
Vitest tests were executed in this run**. No assertion-level pass/fail count is
available for that suite. No security restriction was bypassed, and no
dependency or build-tool changes were made to work around it.

## Direct execution result

The executed assessment answered exactly **14 common + 6 adaptive = 20
questions** and produced **10 ranked career results**. The six adaptive IDs in
that run were:

`Q_A16`, `Q_A07`, `Q_A04`, `Q_A06`, `Q_A10`, `Q_A08`

The run returned all 10 careers, with compatibility percentages between 0 and
100. Its baseline result marked all 10 rankings `comparable`; evidence
confidence labels were separately reported as `Limited evidence` for the first
eight and `Moderate evidence` for the last two. These confidence labels are not
probabilities.

## Runtime scenario checks

The following are **Copilot-reported direct runtime checks**, not Vitest test
results. All 26 checks completed successfully.

| # | Check | Result |
|---:|---|---|
| 1 | Exact question-bank and domain counts: 30 questions, 14 common, 16 adaptive, 10 careers, 12 dimensions, 5 evidence categories | PASS |
| 2 | Four unique `A`–`D` option IDs for each question | PASS |
| 3 | Unique question IDs, prompts, and option labels | PASS |
| 4 | All five evidence categories appear in the common and full banks | PASS |
| 5 | Question targets and option signal IDs/ranges are valid | PASS |
| 6 | Adaptive questions have valid selector metadata | PASS |
| 7 | Career-weight profiles cover all careers, normalize to 1, and give `existing_knowledge` zero weight | PASS |
| 8 | A new assessment starts on `Q_C01` with a total of 20 questions | PASS |
| 9 | Next-question and initial progress APIs report the active question and zero answers | PASS |
| 10 | Adaptive submission before all common questions is rejected | PASS |
| 11 | Full run presents 14 common questions before adaptive questions | PASS |
| 12 | Exactly six adaptive questions are selected | PASS |
| 13 | The six selected adaptive questions are unique and belong to the adaptive bank | PASS |
| 14 | Completion records 20 answers and returns all 10 careers | PASS |
| 15 | Career ranks are complete and compatibility scores/percentages are bounded and descending | PASS |
| 16 | Identical answers reproduce the same sequence, rankings, scores, and confidence | PASS |
| 17 | Changing only knowledge answers does not change the adaptive path or suitability answers | PASS |
| 18 | Knowledge-only changes do not change dimensions, compatibility, or confidence; baseline context changes | PASS |
| 19 | A deliberately unobserved weighted dimension is labelled `not_observed` in a full report | PASS |
| 20 | Careers affected by the deliberately unobserved dimension receive visible provisional labels without being removed | PASS |
| 21 | Report disclaimer rejects guaranteed-prediction, coding-exam, and scientific-validation interpretations | PASS |
| 22 | Duplicate answers are rejected without increasing progress | PASS |
| 23 | Invalid options and out-of-order questions are rejected | PASS |
| 24 | Incomplete completion/report requests fail; repeated completion is idempotent | PASS |
| 25 | Concurrent duplicate submissions serialize to one accepted answer | PASS |
| 26 | Store optimistic versioning rejects stale updates and deleted-session recreation | PASS |

Checks 19–20 used an isolated in-memory configuration clone that removed
`physical_and_spatial` signals. Production question data and weights were not
changed.

## Observation requiring clarification

In the directly observed common-evidence profile,
`CommonEvidenceAnalysis.evidenceStrengths` returned:

```text
interest: 1.15
existing_knowledge: 1
reasoning: 1.0125
motivation: 1.525
aspiration: 1.3
```

The implementation adds secondary-category contributions while dividing by
primary-category answer counts. The intended range/meaning of this field is
currently unspecified, and the field is not consumed by the adaptive selector
or final scoring path. This is recorded as an observation for clarification,
not classified here as a confirmed scoring defect. No change was made.

## Frontend integration readiness and limitations

The typed TypeScript lifecycle was exercised successfully and is ready to be
used for frontend integration: start a session, display the active question,
submit the selected option, show progress, complete at 20 answers, and present
the report. The API contract is documented in
[`INTEGRATION_CONTRACT.md`](../v1/INTEGRATION_CONTRACT.md). The engine exposes
TypeScript methods, **not REST endpoints**.

Readiness is limited by the blocked Vitest startup and production build. React/Vite
dashboard source is present, but this report did not verify it in a browser. The
bundled session store is in-memory and single-process; durable persistence,
distributed concurrency, and a transport/API layer remain outside this verification.

## Documentation history and file changes

Earlier work modified [`README.md`](../../README.md) and created
[`ANNA_DEMO_GUIDE.md`](../v1/ANNA_DEMO_GUIDE.md). Those documentation changes
precede this QA pass.

During this QA pass, no persistent source, test, data, or configuration files
were modified. This report is the only persistent file created by the current
request.
