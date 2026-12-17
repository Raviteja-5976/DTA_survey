# Git and Repository Guide

## 1. Repository status

The repository is currently a valid Git worktree on the `main` branch. Changes must be reviewed before commit or push. No commit or push was performed for this audit.

Before sharing:

```powershell
git status --short --branch
git ls-files
git check-ignore -v node_modules dist coverage/.keep .env .env.local
```

## 2. Commit

Commit source, tests, package manifests, lockfiles, required JSON configuration, `.env.example`, documentation, and deployment files if they are intentionally added.

Do not commit:

- `node_modules/`
- `dist/` or build output
- local `.env` secrets
- `.vscode/` personal IDE settings
- `.idea/` IDE metadata
- coverage/test-report directories
- logs
- temporary caches
- OS metadata

## 3. Ignore policy

The `.gitignore` now excludes:

- Dependencies: `node_modules/`
- Build output: `dist/`, `dist-*`, `server.js`
- Vite/cache directories: `.vite/`, `.cache/`, `.parcel-cache/`
- Environment files: `.env`, `.env.*`, while preserving `.env.example`
- Logs and test reports: `*.log`, coverage, Playwright reports, test results
- TypeScript incremental metadata: `*.tsbuildinfo`
- OS and IDE files
- Common Python virtual environments and bytecode, for portability

Package manifests and lockfiles are not ignored. The question bank, career data, source, tests, workflows, Docker/manifest files, and migrations must never be ignored merely to simplify Git status.

## 4. Tracked-file exception

Adding a path to `.gitignore` does not untrack an already tracked file. No core project file was removed by this audit.

To check whether a specific path is ignored:

```powershell
git check-ignore -v -- <path>
```

To check tracked status:

```powershell
git ls-files -- <path>
```

Only untrack a file after confirming it contains generated or secret data. Do not use `git clean`, `git reset --hard`, or force push.

## 5. Clone and install

```powershell
git clone <approved-repository-url>
cd <repository-directory>
npm.cmd install
npm.cmd run lint
npm.cmd test
```

Use `npm.cmd install` or `npm.cmd ci` after a lockfile is present. `npm.cmd ci` is appropriate for a clean reproducible install, but it was not needed for this audit.

## 6. Local run

```powershell
npm.cmd run assess:terminal
npm.cmd run dev
npm.cmd run build
npm.cmd run preview
```

A manual local browser workflow check is recorded in the verification reports. Automated browser E2E tests, cross-browser behavior, and production deployment remain unverified.

## 7. Deployment-ready copy

Before preparing a deployment copy:

1. Run lint and tests.
2. Run the terminal assessment.
3. Run the build separately.
4. Confirm no `.env` or credential file is tracked.
5. Confirm package and lockfiles are present.
6. Confirm required JSON data is tracked.
7. Review the deployment guide.
8. Confirm a license or approved reuse policy.

No deployment or credentials are supplied here.
