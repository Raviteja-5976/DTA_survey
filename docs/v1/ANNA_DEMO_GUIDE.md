# DevTrack Career Intelligence Engine
## Technical demonstration and frontend handover for Anna

This guide describes the existing TypeScript assessment engine and how a frontend can integrate with it. It is based on the current source, JSON configuration, and the observed local demonstration. It does not describe an HTTP API: the engine currently exposes TypeScript methods.

## 1. What the project does

DevTrack helps learners explore ten technology career families through everyday scenarios. It is designed to work for people who have never coded: the assessment asks about interests, reasoning, motivation, aspirations, and prior familiarity rather than testing programming knowledge.

It is **not** a coding examination, a personality test, a guaranteed career prediction, or a scientifically or psychometrically validated assessment. Its compatibility and evidence measures are transparent, rule-based exploration guidance. They should be presented with that limitation.

The ten career families are AI and Machine Learning, Blockchain and Web3, Software Development, Data Science and Analytics, Cybersecurity, Cloud and DevOps, UI/UX and Product Design, Robotics and IoT, Systems Engineering and OS Development, and Mobile and Game Development. The canonical IDs and names are in [`data/careers.json`](../../data/careers.json).

## 2. Question architecture

The configured bank has 30 questions:

| Bank part | Count | Role |
|---|---:|---|
| Common | 14 | Asked in their configured order to everyone. |
| Adaptive alternatives | 16 | Candidate questions available after the common answers are analyzed. |
| Selected adaptive | 6 | Deterministically selected for this assessment. |
| Total answered | 20 | Fourteen common plus six selected adaptive. |

Each question has four options with IDs `A`, `B`, `C`, and `D`; the frontend should render the option IDs and labels supplied in the current `PublicQuestionPayload`. It should not infer meaning from the letter or hard-code option text.

The five evidence categories are:

- **Interest** — what activities or problems the learner is drawn to.
- **Existing knowledge** — prior familiarity, tracked as neutral starting-point context rather than suitability evidence.
- **Reasoning** — how the learner approaches unfamiliar scenarios and trade-offs.
- **Motivation** — what helps the learner persist.
- **Aspiration** — the kinds of future work or impact the learner hopes to pursue.

The common flow is fixed. After common question 14, the engine analyzes the evidence and selects six unique, unasked questions from the adaptive bank. Selection considers under-explored evidence categories and dimensions, plus career distinctions described in each candidate's adaptive metadata. It scores candidates iteratively and updates simulated coverage after each choice, with stable tie-breaking. The selected questions are therefore reproducible for identical evidence, but they are **not a fixed sequence for every learner**.

One successful local run selected:

`Q_A08`, `Q_A12`, `Q_A04`, `Q_A10`, `Q_A01`, `Q_A07`

These six IDs are an example from that run only.

The bank, quotas, and question data are defined in [`data/questions.json`](../../data/questions.json) and [`src/types/contract.ts`](../../src/types/contract.ts). The common-flow analysis and adaptive-selection implementations are [`src/engine/decisionTree.ts`](../../src/engine/decisionTree.ts) and [`src/engine/adaptiveSelector.ts`](../../src/engine/adaptiveSelector.ts).

## 3. Algorithm architecture

### 3.1 Common question flow and evidence analysis

- **Problem solved:** Ensure everyone receives the same broad baseline instead of being screened out of a career path early.
- **Receives:** The ordered common-question bank and the current session's asked and answered question IDs.
- **Produces:** The next unanswered common question. After all 14 answers, it also produces an exploratory evidence summary used to guide adaptive selection.
- **Implemented in:** [`src/engine/decisionTree.ts`](../../src/engine/decisionTree.ts), orchestrated by [`src/engine/assessmentEngine.ts`](../../src/engine/assessmentEngine.ts).

Although the implementation is called a decision tree, the current common questions are intentionally unconditional and cannot be skipped. The evidence summary includes observation counts, under-explored dimensions and categories, exploratory career affinities, and possible close career pairs. It does not eliminate careers or calculate the final compatibility ranking.

### 3.2 Adaptive question selection

