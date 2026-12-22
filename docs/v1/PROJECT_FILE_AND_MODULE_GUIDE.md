# Project File and Module Guide

> **V1 snapshot.** Tooling details here (scripts, dependencies, lockfiles, CI) describe the repository when this was written. See the [README](../../README.md) for current commands.

## 1. Actual repository structure

```text
.
├── README.md
├── package.json
├── package-lock.json
├── bun.lock
├── tsconfig.json
├── vite.config.ts
├── index.html
├── .env.example
├── .gitignore
├── metadata.json
├── data/
├── src/
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   ├── index.ts
│   ├── config/
│   ├── engine/
│   ├── reporting/
│   ├── scoring/
│   ├── session/
│   └── types/
├── scripts/
├── tests/
└── docs/
```

There is no `frontend/`, `backend/`, `server/`, `api/`, `public/`, `src/components/`, database, migration, Dockerfile, GitHub Actions workflow, or container deployment configuration in the inspected repository.

## 2. Technology stack

| Area | Actual implementation |
|---|---|
| Language | TypeScript |
| Runtime | Node.js |
| Frontend framework | React 19 |
| Styling/build | Vite 8, Tailwind CSS plugin, CSS |
| Terminal execution | `tsx` and Node `readline/promises` |
| Tests | Vitest |
| Configuration/data | JSON files |
| Session storage | In-memory `Map` |
| API layer | NOT IMPLEMENTED |
| Database | NOT IMPLEMENTED |
| Authentication | NOT IMPLEMENTED |
| External AI service | NOT IMPLEMENTED in source |

The `@google/genai` package is declared but no source call to it was found. `.env.example` and `metadata.json` are AI Studio-style template/host metadata, not evidence that Gemini scoring is used.

## 3. Application entry points

### Terminal

- Entry script: [`scripts/explain-assessment.ts`](../../scripts/explain-assessment.ts)
- Package command: `npm.cmd run assess:terminal`
- Optional trace: `npm.cmd run assess:terminal -- --trace`
- The script creates an engine, starts a session, loops through 20 questions, calls `submitAnswer`, calls `completeAssessment`, and prints the report.

### React dashboard

- HTML entry: [`index.html`](../../index.html)
- JavaScript entry: [`src/main.tsx`](../../src/main.tsx)
- Application component: [`src/App.tsx`](../../src/App.tsx)
- It constructs the engine locally with `createAssessmentEngine()` and manages session, question, finishing, and results state in the browser.

### Engine factory

- [`src/index.ts`](../../src/index.ts) exports constants, types, modules, and `createAssessmentEngine()`.
- The factory loads JSON data and constructs one in-memory session store plus each scoring/reporting implementation.

## 4. Most important modules

