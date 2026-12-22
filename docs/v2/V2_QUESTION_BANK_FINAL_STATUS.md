# DevTrack V2: question bank status

**Date:** 2026-12-20. **HEAD:** `b87669a`; all later work is uncommitted.
**How the counts were made:** each count was recalculated from the repository on this date, with:
- `node src/v2/cli/masterBank.ts`;
- `node src/v2/cli/questionQualityAudit.ts`;
- the adaptive item model (`buildItemModel`);
- the career profiles (`buildCareerProfiles`).

None was copied from earlier reports.

> **Summary.** The bank was **not** changed in this round. Filling the remaining 134 adaptive slots depends on decisions Anna has not made yet (§4), and the brief says to fill them only where "Anna's approved requirements support that target". No requirement here has been approved. Every number below describes the bank as it is.

---

## 1. Counts

| Measure | Count |
|---|---|
| Questions written | **220** |
| Structurally valid | **220** |
| Draft | **220** |
| Content-reviewed / expert-reviewed / pilot-tested | **0 / 0 / 0** |
| Questions with any review record | 0 |
| Admissible for students | **0** |
| Placed in an adaptive (R2.1) slot | **186** |
| Not placed | **34** (14 `cmp_*`, 16 `scn_*`, 4 `pick_*`: every single-select, multi-select and scenario item) |
| Planned slots | 320 (R2.1 C4 base allocation, **PROPOSED**, decision #2) |
| Empty slots | **134**, or 157 if every pool must use separate similarity groups |
| Career-comparison (contrastive) questions | **0 of 16** |

**Unique questions vs placements.** In the current data model, one question fills at most one slot, and no question is reused across slots. So **186 unique questions = 186 placements**. The 320 slots would need 320 unique questions unless the owner decides that reserve or contrastive slots may reuse items (decision #2 / #14).

## 2. Coverage

### 2.1 Slots by type

| Slot type | Required | Filled | Missing |
|---|---|---|---|
| Interest ratings (15 areas × 12) | 180 | 90 | 90 |
| Interest reserve (purpose undecided) | 17 | 0 | 17 |
| Contrastive scenarios (8 pairs × 2) | 16 | 0 | 16 |
| Thinking ratings (8 constructs × 6) | 48 | 40 | 8 |
| Work-style ratings (6 facets × 6) | 36 | 36 | 0 |
| Learning-willingness ratings | 6 | 5 | 1 |
| Experience single-select (1 per area) | 15 | 15 | 0 |
| Experience checklist | 2 | 0 | 2 |

### 2.2 By interest area

Every one of the 15 areas has **6** interest ratings against a planned 12. Separate similarity groups per area range from 4 (`automation_reliability`) to 6.

### 2.3 By thinking construct and work-style facet

- Each of the 8 constructs has **5** ratings (planned 6).
- Each of the 6 facets has **6** ratings, split between its two poles.

### 2.4 By career

Interest answers are the only evidence that decides a career group. Thinking and work-style answers add notes only.

| Career | Core area(s) | Core interest ratings | Supporting areas (context only) | Thinking constructs noted | Work-style facets noted |
|---|---|---|---|---|---|
| Frontend Engineer | ui_frontend | 6 | 2 areas, 12 ratings | 2 | 3 |
| Backend Engineer | server_apis | 6 | 2 areas, 12 ratings | 2 | 2 |
| Full Stack Engineer | ui_frontend + server_apis | 12 | 1 area, 6 ratings | 2 | 3 |
| AI Engineer | ai_applications | 6 | 3 areas, 18 ratings | 2 | 3 |
| ML Engineer | ml_modeling | 6 | 2 areas, 12 ratings | 2 | 6 |
| Data Engineer | data_pipelines | 6 | 2 areas, 12 ratings | 2 | 4 |
| Cloud Engineer | cloud_infrastructure | 6 | 2 areas, 12 ratings | 2 | 4 |
| Cybersecurity | security_defense | 6 | 2 areas, 12 ratings | 2 | 4 |
| QA / Testing | quality_testing | 6 | 2 areas, 12 ratings | 2 | 5 |
| Embedded / IoT | embedded_hardware | 6 | 1 area, 6 ratings | 2 | 2 |
| Systems Programmer | low_level_systems | 6 | 2 areas, 12 ratings | 2 | 5 |
| Systems Architect | system_design | 6 | 3 areas, 18 ratings | 2 | 5 |
| Product Management | product_strategy | 6 | 1 area, 6 ratings | 2 | 4 |
| UI/UX Design | visual_interaction_design | 6 | 2 areas, 12 ratings | 2 | 4 |
| DevOps / Platform | automation_reliability | 6 | 2 areas, 12 ratings | 2 | 5 |
| Mobile Engineering | mobile_apps | 6 | 2 areas, 12 ratings | 2 | 3 |

**What this means.**
- Every career has interest evidence: at least 6 core-area ratings, and 12 for Full Stack.
- Careers that share a core area cannot be separated by these questions, and the report says so ("Shares answers with …"). Full Stack shares both of its areas with Frontend and Backend.
- Careers with different core areas, for example Frontend and Backend, *can* already be separated by interest ratings.

### 2.5 Requested career comparisons vs the configured pairs

| Requested in the brief | Configured pair | Status |
|---|---|---|
| Frontend vs Backend | none needed (different core areas) | Separated by interest ratings today |
| Backend vs Full Stack | **P6** | 0 of 2 items; drafts `prop_csc_p6_a/b` in the completion plan |
| (Frontend vs Full Stack) | **P5** | 0 of 2; drafts `prop_csc_p5_a/b`. Both P5 and P6 drafts confound "breadth" with interest; experts must decide |
| AI Engineer vs ML Engineer | **P1** | 0 of 2; drafts exist; unplaced `cmp_ai_vs_ml` could be revised into one (RD-11) |
| Data Engineer vs Data Scientist / Analytics | **none: there is no Data Scientist or Analytics career** in the 16 | **Anna decision (new, CP-1):** add a career, or drop the comparison |
| Cloud vs DevOps / Platform | **P2** | 0 of 2; drafts exist; `cmp_cloud_vs_devops` unplaced |
| Embedded / IoT vs Systems Programming | not a configured pair (P3 is Systems Programmer vs Systems Architect) | **Anna decision (CP-2):** add a pair |
| System Architecture vs Backend | not a configured pair | **Anna decision (CP-3)** |
| Product Management vs UI/UX Design | not a pair; P8 compares Product with 13 implementation careers and excludes UI/UX | **Anna decision (CP-4)**; P8 is already BLOCKED (completion plan §4) |
| QA / Testing vs Software Development | P7 is QA vs DevOps; "software development" is not one of the 16 careers | **Anna decision (CP-5):** which careers "software development" means |

**Summary (added 2026-12-20, after verification finding F-6).** The brief requested **nine** comparisons. The parenthesised Frontend vs Full Stack row was added for completeness and is not one of the nine.
- **Three** map onto configured pairs: P1, P2, P6.
- **One** needs no item: Frontend vs Backend.
- **Five** do not match the configuration: CP-1 to CP-5.

**Two of the five cannot be configured as worded,** because they name careers that do not exist among the 16:
- **CP-1:** there is no Data Scientist or Analytics career.
- **CP-5:** "Software Development" is not a career here; P7 (QA vs DevOps) is a different comparison and does not answer it.

For each of these, the options are to add a career, to redefine the comparison in terms of existing careers, or to drop it. That is Anna's decision; no career category has been invented.

**CP-2, CP-3 and CP-4** compare existing careers but are not configured pairs.

## 3. Evidence roles

Each answer type is used only for the role documented for it. This is verified by tests listed in `docs/archive/V2_TEST_RESULTS.md` and `tests/v2/adaptive/careerEvidenceSupport.test.ts`.

| Answer type | Role | Can it change a career group? |
|---|---|---|
| Interest ratings | Career evidence (D1/D6) | Yes. It is the only answer type that can |
| Thinking ratings | Notes in each career entry | No |
| Work-style ratings | Notes in each career entry | No |
| Learning willingness | Shown for information | No |
| Experience | Shown for information; never counted against the student | No |
| Response-quality check (new) | Controls only how confident the report may be | No. It never changes a band (`docs/v2/V2_RESPONSE_QUALITY.md`) |

## 4. Why the bank was not completed in this round

| Work | Blocked by (owner decisions) | What exists |
|---|---|---|
| 90 more interest ratings (12 per area) | **#2 / #14**: the allocation and the meaning of "320 approved" are PROPOSED; **#10 / RD-5**: career profiles; **#3**: scenario-framed ratings | 90 DRAFT wordings in `docs/v2/V2_QUESTION_BANK_COMPLETION_PLAN.md` §5 (`prop_int_*`), not in the bank |
| 17 reserve slots | **#2**: purpose undecided | nothing drafted, on purpose |
| 16 contrastive scenarios | **#11** pairs, **#16** enabled, **RD-9** format, **#9 / RD-3** scoring use; **plus an engine change**: the adaptive engine has no item kind for a two-option comparison, and adding one changes adaptive selection | 16 drafts (`prop_csc_*`), 2 of them (P8) BLOCKED |
| 8 thinking ratings and 1 learning rating | **#6**: scales | drafts `prop_thk_*_6`, `prop_lrn_6` |
| 2 experience checklists | **#13**: the response contract cannot store a checklist | drafts `prop_exp_checklist_1/2` |
| Moving the 34 unplaced questions | **RD-11** | options listed in the completion plan §2.1 |
| Fixing the 13 confirmed wording defects | approval to edit wording, and #6 first | listed in `docs/v2/V2_QUESTION_QUALITY_AUDIT.md` |

**What import means.** Importing drafts would change the development demonstration's question selection and every count above. Import must therefore wait for the decisions. When it happens, each item must be added as `status: "draft"` with a version-1 history (`docs/v2/V2_QUESTION_RECORD_SCHEMA_PROPOSAL.md`), and the coverage and quality audits rerun. A newly written question can never be marked reviewed without a real record: the release gate requires a registered reviewer, the record in the ledger, a matching content hash and the released bank hash (`docs/v2/V2_REVIEW_INTEGRITY.md` §8).

## 5. Questions needing expert judgement (29)

The developer audit could not decide these, so they go to the expert review packet first:

- `int_low_level_systems_1`, `int_low_level_systems_3`, `int_low_level_systems_5`
- `int_visual_interaction_design_6`, `int_ai_applications_4`, `int_automation_reliability_3`, `int_security_defense_4`
- `int_quality_testing_3`, `int_quality_testing_5`, `int_system_design_5`, `int_product_strategy_3`
- `thk_systematic_thinking_2`, `thk_systematic_thinking_3`, `thk_analytical_thinking_4`, `thk_analytical_thinking_5`
- `thk_creative_thinking_5`, `thk_logical_thinking_5`
- `wrk_work_rhythm_low_3`, `wrk_problem_shape_low_3`
- `exp_data_pipelines`, `exp_product_strategy`, `exp_server_apis`, `exp_automation_reliability`
- `exp_security_defense`, `exp_low_level_systems`, `exp_system_design`
- `scn_learning_stuck`, `scn_slow_app`, `scn_learning_feedback`

Reasons for each are in `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md` §6 and the review sheet `docs/v2/V2_EXPERT_QUESTION_REVIEW_SHEET.md`.

## 6. Decisions for Anna (bank)

1. **#2 / #14:** confirm the 320-slot allocation and what "approved" means for it.
2. **#11, #16, RD-9, #9 / RD-3:** the contrastive pairs, whether contrastive items are used, their format, and how they count.
3. **CP-1 to CP-5 (new):** the requested comparisons that do not match the configured careers (§2.5).
4. **#6:** scales for the thinking, work-style and learning ratings.
5. **#3:** scenario-framed interest ratings.
6. **#13:** experience checklists.
7. **RD-11:** what happens to the 34 unplaced questions.
8. **Approval to edit wording:** for the 13 confirmed defects and the near-duplicate groups.
9. **AQ-1 (new):** the balanced-keying approach in `docs/v2/V2_QUESTION_QUALITY_AUDIT.md` §3.
