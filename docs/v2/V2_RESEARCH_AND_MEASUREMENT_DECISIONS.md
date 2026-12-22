# DevTrack V2 — Research, Construct Validation and Measurement Decision Framework (Task 3B)

| Field | Value |
|---|---|
| Status | Draft for expert review — research and documentation only |
| Branch / HEAD inspected | `v2/development` / `11c5030` (tag `v1.0.0` on the same commit) |
| Date | 2026-12-18 |
| Builds on | Task 1 config contract (`src/v2/contract/types.ts`, `src/v2/config/validator.ts`); Task 2 question-bank contract (`src/v2/contract/questionTypes.ts`, `src/v2/config/questionBankValidator.ts`, `src/v2/config/validationPrimitives.ts`); Task 3A blueprint (`docs/v2/V2_ASSESSMENT_BLUEPRINT.md`) |
| Changes made by Task 3B (original) | This document only. No code, test, fixture, contract or blueprint was modified. |
| Revised | 2026-12-18 — Task 3B audit closure and Task 4. Appendix A and B outcomes recorded (D-1 corrected in the Task 2 validator, D-8 in a contract comment, D-2, D-3 and D-7 in the blueprint, D-6 in §6.1); status statements updated now that a response validator exists (§1, §3, §8.1, §9.4–§9.5, §14, DR-15, §18, §19); §20 records Task 4 and proposes Task 5 |
| Revised | 2026-12-19 — final career intelligence engine mission. §3.1 and §3.2 updated to the current code; a dated note added after §19 (item 8 itself unchanged); §20.5 records the expanded sample bank, the bank coverage analysis, the extended form, report rules 0.2 and the opt-in experimental calculation mode, and documents its conflict with §19 item 8, §20.3 and blueprint U-05. No earlier decision was changed |
| Intended reviewers | Project team (including Anna), psychometrician, educational measurement specialist, career-guidance expert, technical reviewer |

> **Core position.** DevTrack V2's measurement design is a set of *reasoned, documented hypotheses*. Some design choices are informed by established standards and research on measurement in general. **No source reviewed here validates DevTrack's 16 career directions, its nine constructs, its 15 interest domains, its six facets, its mappings or any of its future questions.** No numerical thresholds, sample sizes, reliability targets or weights are proposed in this document; where such values will be needed, they are assigned to a statistician or psychometrician.

---

## Table of contents

