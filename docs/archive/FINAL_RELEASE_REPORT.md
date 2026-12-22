# DevTrack Final Release Report

## Verdict: PASS WITH LIMITATIONS

The terminal assessment runner and its optional calculation trace work with the real assessment engine. Lint, the full test suite, the local production build, and the scripted terminal checks passed. This project is **not verified as production-ready**: the build reports a Node.js browser-compatibility warning, and neither the Vite development server nor browser behavior was tested.

## Release changes

The terminal runner now presents a readable report by default. It shows completion counts, engine-selected adaptive question IDs, the ten actual ranked career results, explanations, evidence-category summaries, dimension observations, confidence, ranking clarity, and exploration notes. `--trace` enables the detailed calculation view after the report.

No questions, mappings, weights, scoring formulas, adaptive logic, report-generation behavior, dashboard code, or dependencies were changed.

## Validation results

| Check | Result |
|---|---|
| `npm.cmd run lint` | **Passed** — `tsc --noEmit`, exit code 0. |
| `npm.cmd test -- --run` | **Passed** — 5 test files, 51 tests. |
| `npm.cmd run build` | **Passed with warning** — Vite generated the production assets. |
| All-option terminal patterns 1, 2, 3, 4 and repeating 1, 2, 3, 4 | **Passed** — each showed 20 question prompts and four options per question, completed 20 answers, selected six unique adaptive questions, and returned ten career results. |
| Invalid input (`x`, `0`, `5`) followed by valid answers | **Passed** — all invalid entries were rejected; the assessment then completed. |
| Same-answer repeat | **Passed** — repeated option-1 runs returned identical adaptive IDs and career ranking/score output. |
| Session isolation | **Passed** — in one engine instance, submitting one answer to session A left session B at zero answers. |
| Optional `--trace` run | **Passed** — completed all 20 answers and displayed 20 answer-level trace rows and every trace section. |
| `npm.cmd audit` and `npm.cmd audit --omit=dev` | **Passed** — 0 vulnerabilities reported. |
| `npm.cmd ls --depth=0` | **Passed** — installed top-level dependencies resolved without missing or invalid entries. |
| Local secret/path scan | **Passed with scope noted below** — 53 project text files scanned, excluding dependencies, build output, and coverage; no non-placeholder credential pattern or personal local path was found. |
| Markdown link check | **Passed** — 125 local links checked across 17 Markdown files; no missing targets. |

### Observed scripted results

| Pattern | Engine-selected adaptive IDs | Leading career and score |
|---|---|---|
| All option 1 | `Q_A08`, `Q_A12`, `Q_A04`, `Q_A10`, `Q_A01`, `Q_A07` | UI/UX and Product Design — 31/100 |
| All option 2 | `Q_A04`, `Q_A08`, `Q_A16`, `Q_A15`, `Q_A10`, `Q_A01` | UI/UX and Product Design — 39/100 |
| All option 3 | `Q_A12`, `Q_A06`, `Q_A15`, `Q_A04`, `Q_A16`, `Q_A07` | Robotics and IoT — 40/100 |
| All option 4 | `Q_A10`, `Q_A03`, `Q_A16`, `Q_A07`, `Q_A12`, `Q_A09` | Cloud and DevOps — 41/100 |
| Repeating 1, 2, 3, 4 | `Q_A16`, `Q_A07`, `Q_A04`, `Q_A06`, `Q_A10`, `Q_A08` | UI/UX and Product Design — 37/100 |

These are scripted verification patterns, not student results or fixed recommendations. The runner obtains its results from the completed engine report.

## Security and repository readiness

- `.gitignore` excludes `node_modules/`, `dist/`, coverage, environment files, and logs, while allowing `.env.example`.
- The only environment file found was `.env.example`; its values are placeholders. No real environment file was found.
- The local text scan checked for credential-like assignments and personal workstation paths without printing any matched secret values. It found no non-placeholder matches.
- Dependency audit reported zero advisories for both the full dependency tree and production dependencies. This is a point-in-time registry result, not a guarantee of future safety.
- No dependencies or lockfiles were changed.
- There is no root `LICENSE` file or `license` field in `package.json`. The owner must choose and approve a license before publishing usage terms.
- The workspace does not contain Git repository metadata, so branch state and tracked-file status could not be verified. No commit or push was made.
- The existing `clean` package script uses `rm -rf`; it is not a Windows PowerShell-native cleanup command and was not run.

## Build and browser limitations

The production build emitted this warning:

```text
Module "node:crypto" has been externalized for browser compatibility,
imported by "src/engine/assessmentEngine.ts".
```

The successful build does not prove that the dashboard runs in a browser. The browser and Vite development server were not tested. The project still exposes an in-process TypeScript engine rather than an HTTP API, and its default session store is in-memory.

Earlier project notes document an Application Control block while loading a Rolldown native binding. The latest test and build runs succeeded. No Windows security setting was changed or bypassed.

## Files changed

- `scripts/explain-assessment.ts` — cleaner terminal report, strict numeric input validation, and opt-in detailed trace.
- `README.md` — current terminal commands and validation limits.
- `docs/v1/ANNA_DEMO_GUIDE.md` — default report and optional trace instructions; current validation status.
- `docs/README.md` — final release report added to the documentation index.
- `docs/archive/TERMINAL_ASSESSMENT_AUDIT.md` — current runner and validation behavior.
- `docs/archive/VALIDATION_REPORT.md` — latest command results and limitations.
- `docs/archive/FINAL_RELEASE_REPORT.md` — this report.

No source or data files were deleted. No dependencies were added or removed.
The generated `dist/` build output was removed after build verification.

## Commands

From the project root in Windows PowerShell:

```powershell
npm.cmd run assess:terminal
```

For detailed calculations after the student-facing report:

```powershell
npm.cmd run assess:terminal -- --trace
```

Setup, all validation commands, and observed outcomes are recorded in [`VALIDATION_REPORT.md`](./VALIDATION_REPORT.md).

## Recommended next steps before a public release

1. Select and add a project license.
2. Verify the dashboard in an approved browser environment and investigate the `node:crypto` bundle warning if the dashboard is intended to execute the engine in-browser.
3. Decide whether the frontend will use a separate Node.js service adapter; the current repository does not provide HTTP routes.
4. Initialize or restore the intended Git repository, then review the final diff and ignored files before publishing.
