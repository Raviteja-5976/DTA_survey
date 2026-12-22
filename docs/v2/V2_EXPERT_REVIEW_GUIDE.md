# DevTrack V2: guide for expert reviewers

**For:** independent reviewers invited by Anna: career practitioners, a careers-guidance professional, a language and accessibility reviewer, a fairness reviewer and a measurement specialist (psychometrician or survey methodologist)
**Status:** preparation material. No review has taken place. Every question is still a DRAFT.

---

## 1. What DevTrack V2 is

**What it is.** DevTrack V2 is a **career-exploration** questionnaire for beginner college students who are curious about technology careers.
- It asks up to 50 short questions and shows which of 16 technology career directions the student's answers point towards.
- It also shows how the student likes to think and work.

**What it is not.**
- It is **not** an aptitude test.
- It does **not** predict success.
- It must never be used to select or exclude anyone.

**Current status.**
- The question bank, the career profiles and the scoring rules are **provisional**.
- No expert has reviewed them, no student has been interviewed about them, and no pilot data exist.
- Your review is the first independent check.

## 2. Three kinds of checking: please keep them separate

| Kind | Who | What it can establish | Status today |
|---|---|---|---|
| **Developer audit** | The development team | Wording problems that can be seen on the page (for example double-barrelled questions or jargon) and suspected near-duplicates | Done for all 220 questions (`docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`). It is **not** an expert conclusion. |
| **Expert content review** (you) | Independent practitioners and specialists | Whether each question is relevant, clear, fair and measures what it claims; whether career profiles are accurate | **Not started** |
| **Psychometric validation** | A measurement specialist, using data from real students | Reliability, structure, fairness across groups (DIF), stability over time | **Not possible yet**: needs cognitive interviews and a pilot |

**How the developer audit relates to your review.**
- Developer-audit flags appear on your sheet only to decide the **order** of review. Please do not treat them as findings you must confirm.
- You may disagree with any of them; please say so.

## 3. The five evidence channels

Each question belongs to exactly one channel. Keeping the channels apart is a core design principle.

| Channel | Purpose | Effect on results | Questions |
|---|---|---|---|
| **Interest areas** (15 areas) | How much the student would enjoy specific technology activities | **The only input to career groups.** A career's group depends on its core interest area(s) | 109 (90 ratings; 19 comparison, pick or scenario items currently not used by the adaptive engine) |
| **Thinking preferences** (8 styles) | How the student likes to approach problems | Notes only; never change a career group | 46 |
| **Work-style preferences** (6 dimensions, each with two poles) | What kind of work rhythm, visibility, scope and so on the student prefers | Notes only; never change a career group | 42 |
| **Learning willingness** | Persistence when learning is hard | Reported separately; never used for career fit | 8 |
| **Experience** (one per area) | What the student has already tried | Information only; never used for career fit. "Not tried yet" is never a negative | 15 |

**Why this matters for your review.**
- A question in the **interest** channel must describe an activity in its declared area, not a skill, a personality trait or a general attitude.
- A question in a **descriptive** channel must not be worded so that it reads like a career judgement.

## 4. Review criteria

**4.1 For every question**

| # | Criterion | Question to ask yourself |
|---|---|---|
| 1 | Relevance | Does the question clearly belong to its declared area, style or dimension? Rate it 1–4. |
| 2 | Single idea | Does it ask about exactly one activity or preference? (Watch for "and" or "or" joining two activities.) |
| 3 | Clarity | Would a first-year college student with no technical background understand it at first reading? Rate it 1–4. |
| 4 | Plain language | Are there unexplained technical terms or idioms? Is it fine for students reading in a second language? |
| 5 | Neutrality | Does it suggest a "right" answer, flatter the student, or describe an ability rather than a preference? |
| 6 | Answer fit | Do the answer options or scale fit the wording? Is there an answer for everyone, including "both" or "neither" where needed? |
| 7 | Fairness | Could the question be harder to answer, or answered differently, because of gender, culture, income, disability or prior access to technology? |
| 8 | Audience | Is the setting suitable for college students, not school pupils? |
| 9 | Similarity | Is it essentially the same as another question in the same area? If so, note "similar to `<ID>`". |

**4.2 Additional checks by channel**
- **Interest:** describes something a person could actually *do* in that area, at a beginner-understandable level, without implying that prior skill is needed.
- **Thinking and work style:** both poles of each work-style dimension should be equally attractive. Low-pole statements should state a preference, not mere tolerance ("I would be happy … even if").
- **Comparison and scenario items:** each option should be equally attractive and of similar length, with options mapped to the right targets.
- **Experience:** asks about something a beginner could have tried, and does not reward access to expensive equipment.

