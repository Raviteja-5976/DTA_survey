# Architecture — DevTrack Career Intelligence Engine

> **Current scope:** The deterministic TypeScript engine, terminal runner, and React/Vite dashboard source are present. The engine exposes TypeScript methods, not REST endpoints. Browser and production-build readiness are not established; in the current Windows environment, Vite tooling has been blocked when Rolldown loads its native binding.

---

## 1. Design Principles

1. **Beginner-First & Zero-Code Fair:** Every assessment prompt and option is approachable for learners who have never written code. Prior familiarity (`existing_knowledge`) never alters career compatibility, confidence scores, or adaptive question selection.
2. **Deterministic & Reproducible:** No neural networks, clustering, randomness, or live LLM calls. Given the same JSON bundle and answer sequence, the engine produces identical adaptive selections, dimension profiles, compatibility scores, confidence estimates, and reports.
3. **Configuration-Driven Domain Logic:** Career records (`data/careers.json`), dimension definitions (`data/dimensions.json`), evidence category policies (`data/evidenceCategories.json`), the 30-question bank (`data/questions.json`), and career weights (`data/careerWeights.json`) live outside TypeScript engine logic and are validated at startup by `src/config/configLoader.ts`.
4. **Public DTO boundary:** `PublicQuestionPayload` strips `dimensionSignals`, `careerAffinityHints`, `evidenceContributions`, `scoringRationale`, `branchTags`, and `adaptiveMetadata`. The local dashboard currently reads internal engine diagnostics for its calculation panels; those panels are not a public integration contract.
5. **Multi-Career Compatibility:** All 10 career families remain eligible throughout every session; close career fits are presented side by side with provisional flags wherever evidence is incomplete.

---

## 2. Module Topology & Data Flow

```text
+-----------------------------------------------------------------------+
| Terminal runner (tsx) | React/Vite dashboard source (local demo)      |
+-----------------------------------------------------------------------+
                 |                         |
                 +------------+------------+
                              |
                  createAssessmentEngine()
                         src/index.ts
                              v
+-----------------------------------------------------------------------+
|                src/engine/assessmentEngine.ts                         |
|   DevTrackAssessmentEngine (Per-Session Mutex + Error Mapping)        |
+-----------------------------------------------------------------------+
     |                   |                      |                    |
     v                   v                      v                    v
+------------+   +----------------+   +------------------+   +----------------+
| session/   |   | decisionTree   |   | adaptiveSelector |   | scoring/* &    |
| session    |   | (14 common +   |   | (6 of 16 picks   |   | reporting/*    |
| Store.ts   |   |  evidence map) |   |  deterministic)  |   | (0-100 fit,    |
+------------+   +----------------+   +------------------+   |  confidence,   |
                                                             |  provisional,  |
                                                             |  report)       |
                                                             +----------------+
                              ^
                              |
               +-------------------------------+
               | src/config/configLoader.ts    |
               | Validates & loads data/*.json |
               +-------------------------------+
```

There is no network transport between the dashboard and engine in this repository. The assessment engine imports Node.js functionality, and this diagram describes source-level wiring rather than a verified browser bundle.

---

## 3. Complete Assessment Lifecycle

1. **`startAssessment` (`status: 'in_progress'`)**
   - Validates bank quotas (`14` common + `16` adaptive).
   - Creates a versioned session (`version: 1`) with `Q_C01` selected by `DeterministicDecisionTree.getNextCommonQuestion`.
2. **Common Discovery Phase (`Q_C01`–`Q_C14`, 14 answers)**
   - Each `submitAnswer` validates option ID (`A`–`D`), non-duplication, and active `questionId`, records the answer, and advances sequentially through all 14 common questions in `orderIndex` order without skipping.
3. **Common Evidence Analysis & 6-Question Adaptive Selection (Triggered after 14th common answer)**
   - `DeterministicDecisionTree.analyzeCommonEvidence` summarizes non-knowledge dimension observations, tentative dimension signals, evidence category counts, and close career pairs.
   - `DeterministicAdaptiveSelector.selectAdaptiveBatch` greedily selects 6 unique adaptive questions (`plannedAdaptiveQuestionIds`) and records internal `adaptiveSelectionExplanations`.
