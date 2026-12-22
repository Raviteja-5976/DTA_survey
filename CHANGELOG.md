# Changelog

No dated release history is recorded in this workspace. This file documents the current unreleased snapshot without assigning historical dates.

## Unreleased — repository maintenance

- npm is the only package manager: removed the outdated `bun.lock` and declared supported Node.js and npm versions.
- Removed unused dependencies: `@google/genai`, `express`, `@types/express`, `dotenv`, `motion`, `lucide-react`, `autoprefixer`, and the direct `esbuild` entry. Build tools moved to `devDependencies`.
- Added CI, Biome linting, `v2:*` scripts, and a combined `check` script. `lint` now runs Biome; `typecheck` runs TypeScript.
- Type checking now covers `scripts/` and the root demos.
- Removed circular imports between the V2 `adaptive`, `config`, and `review` folders.
- Sorted documentation into `docs/v1/`, `docs/v2/`, and `docs/archive/`, and added `docs/STATUS.md`.

## Unreleased — V2 adaptive prototype

- Added a staged adaptive assessment in `src/v2/` with a terminal runner, 220 draft questions, and a student release gate. It is provisional and not ready for real students.

## Unreleased — V1 project snapshot

- The assessment bank contains 30 questions: 14 common and 16 adaptive alternatives; an assessment uses 14 common plus 6 selected adaptive questions.
- The deterministic engine scores 12 dimensions, keeps five evidence categories separate, and returns all 10 career families.
- `npm.cmd run assess:terminal` runs the interactive terminal assessment and calculation trace through the configured engine.
- React/Vite dashboard source is present in `src/`; browser and production-build readiness are not established by this entry.
- Documentation includes the typed integration contract, algorithm explanation, terminal audit, and Anna handover guide.
- The project has no root license file or HTTP API. The default session store is in-memory.
