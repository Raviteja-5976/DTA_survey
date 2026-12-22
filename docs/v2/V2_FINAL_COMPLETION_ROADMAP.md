# DevTrack V2: final completion roadmap (PROPOSED)

**For:** Anna and the project owner, to decide what happens next; also for the experts and developers who will carry it out
**Date:** 2026-12-19
**Baseline:** branch `v2/development`, checkpoint `b87669a`
**Status:** a proposal. Nothing in this document is approved. Recommendations are marked **[REC]**; they are not decisions. Every count in section 1 was re-measured from the running code on this date.

> DevTrack V2 is currently a **working technical prototype of a provisional method**. It is not an expert-reviewed question bank, not a validated assessment, and not ready for real students. This roadmap describes what is needed to change that, and which parts depend on Anna, on independent experts, or on data from real students.

---

## 1. Verified current status

### 1.1 Software (verified 2026-12-19)

| Item | Verified state | How verified |
|---|---|---|
| Git | Branch `v2/development`, HEAD `b87669a`, clean working tree, nothing pushed | `git status`, `git log` |
| Tests | 1,090 / 1,090 passing (33 files) on 2026-12-19; **1,253 / 1,253 (40 files) on 2026-12-20** | `npm.cmd test` |
| Typecheck / lint / build | All succeed | `tsc --noEmit`, `npm run lint`, `vite build` (to a scratch folder) |
| V1 | Unchanged since `11c5030` | `git diff` |
| Adaptive engine | Five stages, at most 50 questions, deterministic replay, release gate, `--explain` | Tests; independent audit (71 sessions, 0 discrepancies) |
| Careers | 16 directions, 15 interest domains, 8 thinking constructs, 6 work-style facets | `careerConfig.ts` |

### 1.2 Question bank (re-measured with `node src/v2/cli/masterBank.ts`)

| Tier | Count |
|---|---|
| Authored (in the repository) | **220** |
| Structurally valid (current validator) | **220** |
| Matched to an R2.1 slot | **186** |
| Authored but not placed in a slot | **34**: 14 pair comparisons (`cmp_*`), 16 scenario items (`scn_*`), 4 multi-select picks (`pick_*`) |
| Complete R2.1 item records (C9 + C11) | **0** |
| Content-reviewed / expert-reviewed / pilot-tested | **0 / 0 / 0** |
| Missing to reach 320 slots | **134**, or **157** if every pool must use distinct similarity groups |
| Career-comparison (contrastive scenario) questions | **0 of 16** |

**Gaps by slot type**

| Slot type | Required | Filled | Missing |
|---|---|---|---|
| Interest ratings (15 domains × 12) | 180 | 90 (6 per domain) | **90** |
| Interest reserve (unassigned) | 17 | 0 | **17** |
| Contrastive scenarios (8 pairs × 2) | 16 | 0 | **16** |
| Thinking ratings (8 constructs × 6) | 48 | 40 (5 each) | **8** |
| Work-style ratings (6 facets × 6) | 36 | 36 | 0 |
| Learning-willingness ratings | 6 | 5 | **1** |
| Experience single-select (1 per domain) | 15 | 15 | 0 |
| Experience checklist (multi-select) | 2 | 0 | **2** |
| **Total** | **320** | **186** | **134** |

**What each question record holds today:** ID, type, evidence type, text, target and pole, scale (5 points with anchors), version (integer 1), status `draft`, pool, author, and a generic "provisional sample item" purpose note.

**Missing from every record:**
- a per-question rationale or source;
- career relevance;
- a scale ID;
- stage eligibility;
- a reviewed similarity group;
- change history.

