# DevTrack V2: question record schema proposal (backward compatible)

**For:** Anna (decisions RD-6, RD-12, RD-13, #13, #14) and the developer who would implement task T5
**Status:** PROPOSAL. **Nothing has been implemented.** The production contract, validators and data are unchanged.

---

## 1. What the current contract already supports (verified)

Source: `src/v2/contract/questionTypes.ts` and `src/v2/config/questionBankValidator.ts`.

| Need | Current support | Used by the 220 questions? |
|---|---|---|
| Rationale | `rubric.purpose` (required string) and `rubric.keyingRationale` | Yes, but every item has the generic text "PROVISIONAL sample item … Interest in X" |
| Option rationale | `options[].rationale` (required) | Yes, as short phrases |
| Similar-question groups | `metadata.enemyGroup` (optional). The adaptive item model uses it in preference to the proposed clusters; the form validator blocks two items of one group on a form | **No item sets it**: the engine falls back to `PROPOSED_SIMILARITY_CLUSTERS` |
| Reviewer records | `metadata.reviews[]`: `{ reviewerId, role: content \| language_fairness \| approver, decision: approved \| changes_requested, date }`; the validator rejects a reviewer who is also the author (`REVIEWER_IS_AUTHOR`) | No item has reviews |
| Review status | `metadata.status`: `draft \| reviewed \| active \| retired` | All `draft` |
| Versioning | `metadata.version`: a positive integer | All 1 |
| Career relevance | Not stored. Derived from the profiles at run time (R2.1 RD-13 option) | — |
| Evidence provenance and source | Not supported | — |
| Revision history | Not supported | — |
| Stage eligibility, stem style, scale ID | Not supported. The item model derives eligibility; overrides are only for tests | — |

The schema is **closed**: unknown fields are rejected (`UNKNOWN_FIELD`). This protects data quality and is kept.

## 2. Gaps

1. **No path to `expert_reviewed`.**
   - The adaptive item model maps `reviewed` and `active` to `content_reviewed`, and never higher (RD-6, PROPOSED, `items.ts`). So the student release mode cannot present any item from bank data alone. This is correct and safe today.
   - It also means that recording real expert approvals needs a contract change.
2. **`status: "reviewed"` needs no review records.**
   - The validator accepts `reviewed` or `active` even with an empty `reviews` list.
   - This cannot reach students, because of gap 1. But it does let an item be labelled "reviewed" without evidence.
   - The R2.1 freeze spec proposes a rubric gate: two independent rubric scores before `content_reviewed`. Its criteria are an expert decision (C10).
3. **No history.** Wording changes overwrite the text and cannot be traced.
4. **No provenance.** There is no field for "which R2.1 slot or design document this item fills".
5. **Experience checklist (#13).** The type system has no multi-select experience item.

## 3. Proposal (version 2 of the record, added alongside version 1)

**How the change stays backward compatible.**
- **Version tag.** A bank with `schemaVersion` set to the current value is validated exactly as today. A bank declaring the new version uses the extended validator.
- **Optional fields.** Every new field is optional under the new version, so the 220 items validate unchanged after a mechanical version bump.
- **Required fields.** A field becomes required only through an explicit lifecycle gate. For example, an item can be `expert_reviewed` only if its history holds the matching approvals.

| Field | Type | Rule | Decision needed |
|---|---|---|---|
| `metadata.lifecycle` | One of `draft, content_reviewed, expert_reviewed, cognitively_tested, pilot_ready, pilot_analyzed, operational, revision_needed, retired` | Replaces `status` under the new version; the old `status` remains readable | RD-6 |
| `metadata.history[]` | `{ version, date, actor (reviewer ID or "author"), role, event: created \| revised \| reviewed \| status_change \| retired, decision?, rationale, round? }` | Append-only. Each status above `draft` must be supported by history events from reviewers with the required roles. The number of reviewers is set by Anna and the measurement specialist | RD-6, #14 |
| `metadata.semver` | `MAJOR.MINOR.PATCH` | A wording change bumps the version and sends the item back to `draft` | RD-12 |
| `metadata.similarityGroup` | String | An alias of `enemyGroup`; set only from reviewer-confirmed groups | Reviewer process |
| `metadata.source` | `{ slot: <R2.1 slot id>, document: <path>, note }` | Provenance; no citations unless verified | RD-10 |
| `rubric.rationale` | String | Item-specific reason, replacing the generic purpose text | — |
| `metadata.stemStyle` | `plain \| scenario` | Supports C6 | #3 |
| `scaleId` | A reference to a scale registry | The registry holds anchors and class maps | #6 |
| `type: "experience_checklist"` | New question type with options and "none yet" | A new response type is also needed | #13 |

**Not stored:**
- **career relevance**, which stays derived from the profiles (RD-13 option a), to avoid two sources of truth;
- **expert approvals entered by developers**: the tooling would record a history event only from a review sheet entry.

## 4. Migration requirements

1. Anna decides RD-6, RD-12, RD-13, #13 and #14.
2. Add the new types and the validator for the new version. The old-version tests stay unchanged, and new tests cover each rule (including one proving that an item cannot claim `expert_reviewed` without history).
3. Mechanical migration of the 220 items:
   - `status: draft` becomes `lifecycle: draft`;
   - `version: 1` becomes `semver: 1.0.0`;
   - `history` gets one `created` event;
   - **no wording changes**.
4. The item model reads `lifecycle` directly. The release gate is unchanged: student mode needs `expert_reviewed`.
5. Re-run the coverage, quality and design-comparison tools. The counts must be identical apart from the new fields.

## 5. Why nothing was implemented now

Even an "optional" new field set would change the production data format, and every lifecycle rule embodies RD-6 and #14, which are undecided. There is one safe change that would reject none of the 220 items: requiring an approved review record for `status: "reviewed"`. But it would fix the meaning of "reviewed", which is part of RD-6, so it is left for Anna's decision.