- **Problem solved:** Use six follow-up questions to add useful evidence without asking every learner all 16 alternatives.
- **Receives:** The completed common-answer session, the adaptive bank, common evidence analysis, and candidate metadata.
- **Produces:** Six unique question records and internal explanations for their selection.
- **Implemented in:** [`src/engine/adaptiveSelector.ts`](../../src/engine/adaptiveSelector.ts), called by [`src/engine/assessmentEngine.ts`](../../src/engine/assessmentEngine.ts).

The selector rewards candidates that address evidence or dimension gaps and can distinguish close career pairs. It updates simulated coverage after each pick so later choices complement earlier ones. Selection explanations are internal diagnostics; they are not part of the student-facing question payload.

### 3.3 Answer and dimension scoring

- **Problem solved:** Turn the selected options into normalized, auditable dimension observations while separating prior knowledge from suitability.
- **Receives:** Submitted answers, the question bank, and the configured dimensions.
- **Produces:** Scores from 0 to 1, evidence-category summaries, per-dimension observation counts and statuses, and an answer-to-dimension trace.
- **Implemented in:** [`src/scoring/answerScorer.ts`](../../src/scoring/answerScorer.ts).

The scorer uses option dimension signals and normalizes them against the applicable question signals. An answered question can be an observation even when the selected option's signal is zero. The output distinguishes `not_observed`, `observed_low_alignment`, and `observed_positive_alignment`; a missing observation is not automatically treated as a negative preference. `existing_knowledge` is kept separate and cannot change suitability dimension scores.

### 3.4 Career compatibility scoring

- **Problem solved:** Compare every configured career against the learner's observed suitability dimensions.
- **Receives:** Normalized dimension scores, the ten career records, career-specific dimension weights, and the answers needed for confidence estimation.
- **Produces:** Ten ranked results, each with a normalized compatibility score, a rounded compatibility percentage, dimension contributions, and evidence-category support.
- **Implemented in:** [`src/scoring/careerScorer.ts`](../../src/scoring/careerScorer.ts), using weights from [`data/careerWeights.json`](../../data/careerWeights.json).

Compatibility is a normalized weighted sum of dimension scores. Results are ordered by score descending, with career ID as the tie-breaker. The scorer uses suitability dimensions, not direct career-affinity hints. The configured `existing_knowledge` multiplier is zero; familiarity can appear in neutral readiness context but does not raise or lower compatibility.

### 3.5 Evidence confidence estimation

- **Problem solved:** Explain how much usable evidence supports a result and whether repeated observations are consistent enough to assess.
- **Receives:** Dimension observations and traces, weighted dimensions, and submitted answers.
- **Produces:** An evidence label and internal score, observed-versus-expected weighted dimensions, consistency status and score, and explanatory uncertainty notes.
- **Implemented in:** [`src/scoring/confidenceEstimator.ts`](../../src/scoring/confidenceEstimator.ts).

The estimator distinguishes observation coverage from positive alignment. Its consistency check requires repeated comparable probes across a meaningful share of a career's weighted dimensions; insufficient evidence is reported as insufficient rather than assigned a made-up consistency value. A confidence score is an internal heuristic index, **not a probability**.

### 3.6 Provisional career ranking

- **Problem solved:** Warn when a numerical career position is not adequately supported by observations.
- **Receives:** The career's weighted-dimension observation counts and its consistency status from confidence estimation.
- **Produces:** `rankingStatus: 'comparable'` or `'provisional'`; a provisional result also has a `provisionalReason`.
- **Implemented in:** [`src/scoring/careerScorer.ts`](../../src/scoring/careerScorer.ts).

A career is provisional if any weighted dimension is unobserved or comparable repeated evidence is insufficient. This label does not remove a career or replace its numerical score; all ten career results remain available. Frontends should display the provisional label and reason prominently.

### 3.7 Explainable report generation

- **Problem solved:** Present the ranked results and evidence in a form a learner can understand.
- **Receives:** The completed session, career records, dimension/evidence scoring, ranked results, and overall confidence.
- **Produces:** The top three recommendations plus all ten ranked careers, dimension and evidence profiles, confidence, a starting-point summary, further-exploration notes, and a methodology disclaimer.
- **Implemented in:** [`src/reporting/reportGenerator.ts`](../../src/reporting/reportGenerator.ts); report shapes are defined in [`src/types/contract.ts`](../../src/types/contract.ts).

