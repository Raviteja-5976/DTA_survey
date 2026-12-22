# DevTrack V2 — Implementation Status

> **Historical record (note added 2026-12-20).** The counts and status here describe the project when this document was written. For the current state, see `docs/v2/V2_REMAINING_WORK_COMPLETION_REPORT.md`: 1,253 tests in 40 files; review-integrity hardening; response-quality check; the bank unchanged at 220 questions and 186 placed. "Complete" in this document means engineering for that session only. It never meant reviewed, piloted or validated.


| Field | Value |
|---|---|
| Date | 2026-12-19 (previous update 2026-12-18) |
| Branch / HEAD | `v2/development` / `11c5030`. All V2 files are untracked; nothing has been staged or committed |
| Overall | Engineering prototype, complete from content to terminal report, with an opt-in experimental calculation mode. **Not psychometrically validated.** All content is provisional sample content |

> **Read this first.**
> - The questions, the career mapping, the calculation rules and the report wording are provisional. They have not been reviewed by experts or tested with students.
> - The default report describes answers without numbers.
> - The opt-in experimental mode (`--experimental-scores`) adds 0 to 100 summaries of the answers with every formula shown. They are not chances of success, percentages of suitability or measures of ability.
> - Before any real student uses either mode, see research doc §19, §20.3, §20.4 and §20.5, and `docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md` §11.

## 1. Pipeline

```
careerConfig.ts ──► Task 1 validateV2Config
sampleQuestionBank.ts (+ bankExpansion.ts) ──► Task 2 validateQuestionBank ──► analysis/bankCoverage.ts (coverage report)
sampleForms.ts (short 34 / full 72 / extended 86) ──► Task 5A createAssessmentForm / verifyAssessmentForm
        │
        ▼
Task 5B  session/administration.ts       loadAdministration → startSession → recordResponse / skipQuestion
                                          → completeSession | abandonSession   (Task 4 validates every response)
        │
        ▼
Task 6   evidence/evidenceProfile.ts      buildEvidenceProfile   (ratings only → career-fit evidence;
                                          learning and experience kept separately)
        │
        ├──► Task 7  matching/careerExploration.ts  exploreCareers          (16 careers, categories, config order)
        └──► NEW     calculation/careerCalculations.ts calculateCareerResults (opt-in; 0-100, exact ties)
        │
        ▼
Task 8   reporting/report.ts               buildAssessmentReport  (descriptive, or experimental_calculation
                                                                     when calculations are passed)
         reporting/renderText.ts           renderReportText       (fixed-width text)
        │
        ▼
Terminal cli/terminalRunner.ts             one question at a time, scripted-IO testable
         cli/main.ts                       readline entry point (--experimental-scores)
         cli/coverage.ts                   prints the bank coverage report
```

Each stage reads only the validated, frozen output of the stage before it.

**Rules versions:**
- `v2-evidence-rules-provisional-0.1`
- `v2-exploration-rules-provisional-0.1`
- `v2-calculation-experimental-0.1`
- `v2-report-provisional-0.2`
- `v2-bank-analysis-0.1`

The report refuses an exploration or calculation built from a different session, evidence-rules version or configuration.

## 2. Status by task

| Task | Scope | Status | Code | Tests |
|---|---|---|---|---|
| 1 | Config contract and validator | Done (earlier) | `contract/types.ts`, `config/validator.ts` | existing |
| 2 | Question bank contract and validator | Done (earlier) | `contract/questionTypes.ts`, `config/questionBankValidator.ts` | existing |
| 3A/3B | Blueprint and research framework | Done (earlier); dated notes added | `docs/` | — |
| 4 | Response contract and validator | Done (earlier) | `contract/responseTypes.ts`, `config/responseValidator.ts` | existing |
| 5A | Fixed-form contract and validator | Done (earlier) | `contract/formTypes.ts`, `config/formValidator.ts` | existing |
| Content | Provisional configuration, 220-question sample bank, three forms, career guide | Done (provisional; needs human review) | `content/*.ts` | `questionBank.test.ts` (24) and all below |
| Bank analysis | Coverage, mapping gaps, pair distinctions, duplicates, wording flags | Done (screening aid) | `analysis/bankCoverage.ts`, `cli/coverage.ts` | `questionBank.test.ts` |
| 5B | Administration and in-memory sessions | Done | `contract/sessionTypes.ts`, `session/administration.ts`, `session/multiSelect.ts` | `administration.test.ts` (34) |
| 6 | Evidence processing | Done | `contract/evidenceTypes.ts`, `evidence/evidenceProfile.ts` | `evidenceProfile.test.ts` (16) |
| 7 | Career exploration, related groups, pairs | Done | `contract/explorationTypes.ts`, `matching/careerExploration.ts` | `careerExploration.test.ts` (19) |
| Calculations | Experimental 0–100 area and career calculations, ordering, ties, placement | Done (experimental, opt-in) | `contract/calculationTypes.ts`, `calculation/careerCalculations.ts` | `calculations.test.ts` (44) |
| 8 | Report model and text rendering (rules 0.2: all 15 areas and 16 directions; experimental mode) | Done | `contract/reportTypes.ts`, `reporting/report.ts`, `reporting/renderText.ts` | `report.test.ts` (19), `experimentalReport.test.ts` (16) |
| Terminal | Student journey in the terminal; three forms; experimental flag | Done | `cli/terminalRunner.ts`, `cli/main.ts` | `terminalRunner.test.ts` (24) |
| Integration | End-to-end rules, all three forms with calculations | Done | — | `integration.test.ts` (12) |
| Storage | Session files, resume from disk, raw export | **Not started** (research doc §20.2 modules 5–6; privacy decisions in §20.3 first) | — | — |
| Selection | Adaptive selection, uncertainty estimates | **Not started, intentionally** | — | — |

