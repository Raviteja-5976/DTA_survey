# DevTrack V2: psychometric review sheet

**For:** a measurement specialist (psychometrician or survey methodologist)
**Status:** for review. No item has expert review, cognitive testing or pilot data. Decision columns are empty on purpose. The development team has set **no** thresholds, sample sizes or coefficients, and asks you to advise on them.

**Background reading:**
- `docs/v2/V2_ALGORITHM_IMPLEMENTATION_GUIDE.md`, which describes the rules exactly;
- `docs/v2/V2_ADAPTIVE_DESIGN_COMPARISON.md`, the synthetic simulations;
- `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`, the developer audit;
- `docs/v2/V2_EVIDENCE_AND_RESEARCH_REGISTER.md`, the evidence status of each design choice.

## Reviewer record

| Field | Entry |
|---|---|
| Reviewer ID | |
| Qualifications / experience | |
| Date(s) | |
| Conflicts of interest | |

---

## 1. Measurement model as implemented (provisional)

| # | Design element | Current provisional implementation | Agree / Change / Unsure | Comment / recommendation |
|---|---|---|---|---|
| M1 | Interest response scale | 5-point unipolar "Not at all … Very much"; "Not tried yet" offered on interest items | | |
| M2 | Thinking, work-style and learning scale | 5-point "Not like me at all … Very much like me" (self-description). R2.1 specifies a bipolar scale (S-BIP) for work style (#6) | | |
| M3 | Class map | Categories 4–5 = High, 3 = Middle, 1–2 = Low (reversed for low-keyed items) | | |
| M4 | Area status (D1) | Count-based: H, M and L counts; plurality rules, with "mixed" when both H and L are present. No sums, means or weights | | |
| M5 | Career band (D6) | The least supportive core area decides; "stronger" needs every core area High with at least 2 High answers | | |
| M6 | Missing evidence | Skipped and "not tried yet" are never negative; "not tried yet" only → "worth exploring"; no answers → "not enough answers" | | |
| M7 | Single-answer results (D5) | Allowed; labelled as early signs / weak signals | | |
| M8 | Keying | All 90 interest, 40 thinking and 5 learning ratings are keyed high; work style is balanced 18 / 18. Agreement bias cannot be checked within the interest and thinking channels | | |
| M9 | Item format mix | Interest uses ratings only in the adaptive engine; 34 comparison, scenario and pick items are unused (RD-9, RD-11) | | |
| M10 | Descriptive channels | Thinking and work-style results are notes only, never affecting career groups | | |

## 2. Adaptive design

| # | Element | Current | Agree / Change / Unsure | Comment |
|---|---|---|---|---|
| A1 | Stage configuration | A (10 × 5) by default; B (15 / 14 / 7 / 7 / 7) available (#1) | | |
| A2 | Deferral under A | Seeded rotation (#23). Synthetic results show that a student who stops early may never be asked about their main area | | |
| A3 | Low single-answer re-check | On (#20). Off gives shorter sessions and far fewer second answers (synthetic) | | |
| A4 | Exposure | All typical synthetic sessions share the same 29 foundation items. Mean pairwise overlap between sessions ≈ 0.52 | | |
| A5 | Maximum length | 50 questions | | |
| A6 | Early stop / offer to finish | No default (#22) | | |
| A7 | Response-quality checks | None. Random answers produce about 3 "leading" directions in synthetic runs | | |

## 3. Questions for the specialist

1. Is a count-based categorical rule (M4, M5) defensible for an exploration tool before pilot data? What would you change?
2. Should interest and thinking items include low-keyed or bipolar items to allow an acquiescence check? How many?
3. Which scale would you recommend for work style (#6)?
4. How should "not tried yet" be modelled in analysis: missing, or a separate category?
5. Does a pilot need to use **fixed forms** first, so that every item collects enough responses? (The roadmap assumes yes.)
6. Which analyses would you pre-register for the pilot: reliability, factor structure, DIF, test–retest, band stability? Which group variables should the DIF analysis use?
7. What sample sizes and decision thresholds would you set for each analysis? (The team will not set these.)
8. Should the report detect implausible response patterns (all identical, random), and how?
9. Should "agreement" between content reviewers be quantified (for example with a content validity index), and with what decision rule?
10. Is test–retest stability of career bands a reasonable target? Over what interval?

## 4. Validation plan checklist

**BLOCKED — HUMAN INPUT REQUIRED.** Every item below needs your advice and Anna's approval.

| Step | Proposed method (to be confirmed) | Sample / threshold | Your recommendation |
|---|---|---|---|
| Expert content review | Independent ratings per item | To be set by you | |
| Cognitive interviews | Think-aloud and probing, in rounds | To be set by you | |
| Pilot (fixed forms) | All items administered on rotated fixed forms | To be set by you | |
| Reliability | Per area; classification consistency of bands | To be set by you | |
| Construct validity | Item–area correlations; factor analysis; convergent check with a licensed established interest measure, if one is available | To be set by you | |
| Fairness / DIF | By groups set with the ethics review | To be set by you | |
| Test–retest | Short-interval retest of bands | To be set by you | |
| Usefulness | Comprehension of the report; misreading rate of band names | To be set by you | |

## 5. Sign-off

| Decision | Recommendation | Date |
|---|---|---|
| Scales (#6) | | |
| Class map | | |
| Agreement rule for content review | | |
| Pilot design and analysis plan | | |
