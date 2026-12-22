# DevTrack Project Walkthrough for Anna

## 1. What DevTrack does

DevTrack is a beginner-focused, deterministic TypeScript career assessment engine. A student answers 14 common questions and six engine-selected adaptive questions. The engine returns ten technology career rankings, dimension observations, evidence summaries, confidence labels, provisional status, and explanatory text.

It is career exploration guidance, not a validated psychometric prediction or a 10/100 probability of success.

## 2. Overall architecture

```mermaid
flowchart LR
  Student[Student] --> Client[Terminal or React/Vite UI]
  Client --> Engine[DevTrackAssessmentEngine]
  Engine --> Config[data/*.json]
  Engine --> Session[InMemorySessionStore]
  Engine --> Decision[Decision Tree and Adaptive Selector]
  Decision --> Scoring[Answer, Career, and Confidence Scoring]
  Scoring --> Report[AssessmentReport]
  Report --> Client
```

There is no separate backend server, REST API, database, authentication system, or external AI scoring service in the current repository.

## 3. Technology stack

- Node.js and TypeScript.
- React 19 for the dashboard.
- Vite 8 for development and bundling.
- Tailwind CSS through `@tailwindcss/vite` plus application CSS.
- `tsx` for the terminal TypeScript runner.
- Vitest for 51 automated tests.
- JSON files for questions and career configuration.

## 4. Top 15 important files

1. `package.json`: scripts and dependencies.
2. `package-lock.json`: npm dependency resolution.
3. `src/index.ts`: engine factory and public exports.
4. `src/types/contract.ts`: public IDs, session DTOs, reports, and result envelope.
5. `src/engine/assessmentEngine.ts`: assessment lifecycle and per-session locking.
6. `src/engine/decisionTree.ts`: common question order and evidence analysis.
7. `src/engine/adaptiveSelector.ts`: deterministic selection of six adaptive questions.
8. `src/scoring/answerScorer.ts`: option signals and dimension/evidence calculations.
9. `src/scoring/careerScorer.ts`: weighted compatibility and ranking.
10. `src/scoring/confidenceEstimator.ts`: evidence coverage and consistency.
11. `src/reporting/reportGenerator.ts`: explanations and provisional labels.
12. `src/session/sessionStore.ts`: in-memory versioned sessions.
13. `src/config/configLoader.ts`: JSON loading and structural checks.
14. `data/questions.json`: the authoritative 14 common and 16 adaptive question bank.
15. `scripts/explain-assessment.ts`: terminal assessment and calculation trace.

The dashboard entry points are `src/main.tsx` and `src/App.tsx`.

## 5. Module responsibilities

- JSON data defines questions, dimensions, evidence categories, careers, and career weights.
- `createAssessmentEngine()` wires every implementation together.
- `assessmentEngine.ts` owns state transitions and ensures answers match the active question.
- `decisionTree.ts` keeps all common questions in order and summarizes evidence after question 14.
- `adaptiveSelector.ts` greedily selects six unique questions using dimension, evidence, and career-distinction gaps.
- The answer scorer calculates raw and normalized dimension scores.
- The career scorer normalizes positive dimension weights and returns all ten careers.
- The confidence estimator separates coverage/consistency from career score magnitude.
- The report generator writes explanations and further-exploration notes.
- The session store uses optimistic versions and an in-memory `Map`.

## 6. Application startup

Terminal:

```powershell
npm.cmd run assess:terminal
```

Dashboard source:

```powershell
npm.cmd run dev
```

Vite is configured for port `3000`. Browser startup is browser-compatible because session IDs are generated through `src/session/sessionId.ts` using Web Crypto.

## 7. Assessment flow

1. `startAssessment()` creates a new session and returns `Q_C01`.
2. The client submits answers to the current question.
3. The engine accepts 14 ordered common answers.
4. After common answer 14, evidence is analyzed and six adaptive questions are selected.
5. The client submits six adaptive answers.
6. At 20 answers, the session becomes `ready_to_complete`.
7. `completeAssessment()` runs scoring and stores a report.
8. `getReport()` retrieves the stored report.

Starting a new session creates fresh answer state. The default store is not durable and does not survive process restart.

## 8. Frontend and engine communication

The React UI and terminal runner call engine methods directly; they do not send HTTP requests. The methods return `{ ok: true, data }` or `{ ok: false, error }`.

Important calls:

- `startAssessment()`
- `getNextQuestion()`
- `submitAnswer()`
- `getProgress()`
- `completeAssessment()`
- `getReport()`

The public question payload exposes prompts and option IDs/labels only. Diagnostic fields remain engine internal.

## 9. Data flow

```text
data/*.json
  -> configLoader
  -> createAssessmentEngine
  -> assessment session
  -> answer submission
  -> adaptive selection
  -> answer/dimension scoring
  -> weighted career scoring
  -> confidence estimation
  -> report generation
  -> terminal or dashboard
```

## 10. Run locally

```powershell
npm.cmd install
npm.cmd run lint
npm.cmd test
npm.cmd run assess:terminal
```

For the calculation trace:

```powershell
npm.cmd run assess:terminal -- --trace
```

To start the dashboard source:

```powershell
npm.cmd run dev
```

The dashboard is safe to demonstrate locally after verifying the current browser session. Production hosting and cross-browser deployment are not yet established.

## 11. Build

```powershell
npm.cmd run build
```

The build produces `dist/`. It passed locally, and the browser runtime also passed locally after the session-ID fix. The build alone still does not establish cross-browser compatibility or production hosting readiness.

## 12. Deployment requirements

The current repository needs at least the following before production deployment:

- Browser-safe session-ID generation: **completed** (`src/session/sessionId.ts`, Web Crypto); no further action required.
- Cross-browser verification and automated browser E2E tests in CI. Only a manual local browser workflow check is recorded; no automated browser E2E test exists.
- A separately owned backend decision.
- A durable session store.
- Authentication or an anonymous-session policy.
- HTTPS and secure transport.
- API validation, CORS, and logging if a backend is created.
- A database only if sessions or learner records must persist.
- CI, hosting, and environment configuration.
- Project licensing approval.

## 13. Current missing production pieces

- REST API.
- Database and migrations.
- Durable session storage.
- Authentication.
- API CORS policy.
- Deployment manifest or GitHub Actions workflow.
- Docker configuration.
- Production logging and monitoring.
- Cross-browser runtime and production hosting verification.
- Empirical career-model validation.

## 14. Future backend work

A backend developer should decide whether to wrap the existing engine in HTTP endpoints or keep it server-side as an internal library. Before implementation, agree on:

- Session persistence and expiry.
- Session-ID ownership (browser-safe Web Crypto generation is already implemented; decide whether the backend should issue IDs instead).
- Public DTO sanitization.
- Error-to-HTTP mapping.
- Database choice.
- Authentication and privacy rules.
- Multiple-worker concurrency.
- Hosting and CI/CD ownership.

Do not rewrite scoring, questions, mappings, or weights as part of backend integration.