### 3.8 Session state and concurrency protection

- **Problem solved:** Keep question progression and answers consistent when multiple operations target the same session.
- **Receives:** Session requests identified by `sessionId` and versioned session snapshots.
- **Produces:** Persisted lifecycle state, progress counts, structured failures for invalid operations, and a stored report after completion.
- **Implemented in:** [`src/engine/assessmentEngine.ts`](../../src/engine/assessmentEngine.ts) and [`src/session/sessionStore.ts`](../../src/session/sessionStore.ts).

The engine serializes session operations within one engine instance, while `InMemorySessionStore` checks optimistic versions. This built-in store is in-memory and single-process; it is not durable across restarts and does not provide distributed locking across servers.

## 4. Successful local execution evidence

The project root currently contains a standalone `demo-run.ts` file, but it is not wired to an npm script and is not the maintained interactive runner. Use `npm.cmd run assess:terminal` for the supported terminal demonstration. It prints a readable report by default; add `-- --trace` to print the detailed engine calculation trace after the report:

```powershell
npm.cmd run assess:terminal
npm.cmd run assess:terminal -- --trace
```

**Observed runtime checks:**

- Answer counts were **14 common + 6 adaptive = 20 total**.
- The six selected adaptive IDs were `Q_A08`, `Q_A12`, `Q_A04`, `Q_A10`, `Q_A01`, and `Q_A07`; all six were unique.
- The report contained all ten career results.
- Repeating the same answer pattern produced the same question sequence, ranking, scores, statuses, and confidence.
- Changing only existing-knowledge answers did not change adaptive selection, career compatibility, individual career confidence, or overall confidence.
- A repeated submission was rejected with `DUPLICATE_ANSWER`.
- With no evidence, dimensions were marked `not_observed`. In a separate controlled run, an in-memory config clone omitted `physical_and_spatial` signals; the dimension remained `not_observed`, and Robotics and IoT and Mobile and Game Development were marked provisional with reasons. The production question data and weights were not changed.

The normal demonstration's observed report had all ten ranking statuses marked `comparable`; each had the separate evidence label `Limited evidence`. This illustrates that ranking status and evidence confidence are distinct fields.

| Rank | Career | Compatibility | Ranking status | Evidence label |
|---:|---|---:|---|---|
| 1 | UI/UX and Product Design | 31% | comparable | Limited evidence |
| 2 | Data Science and Analytics | 31% | comparable | Limited evidence |
| 3 | AI and Machine Learning | 31% | comparable | Limited evidence |
| 4 | Systems Engineering and OS Development | 30% | comparable | Limited evidence |
| 5 | Blockchain and Web3 | 29% | comparable | Limited evidence |
| 6 | Cybersecurity | 28% | comparable | Limited evidence |
| 7 | Software Development | 28% | comparable | Limited evidence |
| 8 | Mobile and Game Development | 28% | comparable | Limited evidence |
| 9 | Robotics and IoT | 26% | comparable | Limited evidence |
| 10 | Cloud and DevOps | 26% | comparable | Limited evidence |

**Latest recorded tooling status:** `npm.cmd run lint` passed, `npm.cmd test -- --run` passed all 51 tests, and `npm.cmd run build` generated the production bundle. The build reported that `node:crypto` was externalized for browser compatibility. The Vite development server and browser behavior have not been verified, so the build is not a browser end-to-end result. No Windows security policy was changed or bypassed. See [`VALIDATION_REPORT.md`](../archive/VALIDATION_REPORT.md) for the exact commands and current limitations.

## 5. Reading a career report

- **Compatibility percentage** is the rounded, weighted dimension score on a 0–100 display scale. It is not a percentile, probability, or promise of success.
- **Evidence confidence** describes the breadth and consistency of collected evidence. Its labels are `Limited evidence`, `Moderate evidence`, and `Broader evidence`; the associated internal score is not a probability.
- **Comparable** means the configured weighted dimensions were observed and repeated evidence was sufficient for comparison under the engine's rules.
- **Provisional** means one or more weighted dimensions were not observed or repeated evidence was insufficient. Read its `provisionalReason`; do not present its score as a confirmed strong or poor fit.

