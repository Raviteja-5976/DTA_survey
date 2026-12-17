# Integration Contract — DevTrack Career Intelligence Engine

> **Important Scope Notice:** This contract defines **TypeScript engine operations** exposed by `DevTrackAssessmentEngine` / `CareerAssessmentEngine` (`src/index.ts`). **These are NOT implemented HTTP/REST endpoints.** The engine uses a browser/Node-compatible session-ID helper and an in-memory default store; browser workflow verification passed locally, while production deployment remains unverified. A future backend adapter must wrap these methods, persist sessions as required, and serialize their DTOs.

---

## 1. Design Rules for Consumers & Future Frontend Adapters

1. **Opaque Scoring:** `PublicQuestionPayload` strips all internal fields (`dimensionSignals`, `careerAffinityHints`, `evidenceContributions`, `scoringRationale`, `branchTags`, `adaptiveMetadata`). Never forward internal question records or `getAdaptiveSelectionExplanations` output to student UI views.
2. **Session-Driven State:** Every operation after `startAssessment` operates on a `sessionId` persisted via `SessionStore`.
3. **Uniform Return Envelope:** Every public method resolves to `Promise<EngineResult<T>>` and never leaks unhandled `SessionStore` exceptions:
   - Success: `{ ok: true, data: T }`
   - Failure: `{ ok: false, error: { code: EngineErrorCode, message: string, details?: Record<string, unknown> } }`

---

## 2. Six Public Engine Operations

All methods below are defined on `CareerAssessmentEngine` (`src/engine/assessmentEngine.ts`) and implemented by `DevTrackAssessmentEngine`.

### 2.1 `startAssessment(request?: StartAssessmentRequest): Promise<EngineResult<StartAssessmentResponse>>`
Creates a new versioned assessment session (`version: 1`, `status: 'in_progress'`), selects `Q_C01`, persists it via `sessionStore.create`, and returns the sanitized first question.

- **Input (`StartAssessmentRequest`, optional):**
  ```ts
  {
    learnerReferenceId?: string;
  }
  ```
- **Output (`StartAssessmentResponse`):**
  ```ts
  {
    sessionId: string;
    status: 'in_progress' | 'ready_to_complete' | 'completed';
    createdAt: string; // ISO-8601
    totalQuestions: 20;
    firstQuestion: PublicQuestionPayload;
  }
  ```

### 2.2 `getNextQuestion(request: GetNextQuestionRequest): Promise<EngineResult<GetNextQuestionResponse>>`
Acquires the per-session lock, loads the session, and returns the currently active pending question (`null` once all 20 questions are answered) plus current progress.

- **Input (`GetNextQuestionRequest`):** `{ sessionId: string }`
- **Output (`GetNextQuestionResponse`):**
  ```ts
  {
    sessionId: string;
    status: SessionStatus;
    hasNextQuestion: boolean;
    question: PublicQuestionPayload | null;
    progress: SessionProgress;
  }
  ```

### 2.3 `submitAnswer(request: SubmitAnswerRequest): Promise<EngineResult<SubmitAnswerResponse>>`
Acquires the per-session lock, validates session state, option ID (`'A' | 'B' | 'C' | 'D'`), non-duplication, and active `questionId`, records the answer, advances to the next common question (or runs common evidence analysis + 6-question adaptive batch selection after the 14th common answer), saves with optimistic version check, and returns the next question (or `null` when `answeredCount === 20` and `status === 'ready_to_complete'`).

- **Input (`SubmitAnswerRequest`):**
  ```ts
  {
    sessionId: string;
    questionId: string;
    selectedOptionId: 'A' | 'B' | 'C' | 'D';
  }
  ```
- **Output (`SubmitAnswerResponse`):**
  ```ts
  {
    sessionId: string;
    accepted: boolean;
    status: SessionStatus;
    progress: SessionProgress;
    nextQuestion: PublicQuestionPayload | null;
  }
  ```

### 2.4 `getProgress(request: GetProgressRequest): Promise<EngineResult<GetProgressResponse>>`
Acquires the per-session lock and returns completion counts across common (`0–14`), adaptive (`0–6`), total (`0–20`), `percentComplete`, and per-evidence-category counts (`evidenceCounts`).

- **Input (`GetProgressRequest`):** `{ sessionId: string }`
- **Output (`GetProgressResponse`):** `{ progress: SessionProgress }`

### 2.5 `completeAssessment(request: CompleteAssessmentRequest): Promise<EngineResult<CompleteAssessmentResponse>>`
Acquires the per-session lock. Requires `status === 'ready_to_complete'` with all 14 common and 6 adaptive answers (20 total); otherwise fails with `ASSESSMENT_INCOMPLETE`. Scores answers, computes career compatibility and provisional statuses, estimates evidence sufficiency/confidence, generates `AssessmentReport`, persists `status: 'completed'`, and returns the report. Repeated calls on an already-completed session are idempotent and return the stored report without recomputation.

- **Input (`CompleteAssessmentRequest`):** `{ sessionId: string }`
- **Output (`CompleteAssessmentResponse`):**
  ```ts
  {
    sessionId: string;
    status: 'completed';
    completedAt: string; // ISO-8601
    report: AssessmentReport;
  }
  ```

