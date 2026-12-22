# DevTrack V2: adaptive demonstration guide

**For:** anyone running the V2 adaptive prototype, including the project owner and Anna
**Requires:** Node 22.18+ or 24, run from the repository root. No installation, build step or network is needed, and nothing is saved to disk.

All commands work in PowerShell and in Git Bash.

## Demonstration checklist (about 10 minutes)

Run from the repository root in PowerShell. Each step was run on 2026-12-19 with the results shown.

1. `git branch --show-current` shows `v2/development`.
2. **Scripted session:** `node src/v2/cli/demoSession.ts`. The first line is the DEVELOPMENT DEMONSTRATION banner; 50 questions, each labelled `[DRAFT - not reviewed by experts]`; the report lists Backend, Frontend and Full Stack Engineer as leading, with the note that they use the same answers.
3. Point out in the transcript: the stage headers (1–5), a question with "n. Not tried yet", the report's "What this work involves" and "How it differs" lines, and "Shares evidence with".
4. **Contrast:** `node src/v2/cli/demoSession.ts frontend-not-backend` gives Frontend Engineer only; `node src/v2/cli/demoSession.ts all-skip` gives "not enough answers to say" for every career.
5. **Interactive session:** `node src/v2/cli/adaptive.ts --dev-demo --seed demo-1`. First line: `Mode: DEVELOPMENT DEMONSTRATION ...`. Answer a few questions, type `?` to show "why this question", then `q` and `y` to show the honest early-stop report.
6. **Student release gate:** `node src/v2/cli/adaptive.ts`. First line: `Mode: STUDENT RELEASE (policy student-r21 ...)`. After Enter it says no questions are available, because none is expert-reviewed. That is the gate working.
7. **Bank coverage:** `node src/v2/cli/masterBank.ts` (320 slots; 220 authored; 186 slotted; 0 expert-reviewed; 134 missing).
8. Say out loud the points in section 5.

## 0. Two modes: student release and development demonstration

The adaptive terminal has two modes. Both use the same engine, scoring and report code; only the release policy differs.

| Mode | How to start it | Policy | Questions used |
|---|---|---|---|
| **Student release** (default) | `node src/v2/cli/adaptive.ts` (or add `--student-policy`) | `student-r21`, requires `expert_reviewed` | Only questions reviewed by experts. **Today none qualify**, so the session shows a message and an "insufficient evidence" report. This is expected |
| **Development demonstration** | `node src/v2/cli/adaptive.ts --dev-demo` | `dev-draft` | Draft questions, each labelled `[DRAFT - not reviewed by experts]` |

- The first line printed always names the mode and policy, for example `Mode: DEVELOPMENT DEMONSTRATION (policy dev-draft; ...). Not for use with real students.`
- In development mode the opening screen and the report both carry a DEVELOPMENT DEMONSTRATION banner, and the report states how many of the questions shown were drafts.
- `--dev-demo` and `--student-policy` cannot be combined. Any other spelling (for example `--dev` or `--dev-demo=1`) is rejected and does not change the mode.
- The engine refuses to start with a policy that would admit draft questions under the student policy name, or under any name that does not start with `dev-`. The tests in `tests/v2/adaptive/releaseGate.test.ts` check this.

## 1. Take the assessment yourself (development demonstration)

```
node src/v2/cli/adaptive.ts --dev-demo --seed demo-1
```

- Press Enter to begin, then answer each question by typing a number and pressing Enter.

  | Key | Meaning |
  |---|---|
  | `1`–`5` | Your answer |
  | `n` | Not tried yet (interest questions only) |
  | `s` | Skip |
  | `?` | Why was I asked this? |
  | `q` | Stop and see a report based on the answers so far |

- You will see at most 50 questions in 5 stages, then your report.
- `--seed demo-1` makes the session repeatable: the same answers always give the same questions. Without `--seed`, a random seed is used and printed at the start.

Options:

