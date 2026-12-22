# Question Bank

The assessment bank is configured in [`data/questions.json`](../../data/questions.json). The engine validates and loads it through [`src/config/configLoader.ts`](../../src/config/configLoader.ts).

## Bank structure

| Group | Available | Asked per assessment | Purpose |
|---|---:|---:|---|
| Common questions (`Q_C01`–`Q_C14`) | 14 | 14 | Collect a broad baseline from every learner. |
| Adaptive alternatives (`Q_A01`–`Q_A16`) | 16 | 6 | Clarify evidence gaps and distinctions between career paths. |
| **Total** | **30** | **20** | Every assessment requires exactly 20 answers. |

Each question has four options with IDs `A`, `B`, `C`, and `D`. Clients should display the IDs and labels returned by the engine; the question bank is the source of truth.

## Evidence categories

Each question has one primary evidence category:

| Category | Questions in bank | Role |
|---|---:|---|
| `interest` | 7 | Activities and topics that attract the learner. |
| `reasoning` | 9 | How the learner approaches scenarios and trade-offs. |
| `motivation` | 5 | What sustains interest and effort. |
| `aspiration` | 5 | The kinds of work or impact the learner hopes to pursue. |
| `existing_knowledge` | 4 | Neutral starting-point context; excluded from suitability scoring. |

An option can also have secondary evidence contributions. The answer scorer attributes the answer count to its primary category and keeps the configured category summaries separate.

## Dimensions and career targets

The bank targets 12 dimensions, defined in [`data/dimensions.json`](../../data/dimensions.json), and can include career-affinity hints for adaptive follow-up. The career families and their descriptions are in [`data/careers.json`](../../data/careers.json); final compatibility weights are in [`data/careerWeights.json`](../../data/careerWeights.json).

The exact prompt, option labels, IDs, signal mappings, evidence contributions, and adaptive metadata are in `data/questions.json`. Documentation is descriptive; it does not replace that configuration.

## Adaptive question selection

All 14 common questions are asked in order. After the final common answer, the engine evaluates observed dimensions, evidence-category coverage, and exploratory career distinctions. It greedily selects six unique unasked alternatives, updating simulated coverage after each selection. Identical configuration and common answers produce the same adaptive selection.

The adaptive selector does not remove a career family. Its selected question IDs are returned by the engine and can vary between assessments.

**Implementation:** [`DeterministicDecisionTree.analyzeCommonEvidence`](../../src/engine/decisionTree.ts) and [`DeterministicAdaptiveSelector.selectAdaptiveBatch`](../../src/engine/adaptiveSelector.ts).

## Student-facing payloads

`PublicQuestionPayload` includes the question ID, prompt, stage, category label, and option IDs/labels. It omits internal dimension signals, evidence contributions, career-affinity hints, branch tags, rationale, and adaptive metadata. The local dashboard has additional diagnostic panels that read internal engine data; those panels are not a public integration contract.

See [`docs/v1/INTEGRATION_CONTRACT.md`](./INTEGRATION_CONTRACT.md) for the typed lifecycle and [`docs/v1/ALGORITHM_EXPLANATION.md`](./ALGORITHM_EXPLANATION.md) for scoring details.