## 3. Rules enforced in code

- **Ratings only (U-07).** Only `rating` answers on the domain, construct and facet channels become career-fit evidence or enter a calculation. Scenario, single-select and multi-select answers are descriptive. Experience never counts as interest. Learning answers never count as construct coverage. Tests confirm the calculations are identical when these answers change.
- **Learning willingness** is shown in its own section and is never read by career exploration or the calculations.
- **Experience** is descriptive. `not_tried_yet` is shown as normal and is never counted against the student.
- **Missing is not zero.**
  - Each target is `answered`, `skipped`, `not_answered` or `not_measured`.
  - In calculations, skipped and unanswered statements are left out of every mean. An area or direction without answers has no result, never 0.
  - Sessions are `completed` or `abandoned`; an abandoned session keeps only what was given.
- **Default mode: no numbers beyond counts.** Careers are listed in configuration order, never best first.
- **Experimental mode (opt-in):**
  - every value is shown with its formula and coverage;
  - main interest is the lowest of a direction's main areas;
  - other components are equal-weight means, and tiers never become weights;
  - ordering is by main interest only, with exact ties;
  - "leading" means strictly above 50, and if none is, none is called leading;
  - no "%" anywhere.
  - Details: `docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md`.
- **Related careers.** Groups and pairs are "explored together" unless every distinguishing answer points the same way.
- **"None of these" (U-11).** Task 4 rejects mixed answers; the terminal applies clearing rules 2 and 3.
- **Privacy.** Only a random session ID (V1 `createSessionId()`, imported, not modified). No names, contacts, marks, CGPA, qualifications, demographics or location. Nothing is written to disk.

**Rule lists:**
- the categorical rules ER-1 to ER-6: research doc §20.4;
- the experimental calculation rules: research doc §20.5;
- the open decisions CD-1 to CD-8: `docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md` §11.

Each needs psychometrician review.

## 4. How to run

```
node src/v2/cli/main.ts                              # short sample form, 34 questions
node src/v2/cli/main.ts full                         # full sample form, 72 questions
node src/v2/cli/main.ts extended                     # extended sample form, 86 questions
node src/v2/cli/main.ts --no-skip                    # skipping disabled
node src/v2/cli/main.ts full --experimental-scores   # adds the experimental calculations to the report
node src/v2/cli/coverage.ts                          # bank and form coverage report
```

Node 24 runs the TypeScript directly (built-in type stripping). No npm script was added because that would change `package.json`.

**Keys:**
- a number answers;
- Enter keeps an earlier answer;
- `s` skips;
- `b` goes back;
- `q` stops (asks to confirm);
- multi-select questions: type numbers to select or unselect, and `d` when done.

## 5. Verification

**2026-12-19 (final career intelligence engine mission):**

| Command | Result |
|---|---|
| `npm.cmd test` | exit 0; 21 test files, **924 passed** (873 V2 in 16 files, 51 V1 in 5 files). End of the previous session: 18 files, 830 passed |
| `npm.cmd run lint` | exit 0 (`tsc --noEmit`) |
| `npm.cmd run typecheck` | exit 0 (`tsc --noEmit`) |
| `npm.cmd run build` | exit 0 (Vite build of the V1 app into the git-ignored `dist/`) |

Other checks:
- **Mutations.** Ten deliberate mutations were each caught by the new tests and then reverted byte for byte:
  1. Full Stack mean instead of lowest;
  2. low pole not turned around;
  3. 50 counted as leading;
  4. skip counted as 0;
  5. ties split;
  6. the experimental report keeping the no-scores line;
  7. negated statements not flagged;
  8. a one-pole facet not reported;
  9. the terminal ignoring the flag;
  10. learning feeding a calculation.
- **Terminal runs.** The short, full and extended forms were each run end to end from piped input, with and without `--experimental-scores`; all exited 0 and printed the report. An unknown argument exits 2 with the usage line.
- **Tracked files.** All 66 tracked files have the same SHA-256 hashes as before the work, and refs are unchanged.

**2026-12-18:**
- 18 test files, 830 passed (baseline 12 files, 716).
- lint, typecheck and build exited 0.
- Two mutations were caught and reverted.

## 6. Known limitations

- All content is provisional and unreviewed: career mapping, sample questions, calculation rules, report wording, comparison groups.
- The short form asks each area with a single statement, so values can only be 0, 25, 50, 75 or 100 and ties are common. The report says so.
- Frontend and Mobile share main thinking and work profiles in the provisional mapping. With equal interest, only their related thinking preferences (creative and logical vs creative and curiosity) separate them.
- Experimental values that differ slightly can display the same at one decimal. Ties and "(equal)" are decided on exact values.
- The descriptive category and the experimental placement can label the same direction differently. For example, answers 5 and 2 give "mixed signals" and 62.5.
- Piped input is not echoed, so a piped run's transcript shows prompts followed directly by the next output. Typed input is unaffected.
- Whether a pilot may show the report, and especially any numbers, is an open decision (research doc §20.4, §20.5; CD-1).
