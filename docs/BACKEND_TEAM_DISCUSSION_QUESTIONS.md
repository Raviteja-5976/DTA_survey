# Backend Team Discussion Questions

These questions are based on the actual current implementation. The repository has a TypeScript assessment engine, but no HTTP API, database, authentication, or durable session store.

## 1. Architecture ownership

- Is a separate backend planned, or should the TypeScript engine remain embedded in the React application?
- Is this repository the source of truth for future backend code, or do existing backend modules exist elsewhere?
- Which team owns API development, backend deployment, and incident support?
- Should the browser call the engine through HTTP, or should another server-side integration retain a library-style contract?
- Is the engine expected to remain framework-independent TypeScript?

## 2. Engine integration

- Should `createAssessmentEngine()` be wrapped in a new backend adapter or recreated on a server process?
- Should the public contract expose `startAssessment`, `submitAnswer`, `completeAssessment`, and `getReport`, or should HTTP routes be designed independently?
- Which internal diagnostics should remain server-only?
- How should `EngineResult` error codes map to HTTP status codes?
- Should option IDs be included in public question responses exactly as implemented?
- Who is responsible for validating questions and configuration in production?

## 3. Browser runtime

- Session IDs now use Web Crypto for browser/Node compatibility. Should the team retain this library-level format or move ID generation to a backend-managed session policy?
- Is browser mode intended to remain in-process, or will the backend own sessions before public deployment?

## 4. Sessions and persistence

- Should sessions persist after application restart?
- How long should a session remain active?
- Should an anonymous assessment be retained for a user, or should only completed reports be stored?
- Is a learner reference ID required?
- Which session fields contain personal or sensitive information?
- How should sessions from multiple browser users be isolated?
- Is distributed locking required for concurrent submissions?
- Should repeated `completeAssessment()` calls remain idempotent?

## 5. Database

- Which database is preferred: PostgreSQL, SQL Server, MongoDB, or none?
- Are JSON question and career definitions expected to remain files or move into a database?
- Should scores and reports be stored, or regenerated from stored answers?
- What migration strategy should be used?
- How will configuration changes be versioned?
- Is audit history for answer submissions required?

## 6. Authentication and authorization

- Is user authentication required?
- Will students have accounts, or are assessments anonymous?
- Which role model is required for Anna, DevTrack staff, students, and administrators?
- Who can retrieve a report: only the student, an authorized coach, or both?
- How should forgotten sessions and stale session IDs be handled?
- Are tokens or cookies required for backend session binding?

## 7. Privacy and security

- What student information can be collected?
- Where can answers and reports be stored?
- How long should assessment data be retained?
- Is deletion or export required?
- Are career results educational advice, or does policy require a disclaimer on every output?
- What logging can be retained without exposing student answers?
- Which encryption, key management, and access-control standards apply?
- Should a content-security policy and CORS policy be approved before deployment?

## 8. Hosting and operations

- Is there an existing Node.js or cloud hosting environment?
- Should frontend and backend be deployed separately?
- Is a static frontend only acceptable for a first release?
- Is there a CI/CD environment?
- Is Docker expected?
- How will environment variables be managed?
- Which hosting platform owns TLS, domains, and certificates?
- Is a staging environment required?
- What uptime, backup, and rollback expectations apply?

## 9. API and interoperability

- What endpoint and response conventions should the team use?
- What request formats should replace direct TypeScript method calls?
- Should API versioning be introduced?
- How should question option IDs be validated?
- What is the expected rate limiting strategy?
- Should a service health endpoint and OpenAPI specification be created?
- Are existing client applications outside this repository?

## 10. AI/ML and model governance

- Is AI/ML integration actually requested, or should DevTrack remain deterministic?
- If a model is introduced, which data will be used for training or inference?
- Should recommendations remain fully rule-based and explainable, or may a model influence rankings?
- How would model version, prompt/configuration version, and question-bank version be recorded?
- How will Anna validate model changes against the current 51-test baseline and source data?
- What human review, fairness testing, privacy, and rollback process is required?
- Are there existing approved models or model-hosting platforms outside this repository?

## 11. Product decisions

- Which career results may be shown as provisional?
- Which confidence labels are approved for student-facing use?
- Is analytics about assessments required?
- Should reassessment or resetting an assessment preserve prior reports?
- Are question or scoring changes review-gated?
- Is the current heuristic engine the approved model, or will a new model replace it later?
- Do external partners need to integrate with the engine?
