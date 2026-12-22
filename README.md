# DevTrack Career Intelligence Engine

## 1. Introduction

DevTrack is a TypeScript assessment engine for beginner-friendly exploration of technology careers. A learner answers everyday scenario questions; the engine selects follow-up questions and produces an explainable, ranked report.

The project includes a terminal assessment runner and React/Vite dashboard source. The assessment engine itself is a TypeScript API, not an HTTP service.

> **Two versions live here.** Sections 2–22 describe **V1**, the 20-question assessment. **V2**, a staged adaptive prototype in `src/v2/`, is described in [V2 adaptive prototype](#v2-adaptive-prototype). Current state of both: [`docs/STATUS.md`](./docs/STATUS.md).

## V2 adaptive prototype

V2 is a terminal-only, deterministic prototype that selects questions in five stages and reports career directions in descriptive groups. It is separate from V1, which it does not replace yet.

**It is not ready for real students.** All 220 questions are unreviewed drafts and the method is provisional. The default student mode therefore offers no questions; use the development commands below.

| PowerShell command | What it does |
|---|---|
| `npm.cmd run v2:demo` | Replays a complete session with synthetic answers. |
| `npm.cmd run v2:assess -- --dev-demo` | Lets you answer the adaptive assessment yourself, using draft questions. |
| `npm.cmd run v2:form -- --dev-demo` | Runs the older fixed-form assessment. |
| `npm.cmd run v2:explain` | Summarizes the synthetic calculation scenarios. |
| `npm.cmd run v2:simulate` | Runs the synthetic simulation. |
| `npm.cmd run v2:compare` | Compares adaptive designs on synthetic data. |
| `npm.cmd run v2:coverage` | Reports question-bank coverage. |
| `npm.cmd run v2:master-bank` | Reports progress against the 320-slot bank. |
| `npm.cmd run v2:quality-audit` | Prints the question quality audit. |
| `npm.cmd run v2:review-sheets -- questions` | Prints expert review sheets (`questions` or `profiles`). |

Start with the [demonstration guide](./docs/v2/V2_DEMONSTRATION_GUIDE.md) and the [working model](./docs/v2/V2_WORKING_MODEL.md).

## 2. Problem

People starting out in technology may not know which career areas to explore. Many assessments assume technical experience or return recommendations without explaining their basis. DevTrack instead collects interest, reasoning, motivation, aspiration, and neutral prior-familiarity evidence.

## 3. Objectives

- Give every learner the same broad set of common questions.
- Use a deterministic selector to choose relevant follow-up questions.
- Score career compatibility from configured dimensions and weights.
- Explain the evidence and identify areas that were not observed.
- Keep prior familiarity separate from suitability scoring.

## 4. Main features

- 30 configured questions: 14 common and 16 adaptive alternatives.
- Exactly 6 adaptive questions selected for an assessment; 20 questions answered in total.
- Four options per question.
- 12 assessment dimensions, 5 evidence categories, and 10 career families.
- Deterministic adaptive selection, scoring, ranking, and report generation.
- Evidence confidence and provisional ranking labels.
- Session-state validation and per-session concurrency protection.
- Interactive terminal runner: `npm.cmd run assess:terminal`.
- React results-dashboard source in `src/App.tsx`.

## 5. How an assessment works

1. The engine starts a new session and returns the first common question.
2. The learner answers all 14 common questions.
3. The engine analyzes the common evidence and selects 6 unique adaptive questions from the 16-question pool.
4. The learner answers those 6 questions.
5. The engine scores dimensions, evidence categories, and all 10 careers, then generates a report.

The common questions are not branched or skipped. The adaptive question sequence can vary with the common answers.

## 6. The 20-question structure

| Part | Questions | Learner flow |
|---|---:|---|
| Common questions | 14 | All are asked in configured order. |
| Adaptive alternatives | 16 available | Six are selected by the engine. |
| Adaptive questions answered | 6 | Selected questions are asked in selector order. |
| Total answers | 20 | Assessment completion requires all 20. |

Each configured question has four options. The engine returns the option IDs and labels; clients should render those values rather than infer option meaning.

## 7. Supported career families

1. AI and Machine Learning
2. Blockchain and Web3
3. Software Development
4. Data Science and Analytics
5. Cybersecurity
6. Cloud and DevOps
7. UI/UX and Product Design
8. Robotics and IoT
9. Systems Engineering and OS Development
10. Mobile and Game Development

## 8. Technology stack

- TypeScript and Node.js for the assessment engine and terminal runner.
- `tsx` for direct TypeScript execution.
- React and Vite for the dashboard source.
- Tailwind CSS for styling.
- Vitest for automated tests.
- JSON files for question, dimension, evidence-category, career, and weight configuration.

The installed versions and runnable scripts are listed in [`package.json`](./package.json).

## 9. Architecture

`src/index.ts` creates the default engine and connects the configuration loader, session store, decision-tree analysis, adaptive selector, scorers, and report generator. The terminal runner and current dashboard source call the engine in-process. No REST routes or network transport are included.

```text
data/*.json
    |
    v
src/config/configLoader.ts
    |
    v
src/index.ts -> assessmentEngine.ts -> decisionTree / adaptiveSelector
                                      -> scoring -> reporting
       ^                                      |
       |                                      v
terminal runner                     completed AssessmentReport
React/Vite dashboard source
```

See [`docs/v1/ARCHITECTURE.md`](./docs/v1/ARCHITECTURE.md) for module details and data flow.

## 10. Project structure

```text
data/                         Assessment questions and scoring configuration
docs/v1/, docs/v2/            Documentation for each version
docs/archive/                 Dated audits, reports, and handovers
scripts/explain-assessment.ts  Interactive terminal assessment and calculation trace
src/v2/                       V2 adaptive prototype (separate from the V1 folders below)
src/config/                   JSON loading and configuration validation
src/engine/                   Assessment lifecycle, common analysis, adaptive selection
src/reporting/                Explainable report generation
src/scoring/                  Answer, career, and evidence-confidence scoring
src/session/                  In-memory session storage
src/types/                    Public contracts and domain types
src/App.tsx                   React results-dashboard source
src/index.css                 Application styling
tests/                        Vitest suites and fixtures
demo-interactive.ts           Standalone legacy demo; no package script
demo-run.ts                   Standalone patterned-answer demo; no package script
```

The project has no `public/` or `src/components/` directory; none is needed for the current files. `metadata.json` and `.env.example` are retained host-template files and do not mean that a Gemini integration is implemented.

## 11. Prerequisites

- Windows PowerShell and VS Code.
- Node.js 22.18+, 24, or 26+, as declared under `engines` in `package.json`.
- npm, the only supported package manager. `package-lock.json` is the only lockfile.
- Dependencies installed from the project root.

## 12. Installation

Run these commands from the project root in Windows PowerShell:

```powershell
npm.cmd ci
npm.cmd run check
```

`npm.cmd ci` installs exactly the versions in `package-lock.json`; use `npm.cmd install <package>` only to change a dependency. `npm.cmd run check` runs the linter, type check, tests, and build. CI runs the same checks on every pull request.

## 13. Run the terminal assessment

```powershell
npm.cmd run assess:terminal
```

The runner displays one question at a time, shows its four configured options, and accepts `1`, `2`, `3`, or `4`. It uses the assessment engine, not a simulated scoring path. After question 20 it prints the selected adaptive IDs, all 10 ranked careers, their actual explanations, evidence summaries, dimension observations, confidence, and ranking clarity.

For the detailed source-linked calculation trace, run:

```powershell
npm.cmd run assess:terminal -- --trace
```

The trace is optional so the default result stays readable. It uses actual engine diagnostics and labels intermediate values that the engine does not expose as unavailable.

## 14. Run the web application

The repository contains a React/Vite dashboard entry point. The package script is:

```powershell
npm.cmd run dev
```

Vite is configured for port `3000`. The latest local browser test successfully loaded the React dashboard after replacing `node:crypto` session-ID generation with a Web Crypto-compatible helper. The complete 20-question browser workflow, ten-career results, restart flow, and calculation expanders were verified. Treat the production build as an additional bundling check, not a replacement for browser testing. Do not bypass Windows Application Control if it blocks a future run.

The engine uses Web Crypto-compatible session-ID generation and an in-memory store. The dashboard also reads internal engine diagnostics. Treat it as a local demonstration, not a ready-made browser-to-backend integration contract.

## 15. Lint, tests, and build

Available package scripts:

| PowerShell command | What it runs |
|---|---|
| `npm.cmd run check` | Lint, type check, tests, and build, in that order. |
| `npm.cmd run lint` | Biome linter; warnings fail. `lint:fix` applies safe fixes. |
| `npm.cmd run typecheck` | `tsc --noEmit`; TypeScript check. |
| `npm.cmd test` | Vitest test suite. |
| `npm.cmd run build` | Vite production build. |
| `npm.cmd run dev` | Vite development server. |
| `npm.cmd run preview` | Vite preview server; normally used after a successful build. |

In the V1 release validation, the type check, all 51 Vitest tests at that time, and the production build passed. The Vite development server also started and the browser dashboard completed the 20-question workflow, restarted successfully, and returned ten career rows. No browser `node:crypto` error was observed. See the final verification report for exact results and limits.

## 16. How scoring works

- For each dimension, the engine compares selected-option signals with the maximum signal available on applicable suitability questions.
- It calculates separate summaries for interest, reasoning, motivation, aspiration, and existing knowledge.
- Career compatibility is a weighted sum of the learner's normalized dimension scores. Each career's positive weights are normalized before use.
- Confidence summarizes evidence coverage and repeated-answer consistency. It is not a probability.
- A career may be marked provisional when a weighted dimension was not observed or repeated evidence is insufficient.

Prior familiarity is kept separate from suitability scores. A missing dimension is labeled `not_observed`; it is not automatically treated as a negative preference.

## 17. Algorithms

The decision-tree module orders the common questions and summarizes evidence for follow-up selection. The adaptive selector greedily chooses six questions based on dimension gaps, evidence-category gaps, and career distinctions. The answer scorer normalizes dimension signals; the career scorer applies the configured weights; the confidence estimator evaluates evidence sufficiency; and the report generator creates explanations.

All implemented scoring is deterministic rule-based TypeScript. The project does not use trained machine-learning models, clustering, or LLM-based scoring. Career names or metadata referring to AI, machine learning, or RIASEC do not mean those methods are used to calculate results.

See [`docs/v1/ALGORITHM_EXPLANATION.md`](./docs/v1/ALGORITHM_EXPLANATION.md) and [`docs/v1/ANNA_CALCULATION_WALKTHROUGH.md`](./docs/v1/ANNA_CALCULATION_WALKTHROUGH.md).

## 18. Sample assessment workflow

```text
Start a new session
  -> answer common questions 1–14
  -> engine chooses six adaptive questions
  -> answer questions 15–20
  -> complete assessment
  -> display all 10 ranked career results and evidence notes
```

For typed engine calls and error handling, see [`docs/v1/INTEGRATION_CONTRACT.md`](./docs/v1/INTEGRATION_CONTRACT.md).

## 19. Example output shape

The values vary by answer pattern. The following shows the output structure, not a fixed result:

```text
Assessment complete: 20/20
Selected adaptive questions: <six engine-selected question IDs>
Career results:
  Rank | Career | Score / 100 | Evidence label | Ranking status
    1  | <career name> | <score> | <label> | <comparable or provisional>
  ... ten results in descending compatibility order ...
```

The terminal audit contains recorded output from actual scripted runs: [`docs/archive/TERMINAL_ASSESSMENT_AUDIT.md`](./docs/archive/TERMINAL_ASSESSMENT_AUDIT.md).

## Architecture slides

Open the three-slide presentation in a browser from Windows PowerShell:

```powershell
Start-Process .\docs\architecture-slides\index.html
```

It requires no build step or package installation beyond the project files. Use Previous/Next, the arrow keys, `Home`, or `End` to navigate.

## 20. Limitations

- The scores and weights are transparent engineering heuristics, not empirically calibrated career predictions or validated psychometric measurements.
- The default session store is in-memory, single-process, and non-durable.
- The engine API is TypeScript-only; there is no HTTP or REST service.
- The browser runtime now uses a Web Crypto-compatible session-ID helper, so browser startup and the 20-question workflow passed locally. Production deployment and browser compatibility across every supported browser are still not established.
- The dashboard's calculation panels access internal engine details and are not a public frontend contract.
- No trained ML model, clustering, or LLM scoring is implemented.
- No root `LICENSE` file or project license declaration is present.

## 21. Current development status

The assessment source, JSON configuration, tests, terminal runner, and dashboard source are present. The terminal runner has a concise student report by default and an optional detailed trace. Lint, the test suite, the local production build, and a local 20-question browser run have passed. Production hosting and broad browser compatibility remain unverified.

## 22. Possible future improvements

- Add a reviewed Node backend adapter and transport contract for a separate frontend.
- Choose durable session storage and deployment-level concurrency controls.
- Separate or sanitize diagnostic calculations before exposing them to a student-facing product.
- Run the web build and browser checks on an approved compatible environment.
- Conduct empirical research before making claims about predictive accuracy.
- Select and add a project license after the owner approves its terms.

## 23. Documentation

- [Project status](./docs/STATUS.md)
- [Documentation index](./docs/README.md)
- [Project file and module guide](./docs/v1/PROJECT_FILE_AND_MODULE_GUIDE.md)
- [Frontend-backend integration guide](./docs/v1/INTEGRATION_GUIDE.md)
- [Deployment guide](./docs/v1/DEPLOYMENT_GUIDE.md)
- [Git and repository guide](./docs/GIT_AND_REPOSITORY_GUIDE.md)
- [Architecture slides](./docs/architecture-slides/index.html)
- [Final project audit and handover report](./docs/archive/PROJECT_AUDIT_AND_HANDOVER_REPORT.md)
- [Architecture](./docs/v1/ARCHITECTURE.md)
- [Algorithm explanation](./docs/v1/ALGORITHM_EXPLANATION.md)
- [Question bank](./docs/v1/QUESTION_BANK.md)
- [Integration contract](./docs/v1/INTEGRATION_CONTRACT.md)
- [Terminal assessment audit](./docs/archive/TERMINAL_ASSESSMENT_AUDIT.md)
- [Anna demo guide](./docs/v1/ANNA_DEMO_GUIDE.md)
- [Calculation walkthrough](./docs/v1/ANNA_CALCULATION_WALKTHROUGH.md)
- [Final QA report](./docs/archive/FINAL_QA_REPORT.md)
- [Validation report](./docs/archive/VALIDATION_REPORT.md)
- [Question wording proposal](./docs/archive/QUESTION_REDESIGN_PROPOSAL.md)
- [Third-party licenses and research references](./docs/THIRD_PARTY_LICENSES.md)
- [Project cleanup report](./docs/archive/PROJECT_CLEANUP_REPORT.md)
- [Final release report](./docs/archive/FINAL_RELEASE_REPORT.md)

## 24. Contributing

Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before changing files. Assessment questions, mappings, weights, formulas, and adaptive behavior are core product configuration; changes to them require focused review and tests.

## 25. License information

There is currently no root `LICENSE` file and no `license` field in `package.json`. The project owner must choose and approve a license before others assume they may reuse or redistribute this project. Third-party package licenses are separate; see [`docs/THIRD_PARTY_LICENSES.md`](./docs/THIRD_PARTY_LICENSES.md).
