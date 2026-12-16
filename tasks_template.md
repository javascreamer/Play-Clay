# Tasks — <Feature Name>

<!--
SDD · Owner: Developer · Gate G4 (peer review on each task's PR)
Purpose: break the approved design into small, ordered tasks an agent can implement one at a time.
Rules:
  - Only start after design.md is approved (G3).
  - One task = one agent session = one branch = one PR. Aim for <= 1 day of work.
  - Every task names its requirement IDs and the tests that prove it.
  - Tests are written from acceptance criteria in requirements.md, not from the implementation.
  - If a task reveals a spec gap: stop, update the spec, get it re-approved, then continue.
-->

| Field | Value |
|---|---|
| Spec ID | `SPEC-<feature>` |
| Design | `design.md` (vX.Y) |
| Owner | |
| Status | Draft / In progress / Done |
| Version | 1.0 |
| Last updated | YYYY-MM-DD |

## 1. Task overview
| ID | Task | Requirements | Depends on | Owner | Status | Branch / PR |
|---|---|---|---|---|---|---|
| T1 | | R1 | — | | Not started | |
| T2 | | R1, R2 | T1 | | Not started | |
| T3 | | | | | | |

Status values: `Not started` · `In progress` · `In review` · `Done` · `Blocked`

## 2. Task details

<!-- Copy this block for each task. -->

### T1 — <Short title>
| Field | Value |
|---|---|
| Requirements | R1 (R1.AC1, R1.AC2) |
| Depends on | — |
| Design reference | `design.md` §4 <component> |
| Estimated size | S / M (≤ 1 day) |
| Branch | `feature/T1-<slug>` |

**Objective:** <one sentence: what exists when this task is done>

**Files likely touched:**
- 

**Implementation notes:**
- 

**Tests to add (from acceptance criteria):**
- [ ] R1.AC1 — <test name>
- [ ] R1.AC2 — <edge-case test name>

**Definition of done:**
- [ ] Code follows `principles.md` and `design.md`
- [ ] Tests for every listed acceptance criterion; all tests pass locally and in CI
- [ ] Lint, security and coverage gates pass
- [ ] No secrets, no real personal data in code, tests or fixtures
- [ ] PR references task and requirement IDs, labelled `ai-assisted` if applicable
- [ ] PR records AI tool, model and what the human changed
- [ ] Peer review approved (G4)
- [ ] Spec and traceability matrix updated if anything changed

**Agent prompt:**
```
Implement task T1 only, following principles.md and design.md.
First write tests for R1.AC1 and R1.AC2 from requirements.md, then the code.
Run the tests and lint before finishing. If the spec is unclear, stop and ask.
```

---

### T2 — <Short title>
| Field | Value |
|---|---|
| Requirements | |
| Depends on | T1 |
| Design reference | |
| Estimated size | |
| Branch | |

**Objective:**

**Tests to add:**
- [ ] 

**Definition of done:** as T1.

---

## 3. PR description template
```
## <Task ID>: <title>
Story: <STORY-ID> · Requirements: <R-IDs>
What: <summary of the change>
Tests: <number added / updated, all passing>
AI assistance: <tool, model> drafted <what> from tasks.md#<Task ID>
Human changes: <what the developer changed or fixed>
Reviewer: <name>
```

## 4. Progress log
| Date | Task | Note (blockers, spec changes, decisions) |
|---|---|---|
| | | |

## 5. Change log
| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | | | Initial task breakdown |
