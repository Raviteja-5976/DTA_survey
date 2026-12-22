# DevTrack V2: evidence and research register

**For:** Anna, the measurement specialist and expert reviewers
**Date:** 2026-12-19, baseline `b87669a`

**Purpose.** For each important design decision, this register records:
- what is implemented;
- what evidence exists;
- what that evidence does and does not support;
- who must review or approve it.

**Where the sources come from.**
- **Existing register.** Source IDs S01–S23 refer to the verified source register in `docs/v2/V2_RESEARCH_AND_MEASUREMENT_DECISIONS.md` §16, "Research provenance register" (title, authors, DOI and verification status are recorded there). This document adds no new claims about those sources.
- **One new source:** **S24**, Willis (2005), whose bibliographic details were confirmed on 2026-12-19.
- **R2.1 references.** "R2.1" refers to the owner's blueprint and freeze specification, which is held outside the repository (RD-10).

**Evidence-quality labels**

| Label | Meaning |
|---|---|
| **Standard** | A professional testing standard: a general principle, not specific to DevTrack |
| **Empirical (general)** | Published research on other instruments or populations; it does not test DevTrack |
| **Design document** | R2.1 or the repository's own design documents: these record decisions, not evidence |
| **Synthetic** | Repository simulations: software behaviour only |
| **None** | No evidence: an assumption awaiting research, expert review or pilot data |

> **No DevTrack-specific empirical evidence exists.** There is no expert review, no cognitive interview and no pilot data. Every row's "what it does not support" column should be read with that in mind.
>
> No reliability value, validity coefficient, sample size or pass threshold appears in this document, because none has been measured or approved.

---

## 1. Register