1. [Executive summary](#1-executive-summary)
2. [Scope and intended use](#2-scope-and-intended-use)
3. [Current V2 architecture (verified)](#3-current-v2-architecture-verified)
4. [Research and evidence classification](#4-research-and-evidence-classification)
5. [Nine-construct analysis](#5-nine-construct-analysis)
6. [Fifteen-domain analysis](#6-fifteen-domain-analysis)
7. [Six-facet analysis](#7-six-facet-analysis)
8. [Five-evidence-channel analysis](#8-five-evidence-channel-analysis)
9. [Question-format measurement analysis](#9-question-format-measurement-analysis)
10. [Career differentiation analysis](#10-career-differentiation-analysis)
11. [Career-pair risk register](#11-career-pair-risk-register)
12. [Reliability and validity framework](#12-reliability-and-validity-framework)
13. [Fairness and bias considerations](#13-fairness-and-bias-considerations)
14. [Pilot-study roadmap](#14-pilot-study-roadmap)
15. [Question bank and assessment-length decisions](#15-question-bank-and-assessment-length-decisions)
16. [Research provenance register](#16-research-provenance-register)
17. [Decision register](#17-decision-register)
18. [Unresolved questions and answers to the 18 required questions](#18-unresolved-questions-and-answers-to-the-18-required-questions)
19. [Recommendations before scoring](#19-recommendations-before-scoring)
20. [Recommended next engineering task](#20-recommended-next-engineering-task) (§20.5: experimental calculations)
21. [References](#21-references)
- [Appendix A — Recommended changes for review](#appendix-a--recommended-changes-for-review)
- [Appendix B — Code and documentation discrepancies found](#appendix-b--code-and-documentation-discrepancies-found)

---

## 1. Executive summary

**What was examined.** The actual repository state on `v2/development`: the Task 1 and Task 2 contracts and validators (230 passing tests), their synthetic fixtures, and the Task 3A blueprint. The blueprint's career mapping was re-checked by converting it in memory into a V2 configuration and computing every pairwise overlap among the 16 careers (120 pairs). 23 external sources were reviewed; their verification status is recorded individually in §16.

**Main findings.**

1. **The architecture separates evidence well on paper.** Each response feeds exactly one channel; experience and learning willingness cannot measure ranked targets (enforced in Task 2); learning willingness cannot be a career weight (enforced in Task 1). These are *structural* safeguards. They are not evidence that the measured quantities are meaningful.
2. **Constructs are the weakest differentiator.** Analytical, logical and systematic thinking overlap conceptually; attention to detail, logical thinking and technical curiosity are tiered for 9–11 of 16 careers each. Interest domains carry most of the proposed differentiation. Whether the eight career-fit constructs are empirically distinct is unknown and must be tested (§5).
3. **Several career pairs are at real risk of insufficient separation.** The highest-risk pairs from the actual mapping are **Frontend / Mobile** (identical primary constructs and identical facet targets), **Cloud / DevOps-Platform** (each one's primary domain is in the other's profile, shared primary construct, only one facet differs), **QA / DevOps-Platform** (mutual domain overlap and identical primary constructs) and the **Frontend / Full Stack / Backend** triangle (§10–11).
4. **The ratings-only proposal for career-fit evidence is defensible as a conservative starting point.** Research distinguishes conventionally scored (ipsative) forced-choice data from forced-choice designs analysed with models such as Thurstonian IRT; the latter can recover between-person information, but only with suitable design and calibration that DevTrack does not have (§9.2).
5. **Reverse-keyed statements should remain unresolved.** Verified research reports both a rationale for mixed keying and measurable costs (reduced reliability, disturbed dimensionality, misresponse) (§9.4). The blueprint wording that recommended them, and the Task 2 rule that treated every facet "low"-pole rating as reverse-keyed, were corrected at the Task 3B audit closure (Appendix B, D-1 and D-2); the decision itself remains open.
6. **The 250–450 bank and ~50 administered questions are unjustified planning assumptions.** An empirical process for setting them is proposed in §15; no values are endorsed.
7. **No reliability or validity claim can be made today.** The evidence needed is laid out in §12 and staged in §14.

**Next engineering task.** The *response model and response validator* (no scoring) recommended here, including "none of these" exclusivity, was implemented as Task 4 (§20.1). The recommended next task is a fixed-form pilot flow that records raw, validated responses for analysis, still without scoring (Task 5, proposed in §20.2). No real student data should be collected until the privacy and consent decisions in §20.3 are made. Scoring should not be built for student-facing use before Stage A–C evidence exists (§19).

---

## 2. Scope and intended use

### 2.1 What DevTrack V2 is and is not

| DevTrack V2 is | DevTrack V2 is not |
|---|---|
| A career-exploration aid for technology directions | A programming or knowledge examination |
| Intended for students, including complete beginners | A hiring, selection or recruitment test |
| A structured way to reflect on interests, thinking preferences and work preferences | An academic qualification filter (marks, CGPA, grades, ranks are excluded) |
| A source of *reasons* and *next steps* for exploration | A personality diagnosis |
| | A prediction of job performance or success |
| | A course recommendation engine |
| | A 100%-accurate recommender — **no such claim may ever be made** |

### 2.2 Intended interpretation (proposed)

"These directions appear to match your stated interests and preferences more closely than others, for these reasons, with these limitations." Every component of this statement must be supported by evidence before it is shown as more than illustrative (§12). This framing follows the general principle that validity concerns the interpretations and uses of scores rather than an instrument in isolation (S01, S10 in §16).

### 2.3 Population assumptions still open

Reading level, language(s), cultural review, age range and accessibility requirements are not defined (blueprint U-06). Several analyses in this document (bias, DIF, invariance) cannot be planned in detail until the population and the relevant student groups are defined.

---

## 3. Current V2 architecture (verified)

### 3.1 Implemented, documented, future

| Element | State | Where |
|---|---|---|
| Config-driven careers, constructs, domains, facets, evidence types | **Implemented** (types + validator) | `types.ts`, `validator.ts` |
| Five channels: `domain`, `construct`, `facet`, `learning`, `experience` | **Implemented** | `SCORING_CHANNELS` |
| Ranked channels limited to domain/construct/facet | **Implemented** (constant) | `RANKED_CHANNELS` |
| Multiple evidence types may route to one channel; every channel needs at least one | **Implemented** (current behaviour, revised after the original Task 1) | `validateEvidenceRouting` |
| Learning-willingness construct never weighted by a career | **Implemented** | `REPORTED_ONLY_CONSTRUCT_WEIGHTED` |
| P/S tiers, L/M/H facet targets (categorical; no numbers) | **Implemented** (validation only) | `validator.ts` |
| Five question types; strict field allowlists; calendar-valid review dates | **Implemented** | `questionTypes.ts`, `questionBankValidator.ts` |
| Measurement = `{ targetId, pole: 'high' \| 'low' }` | **Implemented** | `Measurement` |
| Experience questions require `not_tried_yet`; no scores on any option | **Implemented** | `MISSING_NOT_TRIED_YET`, `SCORING_FIELD_NOT_ALLOWED` |
| Learning-channel questions measure only their reported construct; ranked channels cannot measure it | **Implemented** | `REPORTED_ONLY_TARGET_MISUSED`, `TARGET_CHANNEL_MISMATCH` |
| No correct answers in any question | **Implemented** | `CORRECT_ANSWER_NOT_ALLOWED`, `NO_ALTERNATIVE_TARGETS` |
| 16 careers, 9 constructs, 15 domains, 6 facets and their mappings | **Transcribed as provisional configuration** (overnight engineering, 2026-12-18; §20.4) and valid under Task 1. Not expert-reviewed | `src/v2/content/careerConfig.ts`; blueprint §2–§5 |
| Ratings-only career-fit evidence | **Enforced in evidence processing** (Task 6, §20.4): only rating answers on the domain, construct and facet channels become career-fit evidence. Task 2 still permits other types on these channels, as descriptive evidence | `evidenceProfile.ts`; blueprint §4.1 rule 3, U-07 |
| "None of these" exclusivity in responses | **Implemented** for submitted answers (Task 4): such answers are rejected, never repaired. Interface clearing (blueprint §7.4 rules 2–3) **implemented** for the terminal (§20.4) | `responseValidator.ts`, `multiSelect.ts`; blueprint §7.4, U-11 |
| Related career groups | **Provisional engineering rule** (§20.4): a group is shown as "explore together" unless every pair in it points to one career. Not a validated rule; U-12 stays open | `careerExploration.ts`, `careerGuide.ts`; blueprint §6.1, U-12 |
| Response contract and validation: one response against its question; a set of responses in `draft` or `complete` mode | **Implemented** (Task 4); no scoring | `responseTypes.ts`, `responseValidator.ts` |
| Contract lists and lookup tables cannot be changed by importing code; malformed data is reported as issues, never thrown | **Implemented** (contract immutability and validation security audit, 2026-12-18) | §20.1 |
| Validated configurations and banks are frozen snapshots; only own fields count; input text in issues is escaped and bounded; versions are safe integers; malformed trusted dependencies throw a clear `TypeError` | **Implemented** (contract-hardening follow-up, 2026-12-18). Issue-count limits deferred (G-7) | §20.1 |
| Forms, sessions, storage, terminal administration | Forms (Task 5A), in-memory sessions (Task 5B) and terminal administration **implemented** (§20.4). Session files, resume from file and raw export **not implemented** | §20.2, §20.4 |
| Scoring, selection, reporting, uncertainty | Adaptive selection and uncertainty **not implemented**. The default report is descriptive, with no scores, percentages or rankings (§20.4); since report rules 0.2 it lists all 15 interest areas and all 16 directions. An **opt-in experimental calculation mode** (0 to 100 summaries of rating answers with every formula shown, ordering by main interest with exact ties) exists as an engineering prototype on sample content and is off by default (§20.5). It is not validated and conflicts with §19 item 8 if shown to real students | `report.ts`, `renderText.ts`, `careerCalculations.ts` |
| Question-bank coverage analysis | **Implemented** (§20.5): counts by type, channel, status and target, career-mapping gaps, pair distinctions, duplicate candidates and automatable wording flags, generated from the bank data. Screening aid only | `bankCoverage.ts`, `node src/v2/cli/coverage.ts` |

### 3.2 Health check

`npm.cmd run lint` and `npm.cmd test` were run at the end of this task; results are reported in the task report (all 230 tests across 7 files passed before this task, and no code was changed). At the audit closure and Task 4 (2026-12-18), lint reported no errors and all 359 tests across 8 test files passed: the original 230, 6 regression tests for D-1 and 123 response-validator tests. After the response-set corrections (§20.1), lint reported no errors and all 414 tests across 8 test files passed. After the contract immutability and validation security audit (§20.1), lint reported no errors and all 525 tests across 10 test files passed: the previous 414, plus 21 response-validator tests, 19 contract-immutability tests and 71 trust-boundary tests. After the contract-hardening follow-up (§20.1), lint reported no errors and all 634 tests across 11 test files passed: the previous 525, plus 40 tests in the new `tests/v2/validatedResults.test.ts` and 69 trust-boundary tests. One existing response-validator test was updated because its expected issue path changed as intended (a 200,000-character field name is now shown shortened and escaped). At the start of the overnight engineering session (§20.4) all 716 tests across 12 test files passed; at its end, `npm.cmd test` passed all 830 tests across 18 test files, and `npm.cmd run lint`, `npm.cmd run typecheck` and `npm.cmd run build` exited 0. At the end of the final career intelligence engine mission (§20.5, 2026-12-19), `npm.cmd test` passed all 924 tests across 21 test files (873 V2 tests in 16 files and the unchanged 51 V1 tests in 5 files), and `npm.cmd run lint`, `npm.cmd run typecheck` and `npm.cmd run build` exited 0. One existing terminal test was updated because the parsed command line now includes the experimental-calculation flag (default off); no test was removed or weakened.

---

## 4. Research and evidence classification

### 4.1 Labels used in this document

| Label | Meaning |
|---|---|
| `AUTHORITATIVE_STANDARD` | Professional standards jointly issued by measurement organisations (e.g. AERA/APA/NCME Standards). |
| `OFFICIAL_FRAMEWORK` | Official guidance or documentation from a recognised organisation (O\*NET Center, ITC/ATP). |
| `PEER_REVIEWED_EMPIRICAL` | Peer-reviewed empirical study or meta-analysis. |
| `PEER_REVIEWED_METHOD` | Peer-reviewed methodological, conceptual or review work. Scholarly books and book chapters on method are also placed here, with a note that they are not journal-refereed. |
| `SECONDARY_SOURCE` | Catalogue records, encyclopaedias, summaries or other works describing a primary source. |
| `DESIGN_HYPOTHESIS` | A DevTrack design choice without direct research support. |
| `UNVERIFIED_REFERENCE` | A reference whose bibliographic details or content could not be confirmed. |

### 4.2 Verification method and its limits

- Bibliographic details were checked against publisher pages, DOI-bearing journal records, PubMed, the O\*NET Center, testingstandards.net, institutional repositories and library catalogues.
- **No full text was read in this task.** PDF text extraction was unavailable in the environment and no dependency was installed. Claims about content are therefore limited to abstracts, official landing pages and consistent secondary descriptions, and are labelled accordingly.
- A source being "verified" means its bibliographic identity is confirmed — **not** that it supports any DevTrack-specific design.

### 4.3 Correction to a previously circulated description

The Task 3B brief described Su et al. (2009) as concerning "vocational interests and person-environment fit." The verified source is a meta-analysis of **sex differences in vocational interests** (S06). The blueprint already cites it correctly (P-08) for fairness monitoring; it should not be cited for person–environment fit.

---

## 5. Nine-construct analysis

### 5.1 Overview

The blueprint's construct definitions (blueprint §3) are DevTrack-specific. **No reviewed source defines these nine constructs or establishes that they are distinct, measurable by self-report among beginners, or related to the 16 careers.** All construct decisions are `DESIGN_HYPOTHESIS`.

Tier counts in the current mapping (P or S, from blueprint §5.5):

| Construct | Careers tiered | Observation |
|---|---|---|
| Analytical thinking (AN) | 9 | Broad |
| Creative thinking (CR) | 5 | More specific (product-facing directions) |
| Logical thinking (LO) | 11 | Very broad — weak differentiator |
| Systematic thinking (SY) | 8 | Broad; primary for DE, QA, DevOps, Cloud, BE, SA |
| Attention to detail (AD) | 11 | Very broad — weak differentiator |
| User empathy (UE) | 7 | Distinguishes user-facing directions |
| Technical curiosity (TC) | 9 | Broad |
| Collaboration & communication (CC) | 4 | Tiered only where distinctive; relevant to all careers in practice |
| Learning willingness (LW) | 0 | Report-only (enforced) |

### 5.2 Construct-by-construct analysis

Columns follow the ten questions in the brief: meaning; exclusions; distinctness; beginner observability; possible evidence; no-programming feasibility; confusion risk; bias risk; evidence needed; recommendation.

| Construct | 1. Meaning (blueprint) | 2. Does not mean | 3. Distinct enough? | 4. Observable by beginners? | 5. Possible evidence | 6. Without programming? | 7. Confusable with | 8. Bias risks | 9. Evidence needed | 10. Recommendation |
|---|---|---|---|---|---|---|---|---|---|---|
| **Analytical thinking** | Preference for breaking information into parts to find patterns or causes | Maths ability, IQ, speed | **Doubtful** — conceptual overlap with LO and SY is high | Yes, via everyday "why did this happen?" preferences | Self-rated preference statements; descriptive scenario choices | Yes, if framed in everyday contexts | LO, SY; also "being good at maths" | Educational background shaping self-image of being "analytical"; desirability | Cognitive interviews (do students distinguish AN/LO/SY?); internal-structure analysis; discriminant evidence | **Refine** definitions with contrasting examples; prepare to **merge** AN/LO/SY into a broader reasoning-preference construct if pilot data cannot distinguish them (recommendation RC-08) |
| **Creative thinking** | Preference for generating new ideas or alternatives | Artistic or drawing skill | Moderately; overlaps TC (exploring) and the visual-design domain (D2) | Yes | Ratings about generating ideas; scenario choices for "try a new approach" | Yes | TC; D2 interest | Strong social desirability; cultural norms about self-description; possible gender-stereotyped self-perception | Response distributions (ceiling effects); DIF; discriminant evidence vs D2 interest | **Retain**, with wording that avoids "artistic" framing |
| **Logical thinking** | Preference for step-by-step reasoning from rules | Pattern-finding (AN), planning (SY), programming knowledge | **Doubtful** (see AN) | Yes for *preference*; **danger** of drifting into puzzles that test reasoning ability | Preference ratings | Yes, but items must never ask the student to solve anything | AN, SY; reasoning ability | Disguised ability testing would disadvantage students by educational opportunity | As AN; plus review that no item contains a problem to solve | **Refine**; same merge contingency as AN |
| **Systematic thinking** | Preference for ordered, repeatable structures; seeing how parts connect | Deduction (LO); noticing errors (AD) | Moderately; overlaps AD and LO | Yes ("I like to plan before starting") | Ratings; scenario choices | Yes | AD, LO; general conscientiousness/tidiness | Desirability; cultural/school norms valuing order | Internal structure; discriminant evidence vs AD | **Retain**, refine boundary with AD |
| **Attention to detail** | Preference for precision and checking | Perfectionism as distress; planning | Moderately; overlaps SY | Yes | Ratings; scenarios | Yes | SY | **Very high desirability** — nearly everyone endorses "I check my work"; self-report may not reflect actual accuracy | Distribution checks (ceiling); response-style analysis | **Retain provisionally**; high risk of low variance — pilot must show it spreads respondents |
| **User empathy** | Preference for considering how others experience a product | Teamwork (CC); general kindness | Moderately; overlaps CC | Yes | Ratings; scenarios ("ask the people who use it") | Yes | CC | Desirability; possible group differences (cf. people–things interest differences, S06) | DIF by gender and other groups; discriminant evidence vs CC | **Retain**; mandatory DIF review |
| **Technical curiosity** | Desire to understand how technology works inside | Existing knowledge (experience), a specific domain interest, persistence (LW) | Moderately; overlaps LW and interest domains | Yes, **only** if items avoid technical vocabulary | Ratings ("I wonder how apps work") | Yes, with plain language | LW; domain interest; prior exposure | **Exposure bias**: students with more access to technology may endorse more readily | Relationship with experience responses (should not be dominated by exposure); DIF by experience level | **Retain**, but monitor confounding with exposure |
| **Collaboration & communication** | Preference for working with others and explaining ideas | Understanding users (UE); preferring a coordinating role (F5) | Moderately; overlaps UE and F5 | Yes | Ratings; scenarios | Yes | UE; F5; extraversion | Introversion/extraversion confound; cultural norms around self-promotion | Discriminant evidence vs F5 responses; DIF | **Retain**; note that being tiered for only 4 careers is a design choice, not a statement of irrelevance |
| **Learning willingness** | Willingness to persist with new learning | Current knowledge; curiosity (TC) | Moderately; overlaps TC | Yes | Ratings; learning scenarios (via learning channel only) | Yes | TC; confidence; self-efficacy | **Very high desirability**; could be read as a judgement of the student; less confident students may under-report | Response distributions; cognitive interviews on how students interpret items; confirm report wording is non-judgemental | **Retain as report-only** (enforced); never used for fit or selection |

### 5.3 Answer: are the nine constructs conceptually distinct enough?

- **Established evidence:** none specific to DevTrack.
- **Design judgement:** *partly.* CR, UE and CC have reasonably clear boundaries. **AN, LO and SY** are at high risk of not being distinguished by respondents, and **AD, LO and TC** are tiered so broadly that they contribute little career separation even if measured well. The blueprint should be prepared to merge or redefine constructs after cognitive interviews and internal-structure analysis (RC-08). Construct independence must not be assumed (§12).

---

## 6. Fifteen-domain analysis

### 6.1 Cross-cutting observations

- Each of the fifteen careers other than Full Stack has its own primary domain, and no two of them share one. Full Stack has no primary domain of its own: its primary domains are Frontend's (D1) and Backend's (D4), a deliberate pattern design.
- Domain names are technical identifiers; the **student-facing wording** is what matters. The blueprint gives one-line descriptions; several contain terms beginners may not understand ("APIs", "pipelines", "infrastructure", "low-level", "models"). Plain-language activity statements are essential.
- Interest in a domain must be expressible without knowing its vocabulary: statements should describe *activities and outcomes* (e.g. "making sure an app keeps working when many people use it") rather than technologies.
- All domain decisions are `DESIGN_HYPOTHESIS`. O\*NET work-activity descriptions (S02) may inform practitioner review but do not validate the domain set.

### 6.2 Domain-by-domain analysis

| Domain | 1. Beginner-understandable? | 2. Overlaps | 3. Boundary issues | 4. Interest vs knowledge | 5. Expressible without terminology? | 6. Careers it helps distinguish | 7. Pairs it may not separate | 8. Recommendation |
|---|---|---|---|---|---|---|---|---|
| D1 `ui_frontend` | Mostly ("screens in a web browser") | D2, D3, D11 (QA S) | Web vs mobile vs design | Interest, if phrased as building what people see | Yes | FE vs BE, SP, etc. | FE vs MOB (needs D3 contrast); FE vs FS | **Clarify** web-specific wording vs D3 |
| D2 `visual_interaction_design` | Yes | D1, D15 | "Designing" vs "building"; overlaps PM's user research | Interest | Yes | UX vs FE; UX vs PM | UX vs PM (D15 overlap) | **Retain**; clarify design vs decide |
| D3 `mobile_apps` | Yes, though "apps" spans web and phone | D1 | Many students experience "apps" only on phones — risk that D3 attracts general app interest | Interest | Yes | MOB vs FE | **MOB vs FE — main and only separator** | **Clarify**: phone-specific activities (touch, device features, offline) |
| D4 `server_apis` | **Weak** — "APIs", "services" are jargon | D5, D14 | Logic vs data movement vs architecture | Risk: phrasing may require knowing what a server is | Only with careful activity wording ("make sure accounts and orders are stored and processed correctly") | BE; part of FS pattern | BE vs DE; BE vs SA; BE vs FS | **Clarify** with non-technical activity examples |
| D5 `data_pipelines` | **Weak** — "pipelines" is jargon | D4, D6, D8 | Moving data vs analysing it vs storing it | As D4 | Yes, if framed as "collecting, cleaning and organising large amounts of information" | DE | DE vs BE; DE vs ML | **Clarify** |
| D6 `ml_modeling` | **Weak** — "training models" is unclear to beginners | D7, D5 | Learning *from* data vs using AI products | Students may not know models are trained | Partly — e.g. "teaching a computer to recognise patterns by showing it examples" | ML | **ML vs AI** — beginners may not distinguish D6 from D7 | **Clarify**; cognitive interviews essential |
| D7 `ai_applications` | Moderately — most students know AI from chatbots/assistants | D6, D15 | Using AI tools vs building products with AI | Risk of measuring familiarity with AI tools rather than interest in building with them | Yes, framed as building products that use AI | AI | AI vs ML | **Clarify** "building with AI" vs "using AI" |
| D8 `cloud_infrastructure` | **Weak** — "cloud" is abstract | D9, D10 | Provisioning vs automating vs securing | Strong exposure dependence | Partly ("setting up the computers and networks that apps run on") | Cloud | **Cloud vs DevOps**; Cloud vs Sec; DE (S) | **Clarify** and review boundary with D9 |
| D9 `automation_reliability` | Moderately | D8, D11 | Release automation vs testing vs infrastructure | Moderate exposure dependence | Yes ("making repetitive work happen automatically; keeping systems running") | DevOps | **DevOps vs Cloud**; DevOps vs QA | **Clarify**; consider whether "automation" and "reliability" are one interest or two (RC-07) |
| D10 `security_defense` | Yes — widely understood | D8, D13 | Protecting vs testing correctness (D11) | Interest | Yes | Sec | Sec vs QA; Sec vs Cloud | **Retain** |
| D11 `quality_testing` | Moderately | D9, D10, D1 | Checking correctness vs security vs release automation | Interest | Yes ("finding problems before users do") | QA | QA vs DevOps; QA vs Sec | **Retain**; clarify |
| D12 `embedded_hardware` | Yes ("devices, sensors") | D13 | Hardware interest vs low-level software | Exposure dependence (access to kits) | Yes | EMB | EMB vs SP | **Retain** |
| D13 `low_level_systems` | **Weak** — "operating systems, memory" are technical | D12, D14 | Building low-level components vs designing systems | High risk of requiring knowledge | Partly ("making software fast and efficient deep inside the computer") | SP | SP vs EMB; SP vs SA | **Clarify** with outcome-focused wording |
| D14 `system_design` | Moderately ("how large systems fit together") | D4, D8, D13 | Designing structure vs building it | Abstract for beginners; interest may be aspirational | Yes, as "planning how all the parts of a big system work together" | SA | SA vs BE; SA vs SP; SA vs PM | **Retain**; report as a direction to grow toward |
| D15 `product_strategy` | Yes ("deciding what to build and why") | D2 | Product decisions vs design decisions | Interest | Yes | PM | PM vs UX | **Retain** |

### 6.3 Answer: are the 15 domains sufficiently distinct and understandable?

- **Established evidence:** none specific to these domains.
- **Design judgement:** the domain set is the main source of career separation and is broadly well chosen, but **D4, D5, D6, D8 and D13 currently depend on technical vocabulary** and need plain-language activity wording validated in cognitive interviews. The boundaries most likely to blur for beginners are **D6/D7, D8/D9, D4/D5 and D13/D14**. No new domain is recommended at this stage; a possible split of D9 into automation and reliability is recorded only as a review question (RC-07).

---

## 7. Six-facet analysis

### 7.1 Distribution of career targets (from the blueprint mapping)

| Facet | L | M | H | Observation |
|---|---|---|---|---|
| F1 `output_visibility` | BE, ML, DE, Cloud, Sec, SP, SA, DevOps | FS, AI, QA, EMB | FE, PM, UX, MOB | Spreads careers well |
| F2 `work_rhythm` | ML, QA, SP, SA, UX | FE, BE, FS, AI, DE, Cloud, EMB, PM, MOB | Sec, DevOps | Mostly M; separates Sec and DevOps |
| F3 `problem_shape` | DE, Cloud, QA, DevOps | FE, BE, FS, EMB, SP, SA, MOB | AI, ML, Sec, PM, UX | Spreads careers |
| F4 `scope` | ML, DE, SP | FE, BE, AI, Sec, EMB, UX, MOB | FS, Cloud, QA, SA, PM, DevOps | Key for FS and SA |
| F5 `role_focus` | 13 careers | UX | SA, PM | **Concentrated**: separates only three careers |
| F6 `feedback_horizon` | FE, FS, AI, QA, EMB, UX, MOB | BE, DE, Cloud, Sec, PM, DevOps | ML, SP, SA | Spreads careers |

Facet rows that differ on at most one facet: FE/MOB (zero), Cloud/DevOps, DE/Cloud, ML/SP, and **Embedded with FE, FS, AI and MOB**. Embedded's all-middle-ish row (M M M M L L) gives it little facet-based separation; its distinction rests on D12.

### 7.2 Facet-by-facet analysis

| Facet | Continuum meaningful? | Beginner-understandable? | Opposite or coexisting? | Independence | Exposure influence | Preference vs skill | Career distinction | Fairness concern | Recommendation |
|---|---|---|---|---|---|---|---|---|---|
| F1 output visibility | Yes | Yes, with examples | Can coexist (people may like both) | Possibly correlated with F6 (visible work often gives quick feedback) | Moderate | Preference | Good (FE/UX/MOB/PM vs back-end careers) | Low | **Retain**; test F1–F6 relationship |
| F2 work rhythm | Yes | Moderately — "incident-driven" is jargon; must be described as situations | Can coexist | Fairly independent | **High** — few beginners have experienced on-call/incident work | Preference, but hard to imagine | Separates Sec and DevOps only | Students with no work experience may answer by stereotype | **Refine** wording into everyday situations |
| F3 problem shape | Yes | Yes | Can coexist | Possibly related to CR and TC constructs | Low–moderate | Preference | Good | Low | **Retain**; check overlap with CR |
| F4 scope | Yes | Yes | Can coexist | Possibly correlated with F5 (broad roles often coordinate) | Low | Preference | Key for FS, SA | Low | **Retain** |
| F5 role focus | Yes | Yes | Can coexist | Correlated with F4 and with the CC construct conceptually | Moderate | Preference (but may be confused with leadership confidence) | **Only SA, PM, UX** | Students low in self-confidence may avoid "deciding"; cultural norms around leadership | **Retain but review**: 13 of 16 careers are L — check that F5 does not mainly act as a PM/SA switch (RC-05) |
| F6 feedback horizon | Yes | Moderately — abstract | Can coexist | See F1 | Low | Preference | Moderate (ML, SP, SA vs product-facing) | Low | **Retain**; plain-language examples needed |

### 7.3 Answer: are the six facets meaningful and beginner-friendly?

- **Established evidence:** none of the six is an established, validated psychological dimension. They are `DESIGN_HYPOTHESIS`.
- **Design judgement:** all six describe plausible work-environment preferences. **F2 and F6 need concrete, everyday wording**; **F1/F6 and F4/F5** may be correlated and should be examined for redundancy; **F5** separates few careers and may interact with confidence and cultural norms. Bipolar wording must present both poles as equally acceptable.

---

## 8. Five-evidence-channel analysis

| Channel (contract) | 1. Should collect | 2. Must not collect | 3. Career-fit suitable? | 4. Report-only? | 5. Bias risks | 6. Separation | 7. Validation needed |
|---|---|---|---|---|---|---|---|
| **Interest** (`domain`) | Liking for activities in each domain | Knowledge, familiarity, tool usage, past grades | **Candidate** (rating format) | No | Exposure bias; gender-related interest differences (S06); desirability of "prestigious" areas such as AI | Interest questions may measure only domains (enforced) | Cognitive interviews; distributions; DIF; discriminant evidence vs experience |
| **Thinking preferences** (`construct`) | Self-described thinking preferences | Problem solving, puzzles, ability tasks | **Candidate** (rating format) | No | Desirability; educational self-image; risk of disguised intelligence testing | May measure only the 8 ranked constructs (enforced) | Internal structure; construct distinctness; discriminant evidence |
| **Work preferences** (`facet`) | Preferred working conditions | Claims about job performance | **Candidate** (rating format) | No | Stereotypes about unfamiliar work; confidence (F5) | May measure only facets (enforced) | Cognitive interviews; facet correlations |
| **Learning willingness** (`learning`) | Persistence and openness to learning | Anything used for fit or selection | **No** | **Yes** | Very high desirability; confidence | Only its reported construct (enforced); cannot be a career weight (enforced) | Interpretation studies; report wording review |
| **Experience** (`experience`) | What the student has tried, with `not_tried_yet` | Grades, qualifications, any score | **No** | **Yes** | Socioeconomic and access differences; risk of a hidden advantage if it influenced selection or wording | Cannot measure ranked targets (enforced); independence from selection is a **future** requirement | Confirm no relationship is built into fit; monitor whether experienced students are systematically advantaged by *interest* wording |

### 8.1 Critical safeguards — status

| Safeguard | Status |
|---|---|
| Experience never directly affects fit | Structurally enforced at question level; scoring does not exist yet |
| `not_tried_yet` always available and neutral | Enforced |
| Experience must not become a hidden selection advantage | **Future requirement** — must be tested when selection exists |
| Learning willingness never in fit; no double counting | Enforced (career weights and question targets) |
| Interest ≠ familiarity | Wording requirement; needs cognitive-interview evidence |
| Thinking preferences ≠ intelligence test | Wording requirement; needs expert review that no item contains a problem to solve |
| Work preferences ≠ job-performance claims | Report-wording requirement (future) |
| Academic marks excluded | **Not machine-enforced** in question content; review checklist and future lint needed. Since Task 4, a response record cannot carry any field outside its allowlist, so marks or grades cannot be attached to answers |

### 8.2 Answer: are the five channels appropriately separated?

- **Established evidence:** the separation is an engineering design; no source validates it.
- **Design judgement:** **yes, structurally.** The contracts prevent any single response from feeding two channels and prevent report-only channels from reaching career weights. Two risks remain outside the contracts: (1) *conceptual* overlap — technical curiosity may partly reflect exposure, and F5 overlaps collaboration; (2) *indirect* influence — once selection exists, experience or learning answers must not affect which questions are asked.

---

## 9. Question-format measurement analysis

### 9.1 Summary by format

| Format | Can measure appropriately | Cannot establish alone | Career-fit evidence? | Descriptive use | Response biases | Validation / calibration |
|---|---|---|---|---|---|---|
| **Rating (Likert)** | Independent level of preference for one target | Ability; stability over time; comparability across groups without invariance testing | **Proposed** (blueprint) | Also usable | Acquiescence, extreme/midpoint styles, desirability (S12, S21) | Distributions; internal structure; reliability; invariance/DIF |
| **Single-select** | Relative choice among options | Absolute level of any option | No (conservative proposal) | **Yes** (comparisons) | Order effects; desirability of options | Option-balance review; cognitive interviews |
| **Multi-select** | Which options a student endorses at all | Strength of preference; meaning of non-selection | No | **Yes** | Satisficing (selecting few); ambiguity of unselected options | Response-validation rules (none exclusivity); cognitive interviews |
| **Scenario** | Choice of approach in a described situation | Ability or judgement quality (DevTrack must not score it as such) | No | **Yes** | Desirability; knowledge contamination | Expert review that no option is "correct"; cognitive interviews |
| **Experience** | What the student has tried | Suitability or interest | **Never** | Starting-point context | Over/under-reporting; access-related differences | Wording review; neutral `not_tried_yet` |

### 9.2 Ratings (Likert-type)

- **Response styles.** Cross-national research documents several stylistic tendencies — acquiescence, disacquiescence, extreme and midpoint responding — that affect scale scores and relationships between scales (S12). Socially desirable responding is a long-recognised source of response bias (S21). These are real risks for DevTrack's preference items, especially for constructs such as attention to detail and learning willingness.
- **Interpretation differences.** Students may anchor scale labels differently (e.g. relative to peers vs professionals). This is one reason measurement invariance must be examined before comparing groups (S16).
- **Number of response options.** Research has compared scales with different numbers of categories on reliability, validity and respondent preference (S18). Those results come from specific samples and item types and **do not determine the right number for DevTrack's beginner population**. The Task 2 schema intentionally allows any integer of at least two points. **No scale length is prescribed here**; it should be chosen with a psychometrician and checked in cognitive interviews and the pilot.
- **Appropriateness for interests and preferences.** Rating many short activity statements is the format used by established interest inventories such as the O\*NET Interest Profiler (S02, S03); this supports the *format choice* in general, not DevTrack's items.

### 9.3 Forced-choice and comparisons

| Concept | What the evidence says | Source |
|---|---|---|
| Ipsative vs normative vs quasi-ipsative | Hicks distinguished these; fully ipsative scores have person-level constant totals | S07 (bibliographically verified; content via secondary descriptions) |
| Conventional scoring | Classical scoring of forced-choice questionnaires yields ipsative data that distort scale relationships | S08, S09 |
| Thurstonian IRT | A multidimensional IRT model based on Thurstone's comparative-judgement framework can recover normative information from forced-choice responses; the problems arise from scoring, not necessarily the format | S08, S09 |
| Design requirements | Such models require items fitting the assumed response model, suitable block design (including keying considerations) and calibration on response data | S08, S09 (abstract-level) |
| Calibration requirements | Model estimation needs real response data; DevTrack has none | — |

**DevTrack-specific limitations of forced choice:** (1) DevTrack's scenarios and comparisons were not designed as Thurstonian blocks; (2) beginners may find some options unfamiliar, so a choice may reflect familiarity rather than preference; (3) any calibration requires a pilot with an appropriate sample, which must be planned by a psychometrician.

**Answer — conditions under which forced-choice questions could become career-fit evidence:** all of the following, decided with a psychometrician: a questionnaire designed for an appropriate model; calibration on DevTrack pilot data; evidence that recovered scores are reliable and relate to ratings as expected; fairness checks; and documented approval. Until then, forced choice remains descriptive (blueprint U-13).

### 9.4 Reverse-keyed statements

| Evidence | Finding (abstract-level) | Source |
|---|---|---|
| Review of misresponse | Reversed and negated items can be misresponded to; the review gives recommendations for their use | S13 |
| Repeated-measures comparison | Mixing positive and reversed items in a self-efficacy scale was associated with lower reliability, disturbed unidimensionality and shifts in scores compared with single-direction forms | S14 |
| Response-style research | Acquiescence and related styles are real and can bias scores | S12, S21 |

**Answer — use, avoid or leave unresolved?** **Leave unresolved.** The evidence supports *both* a reason to consider balanced keying (response styles) and concrete costs (misresponse, reduced reliability, dimensional disturbance), and none of it concerns beginners answering career-preference items. Recommended process: cognitive interviews with negated and reversed wording; a pilot comparison of regular-only vs mixed forms on a small set of constructs; decision by a psychometrician. The blueprint wording that recommended low-pole statements was corrected at the Task 3B audit closure (Appendix B, D-2).

**Terms kept separate (DevTrack usage).** These are not the same thing, and the documents and validators now treat them separately:

| Term | Meaning in DevTrack | Where it lives |
|---|---|---|
| Measurement pole | Which end of a target a statement or option indicates: `high` or `low` | `Measurement.pole` (Task 2) |
| Facet `low` pole | The facet's configured `lowPole` (e.g. "behind the scenes"). A substantive preference, as acceptable as the high pole — **not** reverse keying | Facet definitions (Task 1); facet ratings |
| Reverse-keyed statement | A rating where agreeing indicates *less* of a domain or construct. In the schema: a domain or construct rating at pole `low` | Task 2; use is **unresolved** (U-10, DR-13) |
| Negated or reversed wording | How a statement is phrased (e.g. "I do not enjoy…"). It can occur with any target and is **not detectable by the schema** | Item review (Stage A) and cognitive interviews (Stage B) |
| Reverse scoring | Converting a response before combining it with other responses. A future scoring concern; responses are stored raw (Task 4) | Not implemented |
| Keying rationale | `rubric.keyingRationale`: required for reverse-keyed domain/construct ratings; optional for facet ratings (e.g. to document negated wording) | Task 2 validator |

### 9.5 Multiple-select

- **Ambiguity.** A non-selected option can mean dislike, indifference, not noticing it, or a selection limit; it is not evidence of low interest.
- **Interpretation.** Selection indicates endorsement; non-selection should not be scored as zero preference. This supports keeping multi-select descriptive.
- **Mutual exclusivity.** Options need not be mutually exclusive except "none of these".
- **"None of these" behaviour.** A submitted answer must not contain "none" together with any other option (blueprint §7.4 rule 1). While a student is choosing, selecting any other option clears "none", and selecting "none" clears other selections (rules 2 and 3). The Task 2 schema validates question definitions only (at most one none option; none cannot measure anything; `maxSelections` limit). **Since Task 4, the response validator enforces rule 1** for every submitted answer: the none option is identified by its `isNoneOption` marker, never by its ID or label, and a conflicting answer is rejected with `NONE_OPTION_NOT_EXCLUSIVE`, never repaired.
- **Answer — how to enforce exclusivity:** in two places: (1) the **response validator** (implemented in Task 4, with tests), which is the authoritative rule; (2) the **terminal interface** (Task 5, not built), which applies rules 2 and 3 automatically while the student chooses. The interface is a convenience: whatever it produces must still pass the validator (§20).

### 9.6 Scenarios

| Type of item | What it asks | Appropriate for DevTrack? |
|---|---|---|
| Knowledge test | Correct technical answer | **No** |
| Situational judgment test (SJT) | Best response to a work situation, usually scored against an expert key | **No, not in DevTrack's sense** — SJTs used for selection have been reported to relate to cognitive ability (S22), so judgement-scored scenarios risk becoming ability measures |
| Preference scenario | Which approach the student would *prefer*, with no correct answer | **Yes, descriptive** |
| Reasoning evidence | Explanation of how the student reasons | Not collected by current formats |

Design rules: everyday contexts; no option better than another; no technical knowledge needed; no keyed "best" answer (already enforced by Task 2).

---

## 10. Career differentiation analysis

### 10.1 Method

The blueprint mapping (§5.3) was converted in memory into a V2 configuration (it passes `validateV2Config`) and every career pair (120) was compared on: shared interest domains (P or S); whether each career's primary domain appears in the other's profile (*mutual overlap*); identical or shared primary constructs; and the number of facets with different targets. **These are descriptive facts about the proposed mapping, not separability scores.**

Key facts:

- 52 of 120 pairs share at least one interest domain.
- **Mutual domain overlap** (each primary domain appears in the other's profile): FE/FS, FE/UX, BE/FS, BE/DE, BE/SA, FS/DE, AI/ML, Cloud/Sec, Cloud/DevOps, QA/DevOps, EMB/SP, PM/UX.
- **Identical primary constructs:** FE/MOB (UE, AD); DE/QA, DE/DevOps, QA/DevOps (SY, AD).
- **Facet rows differing on ≤ 1 facet:** FE/MOB (0), Cloud/DevOps (1), DE/Cloud (1), ML/SP (1), EMB with FE, FS, AI, MOB (1 each).

### 10.2 Career-by-career summary

| Career | Unique primary domain? | Main separation source | Main risks |
|---|---|---|---|
| Frontend Engineer | D1 (shared as P with FS) | D1 vs D3, D2 | MOB (constructs and facets identical); FS; UX |
| Backend Engineer | D4 (shared as P with FS) | D4 vs D5, D14 | FS; DE; SA (mutual overlap) |
| Full Stack Engineer | None (D1 + D4 pattern) | D1/D4 balance plus F4 breadth | Not distinguishable from an undecided FE/BE profile |
| AI Engineer | D7 | D7 vs D6; constructs; F4/F6 | ML (mutual overlap; beginners may not distinguish AI and ML) |
| ML Engineer | D6 | D6 vs D7/D5; F4, F6 | AI; DE; SP (facets differ by one) |
| Data Engineer | D5 | D5 vs D4/D6 | BE; QA and DevOps (identical primary constructs); Cloud (facets differ by one) |
| Cloud Engineer | D8 | D8 vs D9 | **DevOps (mutual overlap, shared SY, one facet)**; Sec |
| Cybersecurity | D10 | D10; F2, F3 | QA; Cloud |
| QA/Testing | D11 | D11 vs D9/D10 | **DevOps (mutual overlap and identical primary constructs)**; DE |
| Embedded or IoT | D12 | D12 only | SP; facet row barely differs from FE, FS, AI, MOB |
| Systems Programmer | D13 | D13 vs D12/D14; F4, F6 | EMB; SA; ML (facets) |
| Systems Architect | D14 | D14; F4, F5 | BE; SP; PM. Later-career direction — not an entry-level job guarantee |
| Product Management | D15 | D15; UE, CC; F5 | UX (mutual overlap). **No programming domain or construct is required** in its mapping — verified |
| UI/UX Design | D2 | D2 vs D1/D15 | FE; PM |
| DevOps / Platform | D9 | D9 vs D8/D11; F2 | **Cloud; QA** |
| Mobile Engineering | D3 | **D3 only** | **FE** |

### 10.3 Focus pairs

**Frontend vs Mobile.** Shared domains D1 and D4; identical primary constructs; identical facet targets. Separation rests entirely on D3 vs D1 interest. Beginners often encounter "apps" mainly on phones, which may blur the contrast. Expected separation: **low**. If pilot evidence cannot support a distinction, report them as a related group (blueprint §6.1).

**AI Engineer vs ML Engineer.** Mutual domain overlap (D6 and D7 in both profiles); no shared primary constructs; four facets differ. On paper the mapping distinguishes them, but the *student-facing* distinction ("building with existing AI" vs "teaching computers from examples") may not be understood. Expected separation: **moderate on paper; insufficient evidence** for beginners until cognitive interviews.

**Cloud vs DevOps/Platform.** Mutual domain overlap (D8, D9); shared primary construct SY; only F2 differs. Expected separation: **low**. This is one of the two highest-risk pairs.

**Systems Programmer vs Systems Architect.** Shared D14 (SP secondary); different primary constructs; only F4 and F5 differ among the facets. Expected separation: **moderate**. Systems Architect is typically a later-career direction; a beginner's answers can indicate interest in system-level thinking, not readiness for the role.

**Full Stack vs Frontend / Backend.** FS's primary domains are FE's and BE's primary domains. The mapping avoids pure averaging through F4 (breadth) and construct differences, but a student with moderate interest in both D1 and D4 who is simply undecided produces a similar profile. Expected separation: **low to moderate**. The related-group approach should be preserved.

**QA, Data Engineer, DevOps.** All three share primary constructs SY and AD. QA/DevOps also have mutual domain overlap. Separation depends on D11 vs D5 vs D9 interest and on facets (F1, F2, F4, F6, depending on the pair). Expected separation: QA/DevOps **low**; DE/QA and DE/DevOps **moderate** (no or limited domain overlap).

**Product Management.** Mapping contains only D15 (P) and D2 (S) and constructs UE, CC, AN, CR; **no technical domain or programming construct** is required — consistent with the brief. Separation from technical careers is **higher**; from UX it is **moderate** (mutual overlap D2/D15).

**UI/UX vs Frontend.** Mutual domain overlap (D1, D2); shared primary UE; three facets differ. Expected separation: **moderate**, provided "design" and "build" are clearly worded.

### 10.4 Answer: can all 16 directions realistically be distinguished?

- **Established evidence:** none.
- **Design judgement:** *not all with confidence.* Most directions have a unique primary interest domain and are plausibly separable **if** students understand the domain wording. FE/MOB, Cloud/DevOps, QA/DevOps and the FE/FS/BE triangle are unlikely to be reliably separated by the current design alone. The related-group reporting approach should be planned from the start, and the final number of individually reported directions should be treated as **pilot-dependent**.

---

## 11. Career-pair risk register

Labels are qualitative design judgements: **Low**, **Moderate**, **Higher** expected separation, or **Insufficient evidence**. They are not empirical classifications.

| # | Pair | Shared domains | Shared primary constructs | Facets that differ | Proposed separation source | Likely sufficient? | Pilot evidence needed | If insufficient | Label |
|---|---|---|---|---|---|---|---|---|---|
| R-01 | Frontend / Mobile | D1, D4 | UE, AD (identical) | None | D1 vs D3 interest | Doubtful | Whether D1 and D3 responses separate students; cognitive interviews on "web" vs "phone" | Report as related group | **Low** |
| R-02 | Cloud / DevOps | D8, D9 (mutual) | SY | F2 only | D8 vs D9 interest; F2 | Doubtful | D8/D9 distinctness; F2 interpretability | Related group | **Low** |
| R-03 | QA / DevOps | D9, D11 (mutual) | SY, AD (identical) | F1, F2, F6 | D11 vs D9 interest; facets | Uncertain | D9/D11 distinctness | Related group or explain overlap | **Low** |
| R-04 | Frontend / Full Stack | D1, D4 (mutual) | UE | F1, F4 | D4 interest + F4 breadth | Uncertain | Whether balance + breadth separates FS from undecided profiles | Related web group | **Low** |
| R-05 | Backend / Full Stack | D4, D5 (mutual) | LO | F1, F4, F6 | D1 interest + F4 | Uncertain | As R-04 | Related web group | **Low** |
| R-06 | Data Engineer / DevOps | D8 | SY, AD (identical) | F2, F4 | D5 vs D9 interest; F2, F4 | Plausible | Domain distinctness | Explain overlap | **Moderate** |
| R-07 | Data Engineer / QA | none | SY, AD (identical) | 4 facets | D5 vs D11; facets | Plausible | Domain distinctness | Explain overlap | **Moderate** |
| R-08 | AI / ML | D6, D7 (mutual) | none | 4 facets | D7 vs D6; constructs; F4/F6 | Uncertain for beginners | Cognitive interviews on AI vs ML wording | Related AI/ML group | **Insufficient evidence** |
| R-09 | Systems Programmer / Systems Architect | D14 | none | F4, F5 only | D13 vs D14; F4, F5 | Plausible | Interpretation of D13/D14 by beginners | Explain career-stage difference | **Moderate** |
| R-10 | Embedded / Systems Programmer | D12, D13 (mutual) | LO | 4 facets | D12 vs D13 | Plausible | D12/D13 distinctness | Related group | **Moderate** |
| R-11 | Backend / Data Engineer | D4, D5 (mutual) | SY | 2 facets | D4 vs D5 | Uncertain (jargon) | Cognitive interviews on D4/D5 wording | Related group | **Moderate** |
| R-12 | Backend / Systems Architect | D4, D14 (mutual) | SY | 4 facets | D14; F4, F5 | Plausible | D14 interpretation | Explain | **Moderate** |
| R-13 | ML / Data Engineer | D5 | none | Several | D6 vs D5; constructs | Plausible | D5/D6 wording | Explain | **Moderate** |
| R-14 | Full Stack / Data Engineer | D4, D5 (mutual) | none | 4 facets | D1 vs D5 | Plausible | — | Explain | **Moderate** |
| R-15 | Frontend / UI-UX | D1, D2 (mutual) | UE | 3 facets | Build vs design | Plausible with clear wording | Design-vs-build wording | Explain | **Moderate** |
| R-16 | Product Management / UI-UX | D2, D15 (mutual) | UE | 4 facets | D15 vs D2; F5 | Plausible | — | Explain | **Moderate** |
| R-17 | Cloud / Cybersecurity | D8, D10 (mutual) | none | 3 facets | D8 vs D10; F2, F3 | Plausible | — | Explain | **Moderate** |
| R-18 | QA / Cybersecurity | D10 not shared; overlapping "finding problems" theme | AD | F2, F3 and others | D11 vs D10; F2, F3 | Plausible | Wording of "protect" vs "verify" | Explain | **Higher** |
| R-19 | Data Engineer / Cloud | D8 | SY | 1 facet | D5 vs D8 | Plausible (domains differ) | — | Explain | **Moderate** |
| R-20 | ML / Systems Programmer | none | LO | 1 facet | D6 vs D13 | Plausible (domains differ) | — | Explain | **Higher** |
| R-21 | Embedded / FE, FS, AI, MOB | FE/FS/MOB share none with D12; AI none | varies | 1 facet each | D12 interest | Plausible (domains differ) | — | Explain | **Higher** |
| R-22 | Product Management / Systems Architect | none | none | Several | D15 vs D14 | Likely | — | — | **Higher** |
| R-23 | Product Management / technical engineering roles | none (PM has no technical domain) | none or limited | Several | D15; UE/CC; F5 | Likely | Confirm PM items need no technical knowledge | — | **Higher** |

### 11.1 Answer: which pairs are at greatest risk?

R-01 Frontend/Mobile, R-02 Cloud/DevOps, R-03 QA/DevOps, R-04/R-05 the Full Stack triangle, and R-08 AI/ML (insufficient evidence on beginner understanding).

### 11.2 Answer: when should related groups be reported instead of individual rankings?

- **Established evidence:** none establishes a DevTrack rule.
- **Design recommendation:** when pilot evidence shows that the members of a candidate group (blueprint §6.1) are not reliably distinguished by the available evidence for typical respondents, and — at the individual level — when a student's evidence does not separate them. The *criterion* for "not reliably distinguished" must be specified by a psychometrician using pilot data; no threshold is proposed here (blueprint U-12).

---

## 12. Reliability and validity framework

### 12.1 Sources of validity evidence (general framework)

The Standards (S01) organise validity evidence by source, consistent with Messick's unified view (S10). The table applies each to DevTrack.

| Evidence | Question it answers for DevTrack | Planned activity | Stage (§14) |
|---|---|---|---|
| Content | Do career, construct, domain and facet definitions and items represent what they claim, for beginners? | Expert and practitioner review | A |
| Response process | Do students interpret items as intended, without needing technical knowledge? | Cognitive interviews (S15) | B |
| Internal structure | Do items for a construct/domain/facet hang together, and are the constructs distinguishable? | Factor-analytic or IRT analyses | D |
| Reliability / precision | How consistent and precise are reported scores? | Internal consistency, test–retest | D |
| Relations to other variables — convergent / discriminant | Do DevTrack interest scores relate to an established interest measure as expected, and constructs differ from each other? | Multitrait–multimethod logic (S19) | D/E |
| Criterion-related | Do results relate to later relevant outcomes (e.g. persistence, satisfaction)? | Longitudinal follow-up — only if justified and ethically approved | Later |
| Fairness (invariance, DIF) | Do items and scores function the same across groups? | Invariance testing (S16); DIF (S20) | D |
| Consequences | How do students interpret and act on reports? Any harm (e.g. discouraging groups)? | Report-interpretation studies | C–E |
| Career-pair separability | Can the evidence distinguish career pairs? | Pair analyses (§11) | D |
| Usability and burden | Can students complete it comfortably? | Usability pilot | C |

### 12.2 Methods — what each answers, when it applies

| Method | Question answered | When appropriate | Required data | Key assumptions | Limitations | DevTrack now or later? |
|---|---|---|---|---|---|---|
| Cronbach's alpha | Internal consistency of a scale | Unidimensional scale; items assumed to have equal loadings (tau-equivalence) | Item responses from a pilot | Unidimensionality; tau-equivalence; uncorrelated errors | Can misestimate reliability when assumptions fail; widely criticised as a default (S17, with critiques noted) | Later (pilot) |
| McDonald's omega | Model-based internal consistency | When a factor model fits | Item responses; fitted factor model | Correct model specification | Depends on model choice; not universally preferred (critiques exist) | Later |
| Exploratory factor analysis | What structure do items show? | Early, when structure is uncertain (likely for DevTrack's constructs) | Pilot responses | Adequate sample and item properties; appropriate treatment of ordinal data | Many analytic choices; exploratory | Later (Stage D) |
| Confirmatory factor analysis | Does a hypothesised structure fit? | After structure is specified (e.g. after EFA in a separate sample) | Pilot or follow-up sample | Correct model; ordinal estimation as appropriate | Fit criteria involve judgement | Later |
| Item response theory | How items function across the trait range; precision by level | When item-level precision or adaptive selection is needed | Larger calibration samples | Model fit; dimensionality; local independence | Data-demanding | Later (if adaptive design proceeds) |
| Thurstonian IRT | Normative scores from forced-choice data | Only if forced-choice blocks are designed for it | Calibration data for blocks | Model-specific design requirements (S08, S09) | Complex; requires specialist | Not planned; possible future (U-13) |
| Test–retest | Stability over time | When preferences are expected to be fairly stable over the interval | Same students twice | Real change not expected in interval | Interval choice is a judgement | Later, if feasible |
| Measurement invariance | Are scores comparable across groups? | Before comparing groups or claiming fairness | Group-identified responses | Adequate groups; model fit | Requires group data and privacy safeguards | Later |
| DIF analysis | Do specific items function differently across groups at the same trait level? | Item-level fairness review | Group-identified responses | Matching variable quality | Flags items; does not explain causes | Later |

**No sample sizes, cutoffs, alpha/omega targets, fit thresholds, DIF thresholds, correlation cutoffs or retest intervals are proposed.** Each must be set by a statistician or psychometrician for the specific analysis, with sources and context documented.

### 12.3 Answers

- **Evidence before claiming reliability:** pilot data showing acceptable precision for *each reported score*, using methods and criteria chosen and justified by a psychometrician, plus stability evidence where the claim implies stability. **Today: none exists.**
- **Evidence before claiming validity:** accumulated evidence for the intended interpretation (exploration guidance) across content, response process, internal structure, relations to other variables, fairness and consequences (S01, S10). Validity is never "complete"; claims must be limited to what the evidence supports. **Today: none exists.**

---

## 13. Fairness and bias considerations

| Risk | DevTrack exposure | Mitigation (design) | Evidence needed |
|---|---|---|---|
| Prior technology exposure | Interest, curiosity and facet items may be easier to endorse for exposed students | Plain-language activity wording; experience report-only; selection independence | Compare responses by experience level; DIF |
| Gender | Large average interest differences are documented in the general population (S06); results could reproduce stereotypes | Neutral wording; avoid gendered examples; report directions, not verdicts | DIF and invariance by gender; consequence review |
| Socioeconomic and access | Access to devices, kits, internet affects exposure | Never assume access; `not_tried_yet` neutral | Group comparisons where ethically collected |
| Language and reading level | Technical jargon; non-native readers | Define reading level; glossary-free wording | Cognitive interviews with varied language backgrounds |
| Culture | Self-promotion norms (CC, F5), leadership norms | Balanced, non-judgemental wording | DIF; invariance |
| Confidence | Less confident students may under-endorse (LW, F5, AD) | LW report-only; non-judgemental reports | Interpretation studies |
| Academic performance | Must not enter at all | Not collected; review checklist | Bank-lint rule (future) |
| Disability / accessibility | Terminal interface limits | Accessibility review (ITC/ATP guidance, S04) | Usability with assistive technologies |

The Standards treat fairness as a foundational concern (S01). DIF and invariance analyses require group membership data; collecting it raises **consent and privacy** obligations that must be resolved before any pilot (outstanding project decision).

---

## 14. Pilot-study roadmap

Sample sizes are **not** prescribed. Sample-size planning must depend on the specific analysis (e.g. factor models, IRT, DIF), the number of items and response categories, model complexity, the number of groups compared, the estimation method and expected effects — and should be done with a statistician.

| Stage | Purpose | Activities | Inputs | Outputs / decisions |
|---|---|---|---|---|
| **A — Content review** | Content evidence | Review career, construct, domain and facet definitions; review mappings (blueprint U-01); review draft items against rubrics; beginner-accessibility and bias review; academic-marks and jargon check | Blueprint; this document; draft items | Revised definitions and mappings; documented agreement and disagreements; item revisions |
| **B — Cognitive interviews** | Response-process evidence | Think-aloud and probing with beginners (S15): interpretation of domain wording (esp. D4, D5, D6, D8, D13), AN/LO/SY distinctions, facet poles, reverse-keyed wording, "none of these" | Revised items | List of misunderstood terms and options; items to revise or drop; evidence for U-10 |
| **C — Small usability pilot** | Usability, burden, consequences (early) | Fixed-form administration in the terminal; record completion, skips, timing, interface problems, student feedback; test report wording | Response validator (Task 4, done); fixed-form flow (Task 5, §20.2); privacy and consent decisions (§20.3) | Interface fixes; burden observations; report-wording revisions |
| **D — Larger psychometric pilot** | Internal structure, reliability, fairness, separability | Item distributions; response styles; EFA/CFA as appropriate; reliability/precision; invariance and DIF where groups are available; career-pair analyses; test–retest where feasible | Larger sample planned with a statistician | Evidence for/against constructs, domains, facets and pairs; decisions on merges and related groups |
| **E — Revision and independent review** | Decisions and sign-off | Remove or revise weak items; reassess mappings; document decisions; independent psychometric review; plan further validation | Stage D results | Approved configuration; documented limitations; next validation plan |

---

## 15. Question bank and assessment-length decisions

### 15.1 What determines bank size

1. **Coverage requirements** — the number of independent statements needed per domain, construct and facet (after Stage A fixes the target sets).
2. **Item survival** — the proportion of drafted items that survive review, cognitive interviews and pilot analysis.
3. **Administration design** — a fixed form needs far fewer items than an adaptive design; adaptive designs require enough alternatives per target to limit repeated exposure (constrained selection and content balancing are established ideas in adaptive testing, S11).
4. **Overlap control** — "enemy" items (Task 2 `enemyGroup`) must not appear together; near-duplicates must be detected in review.
5. **Retirement and refresh** — items are retired over time (Task 2 `retired` status), so the bank must exceed the active minimum.

### 15.2 What determines assessment length

1. Minimum evidence per reported target (precision by number of items — pilot-dependent).
2. Burden: completion time, drop-out and fatigue observed in Stages C–D.
3. Purpose: exploration guidance may tolerate less precision than high-stakes uses, but the acceptable level must be agreed explicitly.
4. Whether adaptivity measurably improves precision or separability compared with a fixed form.

### 15.3 Monitoring

| Concern | How to measure |
|---|---|
| Fatigue and drop-out | Completion rate; position of drop-out; response time per item; increase in skips or straight-lining late in the session |
| Exposure and overuse | Frequency each item is administered across students (log-based); only relevant if selection exists |
| Repetition / overlapping evidence | Enemy groups; review for near-duplicate wording; correlation of item responses in the pilot |
| Insufficient evidence for a career | Coverage of that career's targets in a session; if below the agreed minimum, report the career as "not enough evidence" rather than as a low fit (consistent with the earlier planning principle) |

### 15.4 Answer: are 250–450 bank items and ~50 administered questions justified?

- **Established evidence:** none.
- **Design judgement:** **not justified yet**; they are planning assumptions (blueprint P-17). A fixed-form pilot (Stage C/D) can proceed with a much smaller reviewed item set; bank size should be derived afterwards from coverage requirements, item survival and the chosen administration design. Adaptive allocation must not be fixed before pilot evidence exists.

### 15.5 Recommended empirical process

1. Fix target sets after Stage A.
2. Draft a reviewed item pool sized for **fixed-form** piloting with generous coverage per target (exact counts set with a psychometrician).
3. Pilot (Stages C–D); estimate item quality and precision as a function of length.
4. Decide fixed vs adaptive administration based on evidence.
5. Derive bank size from coverage × survival × design; document the reasoning.

---

## 16. Research provenance register

Verification status key: **Verified** = bibliographic identity confirmed from a primary record (publisher/DOI/official page) or multiple consistent records; **Partially verified** = identity confirmed but some details (DOI, issue, page, section) unconfirmed or confirmed only by one secondary record; **Unresolved** = cannot be confirmed. **Content was not read in full for any source** (§4.2).

| ID | Title | Author / organisation | Year | Venue / publisher | DOI / URL | Location verified | What it actually supports | Applicability to DevTrack | Limitations | Primary / secondary | Label | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S01 | *Standards for Educational and Psychological Testing* | AERA, APA, NCME | 2014 | AERA | https://www.testingstandards.net/open-access-files.html | Chapter level only (Validity; Reliability/Precision and Errors of Measurement; Fairness in Testing; Test Design and Development) — chapter structure confirmed via library catalogue | Validity, reliability, fairness and design principles | General framework for §12–14 | No page or standard numbers verified; revision under way | Primary (open access) | `AUTHORITATIVE_STANDARD` | Partially verified |
| S02 | *O\*NET Interest Profiler Manual* | Rounds, J., Hoff, K., & Lewis, P. (Eds.); National Center for O\*NET Development / U.S. DOL ETA | 2021 | O\*NET Center | https://www.onetcenter.org/reports/IP_Manual.html | Landing-page statement: "designed for use in educational planning, career exploration, and career guidance" | Exploration framing; rating-based interest inventories as a recognised format | Framing only | Not DevTrack's careers or items; O\*NET items must not be copied | Primary | `OFFICIAL_FRAMEWORK` | Verified (landing page) |
| S03 | *O\*NET Interest Profiler Short Form Psychometric Characteristics: Summary* | Rounds, J., Su, R., Lewis, P., & Rivkin, D. | 2010 | O\*NET Center | https://www.onetcenter.org/reports/IPSF_Psychometric.html | Summary page | Short interest scales developed and evaluated psychometrically | Method precedent (expert review + empirical evaluation) | RIASEC scales only | Primary | `OFFICIAL_FRAMEWORK` | Partially verified |
| S04 | *Guidelines for Technology-Based Assessment*, Version 1.1 | International Test Commission & Association of Test Publishers | 2025 | ITC/ATP | PDF link reported by secondary sources: https://www.testpublishers.org/assets/TBA%20Guidelines%20ver%201.1%20July%202025.pdf | Document existence and version via secondary sources and ATP committee page | Advisory guidance on technology-based assessment (design, fairness, privacy, security) | Terminal delivery, accessibility, privacy | Non-binding; sections not read | Secondary confirmation | `OFFICIAL_FRAMEWORK` | Partially verified |
| S05 | "Vocational Interests and Performance: A Quantitative Summary of Over 60 Years of Research" | Nye, C. D., Su, R., Rounds, J., & Drasgow, F. | 2012 | *Perspectives on Psychological Science*, 7(4), 384–403 | https://doi.org/10.1177/1745691612449021 | Abstract | Interests relate to performance and persistence; congruence indices relate more strongly | Interest is meaningful but not proof of ability | General populations; not technology careers | Primary | `PEER_REVIEWED_EMPIRICAL` | Verified |
| S06 | "Men and things, women and people: A meta-analysis of sex differences in interests" | Su, R., Rounds, J., & Armstrong, P. I. | 2009 | *Psychological Bulletin*, 135(6), 859–884 | https://doi.org/10.1037/a0017364 (PubMed 19883140) | Abstract | Large average sex differences in interests, especially things–people | Fairness monitoring (§13) | Inventory-based; does not show DevTrack bias. **Not a person–environment-fit source** (§4.3) | Primary | `PEER_REVIEWED_EMPIRICAL` | Verified |
| S07 | "Some properties of ipsative, normative, and forced-choice normative measures" | Hicks, L. E. | 1970 | *Psychological Bulletin*, 74, 167–184 | DOI not verified | Bibliographic record via multiple citing sources; typology via secondary descriptions | Distinction among normative, ipsative and quasi-ipsative measures | §9.3 | Not read; content secondhand | Secondary for content | `PEER_REVIEWED_METHOD` | Partially verified |
| S08 | "Item Response Modeling of Forced-Choice Questionnaires" | Brown, A., & Maydeu-Olivares, A. | 2011 | *Educational and Psychological Measurement*, 71(3), 460–502 | https://doi.org/10.1177/0013164410375112 | Abstract | Thurstonian IRT for forced-choice; classical scoring yields ipsative data | §9.3 | Requires calibration | Primary | `PEER_REVIEWED_METHOD` | Verified |
| S09 | "How IRT Can Solve Problems of Ipsative Data in Forced-Choice Questionnaires" | Brown, A., & Maydeu-Olivares, A. | 2013 | *Psychological Methods*, 18(1), 36–52 | https://doi.org/10.1037/a0030641 | Abstract / repository record | Problems arise from scoring; appropriate IRT models can address them | §9.3; U-13 | Requires suitable design and calibration | Primary | `PEER_REVIEWED_METHOD` | Verified |
| S10 | "Validity of Psychological Assessment: Validation of Inferences From Persons' Responses and Performances as Scientific Inquiry Into Score Meaning" | Messick, S. | 1995 | *American Psychologist*, 50(9), 741–749 | DOI not verified | Bibliographic records | Validity as a property of score meaning; several aspects of construct validity | §12 framing | Conceptual | Primary (record) | `PEER_REVIEWED_METHOD` | Partially verified |
| S11 | "Procedures for Selecting Items for Computerized Adaptive Tests" | Kingsbury, G. G., & Zara, A. R. | 1989 | *Applied Measurement in Education*, 2(4), 359–375 | https://doi.org/10.1207/s15324818ame0204_6 | Abstract (ERIC-derived); bibliographic details re-confirmed against the Crossref record on 2026-12-18 | Item-selection procedures, including constrained adaptive testing | §15.1 (future selection) | IRT-based CAT context | Primary (record) | `PEER_REVIEWED_METHOD` | Verified (upgraded from the blueprint's partial status) |
| S12 | "Response Styles in Marketing Research: A Cross-National Investigation" | Baumgartner, H., & Steenkamp, J.-B. E. M. | 2001 | *Journal of Marketing Research*, 38(2), 143–156 | DOI reported as 10.1509/jmkr.38.2.143.18840 (single aggregator) | Abstract | Several response styles affect scale scores and inter-scale correlations | §9.2 | Consumer samples, EU countries | Primary (record) | `PEER_REVIEWED_EMPIRICAL` | Partially verified (DOI) |
| S13 | "Misresponse to Reversed and Negated Items in Surveys: A Review" | Weijters, B., & Baumgartner, H. | 2012 | *Journal of Marketing Research*, 49(5), 737–747 | https://doi.org/10.1509/jmr.11.0368 | Abstract | Misresponse to reversed/negated items; recommendations | §9.4 | Marketing scales | Primary (record) | `PEER_REVIEWED_METHOD` | Verified |
| S14 | "Using reversed items in Likert scales: A questionable practice" | Suárez-Alvarez, J., Pedrosa, I., Lozano, L. M., García-Cueto, E., Cuesta, M., & Muñiz, J. | 2018 | *Psicothema*, 30(2), 149–158 | https://doi.org/10.7334/psicothema2018.33 | Abstract | Mixed keying associated with lower reliability and disturbed unidimensionality in the studied scale | §9.4 | One construct (self-efficacy), one sample | Primary | `PEER_REVIEWED_EMPIRICAL` | Verified |
| S15 | *Cognitive Interviewing: A Tool for Improving Questionnaire Design* | Willis, G. B. | 2005 (catalogue date; publisher lists 2004) | SAGE | Publisher catalogue page | Catalogue records | Methods for cognitive interviewing (think-aloud, probing) | Stage B | Scholarly book, not journal-refereed | Primary (record) | `PEER_REVIEWED_METHOD` (book) | Verified (bibliographic) |
| S16 | "A Review and Synthesis of the Measurement Invariance Literature: Suggestions, Practices, and Recommendations for Organizational Research" | Vandenberg, R. J., & Lance, C. E. | 2000 | *Organizational Research Methods*, 3, 4–70 | DOI reported as 10.1177/109442810031002 (single aggregator) | Bibliographic records | Invariance testing approach | §12 fairness | Organisational research context | Primary (record) | `PEER_REVIEWED_METHOD` | Partially verified (DOI, issue) |
| S17 | "Thanks coefficient alpha, we'll take it from here" | McNeish, D. | 2018 | *Psychological Methods*, 23(3), 412–433 | https://doi.org/10.1037/met0000144 | Abstract | Limitations of alpha; alternatives such as omega | §12.2 | Critiques exist (e.g. a published reply arguing alpha remains useful — details not verified) | Primary | `PEER_REVIEWED_METHOD` | Verified |
| S18 | "Optimal number of response categories in rating scales: Reliability, validity, discriminating power, and respondent preferences" | Preston, C. C., & Colman, A. M. | 2000 | *Acta Psychologica*, 104, 1–15 | https://doi.org/10.1016/S0001-6918(99)00050-5 | Abstract-level and secondary descriptions | Number of categories affects reliability/validity/preferences in their study | §9.2 (context only) | Specific sample and item type; not prescriptive for DevTrack | Primary (record) | `PEER_REVIEWED_EMPIRICAL` | Verified (bibliographic) |
| S19 | "Convergent and discriminant validation by the multitrait-multimethod matrix" | Campbell, D. T., & Fiske, D. W. | 1959 | *Psychological Bulletin*, 56(2), 81–105 | DOI not verified | Bibliographic records | Convergent/discriminant validation logic | §12.1 | Classic method; modern variants exist | Primary (record) | `PEER_REVIEWED_METHOD` | Partially verified |
| S20 | *Differential Item Functioning* | Holland, P. W., & Wainer, H. (Eds.) | 1993 | Lawrence Erlbaum Associates | ETS catalogue record | Catalogue records | DIF concepts and methods | §12–13 | Edited volume; page counts differ between catalogues | Primary (record) | `PEER_REVIEWED_METHOD` (book) | Verified (bibliographic) |
| S21 | "Measurement and control of response bias" | Paulhus, D. L. | 1991 | In Robinson, Shaver & Wrightsman (Eds.), *Measures of Personality and Social Psychological Attitudes* (pp. 17–59), Academic Press | — | Bibliographic records | Response biases including socially desirable responding | §9.2 | Book chapter | Primary (record) | `PEER_REVIEWED_METHOD` (chapter) | Verified (bibliographic) |
| S22 | "Use of situational judgment tests to predict job performance: A clarification of the literature" | McDaniel, M. A., Morgeson, F. P., Finnegan, E. B., Campion, M. A., & Braverman, E. P. | 2001 | *Journal of Applied Psychology*, 86(4), 730–740 | https://doi.org/10.1037/0021-9010.86.4.730 | Abstract | SJTs predict job performance and are reported to relate to cognitive ability | §9.6 — why DevTrack scenarios must not be judgement-scored | Selection context, not exploration | Primary (record) | `PEER_REVIEWED_EMPIRICAL` | Verified |
| S23 | Published reply to McNeish (2018) defending coefficient alpha (Raykov & Marcoulides, *Educational and Psychological Measurement*, 2019, as surfaced in search) | — | 2019 | — | — | Title surfaced in search only | Existence of critique | §12.2 note only | Details not confirmed | Secondary | `UNVERIFIED_REFERENCE` | Unresolved |

**Totals:** 23 sources reviewed — **14 verified** (bibliographic identity confirmed: S02, S05, S06, S08, S09, S11, S13, S14, S15, S17, S18, S20, S21, S22), **8 partially verified** (S01, S03, S04, S07, S10, S12, S16, S19), **1 unresolved** (S23). Library-catalogue and encyclopaedia pages used during verification are treated as `SECONDARY_SOURCE` and are not separate entries.

**No source validates DevTrack's 16 careers, its mappings, its constructs, domains, facets or questions.**

---

## 17. Decision register

Status: **Retain**, **Refine**, **Unresolved**, **Reject**. Nothing here changes an existing decision; changes are listed separately in Appendix A.

| ID | Decision | Current proposal | Evidence category | Supporting source | Direct support | Applicability | Limitations | Additional evidence | Status | Approval required |
|---|---|---|---|---|---|---|---|---|---|---|
| DR-01 | Intended use: exploration, not selection | Blueprint §1.1 | `AUTHORITATIVE_STANDARD` / `OFFICIAL_FRAMEWORK` | S01; S02 | Uses must be stated and supported; interest inventories for exploration | Direct (framing) | Does not validate DevTrack | Consequence studies | Retain | Project owner |
| DR-02 | 16 career directions | Blueprint §2 | `DESIGN_HYPOTHESIS` | None | — | — | Separability risks (§11) | Practitioner review; pilot separability | Retain provisionally | Career-guidance expert; project owner |
| DR-03 | Nine constructs | Blueprint §3 | `DESIGN_HYPOTHESIS` | None | — | — | AN/LO/SY overlap | Cognitive interviews; internal structure | Refine | Psychometrician; expert |
| DR-04 | Learning willingness report-only | Enforced | `DESIGN_HYPOTHESIS` (policy) | None (policy) | — | — | — | Report-interpretation study | Retain | Project owner |
| DR-05 | Fifteen interest domains | Blueprint §5.1 | `DESIGN_HYPOTHESIS` | None (O\*NET may inform review) | — | — | Jargon in D4/D5/D6/D8/D13 | Cognitive interviews | Refine | Practitioners; expert |
| DR-06 | Six facets | Blueprint §5.1 | `DESIGN_HYPOTHESIS` | None | — | — | F5 concentration; possible correlations | Pilot correlations | Refine | Psychometrician |
| DR-07 | Career mappings (P/S, L/M/H) | Blueprint §5.3 | `DESIGN_HYPOTHESIS` | None | — | — | Identical profiles for some pairs | Expert review; pilot | Unresolved | Expert panel |
| DR-08 | Five channels; one response → one channel | Enforced | `DESIGN_HYPOTHESIS` (engineering) | None | — | — | Conceptual overlap remains | Discriminant evidence | Retain | Technical reviewer |
| DR-09 | Experience report-only; `not_tried_yet` neutral | Enforced at question level | `DESIGN_HYPOTHESIS` (policy) + fairness principle | S01 (fairness chapter, general) | Fairness as foundational concern | Indirect | Selection independence not yet testable | Tests when selection exists; DIF by experience | Retain | Project owner |
| DR-10 | Academic marks excluded | Policy | `DESIGN_HYPOTHESIS` (policy) | None | — | — | Not machine-enforced | Bank lint; review checklist | Retain | Project owner |
| DR-11 | Ratings-only career-fit evidence | Blueprint §4.1 rule 3 | `PEER_REVIEWED_METHOD` (rationale) + `DESIGN_HYPOTHESIS` (rule) | S07, S08, S09 | Conventional forced-choice scoring yields ipsative data; specialised models need design and calibration | Supports conservative choice | Not enforced in code | Enforce in scoring; pilot | Retain | Psychometrician |
| DR-12 | Forced choice descriptive only | Blueprint | As DR-11 | S08, S09 | As DR-11 | — | Could change with calibrated design | Specialist design and calibration | Retain (revisit via U-13) | Psychometrician |
| DR-13 | Reverse-keyed statements | Unresolved (blueprint U-10); blueprint §7.2/§7.3 no longer recommend them (corrected at the Task 3B audit closure); facet low-pole statements are not reverse keying (§9.4) | `PEER_REVIEWED_EMPIRICAL` / `METHOD` (mixed evidence) | S12, S13, S14, S21 | Response styles exist; reversed items have costs | Indirect | Not beginner/career-specific | Cognitive interviews; pilot form comparison | Unresolved | Psychometrician |
| DR-14 | Rating-scale length | Not fixed (schema allows ≥2 points) | `PEER_REVIEWED_EMPIRICAL` (context) | S18 | Category number affects properties in studied context | Indirect | Not prescriptive | Cognitive interviews; pilot | Unresolved | Psychometrician |
| DR-15 | "None of these" exclusivity | Enforced for submitted answers by the Task 4 response validator; interface rules 2–3 pending (Task 5) | `DESIGN_HYPOTHESIS` (engineering) | None | — | — | Interface behaviour not yet built | Interface tests (Task 5); cognitive interviews on "none of these" (Stage B) | Retain (implemented for responses) | Technical reviewer |
| DR-16 | Scenarios: preference, never judgement-scored | Blueprint §7.2; Task 2 blocks correct answers | `PEER_REVIEWED_EMPIRICAL` (risk) + design | S22 | Judgement-scored SJTs relate to cognitive ability in selection research | Supports avoiding judgement scoring | Different context | Expert review of scenarios | Retain | Expert |
| DR-17 | Related career groups | Blueprint §6.1 | `DESIGN_HYPOTHESIS` | None | — | — | No criterion yet | Pilot separability | Retain (criterion unresolved) | Psychometrician; project owner |
| DR-18 | Bank 250–450; ~50 administered | Planning assumption | `DESIGN_HYPOTHESIS` | None | — | — | Unjustified | §15.5 process | Unresolved | Psychometrician; project owner |
| DR-19 | Adaptive selection | Not designed | `PEER_REVIEWED_METHOD` (general) | S11 | Constrained selection methods exist | Future | IRT-calibrated context | Decide after pilot | Unresolved | Psychometrician |
| DR-20 | Reliability claims | None made | `AUTHORITATIVE_STANDARD` | S01, S17 | Precision must be evaluated for reported scores | Direct (requirement) | — | Stage D | Unresolved | Psychometrician |
| DR-21 | Fairness analyses (DIF, invariance) | Planned | `PEER_REVIEWED_METHOD` | S16, S20, S06 | Methods and risk evidence | Direct (method) | Needs group data and consent | Privacy policy; Stage D | Unresolved | Psychometrician; privacy owner |
| DR-22 | Cognitive interviews before pilot | Proposed | `PEER_REVIEWED_METHOD` | S15 | Method for detecting interpretation problems | Direct (method) | — | Stage B | Retain | Project owner |
| DR-23 | Validity framework | Proposed (§12) | `AUTHORITATIVE_STANDARD` + `PEER_REVIEWED_METHOD` | S01, S10, S19 | Sources of validity evidence | Direct (framework) | General | All stages | Retain | Psychometrician |
| DR-24 | Technology-based delivery considerations | Proposed | `OFFICIAL_FRAMEWORK` | S04 | Advisory guidance | General | Sections not read | Read relevant sections | Refine | Technical reviewer |

---

## 18. Unresolved questions and answers to the 18 required questions

### 18.1 Answers (E = established evidence; R = design recommendation)

| # | Question | Answer |
|---|---|---|
| 1 | Are the nine constructs conceptually distinct enough? | **E:** none specific to DevTrack. **R:** partly — AN/LO/SY may not be distinguishable; AD/LO/TC are broadly tiered. Test in Stages B and D; prepare merge options (§5.3). |
| 2 | Is learning willingness correctly isolated? | **E:** enforced in code (Task 1 career weights; Task 2 question targets). **R:** yes structurally; also keep it out of selection and use non-judgemental reporting. |
| 3 | Are the 15 domains distinct and understandable? | **E:** none. **R:** broadly, but D4, D5, D6, D8, D13 need plain-language wording; D6/D7, D8/D9, D4/D5, D13/D14 boundaries are at risk (§6.3). |
| 4 | Are the six facets meaningful and beginner-friendly? | **E:** none are validated dimensions. **R:** plausible; F2 and F6 need concrete wording; F1/F6 and F4/F5 may be correlated; F5 separates few careers (§7.3). |
| 5 | Are the five channels appropriately separated? | **E:** structural separation is enforced. **R:** yes structurally; conceptual overlap and future selection independence remain (§8.2). |
| 6 | Is ratings-only career-fit evidence a defensible conservative start? | **E:** research supports caution about conventionally scored forced-choice data (S07–S09). **R:** yes. |
| 7 | When could forced-choice become career-fit evidence? | **E:** specialised models can recover normative information with appropriate design and calibration (S08, S09). **R:** only with a designed questionnaire, DevTrack calibration data, reliability/fairness evidence and psychometric approval (§9.3). |
| 8 | Reverse-keyed statements? | **E:** mixed — response styles exist (S12, S21); reversed items carry costs (S13, S14). **R:** leave unresolved; cognitive interviews and pilot comparison first (§9.4). |
| 9 | How should "none of these" exclusivity be enforced? | **E:** none needed; this is an engineering rule. **R:** authoritative rule in the response validator — **implemented in Task 4**, identifying the none option by its `isNoneOption` marker — plus automatic clearing in the terminal interface (rules 2 and 3), to be built and tested in Task 5 (§9.5, §20). |
| 10 | Can all 16 directions realistically be distinguished? | **E:** none. **R:** not all with confidence; plan related groups (§10.4). |
| 11 | Which pairs are at greatest risk? | **R:** Frontend/Mobile, Cloud/DevOps, QA/DevOps, the Full Stack triangle, and AI/ML for beginners (§11.1). |
| 12 | When to report related groups? | **E:** none. **R:** when pilot evidence shows a candidate group is not reliably distinguished, using a criterion set by a psychometrician (§11.2). |
| 13 | Are 250–450 and ~50 justified? | **E:** none. **R:** no — planning assumptions only; use the empirical process in §15.5. |
| 14 | Evidence before implementing scoring? | **R:** see §19 — at minimum completed Stage A content review of definitions and mappings, and Stage B cognitive-interview findings, before scoring is shown to students; an engineering prototype on synthetic data may be built earlier only if clearly marked experimental and never shown to students. |
| 15 | Evidence before claiming reliability? | **E:** Standards require precision evidence for reported scores (S01). **R:** Stage D pilot evidence per reported score, using psychometrician-chosen methods and criteria (§12.3). |
| 16 | Evidence before claiming validity? | **E:** validity requires accumulated evidence for the intended interpretation (S01, S10). **R:** content, response-process, structural, external, fairness and consequential evidence (§12.3); claims limited to what evidence supports. |
| 17 | Decisions requiring an external psychometrician / specialist | Construct structure and merges; rating-scale length; reverse-keying; reliability methods and criteria; sample-size planning; factor/IRT modelling; invariance and DIF methods and criteria; related-group criterion; forced-choice modelling; bank size and length; adaptive design. Career-guidance expert: career definitions and mappings. Privacy/ethics owner: group-data collection and consent. |
| 18 | Next engineering task after 3B | Response model and response validator (no scoring) — **completed as Task 4** (§20.1). Next: a fixed-form raw-response pilot flow, still without scoring (Task 5, §20.2), with privacy and consent decisions before any real data (§20.3). |

### 18.2 Open questions not yet assigned

| ID | Question | Owner (proposed) |
|---|---|---|
| OQ-01 | Target population, reading level and languages | Project owner |
| OQ-02 | Which student groups must be included in fairness analyses, and under what consent model | Project owner; privacy owner |
| OQ-03 | Which established interest measure (if any) could serve for convergent evidence, respecting licensing | Psychometrician |
| OQ-04 | Whether any follow-up (criterion-related) study is justified and ethical | Project owner; ethics advisor |
| OQ-05 | Who are the named content reviewers (blueprint U-08) | Project owner |

---

## 19. Recommendations before scoring

1. **Complete Stage A content review** of careers, constructs, domains, facets and mappings, with named experts and documented outcomes.
2. **Run Stage B cognitive interviews** on domain wording (esp. D4, D5, D6, D8, D13), AN/LO/SY distinctions, facet poles, reverse-keyed wording and "none of these".
3. ~~Resolve the blueprint inconsistency on reverse-keyed statements~~ — **done** at the Task 3B audit closure (Appendix B, D-2). The decision whether to use reverse-keyed statements remains open (U-10).
4. ~~Decide the semantics of facet "low" ratings in the Task 2 validator~~ — **done**: a facet's low pole is not reverse keying, so its rating no longer requires a keying rationale (Appendix B, D-1).
5. ~~Implement the response validator (including "none of these" exclusivity) before any data collection~~ — **done** in Task 4 (§20.1). The terminal interface must still apply "none of these" rules 2 and 3 (Task 5).
6. **Agree a privacy and consent model** before any real student data is collected, including the Task 5 pilot, and for any group data needed for fairness analyses (§20.3).
7. **Engage a psychometrician** for sample-size planning, analysis plans and all criteria (§18.1 Q17).
8. **Do not show any score, ranking or percentage to students** until Stage C–D evidence exists; if an engineering scoring prototype is built earlier, it must run only on synthetic data and be labelled experimental.
9. **Plan related-group reporting** from the outset for the high-risk pairs (§11.1).

*Note added 2026-12-19 (the items above are unchanged).* An opt-in experimental calculation mode now exists (§20.5). It is off by default, labelled experimental and intended only for sample content and test users, which is the allowance in item 8. Item 8 still applies to real students; showing any calculated value to them needs decision CD-1 in `docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md` §11.

---

## 20. Recommended next engineering task

### 20.1 Task 4 — completed: response model and response validator (no scoring)

Recommended in the original version of this section and implemented on 2026-12-18.

| Aspect | Delivered |
|---|---|
| Contract | `src/v2/contract/responseTypes.ts`. One response per question: `questionId`, `questionVersion` (the question's `metadata.version` when shown), `type` (the question type), `status` (`answered` or `skipped`), optional UTC `recordedAt`, and exactly one answer field for answered responses: `scalePoint` (rating; 1-based position of the chosen anchor, an ordinal code, not a score), `optionId` (single-select, scenario, experience) or `optionIds` (multi-select). No question content, no identity, no score of any kind |
| Validator | `src/v2/config/responseValidator.ts`: `validateResponse(input, question)`, `validateResponseSet(input, bank, options)`, `formatResponseIssues(issues)`. Issues use stable codes, paths and actionable messages, like Tasks 1–2. It never throws on malformed answers (it throws `TypeError` only for caller programming errors: options that are not an object; a `mode` other than `draft` or `complete`; a form that is not an actual array of question-ID strings, or lists unknown or repeated questions; no form in `complete` mode; or, since the contract-hardening follow-up, a missing or malformed `question` or `bank`, that is, one that could not have come from `validateQuestionBank`), never mutates or repairs input, and returns fresh copies |
| Rules enforced for one response | Strict field allowlist (unknown fields rejected; evaluation-like fields such as score, rank, confidence, fit or suitability rejected as scoring; correct-answer markers rejected); well-formed question ID; question ID, version and type match the question; answer field present and well-typed; rating point within the **configured** scale; option IDs belong to the question (labels are not IDs); multi-select non-empty, without duplicates, within `maxSelections` (counting measuring options, as Task 2 defines the limit) and with **"none of these" exclusivity identified by `isNoneOption`**, never by ID or label; skipped responses carry no answer; timestamps are real UTC instants |
| Rules enforced for a set (one session) | Unknown questions; duplicate responses to one question (no silent revision); responses outside the session's form when a form is given; two questions from one enemy group; in `complete` mode, one response (answered or skipped) per form question. `draft` mode (default) never requires unanswered questions |
| Experience and learning willingness | Validated exactly like other answers: the validator never reads evidence channels, so no answer can acquire a value. `not_tried_yet` produces the same response shape as every other level. An experience answer records the chosen option's ID; its level is resolved from the question, so the same fact is not stored twice |
| Not included | Scoring, ranking, weighting, confidence, adaptive selection, recommendations, storage, user interface, reports |
| Tests | 199 tests in `tests/v2/responseValidator.test.ts` (123 at delivery, plus 76 regression tests for the corrections below) with synthetic fixture `tests/v2/fixtures/syntheticResponses.ts`; every fixture question passes through the real Task 1 and Task 2 validators first. Mutation checks confirmed that removing key rules (none exclusivity, version check, skip rule, duplicate-selection check, marker-based none detection, limit counting) makes tests fail |
| Corrections after independent audits (2026-12-18) | A read-only audit (Copilot) found that `validateResponseSet` treated any `mode` other than `"complete"`, including misspellings such as `"compelete"`, as `draft`, so an incomplete submission could be accepted. The mode is now checked at run time: unsupported values, and options that are not an object, throw `TypeError` instead of falling back to `draft`. An omitted or undefined `mode` still means `draft`, as the contract allows. A second audit found two more defects, also fixed: (1) code importing `RESPONSE_SET_MODES` could append to it, and the validator read that array, so a mode such as `"surprise"` became accepted. The exported list is now frozen and the validator keeps its own private allowlist; (2) `formQuestionIds` given as a string was read character by character, so `"a"` was accepted as the form `["a"]` when a question had the one-character ID `a`. It must now be an actual array whose entries are all strings, checked before any ID is looked up. An empty array is still accepted; requiring a non-empty form is the Task 5 form validator's rule. A third audit (contract immutability and validation security, below) found the same defect in `RESPONSE_STATUSES`: appending `"maybe"` to it made `"maybe"` an accepted status. That list is now frozen too, and the validator keeps its own private allowlist, which must match the `ResponseStatus` type or the code does not compile |

**Integration audit (Tasks 1, 2 and 4).**

| Check | Result |
|---|---|
| Every Task 2 question type has a response form | Yes. `ANSWER_FIELD_BY_TYPE` is typed against `QuestionType`, so adding a question type without a response form fails type-checking |
| ID conventions | The response `questionId` uses the shared `ID_PATTERN`; option IDs must match bank option IDs, which Task 2 already checks |
| Channel semantics and learning-willingness isolation | Unchanged. Responses reference questions only; channels, targets and career weights stay in Tasks 1–2 and are not read |
| Scale, options, experience levels, scenario choices, none option, `maxSelections`, `enemyGroup`, `metadata.version` | All used as defined by Task 2; no Task 2 contract change was needed for Task 4 |
| Reverse keying vs low poles | Responses store the raw `scalePoint`; no reverse scoring or keying is applied anywhere (§9.4) |
| New scoring path | None. The validator module exports only the three validation functions and imports only the V2 contracts and validation primitives (guarded by tests) |

**Contract immutability and validation security audit (Tasks 1, 2 and 4; 2026-12-18).**

| Check | Result |
|---|---|
| Exported contract lists and lookup tables | All 15 are frozen at run time, nested lists included, and keep their readonly types. Code that imports them can no longer add, remove or replace values, so it cannot change what the validators accept. Before the audit, adding a value to `RESPONSE_STATUSES`, `TIER_LEVELS`, `QUESTION_TYPES` or most of the other lists made the validators accept it (tests: `tests/v2/contractImmutability.test.ts`) |
| Response statuses | Frozen. `validateResponse` keeps its own private allowlist, as it already did for set modes; the code does not compile if that allowlist and the `ResponseStatus` type differ |
| Shared validation helpers | The ID, date and timestamp patterns are no longer exported, because freezing cannot protect a regular expression: its `compile()` method rewrites it in place. `IssueCollector.prototype` is frozen, so no module can replace `add` and silence the validators |
| Malformed input | Every kind of input on the audit list is reported as issues without throwing: null, undefined, primitives, BigInt, symbols, functions, arrays and objects in each other's place, sparse arrays, circular values, nesting 100,000 levels deep, Infinity and -0 from JSON, Object.prototype member names as field names, IDs and keys, and `__proto__` fields from JSON (tests: `tests/v2/trustBoundaries.test.ts`). One defect was found and fixed: a question field named after an Object.prototype member, such as `constructor` or `__proto__`, made `validateQuestionBank` throw a `TypeError`. It is now reported as `UNKNOWN_FIELD` |
| Open recommendations | (1) to (3) were resolved and (4) was deferred by the contract-hardening follow-up below. As found: (1) `validateV2Config` read required fields through the prototype chain, unlike Tasks 2 and 4, and four Task 2 reads did the same (`scale.points`, `scale.anchors`, `rubric.keyingRationale`, `isNoneOption`). JSON input cannot trigger this; objects built in code or a polluted `Object.prototype` can. (2) Tasks 1 and 2 returned the caller's own object, so later changes to it, or a getter, changed the validated result, and a non-enumerable field such as a hidden `weight` survived validation. (3) Issue paths, and Task 1 and Task 2 messages, repeated input keys unescaped, terminal control characters included. (4) Issue lists have no size limit (see G-7) |

**Contract-hardening follow-up (Tasks 1, 2 and 4; 2026-12-18).** The brief for the audit above arrived cut off after its first input category (non-enumerable properties). The missing items could not be recovered and were not guessed. This follow-up resolved recommendations (1) to (3) and five related findings. Severity rates the impact on the validators' guarantees; nothing here changes what is measured.

*Confirmed behaviour (implemented and tested).*

| Finding | Severity | Before | Decision, and behaviour now | Tests |
|---|---|---|---|---|
| F1. Inherited fields | Medium | A configuration whose every field was inherited was accepted. A polluted `Object.prototype` could supply a missing `schemaVersion`, `points` or `keyingRationale`, and a polluted `isNoneOption` turned a valid bank into 17 issues. A polluted `Array.prototype` could fill a gap in an array | Only own fields and own array entries count, in all three validators. Values parsed from JSON are own fields, so valid files are unaffected | `trustBoundaries.test.ts` |
| F2. Validated results were the caller's objects | High | `result.config` and `result.bank` were the input itself. Later changes to the input reached the result and made later validators crash with a `TypeError`; a getter could give the validator one value and later readers another; a non-enumerable `weight` field survived validation | `validateV2Config` and `validateQuestionBank` validate a copy of the input and, when it is valid, freeze the copy at every depth and return it. Consequences are listed below | `validatedResults.test.ts` |
| F3. Input text in issues | Medium | Field names, IDs and values appeared raw: terminal escape sequences, line breaks that forge extra issue lines, bidirectional overrides, and keys of any length. In one probe, a long question ID repeated in 1,000 messages produced issue text 445 times the size of the input | Input text is shown as a JSON string literal with control, format and line-separator characters escaped, and is cut to its first 80 characters followed by its length. Field names of up to 80 letters, digits, `_`, `$` or `-` keep the `path.name` form; any other name is shown as `path["name"]`. Issue codes are unchanged, and paths change only for such unusual names | `trustBoundaries.test.ts`; one updated `responseValidator.test.ts` test |
| F5. Getters that throw | Low | Not covered by the documented contract; Task 2 read some fields twice | Outside the contract, because supported input is JSON-compatible data. An exception thrown while reading the input reaches the caller unchanged from all four validators. Tasks 1 and 2 now read each input field exactly once, so a Task 1 getter on an unknown field, which was never read before, is now read | `trustBoundaries.test.ts`, `validatedResults.test.ts` |
| F6. Missing or malformed trusted dependencies | Medium | A malformed configuration passed to `validateQuestionBank`, or a malformed question or bank passed to `validateResponse` or `validateResponseSet`, caused unrelated `TypeError`s, or let a scale point of 1000 pass | They throw a `TypeError` that names the first problem and says to validate the dependency first. A malformed dependency is a programming error, not a data issue, so it is not reported as an issue; this matches the existing contract for response-set options. The checks are structural, so a JSON copy of a validated configuration, bank or question is still accepted. The configuration is checked before the bank input | `validatedResults.test.ts` |
| F7. Inherited response-set options | Medium | An inherited or `Object.prototype` value of `mode` or `formQuestionIds` switched a draft submission to `complete`, or caused a `TypeError` for an unknown form question | Only the options object's own `mode` and `formQuestionIds` count | `trustBoundaries.test.ts` |
| F8. Versions above `Number.MAX_SAFE_INTEGER` | Low | 9007199254740992, 9007199254740993 and 1e300 were accepted. The first two are read as the same number, so a response recorded for one version matched a bank holding the other | `metadata.version` and `questionVersion` must be positive integers no greater than 9007199254740991; any other number is `INVALID_VERSION`, not a version mismatch. Versions up to that value are accepted as before. The contract comments say so | `trustBoundaries.test.ts` |

Mutation checks: 46 of these protections were each removed in turn (one per run), and every removal made at least one V2 test fail. On the first run one removal went undetected (an unsafe `metadata.version` in a question passed to `validateResponse`); a test was added for it.

*Consequences of F2 (a change in API behaviour).* The result is a new object (`result.config !== input`, `result.bank !== input`) that is deeply equal to the input's own enumerable fields. Writing to any part of it throws a `TypeError` in strict-mode code, which includes every ES module, and is silently ignored in non-strict code. Callers that changed a validated result in place must copy it first; no code in this repository did. The input itself is never changed or frozen. Only own enumerable string-keyed fields are copied, as `JSON.stringify` would see them: non-enumerable and symbol-keyed fields are dropped (a required field that is non-enumerable is reported as missing), and class instances, dates and maps become plain objects. `validateV2Config` copies fields it does not check as they are, including shared and circular references; non-JSON values such as functions are kept by reference and are not frozen. Copying takes time and memory proportional to the size of the input.

*Known limitations (not changed).*

- The TypeScript types of validated results are not deeply `readonly`, so a write compiles and fails only at run time.
- `validateResponse` and `validateResponseSet` return fresh copies, but do not freeze them.
- Task 4 reads its own input's fields as own fields whether or not they are enumerable; Tasks 1 and 2 ignore non-enumerable fields.
- `validateV2Config` accepts and copies fields it does not know; Tasks 2 and 4 reject them.
- The validators see numbers, not how they were written: `1.0`, or a decimal that rounds to an integer when parsed, is accepted as an integer.
- Dependency checks cover only what each validator reads. They cannot prove that a dependency came from a validator.
- `validateResponseSet` ignores option fields it does not know, so a misspelled `mode` key falls back to `draft`.

*Deferred decisions (a decision is required; nothing is implemented).*

- **G-7: issue-count and input-size limits.** Limiting file size alone does not bound the number of issues. Task 1 reports one issue per career and facet, so a 42,385-character configuration with 200 careers and 200 facets produced 40,000 issues. The options are to cap issues per run, to group repeated issues (for example one issue per career), or to stop after a limit. No source supports a particular number, so none is proposed. The project owner and the technical reviewer should choose the policy and the limits together with the Task 5 file limits.
- Whether Task 4 results should be frozen like Task 1 and Task 2 results.
- Whether validated results should have deeply `readonly` types. This would be a compile-time breaking change for code that writes to them.
- Whether `validateResponseSet` should reject option fields it does not know.
- Whether `validateV2Config` should reject unknown fields, like Tasks 2 and 4.

This follow-up makes no methodological recommendation and adds no design proposal. Sections 9 to 19 are unchanged.

**Remaining architecture gaps (for Task 5 or later).** G-1: no form or session contract yet (the set validator takes a plain list of form question IDs). G-2: a question bank records only `schemaVersion`, not a content release, so a session cannot yet say which bank release it used. G-3: which question statuses (`draft`, `reviewed`, `active`, `retired`) may be administered in a pilot is not decided or enforced. G-4: the bank holds one version per question, so responses to an older version can only be re-validated against an archived copy of that bank. G-5: the ratings-only career-fit rule is still for the scoring task (D-5). G-6: "none of these" interface rules 2 and 3 and the option display order (D-9) belong to the terminal interface. G-7: skip policy, timestamp collection and input-size limits at the file boundary are undecided; a file-size limit alone would not bound the number of issues (see the contract-hardening follow-up above).

### 20.2 Task 5 — recommended next: fixed-form raw-response pilot flow (proposal, not implemented)

**Purpose.** Let a controlled pilot administer a fixed, reviewed question set in the terminal and record validated raw responses for later analysis (Stages C–D), with no scoring, ranking, adaptive selection, confidence calculation, recommendation or student-facing result.

**Prerequisites.** Engineering can start on synthetic data at once. **Before any real student uses it:** (1) the privacy and consent decisions in §20.3 (RC-12, OQ-02); (2) reviewed items from Stage A with named reviewers (blueprint U-08); (3) a decision on whether skipping is allowed and whether timestamps are recorded; (4) the pilot population and reading level (OQ-01).

**Smallest safe implementation, in order:**

| # | Module (proposed location) | Responsibility |
|---|---|---|
| 1 | Form contract and validator (`src/v2/contract/`, `src/v2/config/`) | A fixed form: form ID and version, a bank reference, and an ordered list of question IDs. Checks: at least one question, every ID is in the bank, no duplicates, no two questions from one enemy group, statuses permitted by the pilot policy (G-3) |
| 2 | Session contract and validator | A session: session ID, form ID and version, bank reference, state (`in_progress`, `submitted` or `abandoned`), optional start and submit times, and responses. In-progress sessions use `validateResponseSet` in `draft` mode; submission uses `complete` mode with the form's question IDs |
| 3 | Pure session functions | Record an answer (replacing any earlier response to the same question, so a session never holds two); find the next unanswered question in fixed form order. No adaptivity |
| 4 | Terminal runner (`src/v2/cli/`) | Show the question text, scenario context and options in configured order; apply "none of these" interface rules 2 and 3; build a response and validate it with Task 4 before accepting it; offer skip only if the policy allows; save after each answer; resume an in-progress session; finish with a neutral completion message and **no scores or results** |
| 5 | Local file storage | Read and write session files in a directory chosen by the pilot coordinator; write atomically (temporary file, then rename); bound input size when reading (G-7). No network, database, cloud service or authentication |
| 6 | Raw export | Submitted sessions as one row per response (session ID, form and question versions, type, status, answer, and for experience answers the option's level as defined in the bank), plus a manifest naming the bank and form used. No scores or other computed values |

**Answers to the planning questions.**

1. *Modules:* the six above. All are pure TypeScript except the runner and file storage.
2. *Interfaces:* validated bank → form (validated against the bank) → session (validated against form and bank with Task 4) → export. Each step reads only the validated output of the previous one.
3. *Session representation:* as in module 2, identified by V1's existing `createSessionId()` (`src/session/sessionId.ts`; Web Crypto random UUID, `sess_` prefix), imported rather than re-implemented. Its format already satisfies the shared V2 `ID_PATTERN`. No new ID system, and V1 is not modified.
4. *Draft answers:* one response per question; changing an answer replaces the earlier response; every response is validated when recorded; the draft is saved after each answer. Whether to keep a history of changed answers is a decision for this task (§14 does not list answer changes among the data to record).
5. *Completeness:* `validateResponseSet(..., { mode: 'complete', formQuestionIds })` before a session is marked submitted. Skips count as responses; a stricter no-skip policy, if chosen, is one extra check.
6. *When a question changes:* authors bump `metadata.version` (Task 2 rule). On resume, a response recorded for an older version fails with `QUESTION_VERSION_MISMATCH`; the runner must ask that question again, telling the student, instead of keeping or silently dropping the old answer. A submitted session is never re-checked against a newer bank.
7. *Bank versions:* record a bank reference in every form and session, and archive each bank release used in a pilot (G-2, G-4). The form of that reference (for example a release label plus a file checksum) is a Task 5 design decision.
8. *Separating responses from identity:* session and export files carry only the random session ID, never names, contact details, academic records, demographic data or location. If the pilot must link a session to a person (e.g. to honour withdrawal of consent), that link lives in a separate, access-controlled file held by the pilot coordinator, never in session or export files.
9. *Privacy decisions needed before collecting data:* listed in §20.3.
10. *Smallest safe implementation:* modules 1–3 and 6 as pure, tested code on synthetic fixtures, then module 4 with module 5, still on synthetic data, before any pilot use.

**Boundaries for Task 5.** Excluded: scoring, ranking, weights, confidence, adaptive selection, career recommendations, result reports and any claim of validity; collecting identity or group data; backend services, databases, cloud services or authentication; changes to V1 or the React/Vite interface. Adding an npm script for the runner changes `package.json` and needs explicit approval.

### 20.3 Privacy and consent decisions required before real pilot data (RC-12)

The Task 5 code can be built and tested on synthetic data without these decisions. **No real student data may be collected — including in the Stage C usability pilot — until the project owner and a privacy owner have recorded a decision on each row.** This document makes no legal determination.

| Decision | What must be decided | Already fixed by the project |
|---|---|---|
| Consent | Who consents; whether parental or guardian consent is needed (the age range is undecided, OQ-01); how consent is recorded without putting it in session files | — |
| Purpose | What pilot data may be used for (proposed: research on the questions and the instrument only) | Not hiring, selection, recruitment or academic filtering (§2.1) |
| Data collected | Responses only, or also timestamps or timing; whether any group data is ever collected for fairness analyses (Stage D, OQ-02) | Task 5 records no names, phone numbers, emails, academic records, demographic information or precise location |
| Identity separation | Whether any person must be linked to a session (e.g. to honour withdrawal), and if so who holds that link (proposed: a separate, access-controlled file held by the pilot coordinator, §20.2 item 8) | Task 5 session and export files identify a session only by its random ID |
| Storage and retention | Where files are kept, how they are protected, how long they are kept, when they are deleted | Task 5 uses local files only; no backend, database or cloud service |
| Access | Who may read session and export files | — |
| Withdrawal and deletion | How a student withdraws and how their responses are removed | — |
| Information for students | What students are told before and after taking part | No scores, rankings or results are shown (§19 item 8) |
| Applicable rules | Which data-protection requirements apply where the pilot runs | To be identified by the privacy owner |

Scoring, adaptive selection and student-facing results should follow only after the evidence in §19.

### 20.4 Overnight engineering: Tasks 5B–8 and terminal journey (2026-12-18)

**Status: engineering prototype on PROVISIONAL sample content. Nothing here is psychometrically validated.** Module list, commands and test results are in `docs/archive/V2_IMPLEMENTATION_STATUS.md`.

*Implemented.* Provisional 16-career configuration transcribed from blueprint §5.3 and a 72-question sample bank with short (34) and full (72) forms, all marked as drafts requiring human content, language and fairness review (sample items are original and beginner-worded, not copied from any instrument). Task 5B form administration with in-memory sessions (`in_progress`, `completed`, `abandoned`), explicit skip policy, answer replacement and restore with stale-version handling (§20.2 item 6). Task 6 evidence processing (U-07 enforced). Task 7 career exploration for all 16 directions. Task 8 report model and text rendering. A one-question-at-a-time terminal journey.

*Provisional engineering rules introduced (each needs psychometrician review before any real use).* They use categories and counts only; no weight, coefficient, threshold, reliability figure or confidence value was introduced.

| ID | Rule | Where |
|---|---|---|
| ER-1 | A rating answer is on the upper side if `2 × scalePoint > points + 1`, lower if `<`, middle if `=`. A low-pole statement reverses the direction | `evidenceProfile.ts` |
| ER-2 | A target leans toward if it has more toward than away answers, and away if the reverse; equal non-zero counts are "mixed"; only middle answers is "in the middle"; no answers is "no evidence" (never low). Facets use the same rule with their two poles | `evidenceProfile.ts` |
| ER-3 | A career is "connected" when at least one primary interest domain leans toward and none leans away; "mixed signals" when both occur; otherwise "not connected" or "insufficient evidence". Only primary interest domains decide this | `careerExploration.ts` |
| ER-4 | Thinking and work preferences are shown as supporting or contrasting notes for each career; they never change the category in ER-3 | `careerExploration.ts` |
| ER-5 | Two careers are separated only if every answer that distinguishes them points to the same one (unanimity); otherwise "mixed" or "not separated". A related group is "separated" only if every pair in it is | `careerExploration.ts` |
| ER-6 | Careers are listed in configuration order, never ranked. Learning willingness and experience are shown separately and never read by ER-3 to ER-5 | `careerExploration.ts`, `report.ts` |

*Decision required (conflict with §19 item 8 and §20.3).* The overnight brief asked for results and reporting, so a student-facing report exists. It shows no score, ranking or percentage and is labelled as an experimental prototype, which is consistent with §19 item 8's allowance for an experimental prototype on synthetic data. However, §20.3 lists "No scores, rankings or results are shown" for students. **Before any real student sees the report, the project owner and a psychometrician must decide whether a pilot shows any results at all, and must review ER-1 to ER-6 and all report wording (U-09).** Until then the report should be used only with sample content and test users.

*Not implemented.* Session files and resume from disk, raw export (§20.2 modules 5–6), bank release references (G-2, G-4), question-status policy for pilots (G-3), issue-count limits (G-7), option-order randomisation (D-9), any scoring, adaptive selection or uncertainty estimate.

### 20.5 Final career intelligence engine mission: bank expansion and experimental calculations (2026-12-19)

**Status: engineering prototype on PROVISIONAL sample content. Not validated, not expert-reviewed, not piloted.** The full description, formulas, mapping table and worked examples are in `docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md`.

*Implemented.*
- The sample bank was expanded from 72 to **220** original draft questions (`src/v2/content/bankExpansion.ts`). Original IDs and the bank schema label are unchanged.
  - Each of the 15 domains has 6 interest ratings and 1 experience question.
  - Each of the 8 career-fit thinking preferences has 5 ratings.
  - Each of the 6 facets has 3 statements per pole.
  - Learning willingness has 5 ratings and 3 scenarios.
  - There are 27 new choice and scenario questions, including comparisons for the Systems Programmer/Architect and QA/DevOps pairs.
- A **bank coverage analysis** (`src/v2/analysis/bankCoverage.ts`, `node src/v2/cli/coverage.ts`) computes coverage, mapping gaps, pair distinctions, duplicate candidates and wording flags from the data. Current results:
  - 0 mapping issues;
  - 0 identical, same-main-area or interest-only career pairs among 120;
  - 0 duplicate candidates;
  - 0 flags.
  - The academic-record flag partly automates S-6 and DR-10 for wording; it does not replace the review checklist.
- An **`extended` sample form** (86 questions, three interest statements per domain) was added. The short (34) and full (72) forms are unchanged.
- **Report rules 0.2**: both modes now list all 15 interest areas, 8 thinking preferences, 6 work preferences and all 16 directions with coverage. The limitations now state explicitly that content and mapping are provisional and unvalidated.
- An **opt-in experimental calculation mode** (`v2-calculation-experimental-0.1`, `--experimental-scores`):
  - rating answers are rescaled linearly to 0–100, and low-pole statements are turned around;
  - area results are means of the answered statements, with skipped or unanswered statements left out, never 0;
  - each of the 16 directions gets five components: main interest is the lowest of its main areas; related interest, main thinking, related thinking and work-style match are means;
  - directions are ordered by main interest only, with exact ties;
  - placement is `leading` (above 50), `related_to_leading`, `other` or `insufficient_evidence`;
  - every number is shown with its formula and coverage.

*Conflict with earlier decisions (documented, not overridden).*
- **§19 item 8 and §20.3:** no scores, rankings or results for students. The default stays descriptive. The calculation mode is separate, opt-in and labelled experimental, and must be used only with sample content and test users.
- **Blueprint U-05** (tiers to numbers): tiers only decide which component an input belongs to. Every input counts equally, so no weight was invented. U-05 stays open.
- **U-07** (ratings-only): still enforced. Choice, scenario, learning and experience answers never enter a calculation, and tests confirm identical results when they change.

*Provisional measurement decisions introduced* (in addition to ER-1 to ER-6; each needs psychometrician review):
- linear rescaling;
- equal weighting;
- the "lowest of the main areas" rule (blueprint §5.4: Full Stack is not an average);
- the 50 midpoint as the leading line;
- ordering by main interest only;
- M facet targets left out of work-style match;
- thinking and work values shown beside main interest, not combined.

They are listed with decisions CD-1 to CD-8 in `docs/v2/V2_SCORING_AND_CAREER_CALCULATIONS.md` §11.

*Not implemented.*
- Session files, resume from disk and raw export (privacy decisions in §20.3 first).
- Bank release references (G-2, G-4); pilot status policy (G-3); issue-count limits (G-7); option-order randomisation (D-9).
- Adaptive selection; uncertainty estimates.

---

## 21. References

AERA, APA, & NCME. (2014). *Standards for educational and psychological testing*. American Educational Research Association. https://www.testingstandards.net/open-access-files.html

Baumgartner, H., & Steenkamp, J.-B. E. M. (2001). Response styles in marketing research: A cross-national investigation. *Journal of Marketing Research, 38*(2), 143–156. (DOI reported as 10.1509/jmkr.38.2.143.18840 — not independently confirmed.)

Brown, A., & Maydeu-Olivares, A. (2011). Item response modeling of forced-choice questionnaires. *Educational and Psychological Measurement, 71*(3), 460–502. https://doi.org/10.1177/0013164410375112

Brown, A., & Maydeu-Olivares, A. (2013). How IRT can solve problems of ipsative data in forced-choice questionnaires. *Psychological Methods, 18*(1), 36–52. https://doi.org/10.1037/a0030641

Campbell, D. T., & Fiske, D. W. (1959). Convergent and discriminant validation by the multitrait-multimethod matrix. *Psychological Bulletin, 56*(2), 81–105. (DOI not verified.)

Hicks, L. E. (1970). Some properties of ipsative, normative, and forced-choice normative measures. *Psychological Bulletin, 74*, 167–184. (DOI not verified.)

Holland, P. W., & Wainer, H. (Eds.). (1993). *Differential item functioning*. Lawrence Erlbaum Associates.

International Test Commission & Association of Test Publishers. (2025). *Guidelines for technology-based assessment* (Version 1.1). (Version and PDF location confirmed via secondary sources only.)

Kingsbury, G. G., & Zara, A. R. (1989). Procedures for selecting items for computerized adaptive tests. *Applied Measurement in Education, 2*(4), 359–375. https://doi.org/10.1207/s15324818ame0204_6

McDaniel, M. A., Morgeson, F. P., Finnegan, E. B., Campion, M. A., & Braverman, E. P. (2001). Use of situational judgment tests to predict job performance: A clarification of the literature. *Journal of Applied Psychology, 86*(4), 730–740. https://doi.org/10.1037/0021-9010.86.4.730

McNeish, D. (2018). Thanks coefficient alpha, we'll take it from here. *Psychological Methods, 23*(3), 412–433. https://doi.org/10.1037/met0000144

Messick, S. (1995). Validity of psychological assessment: Validation of inferences from persons' responses and performances as scientific inquiry into score meaning. *American Psychologist, 50*(9), 741–749. (DOI not verified.)

Nye, C. D., Su, R., Rounds, J., & Drasgow, F. (2012). Vocational interests and performance: A quantitative summary of over 60 years of research. *Perspectives on Psychological Science, 7*(4), 384–403. https://doi.org/10.1177/1745691612449021

Paulhus, D. L. (1991). Measurement and control of response bias. In J. P. Robinson, P. R. Shaver, & L. S. Wrightsman (Eds.), *Measures of personality and social psychological attitudes* (pp. 17–59). Academic Press.

Preston, C. C., & Colman, A. M. (2000). Optimal number of response categories in rating scales: Reliability, validity, discriminating power, and respondent preferences. *Acta Psychologica, 104*, 1–15. https://doi.org/10.1016/S0001-6918(99)00050-5

Rounds, J., Hoff, K., & Lewis, P. (Eds.). (2021). *O\*NET Interest Profiler manual*. National Center for O\*NET Development. https://www.onetcenter.org/reports/IP_Manual.html

Rounds, J., Su, R., Lewis, P., & Rivkin, D. (2010). *O\*NET Interest Profiler Short Form psychometric characteristics: Summary*. National Center for O\*NET Development. https://www.onetcenter.org/reports/IPSF_Psychometric.html

Su, R., Rounds, J., & Armstrong, P. I. (2009). Men and things, women and people: A meta-analysis of sex differences in interests. *Psychological Bulletin, 135*(6), 859–884. https://doi.org/10.1037/a0017364

Suárez-Alvarez, J., Pedrosa, I., Lozano, L. M., García-Cueto, E., Cuesta, M., & Muñiz, J. (2018). Using reversed items in Likert scales: A questionable practice. *Psicothema, 30*(2), 149–158. https://doi.org/10.7334/psicothema2018.33

Vandenberg, R. J., & Lance, C. E. (2000). A review and synthesis of the measurement invariance literature: Suggestions, practices, and recommendations for organizational research. *Organizational Research Methods, 3*, 4–70. (DOI reported as 10.1177/109442810031002 — not independently confirmed.)

Weijters, B., & Baumgartner, H. (2012). Misresponse to reversed and negated items in surveys: A review. *Journal of Marketing Research, 49*(5), 737–747. https://doi.org/10.1509/jmr.11.0368

Willis, G. B. (2005). *Cognitive interviewing: A tool for improving questionnaire design*. SAGE.

---

## Appendix A — Recommended changes for review

Recommendations as originally proposed in Task 3B, with their status after the audit closure on 2026-12-18. Only RC-01, RC-02 and RC-04 were applied; the reasons for each outcome are in A.1.

| ID | Recommendation | Affects | Rationale | Approval | Status (2026-12-18) |
|---|---|---|---|---|---|
| RC-01 | Align blueprint §7.2 and §7.3 with U-10: remove "include some low-pole statements" and "use low-pole statements" until reverse-keying is decided | Blueprint | Internal inconsistency (D-2) | Project owner | **Applied** (wording only; U-10 still open) |
| RC-02 | Decide whether a facet rating at the "low" pole should require `keyingRationale`; facet poles are substantive ends, not reverse keying | Task 2 validator | Semantic mismatch (D-1) | Technical reviewer; psychometrician | **Applied** (rule narrowed to domain/construct targets) |
| RC-03 | Correct any description of Su et al. (2009) as a person–environment-fit source | Project communications | §4.3 | Project owner | **Closed for the repository** (no document makes the claim) |
| RC-04 | Update blueprint P-13 status: Kingsbury & Zara (1989) journal, volume and DOI now verified | Blueprint | §16, S11 | Project owner | **Applied** |
| RC-05 | Review F5 `role_focus`: 13 of 16 careers target L; check that it is not mainly a PM/SA indicator | Blueprint mapping | §7.1 | Expert; psychometrician | Open |
| RC-06 | Examine conceptual correlation of F1/F6 and F4/F5 | Blueprint facets | §7.2 | Psychometrician | Open |
| RC-07 | Review whether D9 combines two interests (automation, reliability); review D6/D7, D8/D9, D4/D5, D13/D14 boundary wording | Blueprint domains | §6 | Practitioners | Open |
| RC-08 | Prepare contingency to merge or redefine AN/LO/SY if not distinguishable | Blueprint constructs | §5 | Psychometrician; expert | Open |
| RC-09 | Review Embedded's facet row (differs by ≤ 1 facet from FE, FS, AI, MOB) | Blueprint mapping | §7.1 | Expert | Open |
| RC-10 | Add bank-lint rules for academic-marks language and technical jargon (future task) | Future tooling | §8.1 | Technical reviewer | Open (partly mitigated for responses) |
| RC-11 | Add explicit "selection must not read experience or learning answers" tests when selection is built | Future tasks | §8 | Technical reviewer | Open (no selection exists) |
| RC-12 | Record privacy/consent model for group data before Stage D | Project governance | §13 | Project owner; privacy owner | Open — **blocks pilot data collection** (§20.3) |

### A.1 Review outcome by recommendation

Categories: **Doc fix** = safe documentation correction; **Eng fix** = safe engineering correction; **Contract** = contract change needing explicit justification; **Psychometric** = decision for a psychometrician; **Pilot** = needs pilot evidence; **Expert** = needs a career-guidance expert or practitioners; **Governance** = project-owner or privacy decision.

| ID | Issue exists? (verified how) | Category | Corrected now? | Expert approval needed? | Reason |
|---|---|---|---|---|---|
| RC-01 | Yes — blueprint §7.2 and §7.3 recommended low-pole statements while P-16/U-10 said reverse keying is unresolved; §3, P-16 and U-10 also wrote "low-pole" as if it always meant reverse-keyed | Doc fix | Yes | No for the wording; the reverse-keying decision itself stays with a psychometrician (U-10) | The correction removes a recommendation and makes no decision |
| RC-02 | Yes — `validateRating` required `rubric.keyingRationale` for every rating at pole `low`, including facet ratings, and called them "reverse-keyed" | Eng fix | Yes — required only when a domain or construct is measured at the `low` pole; optional for facets; not demanded when the target is unknown (already reported) | No — the contract already defines facet poles as the facet's own `lowPole`/`highPole` (header of `questionTypes.ts`); the fix aligns the rule with that definition. A technical reviewer should confirm | No field was added or removed, every existing fixture stays valid, and 6 regression tests were added. Residual gap: negated wording cannot be detected by the schema; adding a wording marker would be a **Contract** change tied to U-10 and is not made |
| RC-03 | Only in the Task 3B brief. A repository search found no document describing Su et al. (2009) as a person–environment-fit source; blueprint P-08 cites it correctly | Governance (communications) | Nothing to correct in the repository | No | Communications outside the repository are the project owner's responsibility |
| RC-04 | Yes — P-13 said "journal and pages not verified". The Crossref record for DOI 10.1207/s15324818ame0204_6 confirms *Applied Measurement in Education*, 2(4), 359–375, 1989 | Doc fix | Yes | No | Provenance alignment with S11; full text still not read |
| RC-05 | Yes, as a fact of the mapping (13 of 16 careers target L on F5; recomputed) | Expert + Psychometric; Pilot | No | Yes | Whether F5 should be kept, redefined or re-targeted is a content and measurement decision |
| RC-06 | Hypothesis only (conceptual overlap) | Pilot (Stage D) | No | Psychometrician | Correlations can only be examined with response data |
| RC-07 | Yes, as a wording risk (§6.2) | Expert (Stage A); Pilot (Stage B interviews) | No | Practitioners | Splitting a domain changes the target set and mapping |
| RC-08 | Yes, as a risk (§5.2) | Psychometric; Pilot | No | Yes | A merge changes constructs and mappings; needs Stage B and D evidence |
| RC-09 | Yes — Embedded differs on exactly one facet from FE, FS, AI and MOB (recomputed) | Expert | No | Yes | Facet targets are mapping hypotheses (DR-07) |
| RC-10 | Yes — no lint exists | Eng fix (future), after content decisions | No | Content reviewers must supply and approve the term lists (blueprint U-08) | Inventing jargon or academic-term lists would be an unreviewed content decision. Partial mitigation since Task 4: a response record cannot carry any field outside its allowlist, so marks or grades cannot be attached to answers |
| RC-11 | Not yet applicable | Eng fix (future) | No | No | No selection logic exists; the Task 4 validator reads answers only and has no selection role |
| RC-12 | Yes — no consent or privacy model is recorded | Governance | No | Project owner; privacy owner | Required before any real student data is collected, including the Task 5 pilot (§20.3) |

---

## Appendix B — Code and documentation discrepancies found

D-1 to D-5 were found in Task 3B. Each was re-investigated against the code and documents at the audit closure (2026-12-18). D-6 to D-10 were found during that re-investigation.

| ID | Discrepancy | Confirmed? | Severity | Action taken |
|---|---|---|---|---|
| D-1 | Task 2 validator required a keying rationale for facet ratings at the `low` pole and called them reverse-keyed | Yes | Medium | **Corrected** (code, contract comment, tests) |
| D-2 | Blueprint recommended low-pole (reverse-keyed) statements while treating reverse keying as unresolved | Yes | Medium | **Corrected** (blueprint wording) |
| D-3 | Blueprint P-13 marked Kingsbury & Zara (1989) as partially verified | Yes | Low | **Corrected** (blueprint P-13) |
| D-4 | "One experience question per domain" is stated but not enforced | Yes (unenforced convention, not a conflict) | Low | Noted; open |
| D-5 | Ratings-only career-fit rule is documented but Task 2 permits other formats on ranked channels | Yes (intentional; enforcement belongs to scoring) | Medium for the future scoring task | **Enforced** in Task 6 evidence processing (§20.4), with tests; Task 2 unchanged |
| D-6 | This document's §6.1 said "fifteen careers have a unique primary domain" | Yes | Low | **Corrected** (§6.1) |
| D-7 | Blueprint §7.4 did not state that selecting "none of these" must clear earlier selections | Yes (documentation gap) | Low–medium (future interface) | **Corrected** (blueprint §7.4 rule 3) |
| D-8 | `questionTypes.ts` header said scoring "is implemented separately" | Yes | Low | **Corrected** (comment) |
| D-9 | Blueprint §7.2 says "Not tried yet" is the *first* experience option; Task 2 enforces its presence, not its position | Yes (unenforced convention) | Low | Noted; carried into the Task 5 interface requirements (§20.2) |
| D-10 | Several status statements said no response validation exists | Yes — became outdated when Task 4 was implemented, not errors when written | Low | **Updated** (blueprint §7.4, U-11, Appendix A; this document's header, §1, §3.1, §3.2, §8.1, §9.5, §14, DR-15, §18, §19, §20, Appendix A) |

### B.1 Detail

**D-1 — facet `low` pole treated as reverse keying.**
- *Location:* `src/v2/config/questionBankValidator.ts`, rating validation; `QuestionRubric.keyingRationale` comment in `src/v2/contract/questionTypes.ts`.
- *Behaviour before:* any rating whose `measures.pole` was `low` needed `rubric.keyingRationale`; the message called the statement "reverse-keyed", including facet ratings.
- *Documented expectation:* the contract header defines a facet's `high`/`low` as its configured `highPole`/`lowPole`, which are both substantive preferences (blueprint §5.1: "a preference *between two poles*, not a scale of 'more is better'").
- *Correction:* the rationale is required only when a **domain or construct** is measured at the `low` pole, because agreeing then indicates *less* of the target (reverse keying by the contract's own definition, learning-willingness ratings included). It is optional for facet ratings. When the target is unknown, only the unknown reference is reported, matching the validators' no-cascading-errors approach. The reverse-keying safeguard for domains and constructs is unchanged.
- *Tests:* 6 regression tests in `tests/v2/questionBankValidator.test.ts` (facet `low` pole accepted without a rationale; optional rationale accepted; domain and learning-construct `low` pole still require it; blank rationale rejected; unknown target reported once).
- *Residual gap:* negated wording (e.g. "I do not enjoy…") can occur with any target and the schema cannot detect it. It must be caught in item review and cognitive interviews. A schema marker for wording would be a contract change tied to U-10 and was not made.

**D-2 — blueprint recommended reverse-keyed statements.**
- *Location:* `docs/v2/V2_ASSESSMENT_BLUEPRINT.md` §7.2 (thinking preferences: "include some low-pole (reverse-keyed) statements") and §7.3 (attention to detail: "Desirability — use low-pole statements"); related wording in §3 (acquiescence), P-16 and U-10.
- *Documented expectation:* P-16 and U-10 mark reverse keying as unresolved.
- *Correction:* §7.2 and §7.3 now say the decision is unresolved and only describe what Task 2 requires *if* such statements are written. §7.2 states that a facet low-pole statement is not reverse keying. §3, P-16 and U-10 now say "reverse-keyed statements" instead of "low-pole statements". No decision was made; §9.4 defines the terms.

**D-3 — Kingsbury & Zara (1989) provenance.**
- *Location:* blueprint §9, P-13.
- *Correction:* journal, volume, issue, pages and DOI recorded as confirmed by the Crossref record. Full text was not read.

**D-4 — one experience question per domain.**
- *Location:* blueprint §4 table ("One experience question per domain") and §7.2 (experience "per domain"); Task 2 checks each experience question's `subjectDomainId` but not how many there are per domain.
- *Assessment:* an authoring convention, not a contract rule. Enforcing it now would decide an open question ("exactly one" or "at most one", and whether per bank or per administered form).
- *Recommendation:* decide with the form design in Task 5 or a future bank lint. Not corrected.

**D-5 — ratings-only career-fit evidence.**
- *Location:* blueprint §4.1 rule 3 and §7.1; `ALLOWED_TYPES_BY_CHANNEL` in `questionTypes.ts`.
- *Assessment:* Task 2 correctly permits single-select, multi-select and scenario questions on ranked channels, because the blueprint uses them for *descriptive* insight (§7.1 purpose B). The ratings-only rule is about how evidence is *used*, which belongs to the scoring layer.
- *Recommendation:* enforce in the future scoring task with tests (U-07). Restricting Task 2 would block approved descriptive formats, so it was not changed.

**D-6 — "unique primary domain".** Recomputed from the blueprint mapping: D1 is primary for Frontend and Full Stack, and D4 for Backend and Full Stack. §6.1 now says each of the fifteen other careers has its own primary domain and that Full Stack's primaries are Frontend's and Backend's.

**D-7 — "none of these" interface rule.** Blueprint §7.4 stated that "none of these" cannot be submitted with another option (rule 1) and that choosing another option clears it (rule 2), but not that choosing "none of these" clears earlier selections. Rule 3 was added, as required by the Task 4 assignment. Rules 2 and 3 are interface behaviour; the response validator enforces rule 1 only and never rewrites an answer.

**D-8 — scoring described as implemented.** The `questionTypes.ts` header said scoring "is implemented separately". It now says any scoring is a separate, future layer and that none is implemented.

**D-9 — position of "Not tried yet".** Presence is enforced (`MISSING_NOT_TRIED_YET`); position is a presentation convention. The Task 5 interface should show options in their configured order, and authors should list `not_tried_yet` first, until a lint rule is agreed.

**D-10 — outdated status statements.** Statements written before Task 4 said no response validation existed. They were updated to describe what Task 4 enforces and what remains for the interface.

### B.2 Verification performed for this audit

- The blueprint §5.3 mapping was rebuilt as a V2 configuration and validated with the real `validateV2Config` (16 careers, valid), confirming the blueprint's contract-check claim.
- The pairwise facts in §7.1 and §10.1 were recomputed from the blueprint table: 52 of 120 pairs share a domain; the 12 mutual-overlap pairs, the 4 identical-primary-construct pairs and the 8 pairs whose facet rows differ on at most one facet match the text; R-01 to R-23 shared domains, shared primary constructs and differing facets match the mapping.
- Construct tier counts in §5.1 match blueprint §5.5.
