# Contributing

Thank you for helping improve the DevTrack Career Intelligence Engine. Keep changes focused, preserve existing assessment behavior unless a change is explicitly approved, and report checks that could not run.

## Before changing code

1. Read the [project README](./README.md), [architecture](./docs/v1/ARCHITECTURE.md), and relevant algorithm or integration documentation.
2. Confirm the current behavior in the source and tests; do not rely on an old example as the implementation.
3. Keep question wording, option mappings, career weights, and scoring formulas unchanged unless the task specifically authorizes an update.
4. Do not add a dependency for functionality already available in Node.js or the current project.

## Local setup

Run commands from the project root in Windows PowerShell:

```powershell
npm.cmd ci
npm.cmd run check
```

npm is the only supported package manager, and `package-lock.json` is its lockfile; do not add lockfiles from other tools. Do not update lockfiles by hand; when a dependency change is approved, use npm and review the resulting manifest and lockfile diff.

## Make and verify a change

- Add focused tests for new behavior or a bug fix in the existing Vitest suites.
- For assessment changes, verify the relevant invariants: 14 common answers, 6 unique adaptive answers, 20 total answers, and all 10 career results.
- For terminal-runner changes, run `npm.cmd run assess:terminal` and complete a full assessment.
- Run `npm.cmd run check` (lint, type check, tests, and build). CI runs the same checks on every pull request.
- For V2 changes, also run `npm.cmd run v2:demo`. Never weaken the student release gate in `src/v2/review/`.
- If Windows Application Control blocks Rolldown's native binding, record the exact failure and do not bypass the policy.
- For dashboard changes, a successful type check is not browser verification; report browser/build results separately.

Available package scripts are defined in [`package.json`](./package.json). Do not claim a check passed if the command did not complete successfully.

## Documentation and review

- Update documentation that directly describes changed behavior. V1 documents belong in `docs/v1/`, V2 documents in `docs/v2/`, and dated reports in `docs/archive/`. Keep [`docs/STATUS.md`](./docs/STATUS.md) current instead of adding new status reports.
- Keep examples clearly labeled as examples and do not present invented scores as observed results.
- Preserve error information; do not silently ignore failed engine results.
- Avoid committing credentials, local environment files, generated build output, or temporary assessment data.
- In a pull request, summarize the behavior change, list modified files, and include commands with actual results and any limitations.

## Project boundaries

The engine is a deterministic TypeScript package with an in-memory default session store. It does not expose a REST API or use trained ML, clustering, or LLM scoring. A production transport, persistent store, or scoring-method change requires separate design and review.