| Option | Effect |
|---|---|
| `--trace` | The report ends with the reason each question was asked |
| `--config B` | Uses Configuration B (15/14/7/7/7). **Not approved** (decision #1); the default is Configuration A (10 × 5) |
| `--offer-finish-after 5` | Offers to finish after 5 skips or "not tried yet" in a row (decision #22 threshold is open, so this is off by default) |
| `--dev-demo` | Development demonstration: draft questions allowed and labelled `[DRAFT]`. Without it the CLI runs in student release mode (section 0) |
| `--student-policy` | States student release mode explicitly (this is already the default). Cannot be combined with `--dev-demo` |

## 2. Watch a complete synthetic session (repeatable)

```
node src/v2/cli/demoSession.ts
```

- This always runs in development demonstration mode (policy `dev-draft`); the transcript opens with the DEVELOPMENT DEMONSTRATION banner and labels every question `[DRAFT]`.
- This runs the real terminal journey, with a synthetic student typing the answers. Each typed key is shown after the `>` prompt, so the transcript shows every question, every answer and the final report.
- Default: profile `likes-full-stack`, seed `demo-1`. Result: 50 questions, ending with a report that lists Backend, Frontend and Full Stack Engineer as leading directions.

Other examples:

```
node src/v2/cli/demoSession.ts --list                       (all synthetic profiles)
node src/v2/cli/demoSession.ts frontend-not-backend         (Frontend leads; Full Stack "less reflected")
node src/v2/cli/demoSession.ts all-skip                     (every career "not enough answers to say")
node src/v2/cli/demoSession.ts stops-after-12               (early stop, honest partial report)
node src/v2/cli/demoSession.ts random-noisy --seed demo-2 --trace
```

To save a transcript:

```
node src/v2/cli/demoSession.ts > demo-transcript.txt
```

Delete the file afterwards if it should not stay in the repository folder.

## 3. What to look for in the report

1. **Summary:** leading directions (stronger or promising), alternative directions, worth exploring, less reflected, and "not enough answers to say". Careers are listed alphabetically within each group, not ranked.
2. **One entry per career, grouped by band:**
   - the core-area evidence with answer counts;
   - related areas;
   - work-style and thinking notes (marked "a note only");
   - which careers share the same evidence;
   - whether the result depends on one answer;
   - missing evidence;
   - "What this work involves" and "How it differs" (provisional definitions from `content/careerGuide.ts`);
   - an exploration suggestion and a "Try this" step.
   - When careers that use the same answers lead together (for example Frontend, Backend and Full Stack), the summary says the current version cannot separate them.
3. **All 15 interest areas,** with status, counts, "based on one answer" and mixed-answer flags.
4. **Thinking and work style,** learning willingness and experience, each labelled as not used for career results.
5. **Areas worth exploring next:** areas not tried yet, single low or middle answers, and mixed answers.
6. **Limitations:** a fixed paragraph, plus a provisional-prototype notice and a development-policy banner.

## 4. Other commands

| Command | What it shows |
|---|---|
| `node src/v2/cli/masterBank.ts` | 320-slot master-bank coverage: authored, valid, reviewed and pilot-tested counts, and gaps per slot type and target |
| `node src/v2/cli/simulate.ts` | All synthetic profiles plus a 100-seed invariant sweep (Configuration A) |
| `node src/v2/cli/simulate.ts --config B --seeds 500` | The same for Configuration B with 500 seeds |
| `npm.cmd test` | Full automated test suite (use `npm test` outside Windows PowerShell) |
| `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json` | Typecheck (the same check as `npm.cmd run typecheck`) |
| `node src/v2/cli/main.ts --dev-demo` | The earlier fixed-form V2 terminal (draft questions only; refuses to start without `--dev-demo`) |

## 4a. See every calculation (development only)

- `node src/v2/cli/adaptive.ts --dev-demo --seed demo-1 --explain` runs your session, then prints the full technical explanation: stage-by-stage selection, answer-to-evidence mapping, domain counts, career rule steps, grouping and limitations.
- `node src/v2/cli/explainScenarios.ts` summarises the 10 synthetic scenarios. Add a scenario id (for example `frontend`, `all-low`, `many-skips`) for its full calculations.
- See `docs/v2/V2_TECHNICAL_DEMONSTRATION.md` and `docs/v2/V2_ALGORITHM_IMPLEMENTATION_GUIDE.md`.
- There are three presentation modes: student questions, student report and developer explanation. `V2_TECHNICAL_DEMONSTRATION.md` describes what each shows and hides, and has a 20-minute walkthrough for Anna. `V2_OUTPUT_AUDIT.md` lists the audit findings.

## 5. Things a demonstration should say out loud

- The questions are **draft sample content**, not reviewed by experts or tested with students.
- The demonstration uses the **development policy** (`dev-draft`, started with `--dev-demo`), because no question has passed expert review. Every question it shows is labelled `[DRAFT]`. It must not be used with real students.
- The default command runs **student release mode**, which today presents no questions. That is the release gate working, not a fault.
- The result rules are **R2.1 proposals** waiting for owner approval (decision #25 and others).
- The synthetic sessions show that the software follows its rules. They are **not evidence** that the results are accurate for real students.