### 2.6 `getReport(request: GetReportRequest): Promise<EngineResult<GetReportResponse>>`
Acquires the per-session lock and returns the persisted `AssessmentReport` for a `completed` session (failing with `ASSESSMENT_INCOMPLETE` if not yet completed).

- **Input (`GetReportRequest`):** `{ sessionId: string }`
- **Output (`GetReportResponse`):** `{ sessionId: string; report: AssessmentReport }`

*(Note: `DevTrackAssessmentEngine.getAdaptiveSelectionExplanations(sessionId)` also exists as an internal backend/admin diagnostic helper; it is not part of `CareerAssessmentEngine` and should not be exposed to student UIs.)*

---

## 3. Core Assessment Lifecycle & Report Shape

1. `startAssessment()` -> `status: 'in_progress'`, `questionNumber: 1` (`Q_C01`).
2. `submitAnswer()` × 14 -> delivers `Q_C02`..`Q_C14`, then selects 6 deterministic adaptive questions from `Q_A01`..`Q_A16`.
3. `submitAnswer()` × 6 -> delivers the 6 planned adaptive questions; after answer 20, `status` becomes `'ready_to_complete'` and `nextQuestion` is `null`.
4. `completeAssessment()` -> runs deterministic scoring/reporting and sets `status: 'completed'`.
5. `getReport()` -> retrieves the stored `AssessmentReport`.

Key fields in `AssessmentReport` (`src/types/contract.ts`):
- `recommendedCareerDirections`: Top 3 ranked `CareerCompatibilityResult` entries.
- `allCareerResults`: All 10 ranked careers (`rank: 1..10`), each with `compatibilityScore` (`0–1`), `compatibilityPercentage` (`0–100`), `rankingStatus: 'comparable' | 'provisional'`, optional `provisionalReason`, `confidence` (`level`, `evidenceLabel`, `score`, `evidenceCoverageRatio`, `keySignalsObserved`, `keySignalsExpected`, `consistencyStatus`, `consistencyScore`, `rationale`), `topContributingDimensions`, `evidenceSupport` across all 5 categories, `readinessContextNote`, and `plainLanguageExplanation`.
- `dimensionProfile`: All 12 `DimensionScoreDetail` entries including `evidenceCount`, `positiveMeaningfulCount`, `probedQuestionCount`, and `observationStatus` (`'not_observed' | 'observed_low_alignment' | 'observed_positive_alignment'`).
- `evidenceProfile`: Summaries for all 5 evidence categories (`existing_knowledge` kept separate).
- `overallConfidence`: `level`, `evidenceLabel`, `score`, `consistencyStatus`, `consistencyScore`, `rankingClarityScore`, `uncertaintyFactors`, `summary`.
- `startingPointSummary`, `areasForFurtherExploration`, and `methodologyDisclaimer`.

---

## 4. Error Handling (`EngineErrorCode`)

| Error Code | Trigger Conditions |
| --- | --- |
| `SESSION_NOT_FOUND` | Unknown `sessionId`, or `SessionNotFoundError` thrown during `SessionStore.save` (e.g., deleted session) |
| `INVALID_SESSION_STATE` | Operation invalid for session state (e.g., submitting after 20 answers), `SessionConflictError` (`details.conflict = true`), `InvalidSessionVersionError` (`details.invalidVersion = true`), or unexpected `SessionStore` persistence failures (`details.storeFailure = true`, `details.storeOperation`, `details.cause`) |
| `INVALID_QUESTION_ID` | `questionId` does not match `session.currentQuestionId` |
| `INVALID_OPTION_ID` | `selectedOptionId` is not one of `'A' \| 'B' \| 'C' \| 'D'` |
| `DUPLICATE_ANSWER` | `questionId` was already answered in the session |
| `ASSESSMENT_INCOMPLETE` | `completeAssessment` or `getReport` called before all 20 questions (`14` common + `6` adaptive) are answered/completed |
| `CONFIG_INVALID` | Invalid bank quotas or missing question/config invariant |
| `STAGE_NOT_IMPLEMENTED` | Reserved legacy Stage 1 placeholder code |

---

## 5. Frontend Integration Requirements

When building a future web frontend or API wrapper around this engine:
- **Always validate HTTP/session transport inputs before forwarding** and map `EngineResult` `{ ok: false, error }` responses cleanly (for example, `SESSION_NOT_FOUND` -> 404, `INVALID_QUESTION_ID`/`INVALID_OPTION_ID`/`DUPLICATE_ANSWER`/`ASSESSMENT_INCOMPLETE` -> 400/409).
- **Render `rankingStatus: 'provisional'` and `provisionalReason` prominently** whenever a career has incomplete dimension observations or insufficient repeated consistency—never present provisional scores as confirmed fits.
- **Display `startingPointSummary`, `areasForFurtherExploration`, and `methodologyDisclaimer`** so learners understand that prior coding familiarity did not penalize or inflate scores and that results are exploration guidance, not psychometric predictions.
- **Never allow out-of-order question skips or client-side score overrides**; treat the backend TypeScript engine as the sole authority for next-question selection and report generation.
- **Provide a persistent `SessionStore` for production** if deploying across multiple worker processes or server restarts (the bundled `InMemorySessionStore` is single-process and non-durable).
