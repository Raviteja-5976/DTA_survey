# Integration Guide

## 1. Current architecture

The current project is a TypeScript in-process engine. There is no implemented REST API, server, database, authentication service, or remote frontend-backend connection.

```mermaid
sequenceDiagram
  participant User
  participant Client as Terminal or React UI
  participant Engine as DevTrackAssessmentEngine
  participant Store as InMemorySessionStore
  participant Config as JSON configuration
  participant Report as Scorers and Report Generator

  Client->>Engine: createAssessmentEngine()
  Engine->>Config: loadStage1Config()
  Client->>Engine: startAssessment()
  Engine->>Store: create(session)
  Engine-->>Client: sessionId + first question
  loop 20 answers
    Client->>Engine: submitAnswer(sessionId, questionId, optionId)
    Engine->>Store: get/save
    Engine-->>Client: accepted + next question
  end
  Client->>Engine: completeAssessment(sessionId)
  Engine->>Store: get
  Engine->>Report: score, estimate confidence, generate report
  Engine->>Store: save completed report
  Engine-->>Client: 10 career results
```

## 2. Frontend startup

The React dashboard starts with:

```powershell
npm.cmd run dev
```

Vite serves the UI on port `3000` by default. The browser bundle creates the engine locally. This is not a browser backend integration because the engine and session store live in the browser process.

## 3. Backend startup

No separate backend starts. The assessment engine is created in-process by [`src/index.ts`](../../src/index.ts). The terminal runner and React component both call it directly.

Do not document or assume `Express`, `@google/genai`, or `dotenv` usage until source code imports or starts those services. No such implementation was found.

## 4. Public operations

All public engine operations return `Promise<EngineResult<T>>`.

```ts
type EngineResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: EngineErrorCode;
        message: string;
        details?: Record<string, unknown>;
      };
    };
```

### Start

```ts
const result = await engine.startAssessment();
```

Success contains `sessionId`, `status`, `createdAt`, `totalQuestions`, and sanitized `firstQuestion`.

### Submit

```ts
const result = await engine.submitAnswer({
  sessionId,
  questionId: 'Q_C01',
  selectedOptionId: 'A',
});
```

`questionId` must be the active question. `selectedOptionId` must be `A`, `B`, `C`, or `D`. Option IDs are returned by the engine, not chosen independently.

### Progress

```ts
const result = await engine.getProgress({ sessionId });
```

### Complete

```ts
const result = await engine.completeAssessment({ sessionId });
```

Completion requires 14 common answers plus six adaptive answers.

### Report

```ts
const result = await engine.getReport({ sessionId });
```

The report is persisted in the session store after completion. `getReport` fails if the session is not completed.

## 5. Actual public question shape

```ts
interface PublicQuestionPayload {
  questionId: string;
  stage: 'common' | 'adaptive';
  questionNumber: number;
  prompt: string;
  scenarioContext?: string;
  evidenceCategory: EvidenceCategoryId;
  options: Array<{
    id: OptionChoiceId;
    label: string;
  }>;
}
```

Internal fields such as dimension signals, career hints, evidence contributions, rationale, branch tags, and adaptive metadata are stripped.

## 6. Data validation

The engine validates:

- Session existence and session state.
- Active question ID.
- Option ID.
- Duplicate answers.
- The 14 common / six adaptive / 20 answer quotas.
- Store versions and session persistence.
- Configuration quotas and required question data at startup.

JSON is loaded with TypeScript assertions. It is not a complete external JSON-schema API and no HTTP request validation exists because no HTTP API exists.

## 7. API endpoint inventory

**NONE IMPLEMENTED.**

No route inventory can be derived from source. Do not expose or document hypothetical `/api/start`, `/api/answer`, or `/api/report` routes as implemented.

## 8. Error handling

The public methods use structured `EngineResult` failures. Important error codes:

| Code | Meaning |
|---|---|
| `SESSION_NOT_FOUND` | Unknown or deleted session |
| `INVALID_SESSION_STATE` | State or store conflict prevents the operation |
| `INVALID_QUESTION_ID` | Question is not active |
| `INVALID_OPTION_ID` | Option is not A-D |
| `DUPLICATE_ANSWER` | Question has already been answered |
| `ASSESSMENT_INCOMPLETE` | Report requested before 20 accepted answers |
| `CONFIG_INVALID` | Configuration invariant is invalid |
| `STAGE_NOT_IMPLEMENTED` | Reserved legacy code |

A future HTTP adapter must map these to transport-specific statuses and validate incoming IDs before passing them to the engine.

## 9. Environment variables

Only `DISABLE_HMR` is read in the inspected source by `vite.config.ts`. `GEMINI_API_KEY` and `APP_URL` are template fields in `.env.example` but are not read by the assessment engine source.

No required environment variable is currently needed for the terminal assessment. A future backend deployment should define variables explicitly only after implementing their consumers.

## 10. Local integration testing

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run assess:terminal -- --trace
npm.cmd run build
```

The Vite development server and browser loading now pass. Session IDs are created by `src/session/sessionId.ts` through the native Web Crypto API, without importing `node:crypto`. A complete local browser run reached 20/20, generated ten career rows, opened calculation details, restarted to a fresh first question, and recorded no page or console errors.