| # | Decision or construct | Current implementation | Existing source(s) | Evidence quality | What it supports | What it does **not** support | Expert review needed | Owner approval needed |
|---|---|---|---|---|---|---|---|---|
| E1 | Purpose: exploration, not selection or prediction | Report wording; no scores; limitations paragraph | S01 (use and interpretation principles); S02 (O\*NET IP is framed for exploration); S05 (interests relate to performance and persistence in general populations) | Standard; Empirical (general) | Exploration is a recognised use of interest inventories; interpretations must match the intended use | That DevTrack's results relate to success, persistence or satisfaction in any career | Careers-guidance professional | Yes: confirm the intended use statement |
| E2 | 16 career directions and their definitions | `careerConfig.ts`, `careerGuide.ts` | Design document (blueprint §2) | Design document | Internal consistency of the design | That the directions are distinct, complete or understood by students | **Yes:** practitioners (#10) | Yes (#10, RD-5) |
| E3 | 15 interest areas and the item-to-area mapping | Each rating maps to one area (#9) | Design document; S03 (method precedent: short interest scales checked by expert review and empirical evaluation) | Design document; Empirical (general, method only) | That checking area scales by expert review and then data is a recognised method | That DevTrack's areas are unidimensional, distinct or correctly mapped | **Yes** | Yes (#9) |
| E4 | Career profiles (core and supporting areas, facet tendencies) | `careerConfig.ts`; six careers differ from R2.1 E2 | Design document | Design document | — | That any profile reflects real work | **Yes:** practitioners | Yes (#10, RD-5) |
| E5 | Count-based status rule (D1) | Plurality of High / Middle / Low counts | R2.1 D1 | Design document | Transparency; no invented weights | That categories correspond to meaningful differences in interest | Measurement specialist | Yes (#25) |
| E6 | Career-band rule (D6) and band names | Least supportive core area; "stronger" needs at least 2 High answers per core area | R2.1 D6 | Design document | Auditability | That the bands are stable, or understood as intended | Measurement specialist; cognitive interviews | Yes (#25, #4, #7, #8, #24) |
| E7 | 5-point scales and class map | Interest: "Not at all … Very much"; others: "like me" | S18 (number of categories affects reliability and preferences in one study) | Empirical (general, context only) | That scale length is a design choice with measurement consequences | Any specific DevTrack scale, or the 4–5 / 3 / 1–2 class map | Measurement specialist | Yes (#6) |
| E8 | One-pole keying of interest, thinking and learning items | All keyed high; work style balanced 18 / 18 | S13, S14 (problems with reversed or negated items); S21 (Paulhus 1991, response bias) | Empirical (general) | That both acquiescence and reversed-item misresponse are recognised problems; mixed keying has costs as well as benefits | Which keying DevTrack should use | Measurement specialist | Yes (#6) |
| E9 | Forced-choice comparisons and contrastive scenarios | 14 `cmp` items unused; 16 contrastive slots empty | S08, S09 (ipsative data from classical forced-choice scoring; IRT remedies need calibration) | Empirical (general, method) | Caution: forced-choice data scored classically are ipsative | Any scoring use of DevTrack scenarios before calibration | Measurement specialist; practitioners attest the pairs | Yes (#11, #16, RD-9, RD-3) |
| E10 | Scenarios are not judgement-scored | Options are "equally acceptable"; descriptive only | S22 (situational judgement tests in selection relate to cognitive ability) | Empirical (general) | The reason not to score scenarios as right or wrong | That DevTrack scenarios measure what they claim | Expert review | — |
| E11 | Separation of evidence channels | Only interest decides bands; enforced in code and tests | Design document; tests | Design document; Synthetic | That the software enforces the separation | That the descriptive notes are valid | Measurement specialist | Yes (#5) |
| E12 | Thinking constructs (8) and work-style facets (6) | Notes only; each thinking note rests on one answer per session | Design document | Design document | — | Construct distinctness (the audit found several overlapping statements) | **Yes** | Yes (#5, #6) |
| E13 | Missing evidence and "not tried yet" | Never negative; "not tried yet" → "worth exploring" | Design document; S01 (fairness principles, general) | Design document; Standard | That not penalising missing data is consistent with general fairness principles | How students actually use "not tried yet" | Cognitive interviews | Yes (RD-7) |
| E14 | Single-answer results | Allowed and labelled as early signs | R2.1 D5 | Design document | — | How often single-answer results change on retest | Measurement specialist | Yes (#25) |
| E15 | Adaptive stage configuration, deferral and re-check | A (10 × 5), rotation, re-check on | R2.1; S11 (constrained item selection in CAT; IRT context); `docs/v2/V2_ADAPTIVE_DESIGN_COMPARISON.md` | Design document; Empirical (general, method); Synthetic | How each option behaves in software (early-stop coverage, length, overlap) | Effects on real students: timing, fatigue, stopping | Measurement specialist | Yes (#1, #20, #22, #23) |
| E16 | Maximum 50 questions | Hard cap in policy | R2.1 ED-1 | Design document | — | That 50 is the right length for the population | Pilot | Yes |
| E17 | Fairness | No ability items; preference wording; no data stored | S01 (Fairness chapter); S06 (average sex differences in interests in inventory data); S04 (technology-based assessment guidance, partially verified) | Standard; Empirical (general) | That fairness must be monitored (for example with DIF); that differences in interests by group exist in general inventory data | That DevTrack is fair. No DIF analysis is possible without pilot data | Fairness reviewer; measurement specialist | Yes (pilot groups) |
| E18 | Reliability | Not estimated | S17 (limits of alpha; omega as an alternative) | Empirical (general, method) | Choice of reliability methods for later analysis | Any reliability claim | Measurement specialist | Yes (pilot plan) |
| E19 | Construct validity | Not studied | S01; S10 (Messick 1995), S19 (Campbell & Fiske 1959); S02 / S03 (a possible comparison measure; **licence terms must be checked** before any use) | Standard; Empirical (general, method) | Which kinds of evidence a validation would need | Any validity claim | Measurement specialist | Yes |
| E20 | Cognitive interviewing before the pilot | Planned (roadmap); not started | **S24:** Willis, G. B. (2005). *Cognitive interviewing: A tool for improving questionnaire design*. Sage. Bibliographic details confirmed (SAGE lists it under 2004 or 2005) | Method reference | That cognitive interviewing (think-aloud and probing) is an established method for improving question wording | Any finding about DevTrack questions | Survey methodologist | Yes (ethics and consent) |
| E21 | Question wording quality | Developer audit of all 220 items | `docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md` | Developer review | Which items to review first | That any item is valid | **Yes** | Yes (editing approval) |
| E22 | Release gate | Student mode requires `expert_reviewed`; dev mode needs `--dev-demo` | R2.1 D0; tests | Design document | That draft items cannot reach student mode in software | — | — | Yes (#14: definition of "approved") |
| E23 | Response-quality checks (random or careless answering) | None | Synthetic: random answers produce about 3 leading directions | Synthetic | That the gap exists in software | That a check is needed for real students, or which one | Measurement specialist | Yes (new decision) |

---

## 2. Assumptions with no evidence at all (REQUIRES RESEARCH or expert input)

1. **Language level.** Beginner college students understand the item wording. Requires cognitive interviews.
2. **Career profiles.** The 16 profiles describe real entry-level work. Requires practitioner review.
3. **Contrast pairs.** The contrast pairs are the ones students actually confuse. Requires practitioners and pilot data.
4. **Scale length.** 50 questions is acceptable in length and time. Requires the pilot.
5. **Band names.** Students read the band names ("promising", "less reflected", …) as intended. Requires cognitive interviews.
6. **Generalisation.** Interest findings from general populations (S05) apply to the 16 technology directions. Requires research.
7. **Experience proxies.** The proxies (for example "used two-step sign-in") are acceptable as information. Requires expert review.
8. **Area structure.** The 15 areas behave as separate dimensions. Requires pilot factor analysis.

## 3. What must never be claimed until evidence exists

- that DevTrack is validated, reliable, fair or predictive;
- that any question is "scientifically validated";
- that results reflect ability or suitability for a career;
- any reliability, validity or agreement value;
- that expert review has taken place.

## 4. Sources consulted for this register (2026-12-19)

- AERA, APA and NCME, *Standards* (2014): the open-access status was re-confirmed ([NCME](https://ncme.org/publications/testing-standards), [APA](https://www.apa.org/science/programs/testing/standards)). It was already S01.
- Willis (2005), *Cognitive Interviewing*: bibliographic record ([SAGE](https://www.sagepub.com/en-us/cam/cognitive-interviewing/book225856)). New, S24.
- O\*NET Interest Profiler: the manual and the licence page exist ([manual](https://www.onetcenter.org/reports/IP_Manual.html), [licence](https://www.onetcenter.org/license_tools.html)). The licence terms were **not** read. Any use as a comparison measure needs a licence check.
