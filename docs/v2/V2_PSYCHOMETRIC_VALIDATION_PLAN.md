# DevTrack V2: psychometric validation plan (DRAFT)

**Status:** DRAFT plan, 2026-12-20. **No validation has been carried out.** DevTrack V2 has no evidence of reliability, validity, fairness or predictive accuracy, and must not be described as having any.
**Who approves it:** a qualified measurement specialist, together with Anna. Every method below is a candidate for the specialist to accept, change or reject (open item PV-1 in §8). No thresholds are set here, because thresholds without a research basis would be invented.

**What is being validated.** The claim to be tested is narrow: *the session describes a student's current interests, across 15 technology areas, accurately enough to suggest which of 16 directions are worth exploring.* DevTrack does not claim to measure ability, aptitude or future success, and the validation must not test, or imply, such claims.

---

## 1. Features of the design that shape the analysis

- **Adaptive administration.** Students see different numbers of items per area (D2). Missing answers are partly *by design*, not random. Classical statistics that assume every item was answered (for example Cronbach's alpha computed on all items) do not apply directly.
- **Ordinal answers.** Answers are 5-point ratings, read as 3 classes (D1), plus "not tried yet" and skip.
- **Bands, not scores.** Career results are bands (D6) from a rule, not numbers. A rank-order validation of a score therefore does not apply.
- **Response-quality verdicts.** These come from a provisional rule (`docs/v2/V2_RESPONSE_QUALITY.md`).

## 2. Reliability

| Kind | Candidate approach | Data needed |
|---|---|---|
| Internal consistency per area | Estimated from a **fixed-form calibration administration** in which every student answers all items of an area. The candidate is ordinal coefficient omega; the specialist chooses. Not from adaptive sessions | A calibration sample answering the full set of items |
| Stability (test-retest) | The same students take the session twice, at an interval chosen by the specialist. Compare area statuses and career bands with agreement statistics suited to categories (for example weighted kappa) and report how often the top group changes | Linked pseudonymous retest (protocol §4) |
| Decision consistency | Proportion of students whose suggested directions (top group) are the same at retest | As above |
| Leave-one-out sensitivity | Already computed per career (D5) | Shown per report; aggregated in the pilot |

## 3. Construct validity

| Question | Candidate approach |
|---|---|
| Do the items of an area hang together and stay separate from other areas? | Factor-analytic approaches for ordinal data on the calibration sample, using models the specialist specifies in advance |
| Are thinking constructs and work-style facets distinct? (the audit flags possible overlap of analytical, logical and systematic thinking) | Same, plus expert review of content |
| Does interest relate to related measures as expected (convergent and discriminant)? | Correlations with an established interest inventory the specialist selects, if licensing and consent allow; expected patterns stated **before** the data is seen |
| Do students understand items as intended? | Cognitive interviews (pilot protocol §5) |

## 4. Career differentiation

- **Separation of careers that share answers.** Rates at which careers that share core areas are reported together (Frontend, Backend and Full Stack). These are expected to fall only after contrastive items exist (bank status §2.5).
- **Contrastive items.** Once they exist: do students who choose option A over B also rate A's area higher? This checks that the contrastive items measure what they claim.
- **Expert judgement.** Practitioners judge whether reports for real, consented students describe plausible directions. This is supporting evidence only.

## 5. Missing data

- **Rates.** Skip and "not tried yet" rates per item, per area and per position in the session (`pilotMetrics.items`).
- **Patterns.** Whether skips cluster on particular wording, which feeds into item revision.
- **Reporting.** Missing answers are reported, not imputed, in student reports: a skip is never counted as a negative. Any imputation in *research* analyses is specified in advance by the specialist.

## 6. Bias and fairness

- **Item level.** Differential item functioning analysis across consented groups, using methods suited to ordinal items. The specialist chooses the method and sets the flagging criteria in advance.
- **Report level.** Whether the distribution of response-quality verdicts and career bands differs across groups in ways the content does not explain. The response-quality rules must not flag one group's legitimate answering style more than another's.
- **Wording.** A language and fairness reviewer examines every flagged item.
- **Scope.** Fairness findings are reported **as found**, including null or inconclusive results.

## 7. Revising or retiring questions

These criteria are applied **after** the specialist has set the thresholds:
- a high skip or "not tried yet" rate that is not explained by content;
- frequent misunderstanding in cognitive interviews;
- weak fit to its area in the calibration model;
- differential functioning across groups;
- duplication.

Each change creates a new question version, which voids its earlier approvals (content hash) and needs new expert review.

## 8. Open items

| ID | Decision | Owner |
|---|---|---|
| PV-1 | Approve or replace every method in §2–§7, and set every threshold | Measurement specialist + Anna |
| PV-2 | Whether a fixed-form calibration administration is run before the adaptive pilot | Anna + specialist |
| PV-3 | Choice of external interest measure, if any (licensing, consent) | Specialist |
| PV-4 | Sample sizes for each analysis (pilot protocol §8) | Specialist |

## 9. What can be claimed, and when

| Evidence available | Allowed claim |
|---|---|
| Today (none) | "Exploratory prototype; not validated" (current wording in every report) |
| After the pilot (O1–O7 met) | "Students could complete it and understood it", with the figures |
| After the reliability and validity studies | Only the specific properties shown, with their limits |
| Never, without new evidence | Predicting success, measuring ability, or being "accurate" in general |
