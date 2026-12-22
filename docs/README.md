# Documentation Guide

## Where to start

1. [`../README.md`](../README.md): what the project does, setup, and commands.
2. [`STATUS.md`](./STATUS.md): the current state of V1 and V2.
3. For V1: [`ARCHITECTURE.md`](./v1/ARCHITECTURE.md), [`QUESTION_BANK.md`](./v1/QUESTION_BANK.md), [`ALGORITHM_EXPLANATION.md`](./v1/ALGORITHM_EXPLANATION.md), then [`INTEGRATION_CONTRACT.md`](./v1/INTEGRATION_CONTRACT.md).
4. For V2: [`V2_DEMONSTRATION_GUIDE.md`](./v2/V2_DEMONSTRATION_GUIDE.md), [`V2_WORKING_MODEL.md`](./v2/V2_WORKING_MODEL.md), then [`V2_ALGORITHM_IMPLEMENTATION_GUIDE.md`](./v2/V2_ALGORITHM_IMPLEMENTATION_GUIDE.md).

## Whole project

| Document | What it covers |
|---|---|
| [`STATUS.md`](./STATUS.md) | Current state of V1 and V2, and what blocks V2. |
| [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md) | Research references and notes about dependency licenses; it is not a replacement for package-level license review. |
| [`GIT_AND_REPOSITORY_GUIDE.md`](./GIT_AND_REPOSITORY_GUIDE.md) | Git tracking policy, ignored artifacts, clone/install steps, repository checks, and safe push preparation. |

## V1

| Document | What it covers |
|---|---|
| [`ARCHITECTURE.md`](./v1/ARCHITECTURE.md) | Engine modules, configuration loading, session flow, dashboard and terminal entry points, and deployment boundaries. |
| [`ALGORITHM_EXPLANATION.md`](./v1/ALGORITHM_EXPLANATION.md) | Current deterministic selection, scoring, confidence, ranking, and report formulas, with source references. |
| [`QUESTION_BANK.md`](./v1/QUESTION_BANK.md) | The 14 common questions, 16 adaptive alternatives, evidence categories, dimensions, and payload boundary. |
| [`INTEGRATION_CONTRACT.md`](./v1/INTEGRATION_CONTRACT.md) | Public TypeScript lifecycle methods, DTOs, incomplete sessions, and structured errors. It does not define HTTP routes. |
| [`ANNA_DEMO_GUIDE.md`](./v1/ANNA_DEMO_GUIDE.md) | Demo steps, a typed engine example, ownership boundaries, and frontend handover notes. |
| [`ANNA_CALCULATION_WALKTHROUGH.md`](./v1/ANNA_CALCULATION_WALKTHROUGH.md) | A recorded patterned-answer walkthrough with intermediate calculations. It is an example, not a learner profile or fixed output. |
| [`PROJECT_FILE_AND_MODULE_GUIDE.md`](./v1/PROJECT_FILE_AND_MODULE_GUIDE.md) | Complete module inventory, entry points, responsibilities, dependencies, and source-file relationships. |
| [`INTEGRATION_GUIDE.md`](./v1/INTEGRATION_GUIDE.md) | Actual in-process frontend/engine integration, typed request/response shapes, errors, and testing. No REST API is documented as implemented. |
| [`DEPLOYMENT_GUIDE.md`](./v1/DEPLOYMENT_GUIDE.md) | Verified and unverified deployment requirements, architecture boundaries, and safe deployment preparation steps. |
| [`ANNA_PROJECT_WALKTHROUGH.md`](./v1/ANNA_PROJECT_WALKTHROUGH.md) | Beginner-friendly 10-minute project walkthrough for Anna. |
| [`BACKEND_TEAM_DISCUSSION_QUESTIONS.md`](./v1/BACKEND_TEAM_DISCUSSION_QUESTIONS.md) | Backend architecture, persistence, security, hosting, and ownership questions. |
| [`COMPLETE_PROJECT_TECHNICAL_DOCUMENTATION.md`](./v1/COMPLETE_PROJECT_TECHNICAL_DOCUMENTATION.md) | DevTrack Career Intelligence Engine — Complete Technical Documentation |

## V2

