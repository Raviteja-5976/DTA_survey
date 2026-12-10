# Third-Party Licenses, Research References & Attribution

This repository contains the DevTrack assessment engine, terminal runner, and dashboard source. The following external resources are recorded as conceptual and architectural research references; they are not scoring integrations.

---

## 1. Research References (Conceptual & Domain Framing Only)

1. **O\*NET Interest Profiler & O\*NET Online**
   - References:
     - https://www.onetcenter.org/reports/IP_Manual.html
     - https://www.onetonline.org/
   - Use in this project: Conceptual reference for structuring beginner-friendly career exploration themes and occupational descriptions.
   - Compliance note: Project documentation records that no protected O\*NET Interest Profiler items or proprietary test forms are copied; confirm content provenance before redistribution. Current DevTrack prompts and options are defined in [`data/questions.json`](../data/questions.json).

2. **RIASEC Interest Framework (Holland Codes)**
   - Use in this project: High-level thematic tagging (`Realistic`, `Investigative`, `Artistic`, `Social`, `Enterprising`, `Conventional`) on career family metadata in `data/careers.json`.
   - Compliance note: DevTrack's 12 behavioral/interest dimensions are custom heuristic constructs and do not claim equivalence to or psychometric validation of standardized RIASEC instruments.

3. **SurveyJS Conditional Logic Documentation**
   - Reference: https://surveyjs.io/form-library/documentation/design-survey/conditional-logic
   - Use in this project: Conceptual inspiration for the declarative `ConditionRule` schema in `src/types/contract.ts`. No SurveyJS runtime library code is bundled.

---

## 2. Software Dependencies

The following are selected examples, not a complete software-bill-of-materials or legal review:

- **TypeScript** (`typescript`) — Apache-2.0 License
- **Vitest** (`vitest`) — MIT License
- **Node.js** runtime types (`@types/node`) — MIT License

The complete direct and transitive dependency set is recorded by `package-lock.json`; verify each package's license from its published metadata before redistribution. Several direct dependencies have no imports in the current source tree. They are retained because the workspace also contains host-template metadata and environment examples, and their removal could affect that setup.

## 3. Project license

There is no root `LICENSE` file and `package.json` does not declare a project license. This repository therefore does not state a project-wide reuse or redistribution grant. The owner should choose and approve a license before publishing it for reuse. Dependency licenses do not substitute for a project license.