**Also confirmed:**
- **Closed schema.** The validator rejects the extra R2.1 fields, for example `UNKNOWN_FIELD … similarityGroup`.
- **No reviewed similarity groups.** No question carries one: 171 have their own singleton group and 49 use an auditor-proposed group.
- **Correction (sprint, 2026-12-19).** The contract already has two optional fields this section did not mention: `metadata.enemyGroup` (a similarity group that overrides the auditor's proposed clusters) and `metadata.reviews[]` (reviewer, role, decision, date). Both are validated; no bank item uses either today. A field named `similarityGroup` is still rejected. See `docs/v2/V2_QUESTION_RECORD_SCHEMA_PROPOSAL.md`.

### 1.3 What is already completed

- **Release gate.** Student mode admits only `expert_reviewed` questions (0 today). Draft questions and diagnostics require `--dev-demo`.
- **Provisional scoring rules.** The R2.1 count-based status rule (D1), career-band rule (D6), single-answer sensitivity (D5) and report flags (D4) are implemented as **provisional** rules. There are no numeric career scores.
- **Separation of evidence.** Only interest-domain answers affect career groups. Thinking, work-style, learning and experience answers are notes or information only. This is tested.
- **Honest reporting.** Missing is never treated as negative; single-answer results are qualified; uniform answers give "no clear preference"; careers that share evidence are named.
- **Transparency.** The full `--explain` trace, 10 deterministic scenarios, an algorithm guide, an output audit and a demo checklist.

### 1.4 Status of the earlier decision brief

`docs/v2/V2_OWNER_DECISION_BRIEF.md` was written before the adaptive engine existed. Several of its "code against blueprint" contradictions (section 5.4) now apply only to the **older fixed-form path** (`src/v2/cli/main.ts`, `calculation/`, `matching/`):
- the experimental 0–100 numbers;
- the 72- and 86-question forms;
- pair text driven by constructs.

That path is still in the repository behind `--dev-demo`. The adaptive engine implements D1, D6, D5, D4, D2 and replay **provisionally**. None of these rules is approved.

---

## 2. Remaining question-bank work

### 2.1 New questions (134, or 157)

| Work package | Count | Blocked by | Notes |
|---|---|---|---|
| Interest ratings | 90 (6 per domain) | #6, #2/#14, #3, #9, RD-7, #10/RD-5 | C6 asks for at least 1 scenario-framed rating per domain; today none is scenario-framed |
| Interest reserve | 17 | #2 | Purpose undecided; do not write until #2 is decided |
| Contrastive scenarios | 16 (P1–P8 × 2) | #11, #16, RD-9, #10/RD-5, #5/RD-3 | P8 (Product Management against 13 careers) cannot be covered by 2 two-sided questions as specified; an expert must resolve this |
| Thinking ratings | 8 (1 per construct) | #6 | Today each construct is asked at most once per session (cap 1) |
| Learning willingness | 1 | #6 | Current items use a self-description scale, not S-LEARN |
| Experience checklist | 2 | #13 | The response contract cannot record a checklist yet |
| Distinct similarity groups | up to +23 | Expert judgement | 157 instead of 134 if pools must not contain near-duplicates |

### 2.2 Remediation of the existing 220 (no rewording without approval)

- **Scales (#6).** Facets and learning items use a self-description scale. R2.1 specifies bipolar (S-BIP) and S-LEARN scales, and the decision brief estimates that 41 questions may need rewording.
- **Near-duplicates.** 24 clusters were flagged by the audit. Reviewers must confirm the similarity groups.
- **Pole orientation.** The `output_visibility` facet pole is oriented the other way round from R2.1.
- **Overlap inside designated pairs.** For example, `int_automation_reliability_3` and `int_quality_testing_3` (P7).
- **One-sided work-style items.** An all-agree student leans to the high pole of all 6 facets (audit L-1).
- **The 34 unplaced items.** Retire with reasons (RD-11), revise into contrastive scenarios (RD-9), or keep as reference.
- **Record completion.** Every record needs rationale, career relevance (RD-13), scale ID, stage eligibility, similarity group, semantic version (RD-12) and lifecycle history (C11, RD-6).

### 2.3 Writing standard for every new or revised question

Proposed, to be confirmed by experts as the C10 critical criteria:
- **Plain English** for a beginner. No programming knowledge assumed; jargon explained or avoided.
- **One idea per question.** No double-barrelled stems ("and" joining two activities).
- **No leading wording** and no right or wrong answer. Interests and preferences only; never ability or personality judgements.
- **One primary target per item** (#9), and a distinct similarity group within its pool.
- **Context:** at least one scenario-framed item per domain, if #3 is approved, set in situations familiar to college students.
- **Balance:** each domain pool has the same size, and both work-style poles are represented once #6 is decided.
- **No invented sources.** Rationale is written by the author; "source" names the R2.1 slot and the design document, never a research citation unless the citation is real and checked.

### 2.4 Proposed item record

This extends the current contract and needs RD-6, RD-12 and RD-13.

| Field | Content |
|---|---|
| `id` | Existing repository IDs kept (RD-12 [REC]) |
| `text`, `type`, `options` / `scaleId` | Wording; type; options or a registered scale with class map (#6) |
| `target`, `pole`, `channel` | Construct or domain measured; evidence channel (career evidence / descriptive / report-only) |
| `careerRelevance` | Derived from the profiles at build time, not stored (RD-13 [REC]) |
| `interpretation` | Class map (H/M/L) or "descriptive only" |
| `rationale`, `source` | Why the item exists; the R2.1 slot it fills |
| `similarityGroup`, `stageEligibility`, `stemStyle` | Reviewer-confirmed group; stages; plain or scenario |
| `lifecycle` + `history[]` | C11 states (draft → content-reviewed → expert-reviewed → pilot-tested), each with date, reviewer role and change note |
| `version` | Semantic version |

---

## 3. Unresolved assessment-design decisions

Numbers refer to `docs/v2/V2_OWNER_DECISION_BRIEF.md`, section 1.2. "Current" is what the prototype does today, provisionally. **No entry below is decided.**

### 3.1 Career-domain definitions and profiles (#10, RD-5, #11)

- **Problem.** Core and supporting domains and facet poles come from `careerConfig.ts`. The brief found 6 careers whose supporting domains differ from R2.1 E2. Nothing has been reviewed by experts.
- **Approaches.**
  - (a) Use R2.1 E2 as the single source and send it to experts.
  - (b) Keep the repository table and send it to experts.
- **Trade-offs.**
  - (a) Matches the blueprint, but the code changes.
  - (b) No code change, but it departs from the blueprint.
- **Evidence needed.** Practitioner review of each career's core activities.
- **Approval.** Anna: choose the source. Experts: review the content.

### 3.2 Question-to-domain mapping (#9, #3)

- **Problem.** Each item scores one primary target. Scenario-framed ratings are not yet allowed for in the contract.
- **Approaches.**
  - (a) Primary-target-only.
  - (b) Allow secondary targets.
- **Trade-offs.**
  - (a) Simple and auditable, but uses less information.
  - (b) Uses more information, but brings weights back in.
- **Evidence needed.** Expert mapping review; pilot item-domain correlations.
- **Approval.** Anna (#9, #3).

### 3.3 Evidence aggregation (#25, #6)

- **Problem.** D1 counts answer classes by plurality. The class map (4–5 → H, 3 → M, 1–2 → L) depends on the scale decision.
- **Approaches.**
  - (a) Keep D1.
  - (b) Use thresholds on proportions.
  - (c) Item response theory scoring after pilot data exist.
- **Trade-offs.**
  - (a) Transparent and needs no data, but its rules are arbitrary until checked.
  - (b) Needs justified thresholds.
  - (c) Needs a large pilot sample.
- **Evidence needed.** Cognitive testing of the anchors; pilot distributions.
- **Approval.** Anna (#25, #6).

### 3.4 Career-band rules (#25, #4, #7, #8, #24)

- **Problem.** The bands use the least supportive core area. "Stronger" needs at least 2 high answers per core area. The band names and the low-differentiation note have not had cognitive testing.
- **Approaches.**
  - (a) Approve the D6 table.
  - (b) Change the thresholds, for example "stronger" at 3 high answers.
  - (c) Fewer bands.
- **Trade-offs.**
  - (a) Already implemented and tested.
  - (b) Needs more questions per domain.
  - (c) Simpler, but less informative.
- **Evidence needed.** Cognitive interviews on how students read the band names; pilot band stability.
- **Approval.** Anna; wording through cognitive testing.

### 3.5 Adaptive selection and stage budgets (#1, #23, #12, #19–#22, D-12)

- **Problem.** The prototype runs Configuration A (10 × 5) with seeded deferral of 5 domains. R2.1 and the auditor recommended B (15/14/7/7/7). With consistent answers, sessions use 47–50 questions and students share most of them (D-12).
- **Approaches.**
  - (a) Approve A.
  - (b) Approve B (no deferral of domains).
  - (c) Turn the low-answer re-check off (about 41 questions; more variation between students).
- **Trade-offs.**
  - B screens every domain up front, at the cost of a longer fixed part.
  - Turning the re-check off (c) shortens sessions but gives single-answer lows no second look.
- **Evidence needed.** A synthetic comparison of A and B (can run now); later, pilot completion rates and timing.
- **Approval.** Anna.

### 3.6 Missing and "not tried yet" evidence (RD-7, D5)

- **Problem.** "Not tried yet" is offered on interest questions only, and the band rule treats it like a middle answer ("worth exploring").
- **Approaches.**
  - (a) Keep it.
  - (b) Treat it as missing ("not enough answers").
  - (c) Offer it on more question types.
- **Trade-offs.**
  - (a) Encourages exploration.
  - (b) Is stricter, but hides inexperience.
  - (c) Risks ambiguity.
- **Evidence needed.** Cognitive interviews: what students mean by "not tried yet".
- **Approval.** Anna.

### 3.7 Single-answer weak signals (#25, D5)

- **Problem.** A single answer can place a career in "less reflected"; the report calls this a weak signal. Leading results from one answer are shown as "early signs".
- **Approaches.**
  - (a) Keep, with labels.
  - (b) Require 2 answers before any band other than "not enough answers".
- **Trade-offs.**
  - (b) Is more cautious, but leaves more careers unresolved after an early stop.
- **Evidence needed.** Pilot: how often single-answer results change on retest.
- **Approval.** Anna.

### 3.8 Full Stack against Frontend and Backend (#11, #16, RD-9, P5, P6)

- **Problem.** These careers share core domains. Full Stack is conjunctive (needs both). With no contrastive questions, the three cannot be separated.
- **Approaches.**
  - (a) Write the P5 and P6 contrastive scenarios and decide how they are used: as tie-break notes only, or as evidence.
  - (b) Report them as one family.
- **Trade-offs.**
  - (a) Needs new rules, and possibly weights, which must not be invented.
  - (b) Is honest, but less specific.
- **Evidence needed.** Expert attestation that each scenario separates the pair; pilot discrimination.
- **Approval.** Anna, then experts.

### 3.9 Thinking and work-style interpretation (#5, #6, RD-3)

- **Problem.** These are notes only. Work-style items are one-sided, and agreement bias is visible. Each thinking note rests on one answer.
- **Approaches.**
  - (a) Bipolar scale items (S-BIP).
  - (b) Balanced high and low items with an acquiescence check.
  - (c) Drop work-style notes from the student report until reviewed.
- **Trade-offs.**
  - (a) Rewording.
  - (b) More items.
  - (c) Less information.
- **Evidence needed.** Expert review; pilot factor structure.
- **Approval.** Anna (#5, #6).
- **Separately:** the older fixed-form path still lets constructs influence pair text (RD-3), and Anna must decide whether to restrict it.

### 3.10 Early stopping and release conditions (#22, #14, RD-6, RD-1, RD-2, #15)

- **Problem.**
  - There is no "offer to finish" by default.
  - "320 approved" is not defined.
  - The older path still has experimental numbers (RD-1) and longer forms (RD-2).
- **Approaches.**
  - Define "approved" as `expert_reviewed`, or as `pilot_tested`.
  - Set the offer threshold.
  - Remove or retain the old path.
- **Trade-offs.**
  - The stricter release definition delays student use.
  - Removing the old path deletes tested code; it should be archived, not deleted.
- **Evidence needed.** Ethics and data-protection guidance for pilots; expert sign-off criteria (#15).
- **Approval.** Anna.

### 3.11 Question-bank allocation (#2, #13, RD-11, RD-12, RD-13)

- **Problem.** The 213/48/36/6/17 allocation, the 17 reserve slots and the fate of the 34 unplaced items are undecided.
- **Approaches.**
  - (a) Approve the R2.1 allocation as provisional.
  - (b) Reduce the target, for example to fewer interest items per domain if the pilot shows that is enough.
- **Trade-offs.**
  - (a) Matches the blueprint.
  - (b) Less writing, but needs evidence first.
- **Evidence needed.** Pilot item statistics (later).
- **Approval.** Anna.

### 3.12 Repository and process decisions

- **RD-10.** The R2.1 blueprint itself is **not in the repository**. Every R2.1 reference rests on a document Anna holds. Bringing it into `docs/` needs Anna's approval and the file.
- **RD-4.** Going back to change answers in adaptive stages.
- **#17, #18.** Appear closed; Anna to confirm.

---

## 4. Expert-review requirements

| Review | Who (role, not named) | Input | Output |
|---|---|---|---|
| Career profiles and facet poles (#10) | Industry practitioners per career family; a careers-guidance professional | Profile table, career guide text | Accepted or revised profiles with reasons |
| Contrast pairs and scenarios (#11, RD-9) | The same practitioners | Pair list; draft scenarios | Attestation that each scenario separates its pair |
| Scales and anchors (#6) | Psychometrician or survey methodologist | Scale registry, class maps | Approved scales |
| Item content (all 320) | Two or more independent reviewers (content, language level, fairness and inclusion) | Item records with rationale | Per-item verdict (accept / revise / retire), similarity group, C11 history entry |
| Critical criteria (C10) | Psychometrician | Writing standard (2.3) | Approved checklist |
| Pilot design and analysis plan | Psychometrician; institutional ethics / data-protection contact | Section 5 | Approved protocol, sample sizes and thresholds (#15) |

**Rules:**
- Reviewer verdicts are recorded per item, with role, date and reason. Developers never set `expert_reviewed`.
- Disagreements are logged and resolved by a named process, not silently.

---

## 5. Psychometric validation plan (proposed; requires expert approval)

No validity, reliability, fairness or predictive claim is made before the matching evidence exists. Sample sizes and pass thresholds are **not** set here: they must be set with a psychometrician before data collection (#15, Document H #18–#19).

| Step | Purpose | Method (to be confirmed) | Needs | Claim allowed afterwards |
|---|---|---|---|---|
| 1. Expert content review | Content validity | Independent ratings of relevance and clarity per item; agreement recorded | Expert panel | "Content reviewed by experts" (per item) |
| 2. Cognitive interviews | Students understand items, anchors, "not tried yet", band names and the report | Think-aloud and probing with intended students, in rounds; revise and retest | Consent; a small diverse student group | "Wording tested with students" |
| 3. Pilot (fixed forms, CL-22) | Item and scale statistics | Fixed forms first, so every item gets enough answers; adaptive sessions later | Ethics approval, consent, data-protection plan, pre-registered analysis | Descriptive statistics only |
| 4. Reliability | Consistency of domain evidence | Internal consistency per domain (e.g. omega or alpha) on fixed forms; classification consistency of bands | Pilot data | "Reliability estimated at X in sample Y" |
| 5. Construct validity | Domains, constructs and facets behave as intended | Item–domain correlations; factor analysis; convergent and discriminant checks against an established interest measure, if one is licensed | Pilot data; possibly a licensed comparison instrument | Limited, sample-specific statements |
| 6. Fairness / DIF | Items work the same across groups | DIF analysis by gender, language background, prior computing access and other groups set by the ethics review | Adequate group sizes | "No DIF detected / items flagged" |
| 7. Test–retest | Stability of bands | Retest after a short interval with consent | Returning participants | Stability estimates; interests are expected to change over longer periods |
| 8. Usefulness | Does the report help exploration? | Student and adviser feedback; comprehension checks; misreading rate of band names | Pilot participants | "Found useful / misunderstood by …" |
| 9. Predictive claims | Not planned | Long-term follow-up would be needed | Years of data | **None.** The product must not claim to predict career success |

**Data protection.** The prototype stores nothing today. Any pilot needs:
- a consent process;
- data minimisation (no names in response data);
- secure storage;
- a retention limit;
- institutional approval.

None of these is in place.

---

## 6. Technical implementation tasks

Each task names its gate. **No task changes scoring, adaptive rules or question content without the listed approval.**

| # | Task | Gate | Can start now? |
|---|---|---|---|
| T1 | **Decision record.** A `docs/V2_DECISION_RECORD.md` template where Anna records each decision with date, choice and reason; the code reads nothing from it | None | **Yes** |
| T2 | **Item-quality audit (read-only).** Report double-barrelled stems, jargon terms, sentence length / reading level, near-duplicate pairs and pole balance for the 220 items; no wording changes | None | **Yes** |
| T3 | **Expert-review packet export.** Generate reviewer sheets (items, profiles, pairs, scales) with empty verdict columns; output only | None | **Yes** |
| T4 | **Synthetic stage-configuration comparison.** Run A against B, and the re-check on against off, on the existing engine; report session length, overlap between students and single-answer rates. Synthetic evidence for #1 and D-12, not student evidence | None | **Yes** |
| T5 | **Contract migration.** C9 fields, C11 lifecycle with history, semantic versions, scale registry, experience checklist, rating "not tried yet"; open the closed schema in a versioned way | RD-6, RD-7, RD-12, RD-13, #3, #6, #13, #14 | No |
| T6 | **Metadata back-fill** for the 220 (no rewording), with *proposed* similarity groups marked unreviewed | T5 | No |
| T7 | **Scoring changes**, only if Anna changes #25/#6/#9 | #25 etc. | No |
| T8 | **Stage configuration**, if B is chosen (`CONFIG_B` already exists in `policy.ts`) | #1, #23 | No |
| T9 | **Contrastive scenarios in selection and report** | #11, #16, RD-9 | No |
| T10 | **Older fixed-form path:** archive or restrict the experimental numbers, long forms and construct-driven pair text | RD-1, RD-2, RD-3 | No |
| T11 | **Lifecycle tooling:** record reviewer verdicts into item history; the release gate reads the bank lifecycle only | T5, #14 | No |
| T12 | **Pilot build:** fixed forms, consent screen, export of anonymous responses, analysis scripts | Pilot protocol approved | No |

### 6.1 Task status after the completion sprint (2026-12-19)

Nothing was committed. Every new file is untracked on `v2/development`; HEAD is still `b87669a`.

| # | Status | Output |
|---|---|---|
| T1 | **Not started.** A template is easy, but the decisions themselves are Anna's | — |
| T2 | **Done** (read-only) | `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`; `node src/v2/cli/questionQualityAudit.ts` |
| T3 | **Done** (materials only; no review has happened) | `docs/v2/V2_EXPERT_REVIEW_GUIDE.md`, `V2_EXPERT_REVIEW_WORKFLOW.md`, `V2_EXPERT_QUESTION_REVIEW_SHEET.md`, `V2_CAREER_PROFILE_REVIEW_SHEET.md`, `V2_PSYCHOMETRIC_REVIEW_SHEET.md`; `node src/v2/cli/reviewSheets.ts` |
| T4 | **Done** (synthetic evidence only) | `docs/v2/V2_ADAPTIVE_DESIGN_COMPARISON.md`; `node src/v2/cli/designComparison.ts --runs 40` |
| — | **Done** (planning only) | `docs/v2/V2_QUESTION_BANK_COMPLETION_PLAN.md`: classification of the 220 and 117 DRAFT proposals, none in the bank |
| — | **Done** (planning only) | `docs/v2/V2_EVIDENCE_AND_RESEARCH_REGISTER.md` |
| T5 | **Proposal only, not implemented**; gated as before | `docs/v2/V2_QUESTION_RECORD_SCHEMA_PROPOSAL.md` |
| T6–T12 | **Not started**; gated as before | — |
| Expert review, cognitive interviews, pilot, validation | **BLOCKED — HUMAN INPUT REQUIRED** | Materials are prepared; no reviewer, student or data exists |

The handover is `docs/archive/V2_FINAL_STATUS_AND_HANDOVER.md`.

All tasks keep:
- V1 unchanged;
- the checkpoint `b87669a`;
- the student release gate;
- the separation of career evidence from descriptive information;
- the existing tests. Any test change is disclosed and kept at least as strict.

---

## 7. Dependencies and risks

```
Anna decisions (#25 #6 #2/#14 #10/RD-5 #1/#23 #5/RD-1/RD-3 ...)
   ├─► T5 contract ─► T6 back-fill ─► T11 lifecycle tooling ─┐
   ├─► question writing (134-157) ─► expert content review ───┼─► cognitive interviews ─► pilot ─► analysis ─► release decision
   └─► T7-T10 engine changes (only where decisions differ) ───┘
T1-T4 can run now, in parallel, and feed the decisions.
```

| Risk | Effect | Mitigation |
|---|---|---|
| Decisions delayed | All writing and contract work waits | T1–T4 now; prioritise the 6 decisions in brief section 1.1 |
| Scale decision (#6) forces rewording | Up to 41 existing items rewritten; reviews redone | Decide #6 before any new writing or review |
| Expert availability | Review is the critical path for 320 items | Review in batches by domain; start with profiles and pairs |
| Distinct similarity groups | Target rises from 134 to 157 | Reviewers decide groups early |
| P8 design gap | Product Management contrasts cannot be specified | Expert decision before writing P8 scenarios |
| Shared-evidence careers | Frontend / Backend / Full Stack remain inseparable | Contrastive scenarios, or a "family" report |
| Pilot access and ethics | No reliability, validity or fairness evidence without it | Start ethics and data-protection planning early |
| Small or unrepresentative pilot | DIF and reliability can't be estimated | Sample sizes set with a psychometrician beforehand |
| Scope creep into weights or IRT | Invented numbers | No numeric rule without approval and data |
| Blueprint not in the repository (RD-10) | Traceability depends on an external file | Add R2.1 to `docs/` with approval |

---

## 8. Acceptance criteria for final completion

Final completion means the product may be offered to real students. **Every** criterion below must hold.

1. **Decisions recorded.** Every decision in section 3 has a dated choice in the decision record. No provisional rule remains in the student path.
2. **Bank complete.**
   - The coverage checker shows every slot filled under the approved allocation, with distinct reviewer-confirmed similarity groups.
   - No placeholder or generated item is counted.
3. **Records complete.** Every released item has a full record (section 2.4), including lifecycle history.
4. **Expert review.** Every released item is at the approved release status (#14), set only by recorded reviewer verdicts. Profiles, poles, pairs and scales have been reviewed.
5. **Cognitive testing.** Items, anchors, band names and the report wording have been tested with students and revised. The issues found are logged and resolved.
6. **Pilot.** Completed under an approved protocol with consent and data protection. Reliability, construct and DIF analyses have been reported against thresholds set **before** the analysis. Flagged items have been revised or removed.
7. **Software.**
   - All tests pass; typecheck, lint and build pass; V1 is unchanged.
   - The release gate admits only approved items.
   - The 50-question cap holds.
   - The engine output is reproducible from the log.
8. **Reporting.**
   - Claims in the report and the documentation match the evidence: what was measured, in which sample, with which limits.
   - No prediction of career success.
9. **Owner sign-off.** Anna signs off on release, with the evidence above attached.

---

## 9. Phase-by-phase execution order

No calendar dates are given. Durations depend on decision speed, expert availability and pilot access, which are not yet known.

| Phase | Work | Needs | Exit |
|---|---|---|---|
| **0. Preparation (now)** | T1 decision record (not started); T2 item-quality audit (**done**); T3 review packets (**done**); T4 synthetic configuration comparison (**done**); RD-10 request for the blueprint (not started; Anna) | Nothing beyond this roadmap's approval | Anna has evidence for the priority decisions |
| **1. Priority decisions** | Anna decides #25 (with #4, #7, #8), #6, #2/#14, #10/RD-5, #1/#23, #5/RD-1/RD-3 | Phase 0 material | Recorded decisions |
| **2. Contract and metadata** | T5, T6; T8/T10 if the decisions require | RD-6, RD-7, RD-12, RD-13, #3, #13 | Validator and coverage checker pass; tests stay green |
| **3. Expert review of the foundations** | Profiles, poles, pairs, scales, C10 checklist | Experts engaged | Reviewed foundations |
| **4. Question writing and remediation** | Write the 134–157 missing items to the standard; revise existing items as the decisions require; author rationale | Phases 1–3 | Coverage checker full at `draft` |
| **5. Expert content review of all items** | Per-item verdicts; similarity groups; T11 tooling | Phase 4 | Items at the approved release status |
| **6. Cognitive interviews** | Rounds with students; revise wording | Ethics / consent | Logged issues resolved |
| **7. Pilot and analysis** | T12; fixed forms; pre-registered analysis | Approved protocol | Reliability, validity and DIF report |
| **8. Final revisions and release decision** | Act on the pilot results; re-run the full verification; Anna's sign-off | Phase 7 | The section 8 criteria are met |

---

## 10. Recommended next step [REC]

1. **Anna:** approve this roadmap as the working plan, or amend it.
2. **Developer, in parallel and with no approval needed beyond (1):** start **T2, the read-only item-quality audit**, then T3 and T4. These give Anna and the experts evidence for the priority decisions without changing any question, rule or test.
3. **Anna:** schedule the six priority decisions (section 3; brief section 1.1).

No major implementation (contract migration, question writing or engine changes) starts before those decisions are recorded.