| Document | What it covers |
|---|---|
| [`V2_ADAPTIVE_DESIGN_COMPARISON.md`](./v2/V2_ADAPTIVE_DESIGN_COMPARISON.md) | adaptive design comparison (T4, synthetic) |
| [`V2_ALGORITHM_IMPLEMENTATION_GUIDE.md`](./v2/V2_ALGORITHM_IMPLEMENTATION_GUIDE.md) | algorithm implementation guide |
| [`V2_ANNA_DEMO_CHECKLIST.md`](./v2/V2_ANNA_DEMO_CHECKLIST.md) | demonstration checklist for Anna |
| [`V2_ASSESSMENT_BLUEPRINT.md`](./v2/V2_ASSESSMENT_BLUEPRINT.md) | Assessment Blueprint and Measurement Design (Task 3A) |
| [`V2_CAREER_PROFILE_REVIEW_SHEET.md`](./v2/V2_CAREER_PROFILE_REVIEW_SHEET.md) | career profile review sheet |
| [`V2_DEMONSTRATION_GUIDE.md`](./v2/V2_DEMONSTRATION_GUIDE.md) | adaptive demonstration guide |
| [`V2_EVIDENCE_AND_RESEARCH_REGISTER.md`](./v2/V2_EVIDENCE_AND_RESEARCH_REGISTER.md) | evidence and research register |
| [`V2_EXPERT_QUESTION_REVIEW_SHEET.md`](./v2/V2_EXPERT_QUESTION_REVIEW_SHEET.md) | expert question review sheet |
| [`V2_EXPERT_REVIEW_GUIDE.md`](./v2/V2_EXPERT_REVIEW_GUIDE.md) | guide for expert reviewers |
| [`V2_EXPERT_REVIEW_WORKFLOW.md`](./v2/V2_EXPERT_REVIEW_WORKFLOW.md) | expert review workflow |
| [`V2_FINAL_COMPLETION_ROADMAP.md`](./v2/V2_FINAL_COMPLETION_ROADMAP.md) | final completion roadmap (PROPOSED) |
| [`V2_OWNER_DECISION_BRIEF.md`](./v2/V2_OWNER_DECISION_BRIEF.md) | decisions needed before R2.1 implementation |
| [`V2_PSYCHOMETRIC_REVIEW_SHEET.md`](./v2/V2_PSYCHOMETRIC_REVIEW_SHEET.md) | psychometric review sheet |
| [`V2_PSYCHOMETRIC_VALIDATION_PLAN.md`](./v2/V2_PSYCHOMETRIC_VALIDATION_PLAN.md) | psychometric validation plan (DRAFT) |
| [`V2_QUESTION_BANK_COMPLETION_PLAN.md`](./v2/V2_QUESTION_BANK_COMPLETION_PLAN.md) | question bank completion plan and DRAFT expansion catalogue |
| [`V2_QUESTION_BANK_FINAL_STATUS.md`](./v2/V2_QUESTION_BANK_FINAL_STATUS.md) | question bank status |
| [`V2_QUESTION_BANK_QUALITY_AUDIT.md`](./v2/V2_QUESTION_BANK_QUALITY_AUDIT.md) | question bank quality audit (T2, read-only) |
| [`V2_QUESTION_BANK_RECONCILIATION.md`](./v2/V2_QUESTION_BANK_RECONCILIATION.md) | reconciling the question bank with R2.1 |
| [`V2_QUESTION_QUALITY_AUDIT.md`](./v2/V2_QUESTION_QUALITY_AUDIT.md) | question quality audit (summary and keying review) |
| [`V2_QUESTION_RECORD_SCHEMA_PROPOSAL.md`](./v2/V2_QUESTION_RECORD_SCHEMA_PROPOSAL.md) | question record schema proposal (backward compatible) |
| [`V2_R2.1_DECISION_FREEZE_SPEC.md`](./v2/V2_R2.1_DECISION_FREEZE_SPEC.md) | R2.1 decision freeze and implementation specification |
| [`V2_REMAINING_WORK_COMPLETION_REPORT.md`](./v2/V2_REMAINING_WORK_COMPLETION_REPORT.md) | remaining-work completion report |
| [`V2_RESEARCH_AND_MEASUREMENT_DECISIONS.md`](./v2/V2_RESEARCH_AND_MEASUREMENT_DECISIONS.md) | Research, Construct Validation and Measurement Decision Framework (Task 3B) |
| [`V2_RESPONSE_QUALITY.md`](./v2/V2_RESPONSE_QUALITY.md) | response-quality and evidence-quality check |
| [`V2_REVIEW_INTEGRITY.md`](./v2/V2_REVIEW_INTEGRITY.md) | review integrity and the student release gate |
| [`V2_SCORING_AND_CAREER_CALCULATIONS.md`](./v2/V2_SCORING_AND_CAREER_CALCULATIONS.md) | Scoring and Career Calculations (experimental) |
| [`V2_STUDENT_PILOT_PROTOCOL.md`](./v2/V2_STUDENT_PILOT_PROTOCOL.md) | student pilot protocol (DRAFT) |
| [`V2_TECHNICAL_DEMONSTRATION.md`](./v2/V2_TECHNICAL_DEMONSTRATION.md) | technical demonstration script |
| [`V2_VALIDATION_METRICS.md`](./v2/V2_VALIDATION_METRICS.md) | validation and pilot metrics (definitions) |
| [`V2_WORKING_MODEL.md`](./v2/V2_WORKING_MODEL.md) | adaptive working model |

