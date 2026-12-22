# Project Audit and Handover Report

## 1. Project overview

DevTrack is a deterministic TypeScript career-assessment engine with:

- 14 common questions.
- 16 adaptive alternatives.
- Six adaptive questions selected per completed assessment.
- 20 total answers.
- 12 dimensions.
- Five evidence categories.
- Ten career families.
- An interactive terminal runner.
- React/Vite dashboard source.

It is not an HTTP API or completed production backend.

## 2. Technology stack

- Node.js and TypeScript.
- React 19 and Vite.
- Tailwind CSS plugin and CSS.
- `tsx` for direct TypeScript terminal execution.
- Vitest for tests.
- JSON for configuration.
- In-memory session storage.

## 3. Architecture

```mermaid
flowchart LR
  User --> Client[Terminal or React UI]
  Client --> Engine[DevTrackAssessmentEngine]
  Engine --> Config[data/*.json]
  Engine --> Store[InMemorySessionStore]
  Engine --> Scoring[Decision, adaptive, answer, career, confidence]
  Scoring --> Report[AssessmentReport]
  Report --> Client
```

No API, database, authentication, HTTP server, or durable session store was found.

## 4. Major modules

- [`src/index.ts`](../../src/index.ts): engine factory.
- [`src/engine/assessmentEngine.ts`](../../src/engine/assessmentEngine.ts): lifecycle.
- [`src/engine/decisionTree.ts`](../../src/engine/decisionTree.ts): common evidence.
- [`src/engine/adaptiveSelector.ts`](../../src/engine/adaptiveSelector.ts): adaptive six.
- [`src/scoring/answerScorer.ts`](../../src/scoring/answerScorer.ts): dimensions.
- [`src/scoring/careerScorer.ts`](../../src/scoring/careerScorer.ts): career ranking.
- [`src/scoring/confidenceEstimator.ts`](../../src/scoring/confidenceEstimator.ts): confidence.
- [`src/reporting/reportGenerator.ts`](../../src/reporting/reportGenerator.ts): explanations.
- [`src/session/sessionStore.ts`](../../src/session/sessionStore.ts): in-memory storage.
- [`src/App.tsx`](../../src/App.tsx): dashboard.
- [`scripts/explain-assessment.ts`](../../scripts/explain-assessment.ts): terminal runner.

## 5. Frontend-backend integration

Frontend and terminal code call the TypeScript engine directly. The public contract is methods on `DevTrackAssessmentEngine`, not HTTP routes. The session store is process-local. The dashboard currently reads internal engine dependencies for calculation detail, so it is not backed by a stable remote API contract.

## 6. Local execution

```powershell
npm.cmd install
npm.cmd run lint
npm.cmd test
npm.cmd run assess:terminal
npm.cmd run dev
npm.cmd run build
```

The terminal command executes the assessment. The web command starts Vite on port `3000`.

## 7. GitHub repository readiness

Git status was inspected. The repository is a valid worktree on `main`. The audit created no commit or push.

Required files remain tracked: package manifests, source, data, tests, `.env.example`, documentation, and configuration. `.gitignore` was updated for build, cache, environment, coverage, report, IDE, OS, and Python artifact categories.

## 8. Deployment requirements

- Node.js hosting is needed only for Node engine/terminal use.
- Static hosting can serve a browser build, and the local browser workflow passed. Cross-browser and production hosting remain unverified.
- A separate backend is needed only if the team wants remote/frontend integration.
- A database and durable store are not implemented.
- Authentication, CORS, HTTPS, API routing, and distributed concurrency are not implemented.
- No credentials or external accounts are required by the current engine.

## 9. Testing results

Commands executed during the repository audit:

| Command | Actual result |
|---|---|
| `npm.cmd run lint` | PASSED; `tsc --noEmit` exit code 0. |
| `npm.cmd test` | PASSED; 5 files, 51 tests. |
| `npm.cmd run build` | PASSED as a bundle; the `node:crypto` externalization warning was removed, with only a Vite config-loader warning. |
| `npm.cmd run assess:terminal -- --trace` | PASSED with scripted option 1 input; 20 answers and ten careers. |
| Browser/dev-server startup (manual, local) | Dev server started; browser load and fresh-session restart passed. |
| Browser assessment workflow (manual, local) | PASSED locally through 20 answers and ten career rows. Not an automated E2E test. |

## 10. Known limitations

- No production HTTP API.
- No durable session storage.
- No authentication.
- No database.
- No deployed backend.
- No automated browser E2E tests. Only the manual local browser workflow check in §9 is recorded.
- Session IDs now use `src/session/sessionId.ts` and Web Crypto; no `node:crypto` import remains in engine browser code. Node-only imports remain in the terminal runner but are outside browser scoring modules.
- No root project license.
- Existing `.env.example` and `metadata.json` are AI Studio templates; Gemini is not used in engine scoring.
- `@google/genai`, `express`, `dotenv`, and several UI packages may be declared but unused; removal requires dependency evidence.

## 11. Missing configurations

- `engines` field in `package.json`.
- Deployment manifest or CI workflow.
- Durable session configuration.
- Backend route and CORS configuration.
- Database migration configuration.
- Production logging/monitoring.
- License approval.

## 12. Security observations

- No credentials were found in source or `.env`.
- Avoid committing local environment files.
- The browser currently receives or accesses internal calculation dependencies; a remote public contract should sanitize diagnostics.
- Career outputs must be presented as exploratory heuristics, not validated predictions.

## 13. Files created or modified

Created:

- `docs/v1/PROJECT_FILE_AND_MODULE_GUIDE.md`
- `docs/v1/INTEGRATION_GUIDE.md`
- `docs/v1/DEPLOYMENT_GUIDE.md`
- `docs/GIT_AND_REPOSITORY_GUIDE.md`
- `docs/archive/PROJECT_AUDIT_AND_HANDOVER_REPORT.md`
- `docs/architecture-slides/index.html`
- `docs/architecture-slides/styles.css`
- `docs/architecture-slides/script.js`

Modified:

- `.gitignore`
- `README.md`
- `docs/README.md`

No source, test, question, mapping, weight, or algorithm file was modified.
