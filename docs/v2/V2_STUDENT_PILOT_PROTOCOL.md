# DevTrack V2: student pilot protocol (DRAFT)

**Status:** DRAFT framework, 2026-12-20. **No pilot has taken place, and no pilot data exists.**
**Before any student is involved, the following must be approved:**
- this protocol (Anna);
- the ethics and consent arrangements of the institution that runs the pilot;
- the question bank, which must reach expert review first (`docs/v2/V2_EXPERT_REVIEW_WORKFLOW.md`).

Nothing in this document is evidence that DevTrack works.

---

## 1. Objectives

The pilot tests the **software and the questions with real students**, not whether the careers suggested are right for them. That second question needs the validation plan (`docs/v2/V2_PSYCHOMETRIC_VALIDATION_PLAN.md`).

| # | Objective | Measured by (`docs/v2/V2_VALIDATION_METRICS.md`) |
|---|---|---|
| O1 | Students can complete the session without help | M-COMP, M-ABAN, facilitator log |
| O2 | Each question is understood as intended | M-CLAR, cognitive interviews, per-item skip and "not tried yet" rates (M-ITEM) |
| O3 | The report is understood and not misread as a test result or a verdict | M-REP, debrief questions |
| O4 | The response-quality check behaves sensibly on real answers | M-RQ |
| O5 | Career directions are told apart as intended | M-DIFF |
| O6 | Missing-data patterns are understood | M-MISS |
| O7 | Nothing in the experience harms or discourages a student | debrief, incident log |

## 2. Prerequisites (all BLOCKED today)

1. The questions used are expert-reviewed through the real process, with registered reviewers, ledger records and content hashes. `RELEASED_BANK_HASH` is set by Anna to the reviewed bank (`docs/v2/V2_REVIEW_INTEGRITY.md` §8).
2. Anna has decided the open assessment decisions the pilot depends on: #25 (band rule), RQ-1 (response-quality thresholds), #22 (offer to finish), #23 (stage configuration) and #7 (band headings).
3. The ethics and consent arrangements are approved by the responsible body.
4. A privacy assessment is completed (§4).
5. The facilitators are briefed (§6).

## 3. Participants

| Topic | Requirement |
|---|---|
| Who | College students in the target group (beginners exploring technology careers), as defined by Anna. Taking part is voluntary |
| Exclusions | Anyone who cannot give valid consent under the institution's rules; anyone the institution's process says must not take part |
| Consent | Informed consent, in plain language, covering what DevTrack is (an exploratory prototype, not a test), what is recorded, how long it is kept, and the right to stop or withdraw at any time without consequence. Rules for minors follow the institution's policy and require guardian consent where that applies |
| Incentives | None that depend on results |
| Sample size | **To be decided by an appropriate research design** (§8). This document sets no number |

## 4. Privacy and data minimisation

- **The session record has no personal data.** `sessionRecord` holds only a seed, policy and bank hashes, the response log and the trace. Keep it that way: no names, emails or student numbers in session data.
- **Pseudonymous IDs.** If sessions must be linked to feedback or a retest, use a random participant code. The key that links codes to people is held separately by the institution, or not created at all.
- **Separate demographic data.** Demographic data for the fairness review (§7) is optional and needs explicit consent. It is stored separately and collected only at the granularity the analysis needs. `src/v2/analysis/pilotMetrics.ts` deliberately has no field for it.
- **Storage and access.** Data is stored where the institution approves, with access limited to named people, and kept only for a set retention period followed by deletion.
- **No outside services.** There are no outside analytics and no cloud services (standing project rule).
- **Free-text feedback.** Students are asked not to include identifying details, and facilitators remove any that appear.

## 5. Procedure

1. **Introduction.** Read the consent information and answer questions. Say clearly that there are no right answers and that skipping is fine.
2. **Session.** The student runs the student terminal session (`node src/v2/cli/adaptive.ts`, student release mode) on a facilitator machine. The facilitator does not help with answers.
3. **Report.** The student reads their report.
4. **Feedback form (§5.1).**
5. **Cognitive interviews.** These are held with a subset of students, run by a trained interviewer, and use think-aloud on a sample of questions.
6. **Debrief.** Remind the student that the report is exploratory, describes current interests only, and says nothing about ability.

### 5.1 Feedback form (draft items)

Each item is answered on a 5-point scale, with an optional comment.

1. Were the questions easy to understand? Note any question you found confusing (write its number).
2. Did any question feel like it was judging you or your ability?
3. Did the report describe your interests the way you would describe them?
4. Was anything in the report confusing or worrying?
5. How did the "Not tried yet" option feel to use?
6. Would you do anything differently after reading the report? (free text)

### 5.2 Facilitator log

The facilitator records:
- start and end times;
- every request for help, and with which question;
- technical problems;
- any distress, with the action taken.

No answers are written in the log.

## 6. Roles and responsibilities

| Role | Responsibility |
|---|---|
| Anna (owner) | Approves the protocol, the decisions in §2, and go/stop after each phase |
| Institution or ethics body | Approves consent, privacy and participant protections |
| Facilitators | Run the sessions, keep the log, stop a session if a student is distressed |
| Measurement specialist | Approves the analysis plan (validation plan) and the sample size |
| Developer | Provides the software and `pilotMetrics`, and never handles identifying data |

## 7. Bias and fairness

The pilot data is reviewed for whether questions or reports work differently for different groups, for example by:
- gender;
- language background;
- prior computing exposure;
- type of institution.

This uses only data collected with consent (§4). Method: `docs/v2/V2_PSYCHOMETRIC_VALIDATION_PLAN.md` §6. Any item flagged goes back to expert review; it is not edited silently.

## 8. Sample-size planning

The sample size depends on:
- the analyses chosen (validation plan §2–§5);
- the precision needed;
- the number of items and careers;
- the expected rates of missing answers.

It must be set by the measurement specialist using an appropriate method, such as precision-based planning for descriptive rates or the requirements of the chosen reliability and factor models. **No number is given here, because no research basis for one exists in this project.**

## 9. Stopping and revision rules

- **Stop at once** on any serious incident or distress linked to the tool, or any data-protection breach.
- **Pause and review** if the completion or abandonment metrics, or a question's skip rate, cross the levels set in advance by Anna and the measurement specialist. No levels are set here.
- **After each phase,** the outcomes for questions (keep, revise or retire) follow `docs/v2/V2_VALIDATION_METRICS.md` §3. Every change creates a new question version, which needs new expert review.