4. **Adaptive Clarification Phase (6 answers)**
   - `submitAnswer` delivers each planned adaptive question in sequence until `answeredCount === 20` (`14` common + `6` adaptive).
   - After the 20th answer, `currentQuestionId` becomes `null` and `status` transitions to `'ready_to_complete'`.
5. **Completion & Reporting (`completeAssessment` & `getReport`)**
   - Rejects sessions with `< 20` answers or wrong state (`ASSESSMENT_INCOMPLETE`).
   - Executes `DeterministicAnswerScorer` -> `WeightedCareerScorer` (with `EvidenceConfidenceEstimator`) -> `ExplainableReportGenerator`, persists `status: 'completed'`, `completedAt`, and `report`, and returns identical stored data on repeated `completeAssessment` or `getReport` calls.

---

## 4. Five Strictly Separated Evidence Categories

Defined in `src/types/contract.ts` (`EVIDENCE_CATEGORY_IDS`) and `data/evidenceCategories.json`:

1. **`interest`** (`contributesDirectlyToSuitability: true`) — Activities and topics that spark curiosity.
2. **`reasoning`** (`contributesDirectlyToSuitability: true`) — Everyday troubleshooting, sequencing, and risk/pattern instincts.
3. **`motivation`** (`contributesDirectlyToSuitability: true`) — What sustains persistence and effort.
4. **`aspiration`** (`contributesDirectlyToSuitability: true`) — Types of real-world impact and creations the learner wants to build.
5. **`existing_knowledge`** (`contributesDirectlyToSuitability: false`) — Prior familiarity baseline (`Q_C13`, `Q_C14`, `Q_A13`, `Q_A14`). Enforced with a `0.0` multiplier in `data/careerWeights.json` and excluded from `normalizedDimensions`, `careerScorer`, `confidenceEstimator`, and `adaptiveSelector` suitability calculations; surfaces only in neutral starting-point notes.

---

## 5. Twelve Configurable Dimensions

Defined in `src/types/contract.ts` (`DIMENSION_IDS`) and `data/dimensions.json`:

1. `logical_thinking` — Logical Thinking
2. `analytical_thinking` — Analytical Thinking
3. `creative_expression` — Creative Expression
4. `design_thinking` — Design Thinking and Human Empathy
5. `attention_to_detail` — Attention to Detail and Precision
6. `problem_solving` — Structured Problem-Solving
7. `technical_curiosity` — Technical Curiosity
8. `systems_and_infrastructure` — Systems and Operational Thinking
9. `quantitative_and_pattern` — Pattern and Quantitative Comfort
10. `physical_and_spatial` — Physical and Spatial Interaction
11. `security_and_risk_mindset` — Risk, Trust, and Safety Awareness
12. `interactive_experience_focus` — Interactive and Everyday Product Focus

For each dimension, `DeterministicAnswerScorer` tracks both `observedQuestionCounts` (every answered suitability question where `maxPossibleForQuestion > 0`, including `rawSignal = 0`) and `positiveSignalCounts` / `meaningfulSignalCounts` (`>= 0.25`), assigning a 3-way `observationStatus`:
- `not_observed` (`observedCount === 0`)
- `observed_low_alignment` (`observedCount > 0` and either `positiveSignalCounts === 0` or `normalizedScore < 0.25`)
- `observed_positive_alignment` (`observedCount > 0` and positive alignment observed)

---

## 6. Ten Career Families

Defined in `src/types/contract.ts` (`CAREER_FAMILY_IDS`), `data/careers.json`, and `data/careerWeights.json`:

1. `ai-ml` — AI and Machine Learning
2. `blockchain-web3` — Blockchain and Web3
3. `software-development` — Software Development
4. `data-science-analytics` — Data Science and Analytics
5. `cybersecurity` — Cybersecurity
6. `cloud-devops` — Cloud and DevOps Engineering
7. `ui-ux-product-design` — UI/UX and Product Design
8. `robotics-iot` — Robotics and IoT
9. `systems-os-engineering` — Systems and OS Engineering
10. `mobile-game-development` — Mobile and Game Development

Each career weight profile defines 6 weighted dimensions summing to `1.00`, re-normalized at runtime in `WeightedCareerScorer`. All 10 careers are always scored and returned.

---

## 7. Scoring & Confidence Architecture

1. **Answer Scoring (`src/scoring/answerScorer.ts`):**
   - Computes `normalizedScore(d) = rawEarned(d) / rawPossible(d)` strictly over suitability answers (`interest`, `reasoning`, `motivation`, `aspiration`).
   - Ignores `careerAffinityHints` to prevent double-counting and attributes each question once to its primary `evidenceCategory`.