The report includes all ten results even when some are provisional. The frontend should also present `startingPointSummary`, `areasForFurtherExploration`, and `methodologyDisclaimer`.

## 6. Frontend integration handover

The factory in [`src/index.ts`](../../src/index.ts) returns a configured `DevTrackAssessmentEngine`. The public lifecycle methods are defined by `CareerAssessmentEngine` in [`src/engine/assessmentEngine.ts`](../../src/engine/assessmentEngine.ts). Each returns `Promise<EngineResult<T>>`:

- Success: `{ ok: true, data }`
- Failure: `{ ok: false, error: { code, message, details? } }`

Check `ok` before reading `data`. Do not treat an error response as a successful answer or report.

| Step | TypeScript method and input type | Successful output type | Frontend use |
|---|---|---|---|
| Start | `startAssessment(request?: StartAssessmentRequest)`; optional `learnerReferenceId` | `StartAssessmentResponse` | Save `sessionId`; display `firstQuestion`. |
| Get current question | `getNextQuestion({ sessionId }: GetNextQuestionRequest)` | `GetNextQuestionResponse` | Recover the current pending question and progress; `question` can be `null`. |
| Submit an answer | `submitAnswer({ sessionId, questionId, selectedOptionId }: SubmitAnswerRequest)`; `selectedOptionId` is `A`, `B`, `C`, or `D` | `SubmitAnswerResponse` | Send the active question and the learner's chosen option ID; display `nextQuestion` when present. |
| Read progress | `getProgress({ sessionId }: GetProgressRequest)` | `GetProgressResponse` | Show answered/total, common/adaptive counts, percentage, and evidence-category counts. |
| Complete | `completeAssessment({ sessionId }: CompleteAssessmentRequest)` | `CompleteAssessmentResponse` | Call after the response status becomes `ready_to_complete`; display its report. |
| Retrieve report | `getReport({ sessionId }: GetReportRequest)` | `GetReportResponse` | Retrieve the persisted report after completion. |

The usual lifecycle is:

1. Call `startAssessment`; store the returned `sessionId` and render its sanitized `firstQuestion`.
2. Show the returned prompt and option labels. The payload includes the `questionId`, `stage`, question number, total, evidence category, and option IDs/labels. It deliberately omits scoring signals and other internal metadata.
3. On learner selection, call `submitAnswer` with that active `questionId` and the selected option's actual ID.
4. Render `nextQuestion` from the successful response. The engine serves the remaining common questions first; after the 14th common answer it selects the adaptive set and returns its first question.
5. Use the `progress` embedded in the submission response or call `getProgress`. The engine reports 14 common and 6 adaptive slots, 20 total, percent complete, and evidence counts.
6. After the 20th answer, `nextQuestion` is `null` and status is `ready_to_complete`. Call `completeAssessment` and present the returned report.
7. Preserve and display provisional labels/reasons and the report's confidence, starting-point context, further-exploration notes, and disclaimer. `getReport` can retrieve a completed report again.

The engine validates the active question, option ID, session state, and duplicate submissions. Handle failures such as `SESSION_NOT_FOUND`, `INVALID_QUESTION_ID`, `INVALID_OPTION_ID`, `DUPLICATE_ANSWER`, and `ASSESSMENT_INCOMPLETE` explicitly. Do not advance the UI on a failed submission.

**Transport boundary:** There are no REST endpoints in this project. The current methods are TypeScript calls, not browser-fetch routes. If the frontend and engine do not run in the same trusted TypeScript process, a separate integration layer must expose and secure a transport contract; this guide does not prescribe or invent endpoints.

For full request/response definitions and integration safeguards, see [`docs/v1/INTEGRATION_CONTRACT.md`](./INTEGRATION_CONTRACT.md).

## 7. Responsibilities

