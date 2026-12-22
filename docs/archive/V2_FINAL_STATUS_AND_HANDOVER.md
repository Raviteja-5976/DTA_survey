# DevTrack V2: final status and handover

**Date:** 2026-12-19. **Branch:** `v2/development`. **HEAD:** `b87669a` (unchanged; nothing from this sprint is committed).

**Audience:** Anna (product owner), the next developer, and the experts who will review the content.

> **Update 2026-12-20.** Newer work supersedes parts of this document. See `docs/v2/V2_REMAINING_WORK_COMPLETION_REPORT.md`. Since this was written:
> - review integrity and release hardening were added (`docs/v2/V2_REVIEW_INTEGRITY.md` §8);
> - a provisional response-quality check was added (`docs/v2/V2_RESPONSE_QUALITY.md`);
> - pilot and validation frameworks were added (drafts; no data).
>
> Current test count: **1,253 passed in 40 files**. The question bank is unchanged: 220 questions, 186 placed, 0 reviewed.


**Status in one sentence:** V2 is a working, tested, **provisional technical demonstration**. It has not been expert-reviewed, piloted with students or psychometrically validated, and its question bank is incomplete. It must not be used with real students.

---

## 1. What the assessment does

V2 is a short adaptive questionnaire for students exploring technology careers. It asks at most 50 questions in 5 stages and reports:
- which of **16 technology careers** the student's *interest* answers point towards, using qualitative bands (for example "early signs", "stronger signs", "not enough information"), never numeric scores;
- descriptive notes on thinking and work style;
- learning and experience information, shown for context only.

It says when the evidence is thin, when answers are uniform ("no clear preference") and when careers share evidence. It never treats a skipped or "not tried yet" answer as negative.

It is **not** a measure of ability, aptitude or suitability, and it makes no prediction.

## 2. Architecture

| Layer | Location | Role |
|---|---|---|
| Item contract and validator | `src/v2/contract/` | Closed schema for question records; rejects unknown fields |
| Question bank | `src/v2/content/` | 220 authored questions, all DRAFT |
| Adaptive engine | `src/v2/adaptive/` | `items.ts` (lifecycle mapping), `policy.ts` (stage configurations and release policies), `engine.ts` (selection), `scoring.ts` (D1/D6/D5/D4 rules), `profiles.ts` (16 careers), `report.ts`, `explain.ts`, `simulation.ts`, `masterBank.ts` (320-slot plan) |
| Terminal front ends | `src/v2/cli/` | Adaptive runner, demos, scenarios, audits |
| Analysis tools (this sprint) | `src/v2/analysis/` | Quality audit, review-sheet generator, design comparison. Read-only; they change no rule |
| Older fixed-form path | `src/v2/calculation/`, `matching/`, `cli/main.ts` | Pre-adaptive prototype with experimental numbers. Gated behind `--dev-demo` |
| V1 | everything outside `src/v2`, `tests/v2`, `docs/V2_*` | Unchanged byte for byte |

The engine is pure and deterministic: `replaySession` rebuilds any session from its answer log, policy, bank hash and seed. No personal data is stored.

## 3. How adaptive selection works

1. **Stage 1 (foundation).** Screening questions across the 15 interest areas. Under configuration A (the default: 10 + 10 + 10 + 10 + 10) some areas are deferred to stage 2 by rotation. Under configuration B (15 + 14 + 7 + 7 + 7) every area is screened in stage 1.
2. **Stages 2–3.** More questions in the areas with the strongest signals, plus thinking and work-style questions.
3. **Re-check.** An area with a single low answer gets one more question (`lowSingleAnswerRecheck`, on by default), so one answer cannot rule an area out.
4. **Stages 4–5.** Areas that remain close and the report-only block (2 learning questions and 1 experience question).
5. The student may stop early. The report then says how much was answered.

Similar questions are kept apart by 24 proposed similarity clusters, which are unreviewed. Seeds make every session reproducible. `--explain` prints the reason for each choice.

**Status:** the stage sizes, the deferral rule and the re-check are **provisional**. Decisions #1, #23 and D-12 are open. `docs/v2/V2_ADAPTIVE_DESIGN_COMPARISON.md` gives synthetic evidence for them.

## 4. How answers become career results

- Each interest answer updates its area's count of supportive, neutral and unsupportive answers (**D1**, a provisional rule).
- A career's band comes from its **core areas**, using the least supportive core. "Stronger signs" needs at least two supportive answers in every core area (**D6**, provisional).
- A result based on a single answer is labelled as sensitive (**D5**). Report flags cover uniform answers, thin evidence and shared evidence (**D4**).
- Full Stack is conjunctive: it needs both ui_frontend and server_apis.
- The contrast pairs (P1–P7, plus P8 Product against 13 careers) are named in the report. No contrastive question exists yet.