## 5. How to record decisions

| Decision | Meaning | Required |
|---|---|---|
| **A** Accept | Use as written | Optional comment |
| **R** Revise | Keep the intent, change the wording | Proposed wording + reason |
| **X** Retire | Remove from the bank | Reason |
| **?** Unsure | Needs discussion or other expertise | What is unclear |

**Rules**
- Please judge every question independently before reading other reviewers' sheets.
- Do not edit question text in the repository. The development team applies agreed changes and records each one in the question's history.
- **Disagreements** go to the disagreement log (`docs/v2/V2_EXPERT_REVIEW_WORKFLOW.md` §5). They are resolved by the agreed process, not by overwriting anyone's verdict.
- A question becomes "expert-reviewed" only when the process in the workflow document is complete and Anna has recorded the outcome. Your sheet alone does not change any status.

**How your decision becomes a record (technical; added 2026-12-20).** You do not need to do this yourself, but you should know what is recorded in your name. The development team turns each signed decision into one review record (`docs/v2/V2_REVIEW_INTEGRITY.md` §3) containing:
- your registered reviewer ID;
- your role;
- the question's ID and version;
- a fingerprint (SHA-256) of the exact wording you reviewed;
- your written reasons;
- the date.

The record is also entered in the review ledger. Consequences for you:
- **Any wording change voids the approval.** If the wording changes after you approve it, even by one word and even without a new version number, your approval stops counting until you review the new wording.
- **A request for changes stays open.** A request for changes stays open across later versions until you record a new decision. Nobody else can close it for you.
- **Records are never deleted.** If you change your mind, a new record is added after your earlier one.
- **You must be registered first.** You are added to the reviewer registry by an authorised registrar named by Anna, never by yourself or another reviewer. Reviews dated before your registration, or in the future, do not count. The expertise you write on each record must be the same as your registry entry. The software checks only that the two match; it does not check your background. That check is the registrar's job, and they keep any evidence outside the repository (`docs/v2/V2_REVIEW_INTEGRITY.md` §9.2).

## 6. The review materials

| Document | For whom | Contents |
|---|---|---|
| `docs/v2/V2_EXPERT_QUESTION_REVIEW_SHEET.md` (CSV: `node src/v2/cli/reviewSheets.ts questions --csv`) | Content, language and fairness reviewers | All 220 questions as shown to students, grouped by channel, with empty decision columns and a review priority |
| `docs/v2/V2_CAREER_PROFILE_REVIEW_SHEET.md` | Practitioners, careers-guidance professional | 16 career profiles, descriptions and contrast pairs |
| `docs/v2/V2_PSYCHOMETRIC_REVIEW_SHEET.md` | Measurement specialist | Scales, scoring rules, adaptive design, validation plan |
| `docs/v2/V2_EXPERT_REVIEW_WORKFLOW.md` | Anna (coordinator) and all reviewers | Steps, roles, timing, disagreement log, sign-off |
| `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md` | Optional background | The developer audit behind the priorities |
| `docs/v2/V2_QUESTION_BANK_COMPLETION_PLAN.md` | Content reviewers (later round) | DRAFT proposals for the 134 missing slots, **not** in the bank |

## 7. Review priorities

**Order of review**

| Priority | What it means | Count |
|---|---|---|
| P1 | Developer audit found a confirmed defect | 13 |
| P2 | Developer audit needs expert judgement | 29 |
| P3 | Developer audit raised a possible concern | 56 |
| P4 | Only in a proposed near-duplicate group | 32 |
| P5 | No developer-audit finding | 90 |

**How these counts relate to the audit.**
- The audit reports 70 questions with a possible concern. 14 of them also have a defect or need expert judgement, so they are counted under P1 or P2 here, which leaves 56 under P3.
- P4 holds the 32 questions whose only finding is membership of one of the 22 proposed near-duplicate groups. The other 13 group members carry another finding.

**Questions the development team most needs expert answers on**
1. Where do user research, requirements and regression checking belong (UI/UX vs. Product; QA vs. DevOps)?
2. Do the eight thinking styles have clear enough boundaries? Several statements could belong to two styles.
3. Are the beginner "experience" proxies acceptable for information-only use?
4. Should work-style items use a bipolar scale (decision #6)?
5. How should Product Management be contrasted with the 13 implementation careers (pair P8)?
6. Are the 22 near-duplicate groups real duplicates?

## 8. Confidentiality and data

- The review sheets contain no student data.
- Please do not share the question bank outside the review group. Copies of shared sheets should use reviewer IDs, not names.