| Owner | Responsibility |
|---|---|
| **Engine owner (me)** | Maintain the assessment engine, question bank, selection and scoring algorithms, career weights, evidence confidence, session handling, and report generation. |
| **Anna (frontend)** | Build the student-facing experience: question presentation, answer interaction, progress UI, accessible navigation, and clear report presentation. Respect `rankingStatus`, confidence labels, and the methodology disclaimer. |
| **Joint integration** | Connect frontend actions to the typed engine API (or to a separately agreed transport adapter), retain the `sessionId`, handle structured errors, and verify that the displayed question and report match engine responses. |

## 8. Setup and typed integration example

### Local setup

Use the Node.js and npm versions supported by the project, install the dependencies, and check the TypeScript contracts:

```powershell
npm.cmd install
npm.cmd run lint
```

The project also provides `npm.cmd test`, `npm.cmd run build`, and `npm.cmd run dev`. The dev command starts the Vite app; it does **not** create an HTTP API for the engine. A successful TypeScript check does not by itself prove that the browser bundle or a production service builds.

The engine imports Node's `node:crypto` module and its default `InMemorySessionStore` is process-local. Initialize it in a trusted Node.js process, such as a backend adapter, rather than assuming it can be imported directly into a browser bundle. No HTTP routes or network request URLs are implemented in this repository.

### Public API example

The following is a standalone Node-side TypeScript example. It uses only the public `CareerAssessmentEngine` methods and the actual question and option IDs returned by the engine. The choice of the first supplied option is only to make the sample flow complete automatically; a real frontend must submit the learner's selection.

Save it as a TypeScript file in the project (for example, `scripts/anna-integration-smoke.ts`) and run it with `npx.cmd tsx scripts/anna-integration-smoke.ts`:

```ts
import {
  createAssessmentEngine,
  type CareerAssessmentEngine,
  type EngineResult,
  type PublicQuestionPayload,
} from '../src/index.ts';

function unwrap<T>(result: EngineResult<T>): T {
  if (result.ok) return result.data;
  throw new Error(`${result.error.code}: ${result.error.message}`);
}

function chooseDemoOption(question: PublicQuestionPayload) {
  const option = question.options[0];
  if (!option) throw new Error(`No options supplied for ${question.questionId}.`);
  return option.id;
}

async function runExample() {
  const engine: CareerAssessmentEngine = createAssessmentEngine();
  const started = unwrap(await engine.startAssessment());
  const sessionId = started.sessionId;

  let question: PublicQuestionPayload | null = started.firstQuestion;
  let status = started.status;

  while (question && status === 'in_progress') {
    const submission = unwrap(
      await engine.submitAnswer({
        sessionId,
        questionId: question.questionId,
        selectedOptionId: chooseDemoOption(question),
      })
    );

    status = submission.status;
    question = submission.nextQuestion;
    console.log(
      `${submission.progress.answeredCount}/${submission.progress.totalQuestions} answered`
    );
  }

  if (status !== 'ready_to_complete' || question !== null) {
    throw new Error(`Unexpected end of question flow (status=${status}).`);
  }

  const completed = unwrap(await engine.completeAssessment({ sessionId }));
  const stored = unwrap(await engine.getReport({ sessionId }));

  if (
    completed.status !== 'completed' ||
    completed.report.questionsAnswered !== 20 ||
    stored.report.sessionId !== sessionId
  ) {
    throw new Error('The engine returned an unexpected completion or report.');
  }

  console.log(
    `Completed ${completed.report.questionsAnswered} answers; ` +
      `${stored.report.allCareerResults.length} career results.`
  );
  return stored.report;
}

void runExample().catch((error: unknown) => {
  console.error('Assessment example failed:', error);
  process.exitCode = 1;
});
```

The request/response pattern used by the real UI is:

```ts
import type {
  CareerAssessmentEngine,
  EngineResult,
  OptionChoiceId,
  PublicQuestionPayload,
  StartAssessmentResponse,
  SubmitAnswerResponse,
} from '../src/index.ts';

function start(
  engine: CareerAssessmentEngine
): Promise<EngineResult<StartAssessmentResponse>> {
  return engine.startAssessment();
}

function submitSelectedAnswer(
  engine: CareerAssessmentEngine,
  sessionId: string,
  currentQuestion: PublicQuestionPayload,
  learnerSelectedOptionId: OptionChoiceId
): Promise<EngineResult<SubmitAnswerResponse>> {
  return engine.submitAnswer({
    sessionId,
    questionId: currentQuestion.questionId,
    selectedOptionId: learnerSelectedOptionId,
  });
}

// Check each returned EngineResult.ok before reading its data.
// On success, start().data has sessionId/firstQuestion; submitSelectedAnswer()
// returns status/progress/nextQuestion (null after answer 20).
```