There are no numeric career scores in the adaptive path, and no thresholds come from data. Every rule is provisional and awaits Anna's decisions (#25, #4, #6, #7, #8, #24).

## 5. How the channels are kept separate

| Channel | Affects career bands? | Shown as |
|---|---|---|
| Interest (15 areas) | **Yes**, and it is the only channel that does | Career bands |
| Thinking | No | Descriptive notes |
| Work style | No | Descriptive notes |
| Learning | No | Information only |
| Experience | No | Information only |

Tests enforce this: changing a thinking, work-style, learning or experience answer never changes a career band.

## 6. What is in the question bank

| Measure | Count |
|---|---|
| Authored | 220 |
| Valid under the validator | 220 |
| Placed in one of the 320 planned slots | 186 |
| Not placed (34: mostly comparison, scenario and "pick" items) | 34 |
| Missing slots | **134** (157 if every pool must use distinct similarity groups) |
| Contrastive comparison questions written (planned 16) | 0 |
| Expert-reviewed | **0** |
| Pilot-tested | **0** |
| DRAFT proposals in `V2_QUESTION_BANK_COMPLETION_PLAN.md` (not in the bank, not counted) | 117 |

The quality audit (`docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`) classifies the 220:
- 90 usable as they are, pending expert review;
- 81 to revise (13 with a defect, 68 with a concern only);
- 29 needing an expert's judgement;
- 34 to relocate;
- 23 redundant.

**No question was rewritten or deleted.**

## 7. What is incomplete

