# DevTrack V2: question quality audit (summary and keying review)

**Date:** 2026-12-20.
**Source:** `node src/v2/cli/questionQualityAudit.ts`, rerun on this date. The bank is unchanged since the detailed audit, so the results are identical. The full per-question findings and reasoning remain in `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`.
**Status:** a developer audit. These are **not** expert verdicts, and no wording was changed (§5).

## 1. Results

| Category | Defect | Concern | Needs expert |
|---|---|---|---|
| C1 double-barrelled | 7 | 5 | 0 |
| C2 ambiguous | 0 | 5 | 0 |
| C3 jargon | 1 | 2 | 0 |
| C4 beginner accessibility | 0 | 3 | 0 |
| C5 leading or socially desirable | 1 | 12 | 0 |
| C6 near-duplicates | 22 groups covering 45 questions | | |
| C7 scale fit | 2 | 37 | 0 |
| C8 work-style pole balance | 0 | 2 | 2 |
| C9 fit to construct or area | 2 | 19 | 27 |
| C10 suitability for college students | 0 | 5 | 0 |

- **Distinct questions:** 13 with a confirmed defect, 70 with a concern, 29 needing expert judgement. 90 questions have no finding.
- **Confirmed defects (13):**
  - interest: `int_visual_interaction_design_1`, `int_data_pipelines_1`, `int_ml_modeling_2`, `int_automation_reliability_2`, `int_system_design_2`, `int_product_strategy_1`, `int_security_defense_5`;
  - thinking: `thk_attention_to_detail_1`, `thk_collaboration_communication_3`;
  - work style: `wrk_output_visibility_low_3`;
  - experience: `exp_ai_applications`, `exp_cloud_infrastructure`;
  - scenario: `scn_team_role`.
- **Needs expert judgement (29):** listed in `docs/v2/V2_QUESTION_BANK_FINAL_STATUS.md` §5.

## 2. Near-duplicate groups

None was deleted (brief rule J).

| Group | Questions |
|---|---|
| G01–G11 | interest pairs in `ai_applications`, `automation_reliability`, `cloud_infrastructure`, `data_pipelines`, `embedded_hardware`, `ml_modeling`, `mobile_apps`, `product_strategy`, `quality_testing`, `security_defense`, `server_apis` |
| G12–G15 | thinking pairs: `attention_to_detail` (two groups), `collaboration_communication`, `technical_curiosity` |
| G16–G22 | work-style groups: `feedback_horizon` (high, 3 items; low, 2), `problem_shape_low`, `role_focus_low`, `scope_low`, `work_rhythm` (high and low) |

The adaptive engine already avoids showing two questions from the same proposed similarity cluster (24 clusters covering 49 items). The groups therefore reduce *repetition* in a session, but they also reduce the number of *distinct* items per pool: 157 missing instead of 134 if separate groups are required. Reviewers should confirm each group, then keep one item per group or reword the others.

## 3. Bias toward agreeing (acquiescence) and keying

**Finding.** Every interest rating (90) and every thinking rating (40) is worded in the "high" direction, and all 90 interest stems begin "How much would you enjoy …". A student who agrees with everything therefore appears to like everything.

**What was done in this round (software, not wording).**
- The new response-quality check (`docs/v2/V2_RESPONSE_QUALITY.md`) detects a session where almost every answer is the same and every answered area has the same status. It reports "no clear preference" and suggests no direction.
- Before this change, the uniform-high report listed all 16 careers under "YOUR LEADING DIRECTIONS" (audit M-4).
- A student who rates one area high and the rest the same is *not* affected (tested).

**Why no reverse-worded questions were added.** Reverse-keyed interest items ("How much would you dislike …") are hard for beginners. They often measure reading care rather than interest and can create a separate method factor. The brief also says to avoid confusing reverse-scored questions.

**Proposal for Anna and the experts (AQ-1), not implemented:**
1. **Contrastive forced choices.** A choice between two activities is not affected by acquiescence, so contrastive questions (the 16 contrastive slots) are the main balancing tool. They are blocked on #11, #16 and RD-9.
2. **Keep the work-style facets two-sided.** Each facet already has items at both poles, so agreement bias shows up as a contradiction there, not as a lean.
3. **Thinking constructs.** Draft at most one plainly worded low-pole item per construct, *only* after cognitive interviews show beginners read it correctly. Do not add any before that.
4. **Interest areas.** Keep "How much would you enjoy …", but vary the activity framing (scenario-framed items, #3), so the stems are not all identical in form.

## 4. Wording checklist used

The checklist follows brief rule G:
- beginner-friendly;
- one idea per question;
- not leading;
- no programming knowledge needed;
- not repetitive;
- not double-barrelled;
- no marks or qualifications.

Categories C1–C5, C6 and C10 above apply it. The 13 confirmed defects break at least one rule.

## 5. Why no wording was changed

Question wording is an assessment decision. The completion plan records that revisions wait for Anna's approval to edit, and for the scale decision (#6) first. Every proposed rewording is in `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md` and the review sheet, ready for experts to accept or reject.
