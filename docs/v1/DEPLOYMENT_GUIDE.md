# Deployment Guide

## 1. Current deployment state

**NOT DEPLOYMENT-VERIFIED.**

The repository contains a React/Vite frontend and a TypeScript assessment engine. The engine is not a separate server and does not expose HTTP endpoints. The default session store is in-memory. A database, authentication system, durable session store, container, CI workflow, reverse proxy configuration, and production API are not implemented.

Therefore this guide distinguishes what can be deployed today from work that is still required.

## 2. Architecture options

### Static/dashboard deployment only

The Vite build can produce `dist/`. Local browser startup and the complete 20-question workflow now pass after removing the `node:crypto` dependency from session creation. Static hosting is still not production-ready until hosting, persistence, authentication, browser compatibility, and backend requirements are approved separately.

### Terminal/Node deployment

The Node-oriented engine and `tsx` terminal runner can run in a Node environment. This does not provide a student-facing HTTP service.

### Future full frontend-backend deployment

Required additional work:

- A Node backend adapter.
- HTTP route, validation, and CORS configuration.
- Durable session storage.
- Authentication or anonymous session policy.
- Session expiry.
- TLS and production secret management.
- Browser verification.

## 3. What hosting needs

| Component | Hosting requirement |
|---|---|
| Static React bundle | Static host or SPA-capable web host |
| Terminal engine | Node.js host/process |
| Separate HTTP backend | Node.js host |
| Database | NOT IMPLEMENTED; required only after adapter work |
| Container | NOT REQUIRED by existing project; optional future choice |
| External AI/LLM | NOT USED by current scoring |

## 4. Prerequisites

- Node.js and npm.
- The dependencies declared in `package-lock.json`.
- Access to the GitHub repository.
- A hosting account only if the team decides to deploy.
- An approved license before public redistribution.

No API key is required by the current assessment source. Do not copy Gemini or AI Studio template variables into production unless a real implementation uses them.

## 5. Clone and install

```powershell
git clone <approved-repository-url>
cd <repository-directory>
npm.cmd install
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

## 6. Environment variables

The assessment engine itself does not require environment variables. `vite.config.ts` optionally reads `DISABLE_HMR`; this is a development HMR/watch setting.

Do not commit secrets. `.env` and `.env.*` are ignored except `.env.example`. Never add real credentials to source control.

## 7. Frontend build

```powershell
npm.cmd run build
```

The output is written to `dist/`, which is ignored by Git. A build successful in this environment passed bundling and was followed by a local browser verification pass; production hosting and additional browser engines remain unverified.

For static hosting, serve `dist/` with an SPA fallback if routes are added. The current app has no route beyond the Vite entry page.

## 8. Backend build/startup

There is no separate backend build or startup command. `npm.cmd run assess:terminal` starts the Node terminal process, while `npm.cmd run dev` starts Vite.

Do not claim a backend service, health endpoint, database migration, or API deployment exists.

## 9. Verification

Before deployment review:

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run assess:terminal -- --trace
```

Browser verification should include:

- Opening the app.
- Starting a fresh assessment.
- Answering all 20 questions.
- Completing and displaying ten careers.
- Starting again and confirming the previous report/answers are not reused.
- Checking invalid input or session behavior where the UI implements it.

The local browser checks above were completed for the core 20-question flow. Production hosting and cross-browser verification remain NOT VERIFIED.

## 10. Logs and troubleshooting

- Terminal logs print directly to the terminal.
- Vite logs appear in the terminal that runs `npm.cmd run dev`.
- The engine returns structured `EngineResult` errors to in-process callers.
- Browser console output was checked locally and no page or console errors were observed during the verified flow.
- There is no centralized application logging or log collection service.

## 11. Updating and rollback

With no implemented deployment pipeline:

- Review and test source changes locally.
- Commit or merge through a reviewed GitHub process.
- Build the selected release in a clean environment.
- Back up or replace the deployed static bundle only after a team approval.
- Roll back by redeploying the previous known-good bundle or Node revision.

There is no database migration or destructive Git rollback procedure to execute.

## 12. Security checklist

- Do not commit `.env` or credentials.
- Do not expose internal engine diagnostic fields as an unprotected public API.
- Use HTTPS in any future deployed service.
- Add authentication or session identity policy if users must be isolated.
- Use a durable store and distributed concurrency protection for a multi-process backend.
- Add rate limiting, input validation, CORS, CSP, and audit logging when creating HTTP services.
- Do not present career scores as validated psychometric results.
