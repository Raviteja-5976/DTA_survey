# DevTrack V2: expert review workflow

**For:** Anna, who coordinates the review, and the reviewers
**Status:** proposed process, **BLOCKED — HUMAN INPUT REQUIRED.** Anna must approve the process, recruit the reviewers and set the agreement rules. Nothing below has started.

---

## 1. Roles

| Role | Responsibility | Minimum (to be confirmed by Anna) |
|---|---|---|
| **Coordinator** (Anna or delegate) | Invites reviewers, assigns IDs, distributes sheets, keeps the disagreement log, records final outcomes | 1 |
| **Career practitioners** | Career profile sheet; relevance of interest items in their area; contrast scenarios | At least one per career family. The number per family is Anna's decision |
| **Careers-guidance professional** | Suitability of the whole questionnaire and report for beginners | Number set by Anna |
| **Language and accessibility reviewer** | Clarity, reading level, second-language readers, disability access | Number set by Anna |
| **Fairness reviewer** | Bias, stereotypes, unequal prior access | Number set by Anna |
| **Measurement specialist** | Psychometric review sheet; agreement rules; pilot design | At least 1 |
| **Development team** | Applies agreed changes, records history, regenerates sheets. **Never records an expert decision** | — |

## 2. Steps

| Step | Who | Input | Output | Gate |
|---|---|---|---|---|
| 0 | Anna | Roadmap; this workflow | Approved process, reviewer list, agreement rule, timeline | Anna |
| 1 | Measurement specialist | Psychometric sheet | Decisions on scales (#6), agreement rule, critical criteria (C10) | Before item review |
| 2 | Practitioners + guidance professional | Career profile sheet | Agreed profiles and contrast pairs (#10, RD-5, #11) | Before item review of interest items |
| 3 | Content, language and fairness reviewers (each one independently) | Question sheet, in priority order P1 → P5 | One completed sheet per reviewer | — |
| 4 | Coordinator | All sheets | Merged table; list of items without agreement → disagreement log | — |
| 5 | Reviewers (a discussion meeting) | Disagreement log | A resolution for each logged item, or "unresolved" | — |
| 6 | Development team | Agreed revisions | Revised wording as **new versions**, with a history entry naming the review round. **Status stays draft** | — |
| 7 | Reviewers | Revised items only | Second-round verdicts | — |
| 8 | Anna | Merged outcomes | Items recorded as `expert_reviewed` (decision #14), with reviewer IDs, dates and round | Anna |
| 9 | — | Reviewed items | Cognitive interviews (separate protocol) | Ethics / consent |

## 3. Agreement rule (to be set in step 1)

**No rule has been set.** This document does not set any number. The measurement specialist and Anna decide, before reviewing starts:
- how many independent reviewers each item needs;
- what counts as agreement (for example, whether every reviewer must accept, or a majority);
- whether an agreement statistic is calculated, and what it would be used for;
- what happens to items where reviewers agree to retire them.

## 4. Record keeping

**Each verdict must be traceable to:**
- reviewer ID;
- role;
- date;
- review round;
- item ID and item version;
- decision (A / R / X / ?);
- rationale.

**Who records what.**
- The development team never fills in a decision column.
- A status change to `expert_reviewed` can only be made from Anna's recorded outcome. The question record format for this is proposed in `docs/v2/V2_QUESTION_RECORD_SCHEMA_PROPOSAL.md`.

## 5. Disagreement log (template)

| Log # | Item / profile ID | Version | Reviewer IDs involved | Positions (short) | Discussion date | Resolution | Resolved by | Status (open / resolved / escalated to Anna) |
|---|---|---|---|---|---|---|---|---|
| D-001 | | | | | | | | |
| D-002 | | | | | | | | |

**Rules for disagreements**
- A disagreement with the **developer audit** is not a disagreement between reviewers. Note it on your sheet; it does not need the log.
- Unresolved items stay `draft` and are excluded from student release.
- Anna decides escalated items and records the reason.

## 6. Sign-off record (template)

| Round | Items reviewed | Reviewers (IDs) | Accepted | Revised | Retired | Unresolved | Coordinator sign-off (name, date) | Anna sign-off (date) |
|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | |

## 7. What must not happen

- A developer sets or implies expert approval.
- Question text is changed without a version and history entry.
- Disagreements are settled by overwriting a reviewer's sheet.
- Items are presented to real students before the release status Anna approves (#14) is reached. The software's release gate already blocks draft items in student mode.
