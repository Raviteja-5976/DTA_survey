# Project status

This page is the starting point for the current state. Documents in [`archive/`](./archive/) are dated records and are not kept up to date.

| | V1 | V2 |
|---|---|---|
| **What it is** | 20-question deterministic assessment with a terminal runner and React dashboard | Staged adaptive career-exploration prototype, terminal only |
| **State** | Working | Working prototype of a provisional method |
| **Code** | `src/` (everything outside `src/v2/`), `data/` | `src/v2/` |
| **Run it** | `npm.cmd run assess:terminal` or `npm.cmd run dev` | `npm.cmd run v2:demo` |
| **Ready for real students** | Not established; the scores are heuristics, not validated measurements | No |

## What blocks V2

- All 220 authored questions are drafts. None has been reviewed by an expert or tried with students.
- The planned 320-slot question bank is incomplete: 134 slots are unfilled, and none of the 16 career-comparison questions is written.
- No expert-review rule is approved and no reviewer is registered, so student mode deliberately offers no questions.
- Product and measurement decisions are open; see the [owner decision brief](./v2/V2_OWNER_DECISION_BRIEF.md) and the [completion roadmap](./v2/V2_FINAL_COMPLETION_ROADMAP.md).

Recalculate the question counts with `npm.cmd run v2:master-bank`. The latest detailed V2 record is the [remaining-work completion report](./v2/V2_REMAINING_WORK_COMPLETION_REPORT.md).
