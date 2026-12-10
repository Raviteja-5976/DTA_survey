# Documentation Guide

## Where to start

If you are new to the project, read these in order:

1. [`../README.md`](../README.md) — what the project does, setup, terminal command, status, and limitations.
2. [`ARCHITECTURE.md`](./ARCHITECTURE.md) — project modules and how data moves through them.
3. [`QUESTION_BANK.md`](./QUESTION_BANK.md) — question pools, evidence categories, and adaptive selection.
4. [`ALGORITHM_EXPLANATION.md`](./ALGORITHM_EXPLANATION.md) — scoring and confidence logic in plain language.
5. [`TERMINAL_ASSESSMENT_AUDIT.md`](./TERMINAL_ASSESSMENT_AUDIT.md) — recorded end-to-end terminal runs and calculation traces.
6. [`INTEGRATION_CONTRACT.md`](./INTEGRATION_CONTRACT.md) — typed engine methods, request/response shapes, and error handling.
7. [`FINAL_RELEASE_REPORT.md`](./FINAL_RELEASE_REPORT.md) — current release-readiness findings and validation status.

## Document index

| Document | What it covers |
|---|---|
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | Engine modules, configuration loading, session flow, dashboard and terminal entry points, and deployment boundaries. |
| [`ALGORITHM_EXPLANATION.md`](./ALGORITHM_EXPLANATION.md) | Current deterministic selection, scoring, confidence, ranking, and report formulas, with source references. |
| [`QUESTION_BANK.md`](./QUESTION_BANK.md) | The 14 common questions, 16 adaptive alternatives, evidence categories, dimensions, and payload boundary. |
| [`INTEGRATION_CONTRACT.md`](./INTEGRATION_CONTRACT.md) | Public TypeScript lifecycle methods, DTOs, incomplete sessions, and structured errors. It does not define HTTP routes. |
| [`TERMINAL_ASSESSMENT_AUDIT.md`](./TERMINAL_ASSESSMENT_AUDIT.md) | Actual scripted terminal runs, calculation examples, validation outcomes, and known limitations. |
| [`ANNA_DEMO_GUIDE.md`](./ANNA_DEMO_GUIDE.md) | Demo steps, a typed engine example, ownership boundaries, and frontend handover notes. |
| [`ANNA_CALCULATION_WALKTHROUGH.md`](./ANNA_CALCULATION_WALKTHROUGH.md) | A recorded patterned-answer walkthrough with intermediate calculations. It is an example, not a learner profile or fixed output. |
| [`FINAL_QA_REPORT.md`](./FINAL_QA_REPORT.md) | Final QA findings from the recorded direct-engine audit. Read the current validation report for the latest cleanup checks. |
| [`VALIDATION_REPORT.md`](./VALIDATION_REPORT.md) | Latest commands run for this checkout, actual results, blocked checks, and limits on what can be claimed. |
| [`QUESTION_REDESIGN_PROPOSAL.md`](./QUESTION_REDESIGN_PROPOSAL.md) | Historical wording proposal. The current question text and options live in `data/questions.json`. |
| [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md) | Research references and notes about dependency licenses; it is not a replacement for package-level license review. |
| [`PROJECT_CLEANUP_REPORT.md`](./PROJECT_CLEANUP_REPORT.md) | Inventory findings, preserved ambiguous items, documentation work, and final verification for the cleanup task. |
| [`FINAL_RELEASE_REPORT.md`](./FINAL_RELEASE_REPORT.md) | Current terminal presentation, security/readiness checks, validation results, and remaining limitations. |

## Source of truth

For implemented behavior, use the TypeScript source and JSON data rather than treating an example or audit document as a live specification. In particular:

- Question wording and mappings: [`../data/questions.json`](../data/questions.json)
- Career weights: [`../data/careerWeights.json`](../data/careerWeights.json)
- Public engine factory: [`../src/index.ts`](../src/index.ts)
- Public DTOs and constants: [`../src/types/contract.ts`](../src/types/contract.ts)
- Available commands: [`../package.json`](../package.json)

The project has no root `LICENSE` file. See the license note in the root README before reusing or redistributing it.