Import the corresponding request/response types from `src/index.ts` when adding typed adapter methods. `PublicQuestionPayload` includes the question ID, stage, prompt, optional scenario context, progress position, evidence-category label, and the four option IDs/labels. It intentionally excludes scoring signals and career mappings.

If the UI loses its current question state while the backend session remains available, call `getNextQuestion({ sessionId })`. Its response contains `status`, `hasNextQuestion`, `question` (nullable), and `progress`. Call `getProgress({ sessionId })` when only progress is needed. After `completeAssessment({ sessionId })`, `getReport({ sessionId })` retrieves the persisted report; before completion it returns `ASSESSMENT_INCOMPLETE`.

### Error handling

Every method returns an `EngineResult<T>` union. Check `ok` before reading `data`; do not move the UI forward or display a report after a failed result.

| Error | Frontend action |
|---|---|
| `SESSION_NOT_FOUND` | Stop using that session and offer a fresh assessment; the in-memory store cannot recover a missing session. |
| `INVALID_QUESTION_ID` | Refresh with `getNextQuestion` and render the engine's active question; do not skip ahead locally. |
| `INVALID_OPTION_ID` | Keep the current question and require a selection from the option IDs in its payload. |
| `DUPLICATE_ANSWER` | Refresh question and progress state; do not submit the stale answer again. |
| `ASSESSMENT_INCOMPLETE` | Keep collecting the unanswered questions; do not display a report. |
| `INVALID_SESSION_STATE` | Refresh state where possible and show a recoverable error; do not blindly retry a write. |
| `CONFIG_INVALID` or `STAGE_NOT_IMPLEMENTED` | Treat as an engine/operations issue, not a learner input error. Log diagnostic details server-side and show a safe message. |

Do not expose raw persistence-error details to learners. If the UI reloads, retain the active `sessionId` only for that in-progress assessment and recover the question from the engine. Starting over means calling `startAssessment()` again and replacing the UI's stored session ID.

## 9. Integration audit findings and production boundary

- **Report data is real:** the current dashboard uses the report returned by `completeAssessment()` for its career ranking, compatibility, confidence, provisional status, and explanations. It does not contain fixed sample career results.
- **The detailed calculation view is not a public frontend contract:** the current [`src/App.tsx`](../../src/App.tsx) also reads `engine.deps` and calls `getAdaptiveSelectionExplanations()`. That diagnostic method is not on `CareerAssessmentEngine`; the integration contract explicitly says not to send its output or internal question mappings to student-facing views. Treat the current detailed calculation panels as a local demonstration/debug view, not as the production student dashboard contract. A production frontend should consume the sanitized question payloads and `AssessmentReport`. If additional calculation detail is required, define and review a separate sanitized response DTO on the backend.
- **No browser-to-backend transport exists yet:** the six operations are in-process TypeScript calls, not REST endpoints. Anna's browser frontend needs a separately implemented and secured backend adapter before it can communicate with the engine across a network.
- **Session storage needs a production decision:** `createAssessmentEngine()` wires an `InMemorySessionStore`. Keep a single engine instance for a local single-process demonstration. For a service that must survive restarts or run multiple workers, provide a durable shared `SessionStore` and concurrency protection appropriate to that deployment.
- **Fresh sessions do not reuse answers:** each `startAssessment()` creates a new UUID-based session with empty answers and status `in_progress`. The UI must replace its prior `sessionId` and clear any displayed report on restart. The in-memory store keeps prior sessions until its process exits, but a new session does not reuse their answers or report.

These are integration boundaries, not changes to the assessment algorithm. The current source and build environment have not been independently proven production-ready by a successful browser build and end-to-end browser verification.
