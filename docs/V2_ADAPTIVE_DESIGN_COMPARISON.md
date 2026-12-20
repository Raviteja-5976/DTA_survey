# DevTrack V2: adaptive design comparison (T4, synthetic)

**For:** Anna (decisions #1, #20, #22, #23) and the measurement specialist
**Date:** 2026-12-19, baseline `b87669a`
**Reproduce:** `node src/v2/cli/designComparison.ts --runs 40`. The output is deterministic: two runs were byte-identical.
**Code:** `src/v2/analysis/designComparison.ts`. The production policy is unchanged; variants are built in memory only.

> **SYNTHETIC RESPONDENTS ONLY.** Every number below comes from rule-based simulated answer patterns run through the real engine and the real 220-question draft bank. These are **not student findings**. They show how the *software* behaves under each design, and say nothing about validity, reliability or how real students answer. No variant is recommended as the winner. The choice is Anna's.

---

## 1. What was compared

| Variant | Design | Source of the option |
|---|---|---|
| **A-rotation** | Configuration A (10 questions per stage × 5); 5 interest areas deferred to Stage 3, chosen by seeded rotation; low single-answer re-check **on** | **Current default** (`policy.ts`); decisions #1, #20, #23 unresolved |
| A-fixed | As A, but the same 5 areas are always deferred | #23 alternative ("fixed"), already supported |
| A-norecheck | As A-rotation, with the re-check **off** | #20 alternative |
| **B** | Configuration B (15 / 14 / 7 / 7 / 7): all 15 areas screened in Stage 1, no deferral; re-check on | R2.1 and auditor recommendation (#1 option B) |
| B-norecheck | As B, with the re-check off | #1 B + #20 alternative |

- **Respondents:** 20 synthetic profiles × 40 runs each × 5 variants = 3,800 sessions. Each run has its own session seed; the same seeds are used for every variant.
- **Profiles:**
  - strong interest in frontend, backend, full stack, AI/ML, data, security, cloud/DevOps or embedded;
  - mixed interests;
  - uniform high, middle and low answers;
  - random answers;
  - heavy skipping (about 50%), all-skip, and mostly "not tried yet" (about 60%);
  - early stops at 10, 20 and 30 questions;
  - an embedded-interest profile that stops at 20.
- **Assumptions:** listed in the tool output.
  - Areas not listed in a profile have a base level of 2.
  - Rating answers get a deterministic ±1 noise (−1 25%, 0 50%, +1 25%). This noise is an arbitrary simulation choice, **not** an estimate of how real students answer.

---

## 2. Findings

### 2.1 Configurations A and B serve the same foundation questions; the order differs

- **Same foundation set.** In every variant, **29 questions appear in at least 95% of typical sessions**: 15 interest-area foundation items, 6 work-style items and 8 thinking items. A and B differ mainly in *when* these come.
  - Under B, all 15 areas are asked first; the mean position of the first answer per area is 7.
  - Under A, 5 areas wait until after the 10 Stage-2 questions; the mean position is 10.3.
- **Same results for students who finish.** For respondents who complete the session, **A and B gave the same results**:
  - the expected direction was leading in 100% of runs for all 8 single-interest profiles under every variant;
  - leading-set stability (0.91 for frontend, 0.94 for AI/ML) was the same under A and B.

### 2.2 Early stopping is where A and B really differ

| Profile (stops at…) | A-rotation | A-fixed | B |
|---|---|---|---|
| Frontend, stops at 10: frontend leading | 70% | 100% | 100% |
| Frontend, stops at 20: frontend leading | 57% | 100% | 100% |
| **Embedded, stops at 20: embedded leading** | 73% | **0%** | **100%** |
| Interest areas asked at least once by question 20 | 10 of 15 | 10 of 15 | 15 of 15 |
| Frontend, stops at 30: leading result rests on fewer than 2 core answers | 0% | 0% | **100%** |

**What this shows.**

- **Under A, a student who stops early may never be asked about their main interest.**
  - With rotation, every area is deferred in about a third of sessions, so the risk is spread across students.
  - With fixed deferral, the same five areas are always deferred: data, automation, security, embedded and low-level systems. Students whose interests lie there are always the ones affected; in the simulation the embedded student who stopped at 20 was never shown the embedded direction. This is a **fairness consideration** for decision #23.
- **B asks every area once by question 15.** But Stage 2 then spends 14 questions on thinking and work style, so a student who stops at 30 has, under B, a single answer for most areas. Every leading result is then an "early sign".
  - Under A at 30 questions, about 3.75 areas already have a second answer.
- **B's Stage-1 order is fixed (not seeded).** A student who stops before question 15 under B is always missing the same last areas: data, automation, security, embedded and low-level.
- Whether early stopping is common is unknown; it needs pilot data. The offer-to-finish setting (#22) interacts with this.

### 2.3 The low single-answer re-check (#20) drives session length and second answers

| Profile | Questions: re-check on | Questions: re-check off | Areas with ≥2 answers: on | Areas with ≥2 answers: off |
|---|---|---|---|---|
| Frontend | 50 | 42.7 (40–44) | 10.9 | 3.75 |
| Backend | 50 | 41.5 | 12.1 | 3.75 |
| Mixed | 50 | 44.3 | 9.5 | 4.2 |
| Uniform middle or low | 47 | 34 | 15 | 2 |

**What the re-check does.**
- **With it on,** most focused respondents use all 50 questions. The extra questions are second looks at areas where the single answer was low or middle.
- **With it off,** sessions are about 5–13 questions shorter, and only about 4 areas get a second answer, mostly the student's high areas.

**How much the leading results change.** For the clear-interest profiles they do not change: the expected direction stayed leading in 100% of runs. For the less clear profiles, stability drops slightly with the re-check off:
- frontend: 0.91 → 0.85;
- mixed: 0.75 → 0.66.

**What it costs and what it buys.**
- **Cost of keeping it on:** longer sessions (about 5–9 extra questions per focused profile here). It does not increase overlap between students: overlap is 0.52 with it on and 0.58 with it off, because the re-check questions vary between students.
- **What it buys:** low "less reflected" results rest on two answers instead of one, which the report would otherwise flag as weak signals.

**How valuable is that?** Neither the simulation nor the developer can answer this. It is an assessment-design question for Anna and the measurement specialist.

### 2.4 Question exposure and overlap

- **Overlap between students.** Two different synthetic students share about half their questions: the mean pairwise overlap of question sets is 0.52, or 0.58 without the re-check. The 29 foundation items are shown to essentially everyone.
- **Bank coverage.** 175 of the 186 usable questions were shown at least once across 600 typical sessions per variant. The other 34 authored questions are not used by the adaptive engine at all (RD-9, RD-11).
- **Consequence for review.** Expert review effort should start with the 29 foundation items: they carry the most exposure.

### 2.5 Frontend, Backend and Full Stack

| Profile | Frontend leading | Backend leading | Full Stack leading |
|---|---|---|---|
| Frontend-only interest | 100% | 0% | 0% |
| Backend-only interest | 0% | 100% | 0% |
| Interest in both | 100% | 100% | 100% |

**The same in every variant.**
- **Single interests are separated well.** Full Stack is conjunctive, so a single interest does not produce Full Stack.
- **Combined interest is not separated.** A student with both interests is shown **all three** directions. The report names this "shared evidence", but it cannot tell the student which of the three fits better.
- **What would help.** Only the career-comparison scenarios (pairs P5 and P6), which do not exist yet, could add that distinction (decisions #11, #16, RD-9). The stage configuration makes no difference here.

### 2.6 Uniform, random and skipping patterns

**Uniform answers**
- All-high, all-middle and all-low respondents trigger the low-differentiation flag in 100% of runs, in every variant.
- All-high respondents show all 16 directions as leading; the report explains that no clear preference was found.

**Random answers**
- Random respondents get **about 3 "leading" directions** that change completely between runs (stability 0.11–0.14).
- The report has **no check for implausible or careless answering**, so a random student receives a confident-looking result.
- This is a limitation in every variant. It needs a design decision, and perhaps a response-quality rule, from the measurement specialist.

**All-skip**
- A student who skips everything is still taken through **50 questions** (47 skipped), and ends with "not enough answers" for all 16 directions.
- **The cause.** Under the current rules, skips trigger coverage retries. With no offer-to-finish default (#22), nothing ends the session early.
- **Not a defect.** The CLI has an opt-in `--offer-finish-after` setting, but no default.
- **What this means for students.** A frustrated student could be shown up to 50 questions; the offer-to-finish setting would prevent that.

**Heavy skipping (~50%)**
- About 11 of 15 areas get a real answer, and only about 1.3 areas get two.
- The expected direction leads in 78% of runs, and 40% of runs show an "early sign".

**"Not tried yet" (~60%)**
- About 9.6 areas are answered. Frontend leads in only 48% of runs, and 38% show an early sign.
- "Not tried yet" never counts against a direction, but it does leave less to go on, which is the intended behaviour (RD-7).

---

## 3. Trade-offs: summary for Anna

| Question | Option | Gains | Costs |
|---|---|---|---|
| **#1 Stage configuration** | A | More second answers early: better if many students stop around question 30 | A student who stops before question ~25 may never be asked about their main area |
| | B | Every area asked by question 15; the simplest to explain | 14 straight style questions in Stage 2; at 30 questions most areas still have one answer |
| **#23 Deferral under A** | Rotation | Spreads the early-stop risk evenly across areas | Two students with the same interests get different orders |
| | Fixed | Same order for everyone; easy to explain | The same five areas are always disadvantaged by early stopping |
| **#20 Low-answer re-check** | On | Second answers for low and middle areas; fewer weak "less reflected" results | About 5–13 more questions; most sessions reach 50 |
| | Off | Shorter sessions (≈ 41–45 for focused profiles) | Low results often rest on one answer |
| **#22 Offer to finish** | Default threshold | Prevents 50-question all-skip sessions | Needs a value. The developer will not choose one |

**Unchanged by any variant.**
- Frontend, Backend and Full Stack differentiation for combined interest.
- No detection of random answering.
- Results for students who complete the session.

**Not decided here.** None of these choices is decided in this document, and the engine default is unchanged.

## 4. Limits of this comparison

- Synthetic respondents answer by fixed rules, with independent item noise. Real students are not like this: their answers are correlated, influenced by wording and context, and change over time.
- Results depend on the **draft** bank. Changes made after expert review, such as new similarity groups or retired items, may change exposure and length.
- "Expected direction leading" checks the software's logic, not whether the direction is right for a person.
- Session length is measured in questions, not time. Reading time per question is unknown.

## 5. What would settle these questions

- **Anna:** decisions #1, #20, #22 and #23, informed by this report.
- **Measurement specialist:** whether a second answer per area is worth the extra length; whether a response-quality check is needed.
- **Pilot data:** real stopping rates, completion time, the rate of "not tried yet", and band stability on retest.
