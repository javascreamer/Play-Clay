# Requirements — <Feature Name>

<!--
SDD · Owner: Business Analyst · Gate G2 (Product owner)
Purpose: WHAT the system must do, in testable statements an agent can implement and QA can verify.
Rules:
  - Only start after intent.md is approved (G1).
  - One behaviour per requirement, written in EARS (see cheat sheet in section 7).
  - Every requirement has acceptance criteria in Given/When/Then.
  - Describe behaviour, not implementation (no classes, tables or frameworks here).
  - Edge cases (empty, missing, invalid, error, timeout, permissions) are requirements, not afterthoughts.
-->

| Field | Value |
|---|---|
| Spec ID | `SPEC-<feature>` |
| Feature | `<Feature name>` |
| Intent | `INT-<feature>-01` (vX.Y) |
| Business analyst (owner) | |
| Product owner | |
| Status | Draft / In review / Approved |
| Version | 1.0 |
| Last updated | YYYY-MM-DD |

## 1. Summary
<!-- 2–3 sentences: what is being built and which intent outcome it serves. -->

## 2. Glossary
| Term | Definition |
|---|---|
| | |

## 3. Epics and user stories
| Epic | Story ID | As a… | I want… | So that… | Requirements |
|---|---|---|---|---|---|
| E1 | `<STORY-ID>` | | | | R1, R2 |

## 4. Functional requirements

<!-- Copy this block for each requirement. -->

### R1 — <Short title>
| Field | Value |
|---|---|
| Story | `<STORY-ID>` |
| Priority | Must / Should / Could / Won't (this release) |
| Traces to | Intent section 5 (scope) · Measure M1 |

**Requirement (EARS)**
```
WHEN <trigger>
THE SYSTEM SHALL <response>.
```

**Acceptance criteria**
```gherkin
R1.AC1
Given <context>
When <action>
Then <observable result>

R1.AC2  (edge case)
Given <missing / empty / invalid context>
When <action>
Then <safe, specified result>
```

**Notes / examples:**

---

### R2 — <Short title>
| Field | Value |
|---|---|
| Story | |
| Priority | |
| Traces to | |

**Requirement (EARS)**
```
IF <unwanted condition>
THEN THE SYSTEM SHALL <response>.
```

**Acceptance criteria**
```gherkin
R2.AC1
Given
When
Then
```

---

## 5. Non-functional requirements
<!-- Always include numbers. "Fast" is not a requirement; "within 3 seconds at p95" is. -->
| ID | Category | Requirement (EARS) | Measure / threshold | Verified by |
|---|---|---|---|---|
| NFR1 | Performance | THE SYSTEM SHALL … | e.g. p95 < 3 s | Load test |
| NFR2 | Security | THE SYSTEM SHALL … | | SAST, review |
| NFR3 | Privacy | THE SYSTEM SHALL NOT … | | Automated check in CI |
| NFR4 | Availability | | | |
| NFR5 | Accessibility | | e.g. WCAG 2.1 AA | |
| NFR6 | Observability / audit | | | |

## 6. AI behaviour requirements (if the feature contains AI)
<!-- Delete this section if the feature has no AI component. -->
| ID | Requirement (EARS) | Acceptance check |
|---|---|---|
| R-AI1 | THE SYSTEM SHALL only state facts present in `<source data>` and SHALL link each statement to its source. | Every claim cites a valid source ID |
| R-AI2 | IF source data is insufficient THEN THE SYSTEM SHALL say so and SHALL NOT infer missing facts. | Empty-data test cases |
| R-AI3 | WHEN AI suggests an action THE SYSTEM SHALL let the user accept or dismiss it and SHALL log the decision. | Decision stored with user and timestamp |
| R-AI4 | THE SYSTEM SHALL record model and prompt version with every AI output. | Version fields present |

## 7. EARS cheat sheet
| Pattern | Template | Use for |
|---|---|---|
| Ubiquitous | `THE SYSTEM SHALL <response>.` | Always-true behaviour |
| Event-driven | `WHEN <trigger> THE SYSTEM SHALL <response>.` | Reactions to events or user actions |
| State-driven | `WHILE <state> THE SYSTEM SHALL <response>.` | Behaviour during a state |
| Unwanted behaviour | `IF <condition> THEN THE SYSTEM SHALL <response>.` | Errors, missing data, invalid input |
| Optional feature | `WHERE <feature is enabled> THE SYSTEM SHALL <response>.` | Configurable or flagged behaviour |
| Complex | `WHILE <state>, WHEN <trigger> THE SYSTEM SHALL <response>.` | Combinations |

## 8. Out of scope
<!-- Copy from intent non-goals and add anything clarified during refinement. -->
- 

## 9. Traceability matrix
<!-- Completed progressively: tasks from tasks.md, tests from the test suite. -->
| Requirement | Story | Intent measure | Tasks | Tests | Status |
|---|---|---|---|---|---|
| R1 | | M1 | T1 | | Not started |
| R2 | | | | | |
| NFR1 | | | | | |

## 10. Open questions
| # | Question | Owner | Due | Status / answer |
|---|---|---|---|---|
| Q1 | | | | Open |

## 11. Approval — Gate G2
| Role | Name | Decision | Date |
|---|---|---|---|
| Product owner | | | |
| Business analyst | | | |
| QA lead (testability review) | | | |

## 12. Change log
| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | | | Initial draft |