2. **Career Compatibility (`src/scoring/careerScorer.ts`):**
   - Computes `compatibilityScore(c) = sum(normalizedWeight(c, d) * normalizedScore(d))` (`0.0–1.0`) and `compatibilityPercentage = round(score * 100)` (`0–100`).
   - Computes separate per-category `evidenceSupport` across all 5 categories without letting `existing_knowledge` alter `compatibilityScore`.
   - Sorts all 10 careers deterministically by `compatibilityScore` descending, breaking ties lexically by `careerId` ascending.
3. **Confidence & Evidence Sufficiency (`src/scoring/confidenceEstimator.ts`):**
   - Evaluates **dimension observation coverage** (counting applicable observations including `rawSignal = 0`), **career-applicable observation depth & category reach**, and **within-dimension repeated-answer consistency** (`>= 3` comparable probes per dimension covering `>= 60%` of career weight, with zero-alignment attenuation floor `0.50` so `[0, 0, 0]` series do not inflate to `1.0`).
   - If repeated evidence is insufficient (`consistencyStatus === 'insufficient'`), career and overall sufficiency scores are capped at `0.42` (`'Limited evidence'`).
   - `estimateOverallConfidence` derives sufficiency strictly from the top focus careers' coverage and consistency—independent of completion percentage and ranking gaps—while reporting `rankingClarityScore` separately.

---

## 8. Adaptive Selection (`src/engine/adaptiveSelector.ts` & `src/engine/decisionTree.ts`)

- `DeterministicDecisionTree` counts any answered suitability question measuring a dimension (`maxPossibleForQ > 0`) as an observation (`dimensionObservationCounts`), keeping `positiveDimensionSignalCounts` separate.
- `DeterministicAdaptiveSelector.selectAdaptiveBatch` performs 6 iterative picks using:
  `priority(q) = 0.38 * dimensionGapScore + 0.30 * evidenceGapScore + 0.32 * careerDistinctionScore`
  updating simulated dimension counts, simulated evidence-category counts, and covered career pairs (`0.35^covered` diminishing returns) after each pick, and breaking score ties lexically by `question.id`.

---

## 9. Provisional Ranking (`src/scoring/careerScorer.ts` & `src/reporting/reportGenerator.ts`)

- Every `CareerCompatibilityResult` includes `rankingStatus: 'comparable' | 'provisional'` and optional `provisionalReason`.
- A career is marked `'provisional'` whenever `keySignalsObserved < keySignalsExpected` OR `consistencyStatus === 'insufficient'`; otherwise `'comparable'`.
- Numerical `compatibilityScore`, weights, and descending ranking order are preserved unchanged.
- `ExplainableReportGenerator` distinguishes `not_observed`, `observed_low_alignment`, and limited-evidence dimensions, and explicitly warns learners not to interpret provisional rankings as confirmed strong or poor fits.

---

## 10. Session Concurrency & Store Safety (`src/engine/assessmentEngine.ts` & `src/session/sessionStore.ts`)

- **Per-Session Async Mutex (`withSessionLock`):** Serializes all locked public operations (`getNextQuestion`, `submitAnswer`, `getProgress`, `getAdaptiveSelectionExplanations`, `completeAssessment`, `getReport`) per `sessionId` within one `DevTrackAssessmentEngine` instance. Independent sessions run concurrently; `finally` always releases and cleans up the queue entry even on errors.
- **Optimistic Version Checking (`InMemorySessionStore`):**
  - Requires a positive integer `version >= 1` (`InvalidSessionVersionError` on missing, `0`, negative, or non-integer versions).
  - `save()` rejects unknown or deleted sessions with `SessionNotFoundError` (never recreating deleted sessions) and rejects stale `version` writes with `SessionConflictError`, bumping `version` on valid saves.
- **Structured Error Mapping:** `startAssessment` (`create`) and `safeGetSession`/`safeSaveSession` route all store exceptions through `mapStoreError`, returning structured `EngineResult` failures instead of unhandled rejections.
- **Boundary:** These locks and optimistic checks protect **single-process, single-store-instance execution**. Multi-process or distributed deployments require a persistent external `SessionStore` with atomic conditional writes and distributed coordination.
