# DevTrack V2: algorithm implementation guide

**For:** Anna and technical reviewers of the V2 adaptive engine
**Date:** 2026-12-19
**Branch:** `v2/development` (all V2 work untracked; nothing committed)
**Status:** working software implementing **provisional** R2.1 rules. The rules are proposals (decision #25 PROPOSED), all questions are DRAFT, and nothing here is validated or predicts career success.

Every worked example below was copied from a deterministic run: `node src/v2/cli/explainScenarios.ts <scenario>` with seed `demo-1`. Re-running the command reproduces the same numbers.

> **The engine computes no scores.** There are no averages, weights, percentages or thresholds on a numeric scale. Answers are sorted into classes, classes are **counted**, counts are turned into a **status** by an ordered rule, and statuses are turned into a career **band** by another ordered rule. "Calculation" in this guide means those counts and rule steps.

---

## 1. System architecture

| Layer | File | Responsibility |
|---|---|---|
| Content | `src/v2/content/sampleQuestionBank.ts`, `careerConfig.ts`, `careerGuide.ts` | 220 DRAFT questions; 15 domains, 8 constructs, 6 facets, 16 careers; career definitions |
| Validation | `src/v2/config/questionBankValidator.ts`, `validator.ts` | Structural checks; `buildItemModel` refuses an invalid bank |
| Item model | `src/v2/adaptive/items.ts` | Each question becomes an item: kind, channel, target, keying, similarity group, stages, review status |
| Policy | `src/v2/adaptive/policy.ts` | Stage sizes, caps, release threshold, student vs development policy, tie hash |
| Career profiles | `src/v2/adaptive/profiles.ts` | Core and supporting domains per career, from `careerConfig.ts`; contrast pairs |
| Scoring rules | `src/v2/adaptive/scoring.ts` | D1 status rule, D6 band rule, D5 sensitivity, D4 flags |
| Engine | `src/v2/adaptive/engine.ts` | Five-stage selector; replay; selection diagnostics |
| Report | `src/v2/adaptive/report.ts` | Student-facing report |
| Explanation | `src/v2/adaptive/explain.ts` | Technical explanation (development only) |
| Terminal | `src/v2/cli/adaptive.ts`, `adaptiveRunner.ts`, `demoSession.ts`, `explainScenarios.ts` | Interactive session, scripted demo, scenarios |

## 2. Data flow

```
answer typed ──► responseProblem() validation ──► apply(): class H/M/L, or S/U ──► per-target counts
     ▲                                                                                 │
     │                                                                                 ▼
selectNext(): needs from counts ◄──────────────────────────────── targetStatus() (D1) per target
     │                                                                                 │
     ▼                                                                                 ▼
next question (or stage ends)                          careerBand() (D6) from CORE-domain statuses only
                                                                                       │
                                                                                       ▼
                                                     buildAdaptiveReport() ──► renderAdaptiveReport()
```

**Replay.** The engine stores only the ordered list of responses. `replaySession(engine, log)` (`engine.ts:706`) re-runs the whole session from the log for every step. The next question is therefore a pure function of (bank, policy, seed, responses).

**Explanation.** `explainSession(engine, log)` (`engine.ts:715`) runs the same replay with a diagnostic recorder switched on. Tests check that it produces exactly the same questions, counts and events as `replaySession` (`tests/v2/adaptive/explain.test.ts`).

## 3. Question bank and how questions become items

`buildItemModel` (`items.ts`) converts each bank question into an item:

| Field | Meaning |
|---|---|
| kind | `rating` (5-point scale) or `experience` (single choice) |
| channel | `domain` (career evidence), `construct` (thinking, descriptive), `facet` (work style, descriptive), `learning` (information only), `experience` (information only) |
| target | the one domain, construct or facet the item measures |
| keyedHigh | `true` when agreeing points to the target's high pole |
| similarityGroup | items in one group are never both asked in a session |
| stages | stages the item may be asked in (all five by default) |
| lifecycle / bankLifecycle | review status; only the bank status counts as a real review |

Bank status today: 220 authored, 220 structurally valid, 186 matched to an R2.1 slot, 34 unplaced, 0 complete R2.1 records, **0 expert-reviewed**, 134 of 320 slots missing (157 if separate similarity groups are mandatory). Comparison scenario questions: 0 of 16.

## 4. Answer → evidence (response class)

**Formula** (`scoring.ts:55`, `responseClass`):

```
keyed = category                      if the item is keyed to the high pole
keyed = (points + 1) - category       otherwise
5-point scale: keyed 4-5 → H (high),  keyed 3 → M (middle),  keyed 1-2 → L (low)
skipped → S (+1);  not tried yet → U (+1)     (never a number)
```

**In plain English:** a rating becomes high, middle or low after the scale is turned the right way round. Skips and "not tried yet" are counted separately and never become a rating.

Only `domain` answers reach career bands. Construct and facet answers are counted the same way but are used only for descriptive notes. Learning and experience answers are stored as information only (`engine.ts:326`, `apply`).

**Worked example** (scenario `many-not-tried`, rows from section 5 of the explanation):

```
39 | 4 | wrk_problem_shape_low_2 | rating/facet | problem_shape | low | 5 "Very much like me" | L | descriptive note (work-style facet)
45 | 5 | wrk_work_rhythm_low     | rating/facet | work_rhythm   | low | 4 "Quite like me"     | L | descriptive note (work-style facet)
```

Each item is keyed to the low pole, so keyed = 6 − 5 = 1 and 6 − 4 = 2, which gives L in both cases.

## 5. Evidence aggregation: the D1 status rule

**Formula** (`scoring.ts:38`, `targetStatus`), applied to the counts H, M, L, S, U of one target:

```
n = H + M + L
if n = 0:  U ≥ 1 → unfamiliar;  else S ≥ 1 → skipped;  else exhausted → unavailable;  else → none
else if H ≥ 1 and L ≥ 1 → mixed
else if H > M → high            else if L > M → low
else if H ≥ 1 and H = M → leaning_high
else if L ≥ 1 and L = M → leaning_low
else → middle
```

**In plain English:** the most common class wins. High and low answers together are "mixed", whatever else was answered. A tie with the middle class only *leans*. No answers means the evidence is **missing** (none, skipped, unfamiliar or unavailable). Missing evidence is never zero and never low.

**Worked examples:**

| Scenario | Target | Counts | Step that fired | Status |
|---|---|---|---|---|
| frontend | ui_frontend | H=2 M=0 L=0 S=0 U=0 | H = 2 > M = 0 | high |
| frontend | data_pipelines | H=0 M=0 L=1 S=0 U=0 | L = 1 > M = 0 | low (single answer) |
| many-not-tried | visual_interaction_design | H=1 M=0 L=1 S=0 U=1 | H = 1 ≥ 1 and L = 1 ≥ 1 | mixed |
| many-not-tried | ai_applications | H=0 M=0 L=0 S=0 U=1 | n = 0 and U = 1 ≥ 1 | unfamiliar (missing, not negative) |
| early-stop | ui_frontend | all 0 (never asked) | n = 0, nothing asked | none |

**Coverage** is reported as: missing (n = 0), single answer (n = 1) or multiple answers (n ≥ 2).

## 6. Career scoring: the D6 band rule

**Career mapping** (`profiles.ts:42`, `buildCareerProfiles`): a career's **core** domains are its primary ("P") domains in `careerConfig.ts`. Fifteen careers have one core domain. Full Stack has two (ui_frontend and server_apis) and is **conjunctive**. Supporting ("S") domains are shown in the report but are **not inputs** to the band.

**Formula** (`scoring.ts:118`, `careerBand`; inputs: the core-domain counts only):

```
1. If any core domain is missing (none / skipped / unavailable):
       less_reflected        if another core domain is low or leaning_low
       insufficient_evidence otherwise
2. least = the least supportive core status, using the order
       high < leaning_high < mixed < middle = unfamiliar < leaning_low < low     (scoring.ts:97, supportRank)
3. least = high         → stronger if every core domain has H ≥ strongerMinPerCore (= 2), else promising
4. least = leaning_high → promising
   least = mixed        → possible_alternative
   least = middle or unfamiliar → worth_exploring
   least = leaning_low or low   → less_reflected
```

**In plain English:** a career is only as supported as its weakest core area. Full Stack therefore needs both of its areas. "Stronger" needs at least two high answers in every core area, and a single high answer gives "promising" at most. A missing core area never counts against a career unless another of its core areas is actually low.

**Worked examples** (copied from section 8 of the explanation):

```
Frontend Engineer [frontend-engineer]                               (scenario frontend)
  inputs (core): ui_frontend: H=2 M=0 L=0 S=0 U=0 -> high
  rule 2: core statuses ui_frontend=high; least supportive = high
  rule 3: ui_frontend H=2; every H >= 2? yes -> stronger
  D5 sensitivity: not_dependent_on_single_answer
  band = stronger; report group = Leading directions

Full Stack Engineer [full-stack-engineer]  (CONJUNCTIVE: every core area must support it)
  inputs (core): ui_frontend: H=2 M=0 L=0 S=0 U=0 -> high; server_apis: H=0 M=0 L=2 S=0 U=0 -> low
  rule 2: core statuses ui_frontend=high, server_apis=low; least supportive = low
  rule 4: least = low -> less_reflected

UI/UX Design [ui-ux-design]                                         (scenario many-not-tried)
  inputs (core): visual_interaction_design: H=1 M=0 L=1 S=0 U=1 -> mixed
  rule 4: least = mixed -> possible_alternative
  D5 sensitivity: depends_on_one_answer

Frontend Engineer [frontend-engineer]                               (scenario early-stop)
  inputs (core): ui_frontend: H=0 M=0 L=0 S=0 U=0 -> none
  rule 1: core area ui_frontend (none) has no answers
  no other core area is negative -> insufficient_evidence
```

**D5 sensitivity** (`scoring.ts:136`), computed only for stronger, promising and possible_alternative:
- "based on a single answer" if a core domain has n = 1;
- otherwise each answer is removed in turn and D1 is re-run; if any removal changes a status, the result is "depends on one answer".

**Shared evidence.** Frontend and Full Stack both use ui_frontend; Backend and Full Stack both use server_apis. The explanation prints, for example, `SHARED EVIDENCE: core area(s) ui_frontend also decide Full Stack Engineer; these careers are not measured independently.` The report also says when such careers lead together. They cannot be separated until the comparison questions exist (0 of 16) and a rule for using them is approved.

## 7. Career grouping (what the student sees)

| Report group | Rule | Source |
|---|---|---|
| Leading directions | band stronger or promising, and every core domain has ≥ 2 answers | `careerBand`; `report.ts:236` (`fewAnswers`) |
| Early signs | band stronger or promising, but a core domain has < 2 answers. Presentation only; the band is unchanged | `report.ts` |
| Alternative directions | possible_alternative | `careerBand` |
| Worth exploring | worth_exploring | `careerBand` |
| Less reflected | less_reflected | `careerBand` |
| Not enough answers to say | insufficient_evidence | `careerBand` |

Report-level flags (D4, `scoring.ts:176`):
- **low differentiation:** all 15 domains have the same status (each answered at least once). The report then states "NO CLEAR PREFERENCE YET" (`report.ts:462`).
- **mixed domains:** listed by name.

## 8. Adaptive selection algorithm

**Fixed stages** (`engine.ts:202`, `planFoundation`; seeded):
- **Stage 1** asks one question for each of 10 domains. The other 5 are deferred to Stage 3, chosen by a seeded rotation of a fixed cycle.
- **Stage 2** asks 6 facets and 4 constructs. The other 4 constructs are deferred to Stage 5.
- Each target's question is its foundation item, otherwise the first eligible item.

**Adaptive stages 3–5** (`engine.ts:573`, `run`; `engine.ts:483`, `classes`). Each stage checks priority classes in a fixed order. A class produces **needs** (targets that need a question):

| Stage | Class order |
|---|---|
| 3 | deferred_screening → coverage_retry → discovery_priority (≤ 2) → depth → tie_break → discovery_overflow |
| 4 | contrast_domain → contrast_facet → deferred_screening → coverage_retry → depth → tie_break → facet_second |
| 5 | deferred_screening → coverage_retry → core_depth → deferred_construct → construct_facet_retry → remaining_discovery; then the report-only block |

When each class produces a need (`explain.ts`, `CLASS_RULES`):
- **depth:** domain high from exactly 1 answer.
- **tie_break:** leaning from exactly 2 answers.
- **contrast_domain:** core domains of designated career pairs where *both* careers are stronger, promising or possible, with < 2 answers or still leaning.
- **discovery:** unfamiliar domains, or a single middle or low answer when `lowSingleAnswerRecheck` is on.

**Filters** (`engine.ts:384`, `orderNeeds`; `engine.ts:286`, `closed`). A need is dropped when:
- its target is closed: cap reached (domain 3, facet 2, construct 1), more than 1 skip or not-tried response, or pool exhausted;
- or its target's previous question was just skipped or not tried, so it is never retried immediately.

**Ordering** (`engine.ts:358`, `pick`):

```
needs:  sort by (need rank, tieHash(seed, target), target)
items:  sort by (0 if foundation item and screening class else 1, tieHash(seed, item), item id)
tieHash(seed, id) = FNV-1a 32-bit of "seed:id"            (policy.ts:160)
```

**Exclusions per item:**
- review status below the policy minimum;
- already asked;
- not eligible in this stage;
- similarity group already used.

When no item is left, an exhaustion event is logged: `POOL_EXHAUSTED`, `STAGE_INELIGIBLE` or `SIMILARITY_BLOCKED`.

**Budgets:**

```
budget(stage) = size(stage) + carried-in − (3 in stage 5, for the report-only block)
carried-out   = budget − used
```

A stage ends when its budget is used, when 47 questions (50 − 3) have been asked, or when **no class yields a need**. The engine never asks a question without a need, so a stage can legitimately have zero questions.

**Worked example** (scenario `all-low`, section 3 of the explanation):

```
--- Stage 4: 0 questions ---
Budget: size 10 + carried in 0 = 10; used 0; carried forward 10. Ended: no remaining needs.
  Why the stage ended with ZERO questions: every priority class was checked and none produced an askable need:
      contrast_domain: no needs (core domains of designated career pairs where BOTH careers are stronger/promising/possible, ...)
--- Stage 5: 14 questions ---
Budget: size 10 + carried in 10 - reserved for report-only 3 = 17; used 14; carried forward 3. Ended: no remaining needs.
```

Totals: 10 + 10 + 10 + 0 + 14 = 44 scored questions, plus 3 report-only = 47.

**Worked selection example** (scenario `frontend`, Q22):

```
Q22 int_system_design_1 -> Planning how large systems fit together [system_design] via deferred_screening
    deferred_screening: system_design r1 selected; ui_frontend r2 not reached; ai_applications r3 not reached; server_apis r4 not reached
    pool: int_system_design_1 SELECTED key[0,587657560,int_system_design_1]; int_system_design_2 key[1,637990417,...]; ...
```

The deferred domains are ranked in plan order, so system_design (rank 1) comes next. `int_system_design_1` is the foundation item, so its key starts with 0 and it is chosen.

## 9. Thinking, work style, learning and experience

| Channel | Targets | Processing | Used for career groups? |
|---|---|---|---|
| Thinking constructs | 8 | D1 status, shown as "sounds like you" or similar notes | **No** (descriptive) |
| Work-style facets | 6 | D1 status; high = lean to the high pole, low = lean to the low pole | **No** (descriptive; the questions are one-sided, #6) |
| Learning willingness | report-only | stored raw | **No** (information only) |
| Experience | report-only | stored option | **No** (information only) |

`careerBand` takes only core-domain counts. A test changes every learning and experience answer and checks that every band and the whole career section of the explanation stay identical (`explain.test.ts`).

## 10. Missing evidence

- Skips and "not tried yet" add to S and U, never to H, M or L.
- A domain with no answers has status none, skipped, unfamiliar or unavailable. These are never low.
- A career whose core area is none, skipped or unavailable is "not enough answers to say". It is "less reflected" only if another of its core areas really is low.
- **Exception, by design of the R2.1 rule:** a core area marked only "not tried yet" (status unfamiliar) is not treated as missing by the band rule. It ranks with "middle" (`supportRank` = 3), so the career is "worth exploring". Example: AI Engineer in `many-not-tried` (`ai_applications U=1` → unfamiliar → worth_exploring). The explanation's section 6 says this explicitly.
- When the student stops early, any area never asked appears as missing.

## 11. Report generation

`buildAdaptiveReport` (`report.ts:193`) collects statuses, bands, sensitivity, shared evidence, the D4 flags, early signs and the uniform pattern. `renderAdaptiveReport` (`report.ts:346`) prints the student text.

## 12. Release safety

- **Student policy:** `student-r21` requires `expert_reviewed`. Today no question qualifies, so student mode presents none.
- **Development policy:** draft-admitting policies must have an ID starting with `dev-`. `assertValidPolicy` (`policy.ts:125`) enforces both rules.
- **Status overrides:** a review status raised by a caller override is never a review. Student engines refuse such a model (`items.ts:224`, `engine.ts:182`).
- **Diagnostics:** `--explain` is refused without `--dev-demo`, and the CLI also checks that the policy admits drafts before printing.

## 13. Limitations and unresolved decisions

| Decision | Current provisional implementation |
|---|---|
| #25 D1/D6 rules | Implemented as written in R2.1; not approved |
| #1 stage sizes | Configuration A, 10 × 5 |
| #23 deferral | 5 domains and 4 constructs deferred by seeded rotation |
| #14 release threshold | `expert_reviewed`; no review-record format exists |
| #22 early-finish offer | Off by default |
| RD-7 "not tried yet" | Interest domains only |
| #6 facet interpretation | One-sided items read as two-sided leans; notes only |
| `lowSingleAnswerRecheck` | On (engine choice); keeps sessions near 50 questions with large overlap between students (D-12) |
| Comparison questions | 0 of 16 written; shared-evidence careers cannot be separated |

**What this is and is not:**
- **Working software demonstration:** yes. Deterministic, tested, explainable.
- **Provisional assessment methodology:** yes. The rules are R2.1 proposals awaiting approval.
- **Psychometrically validated assessment:** **no.** There is no expert review, no cognitive testing, no pilot data, and no reliability, fairness or predictive evidence.