## Archive

Dated audits, reports, and handovers. They describe the repository when they were written and are not kept up to date.

| Document | What it covers |
|---|---|
| [`TERMINAL_ASSESSMENT_AUDIT.md`](./archive/TERMINAL_ASSESSMENT_AUDIT.md) | Actual scripted terminal runs, calculation examples, validation outcomes, and known limitations. |
| [`FINAL_QA_REPORT.md`](./archive/FINAL_QA_REPORT.md) | Final QA findings from the recorded direct-engine audit. |
| [`VALIDATION_REPORT.md`](./archive/VALIDATION_REPORT.md) | Commands run at the time, actual results, blocked checks, and limits on what can be claimed. |
| [`QUESTION_REDESIGN_PROPOSAL.md`](./archive/QUESTION_REDESIGN_PROPOSAL.md) | Historical wording proposal. The current question text and options live in `data/questions.json`. |
| [`PROJECT_CLEANUP_REPORT.md`](./archive/PROJECT_CLEANUP_REPORT.md) | Inventory findings, preserved ambiguous items, documentation work, and final verification for the cleanup task. |
| [`FINAL_RELEASE_REPORT.md`](./archive/FINAL_RELEASE_REPORT.md) | Terminal presentation, security/readiness checks, validation results, and remaining limitations. |
| [`PROJECT_AUDIT_AND_HANDOVER_REPORT.md`](./archive/PROJECT_AUDIT_AND_HANDOVER_REPORT.md) | Final audit findings, changes, validation status, remaining limitations, and team handover items. |
| [`FINAL_VERIFICATION_REPORT.md`](./archive/FINAL_VERIFICATION_REPORT.md) | Second-pass verification of source, documentation, runtime, Git, slides, and remaining issues. |
| [`V2_COPILOT_INDEPENDENT_FINAL_AUDIT.md`](./archive/V2_COPILOT_INDEPENDENT_FINAL_AUDIT.md) | Final Project Audit |
| [`V2_FINAL_ASSESSMENT_QUALITY_CORRECTION_REPORT.md`](./archive/V2_FINAL_ASSESSMENT_QUALITY_CORRECTION_REPORT.md) | Final Assessment-Quality Correction Report |
| [`V2_FINAL_INDEPENDENT_VERIFICATION.md`](./archive/V2_FINAL_INDEPENDENT_VERIFICATION.md) | Verification of the Final Engineering Changes |
| [`V2_FINAL_PRE_PUSH_AUDIT.md`](./archive/V2_FINAL_PRE_PUSH_AUDIT.md) | final pre-push independent audit |
| [`V2_FINAL_STATUS_AND_HANDOVER.md`](./archive/V2_FINAL_STATUS_AND_HANDOVER.md) | final status and handover |
| [`V2_IMPLEMENTATION_STATUS.md`](./archive/V2_IMPLEMENTATION_STATUS.md) | Implementation Status |
| [`V2_OUTPUT_AUDIT.md`](./archive/V2_OUTPUT_AUDIT.md) | output and calculation audit (terminal UX redesign) |
| [`V2_OVERNIGHT_HANDOVER.md`](./archive/V2_OVERNIGHT_HANDOVER.md) | Overnight Handover |
| [`V2_QUESTION_BANK_AUDIT.md`](./archive/V2_QUESTION_BANK_AUDIT.md) | question bank audit against R2.1 (read-only) |
| [`V2_REVIEW_INTEGRITY_HARDENING_SPRINT_2.md`](./archive/V2_REVIEW_INTEGRITY_HARDENING_SPRINT_2.md) | review-integrity hardening, sprint 2 |
| [`V2_REVIEW_INTEGRITY_INDEPENDENT_AUDIT.md`](./archive/V2_REVIEW_INTEGRITY_INDEPENDENT_AUDIT.md) | independent audit of the review-integrity mechanism |
| [`V2_TEST_RESULTS.md`](./archive/V2_TEST_RESULTS.md) | test results for the adaptive working model |

## Source of truth

For implemented behavior, use the TypeScript source and JSON data rather than treating an example or audit document as a live specification. In particular:

- Question wording and mappings: [`../data/questions.json`](../data/questions.json)
- Career weights: [`../data/careerWeights.json`](../data/careerWeights.json)
- Public engine factory: [`../src/index.ts`](../src/index.ts)
- Public DTOs and constants: [`../src/types/contract.ts`](../src/types/contract.ts)
- Available commands: [`../package.json`](../package.json)

The project has no root `LICENSE` file. See the license note in the root README before reusing or redistributing it.