| File | Purpose | Key responsibilities | Essential locally | Production essential |
|---|---|---|---|---|
| [`package.json`](../../package.json) | Package scripts and dependencies | Terminal, Vite, test, lint commands | Yes | Yes |
| [`data/questions.json`](../../data/questions.json) | Source question bank | 14 common questions, 16 adaptive alternatives, options and mappings | Yes | Yes |
| [`data/careers.json`](../../data/careers.json) | Career definitions | Names, descriptions, activities, entry hints | Yes | Yes |
| [`data/careerWeights.json`](../../data/careerWeights.json) | Career weights | Six positive dimensions per career | Yes | Yes |
| [`data/dimensions.json`](../../data/dimensions.json) | Dimension definitions | 12 names and meanings | Yes | Yes |
| [`data/evidenceCategories.json`](../../data/evidenceCategories.json) | Evidence policy | Five category definitions and beginner-fairness rules | Yes | Yes |
| [`src/index.ts`](../../src/index.ts) | Engine composition | `createAssessmentEngine()` and public exports | Yes | Yes |
| [`src/config/configLoader.ts`](../../src/config/configLoader.ts) | Configuration loading | Loads JSON and validates structural invariants | Yes | Yes |
| [`src/types/contract.ts`](../../src/types/contract.ts) | Public contracts | Domain IDs, session DTOs, reports, result envelope | Yes | Yes |
| [`src/engine/assessmentEngine.ts`](../../src/engine/assessmentEngine.ts) | Assessment lifecycle | Start, submit, progress, complete, report, locking | Yes | Yes |
| [`src/engine/decisionTree.ts`](../../src/engine/decisionTree.ts) | Common flow and analysis | Ordered common questions and evidence analysis | Yes | Yes |
| [`src/engine/adaptiveSelector.ts`](../../src/engine/adaptiveSelector.ts) | Adaptive selection | Greedy deterministic selection of six questions | Yes | Yes |
| [`src/scoring/answerScorer.ts`](../../src/scoring/answerScorer.ts) | Answer/dimension scoring | Raw and normalized dimension scores, category summaries | Yes | Yes |
| [`src/scoring/careerScorer.ts`](../../src/scoring/careerScorer.ts) | Career compatibility | Weight normalization and 10 career rankings | Yes | Yes |
| [`src/scoring/confidenceEstimator.ts`](../../src/scoring/confidenceEstimator.ts) | Evidence confidence | Coverage, consistency, ranking clarity | Yes | Yes |
| [`src/reporting/reportGenerator.ts`](../../src/reporting/reportGenerator.ts) | Report assembly | Explanations, provisional flags, exploration areas | Yes | Yes |
| [`src/session/sessionStore.ts`](../../src/session/sessionStore.ts) | Session persistence abstraction | In-memory, versioned session storage | Yes | Durable store needed for deployment |
| [`src/session/sessionId.ts`](../../src/session/sessionId.ts) | Browser/Node session IDs | Native Web Crypto `randomUUID()` or `getRandomValues()` | Yes | Browser-safe session ID creation |
| [`src/App.tsx`](../../src/App.tsx) | Dashboard UI | Questions, restart, result cards and calculation panels | Dashboard | Requires browser/runtime decision |
| [`src/main.tsx`](../../src/main.tsx) | React entry | Mounts `App` | Dashboard | Yes for static frontend |
| [`scripts/explain-assessment.ts`](../../scripts/explain-assessment.ts) | Terminal UX | Interactive input and engine trace | Yes | Optional service integration |
| [`tests/*.test.ts`](../../tests) | Automated verification | Bank, adaptive, engine, scoring, validation cases | Yes | Recommended |

## 5. Data flow

```mermaid
flowchart TD
  JSON[data/*.json] --> Loader[configLoader.ts]
  Loader --> Factory[createAssessmentEngine]
  Factory --> Engine[assessmentEngine.ts]
  Engine --> Decision[decisionTree.ts]
  Engine --> Adaptive[adaptiveSelector.ts]
  Engine --> Store[InMemorySessionStore]
  Engine --> Answer[answerScorer.ts]
  Answer --> Career[careerScorer.ts]
  Career --> Confidence[confidenceEstimator.ts]
  Answer --> Report[reportGenerator.ts]
  Career --> Report
  Confidence --> Report
  Terminal[scripts/explain-assessment.ts] --> Engine
  Dashboard[src/App.tsx] --> Engine
  Report --> Terminal
  Report --> Dashboard
```

## 6. End-to-end execution

1. The terminal or React UI calls `createAssessmentEngine()`.
2. JSON configuration is loaded and validated.
3. `startAssessment()` creates a fresh in-memory session and `Q_C01`.
4. Each answer is submitted by session ID and active question ID.
5. The engine verifies session state, option ID, question ID, and duplicate status.
6. After 14 common answers, it analyzes evidence and selects six adaptive questions.
7. After 20 answers, it returns `ready_to_complete`.
8. `completeAssessment()` scores the session and generates the report.
9. The terminal or dashboard renders the report.

## 7. Business logic ownership

- Questions and mappings: `data/questions.json`
- Career and dimension metadata: `data/*.json`
- Session lifecycle: `src/engine/assessmentEngine.ts`
- Common/adaptive logic: `src/engine/decisionTree.ts`, `src/engine/adaptiveSelector.ts`
- Answer/dimension logic: `src/scoring/answerScorer.ts`
- Weighted career ranking: `src/scoring/careerScorer.ts`
- Confidence: `src/scoring/confidenceEstimator.ts`
- Report text: `src/reporting/reportGenerator.ts`
- Storage: `src/session/sessionStore.ts`

No module implements a database, HTTP route, authentication, external AI call, or production transport.