- 134 missing slots, including all 16 contrastive items. The two Product (P8) items are blocked on a decision.
- 81 questions need revision. Similarity groups are unreviewed.
- Question records lack a rationale, career relevance, scale ID, semantic version and lifecycle history. The schema extension is a proposal only (`V2_QUESTION_RECORD_SCHEMA_PROPOSAL.md`).
- No path exists to the `expert_reviewed` status, so student mode correctly shows **0 questions**.
- ~~A `reviewed` status is accepted without any review records.~~ **Fixed 2026-12-20:** see `docs/v2/V2_REVIEW_INTEGRITY.md`. Student release now also needs verifiable expert-review evidence under an approved rule. The rule, the reviewer registry and the RD-6 status mapping are still BLOCKED on Anna.
- There is no response-quality check: random answering is not detected.
- A session where everything is skipped still runs to 50 questions (#22).
- The older fixed-form path still contains experimental 0–100 numbers (RD-1, RD-2).

## 8. Owner decisions still required (Anna)

Every decision below is **open**. None was decided or implemented during this sprint.

| Priority | Decision |
|---|---|
| 1 | **#25** evidence aggregation and band rules, with #4, #7, #8 and #24 |
| 2 | **#6** how thinking and work style are reported (RD-3) |
| 3 | **#2 / #14** the bank allocation and the release status required for students (RD-6) |
| 4 | **#10 / RD-5** career definitions; **#11 / #16 / RD-9** Full Stack and contrast items; the P8 Product format |
| 5 | **#1 / #23** stage configuration A or B; **D-12** the re-check; **#20 / #22** early stopping and all-skip behaviour |
| 6 | **#5 / RD-1 / RD-3** the future of the older fixed-form path |
| Also | #3 scenario framing; #13 experience checklist; RD-7 "not tried yet"; RD-11 relocation; RD-12 / RD-13 versioning and relevance fields; RD-10 the source blueprint |

## 9. Expert review needed

**BLOCKED — HUMAN INPUT REQUIRED.** The materials are ready; no reviewer has been engaged.
- Process: `docs/v2/V2_EXPERT_REVIEW_GUIDE.md` and `docs/v2/V2_EXPERT_REVIEW_WORKFLOW.md`. The agreement rule between reviewers is not yet set.
- Sheets:
  - `V2_EXPERT_QUESTION_REVIEW_SHEET.md` (220 rows; CSV via `reviewSheets.ts questions --csv`);
  - `V2_CAREER_PROFILE_REVIEW_SHEET.md` (16 profiles and the contrast pairs);
  - `V2_PSYCHOMETRIC_REVIEW_SHEET.md`.
- Priorities: P1 13 items, P2 29, P3 56, P4 32, P5 90.
- Reviewers needed: a subject practitioner for each career family, a reviewer for language and fairness, and a psychometrician.

Every decision column is blank. **No approval has been recorded or implied.**

## 10. Pilot and psychometric validation needed

**BLOCKED — HUMAN INPUT REQUIRED.** No student has taken V2, and no data exists. The following are needed before any claim about validity:
1. Cognitive interviews with students on the wording (Willis 2005; register S24).
2. An approved pilot protocol with ethics and consent, plus anonymous response export (T12).
3. A pre-registered analysis: reliability, structural evidence, convergent and discriminant evidence, and DIF.
4. A psychometrician's sign-off.

`docs/v2/V2_EVIDENCE_AND_RESEARCH_REGISTER.md` lists which design choices have published support, which are assumptions, and which claims must never be made.

## 11. How to run every demo

Run from the repository root (Node 24).

| Purpose | Command |
|---|---|
| Student release mode (shows 0 questions today; this is correct) | `node src/v2/cli/adaptive.ts` |
| Interactive adaptive demo | `node src/v2/cli/adaptive.ts --dev-demo --seed demo-1` |
| …with an explanation of each choice | `… --dev-demo --explain --seed demo-1` |
| …with configuration B, a trace, or a finish offer | `--config B`, `--trace`, `--offer-finish-after 20` |
| Scripted demo with a synthetic respondent | `node src/v2/cli/demoSession.ts --list`, then `node src/v2/cli/demoSession.ts likes-ui_frontend --seed demo-1` |
| 10 synthetic explained scenarios | `node src/v2/cli/explainScenarios.ts --list`, then `--all` or a scenario name (for example `frontend`) |
| Older fixed-form path (experimental) | `node src/v2/cli/main.ts --dev-demo [short\|full\|extended]` |

`--explain` without `--dev-demo` is refused (exit 2). `main.ts` without `--dev-demo` exits with code 3.

## 12. How to run every test and audit

| Check | Command | Result (tests rerun 2026-12-20) |
|---|---|---|
| Unit and integration tests | `npm.cmd test` | 40 files, **1,253 passed**, 0 failed (2026-12-20). On 2026-12-19: 34 files, 1,099 |
| Typecheck | `npx.cmd tsc --noEmit` | Clean |
| Lint | `npm.cmd run lint` | Clean |
| Build | `npx.cmd vite build --outDir <scratch folder>` | Built |
| Master bank / slot coverage | `node src/v2/cli/masterBank.ts` | 186 placed, 34 unplaced, 134 missing |
| Coverage | `node src/v2/cli/coverage.ts` | Runs |
| Quality audit | `node src/v2/cli/questionQualityAudit.ts [--json]` | 220 inspected, 0 audit gaps |
| Simulation | `node src/v2/cli/simulate.ts [--config B] [--seeds N]` | Runs |
| Design comparison | `node src/v2/cli/designComparison.ts --runs 40` | 3,800 synthetic sessions in about 16 s; deterministic |
| Review sheets | `node src/v2/cli/reviewSheets.ts questions [--csv]` and `… profiles` | Regenerates the sheets |

## 13. Known limitations

- **No validity evidence of any kind.** Results are prototypes and must not guide a real student's choices.
- All 220 questions are DRAFT. The bank covers 186 of the 320 planned slots.
- Every scoring and adaptive rule is provisional and unapproved.
- Synthetic respondents are built on the engine's own assumptions. They show how the design behaves, not how students behave.
- Random or careless answering: since 2026-12-20, a provisional response-quality check marks such results tentative or suggests no direction (`docs/v2/V2_RESPONSE_QUALITY.md`). Its thresholds are not validated (RQ-1).
- English only, and the reading level has not been checked by an expert. There is no fairness or DIF evidence.
- The older fixed-form path still has experimental numbers behind `--dev-demo`.

## 14. Exact next steps towards readiness

1. **Anna:** review this handover and the roadmap. Record the priority-1 to priority-3 decisions (section 8), using the design comparison for #1, #23, D-12 and #22.
2. **Anna:** engage the reviewers (section 9) and start them on the P1 and P2 items and the 16 career profiles.
3. **Developer, after those decisions:** T5 contract migration and T6 metadata back-fill, as set out in the schema proposal; T1 decision-record template.
4. **Writers and experts:** finish the 117 DRAFT proposals and the 17 reserve slots, review them, and only then add them to the bank.
5. **Cognitive interviews, then the pilot** under an approved protocol (T12).
6. **Psychometrician:** analysis and sign-off. **Anna:** the release decision against the roadmap's section 8 criteria.

Nothing in steps 2–6 can be done by a developer alone.
