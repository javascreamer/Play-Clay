# Design — <Feature Name>

<!--
SDD · Owner: Developer / Tech lead · Gate G3 (Tech lead)
Purpose: HOW the requirements will be met. Detailed enough for an agent to implement task by task;
not so detailed that it becomes the code.
Rules:
  - Only start after requirements.md is approved (G2).
  - Every component and interface maps to requirement IDs.
  - Follow principles.md; record any deviation as a decision (section 12).
  - Humans approve the design before any implementation task starts.
-->

| Field | Value |
|---|---|
| Spec ID | `SPEC-<feature>` |
| Requirements | `requirements.md` (vX.Y) |
| Author | |
| Tech lead (approver) | |
| Status | Draft / In review / Approved |
| Version | 1.0 |
| Last updated | YYYY-MM-DD |

## 1. Overview
<!-- 3–5 sentences: the approach in plain words and the main design choice. -->

## 2. Requirements covered
| Requirement | Covered by (component / section) |
|---|---|
| R1 | |
| NFR1 | |

## 3. Architecture
<!-- Diagram as code so it can be versioned and edited by agents. -->
```mermaid
flowchart LR
  A[Source system] --> B[Component 1]
  B --> C[Component 2]
  C --> D[(Data store)]
  C --> E[UI / API consumer]
```

**Key flows:**
1. 
2. 

## 4. Components
| Component | Responsibility | Inputs → Outputs | Requirements | New / changed / existing |
|---|---|---|---|---|
| | | | | |

## 5. Data model
<!-- New or changed entities, fields, types, constraints, retention. Mark personal data fields. -->
| Entity | Field | Type | Required | Personal data? | Notes |
|---|---|---|---|---|---|
| | | | | | |

**Migrations:** <new tables/columns, backfill approach, rollback>

## 6. Interfaces (APIs, events, UI)
| Interface | Method / event | Request | Response | Errors | Requirements |
|---|---|---|---|---|---|
| | `GET /...` | | | 400, 404, 500 | |

**UI:** <screens or routes, entry points, empty/loading/error states>

## 7. AI components (if any)
<!-- Delete if the feature has no AI. One row per model call. -->
| Item | Detail |
|---|---|
| Purpose | What the model produces and who sees it |
| Model / environment | e.g. Claude Sonnet via Amazon Bedrock, account/region |
| Prompt location & version | e.g. `prompts/<name>/v1.0.0/system.md` |
| Input (grounding data) | Exactly what data is sent; personal data handling |
| Output contract | JSON schema / fields; validation rules |
| Grounding rules | e.g. only facts from input; every claim cites a source ID |
| Guardrails | Content filters, denied topics, PII handling |
| Human in the loop | Where a person reviews, accepts or overrides |
| Failure handling | Invalid output → retry (max N) → fallback message |
| Caching / refresh | When output is regenerated |
| Cost & latency budget | e.g. < $X per call, p95 < Y s |
| Evaluation | Golden dataset, metrics, pass threshold |

## 8. Error handling and edge cases
| Scenario | Expected behaviour | Requirement |
|---|---|---|
| Missing / empty data | | |
| Invalid input | | |
| Dependency unavailable / timeout | | |
| Permission denied | | |
| Duplicate / concurrent updates | | |

## 9. Security and privacy
- Authentication / authorisation:
- Personal data handled and where it flows:
- Secrets management:
- Threats considered and mitigations:

## 10. Performance, scalability and observability
| Concern | Design decision | Target (from NFRs) |
|---|---|---|
| Latency | | |
| Volume | | |
| Caching | | |
| Logging / metrics / alerts | | |

## 11. Test strategy
| Level | What is tested | Requirements | Tooling |
|---|---|---|---|
| Unit | | | |
| Integration | | | |
| Contract / API | | | |
| AI output | Schema, grounding, empty-data, repeat runs | | |
| UI / end-to-end | | | |
| Non-functional | Performance, security scans | | |

**Test data:** synthetic only; generator location and seed.

## 12. Decisions and alternatives
<!-- Short ADRs. Record what was rejected and why. -->
| ID | Decision | Alternatives considered | Reason |
|---|---|---|---|
| ADR-1 | | | |

## 13. Rollout and rollback
- Feature flag:
- Environments and promotion:
- Rollback plan:
- Monitoring after release:

## 14. Risks and open questions
| # | Item | Owner | Status |
|---|---|---|---|
| Q1 | | | Open |

## 15. Approval — Gate G3
| Role | Name | Decision | Date |
|---|---|---|---|
| Tech lead | | | |
| Security reviewer (if personal data or AI) | | | |

## 16. Change log
| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | | | Initial draft |
