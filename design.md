# Design — PlayClay Lead Screens (Sign-in, Leads, Lead Details, Lead Analysis)

| Field | Value |
|---|---|
| Spec ID | `SPEC-PLAYCLAY-LEADS` |
| Requirements | `requirements.md` (v1.0) |
| Author | Sai Pabboju |
| Tech lead (approver) | Sai Pabboju |
| Status | Draft |
| Version | 1.0 |
| Last updated | 2026-12-16 |

---

## 1. Overview

A standalone Angular SPA reads PlayClay lead and activity data through two APIs. The app authenticates using PlayClay credentials, holds the token in memory only, and renders four routes: Sign-in, Leads, Lead Details, and Lead Analysis. The Lead Analysis page computes three sections (Snapshot, Fit, Activity) in code using versioned rules and delegates three sections (AI summary, Risks and gaps, Next best action) to Claude on Amazon Bedrock. Analysis results are cached server-side and served within 3 seconds; the cache is refreshed within 15 minutes of any lead or activity change.

---

## 2. Requirements covered

| Requirement | Covered by |
|---|---|
| R1 | `AuthGuard`, `SignInComponent` |
| R2 | `AuthService` — token exchange, in-memory storage |
| R3 | `AuthService` — 401 interceptor, session-expiry redirect |
| R4 | `LeadsComponent`, Lead Information API call |
| R5 | Router navigation from `LeadsComponent` |
| R6 | `LeadDetailComponent`, read-only bindings |
| R7 | "Analyse lead" button → `/leads/:id/analysis` |
| R8–R13 | `LeadAnalysisComponent` — six section sub-components |
| R14 | `AnalysisCacheService` — cache read + background refresh |
| R15 | `AuthService.signOut()` |
| R16 | `AiSummaryComponent`, Bedrock prompt `ai-summary/v1` |
| R17 | `RisksComponent`, Bedrock prompt `risks-gaps/v1` |
| R18 | `NextActionComponent`, Bedrock prompt `next-action/v1` |
| R19 | `AnalysisRecord` — `modelId`, `promptVersion` fields |
| R20 | `NextActionComponent` — Accept/Dismiss, `DecisionLogService` |
| NFR1 | Cached analysis served from `AnalysisCacheService` |
| NFR2 | Background refresh triggered by lead/activity change event |
| NFR3 | Token stored in Angular service memory only; never in storage or logs |
| NFR5 | Gender, email, phone excluded from Bedrock payload by `AiPayloadBuilder` |
| NFR9 | WCAG 2.1 AA — semantic HTML, ARIA labels, axe-core in CI |
| NFR11 | GitHub Actions CI/CD pipeline → staging |

---

## 3. Architecture

```mermaid
flowchart LR
  Rep((Sales Rep)) --> SPA[Angular SPA]

  subgraph SPA
    SignIn[Sign-in page]
    Leads[Leads page]
    Detail[Lead Details page]
    Analysis[Lead Analysis page]
  end

  SPA -->|credentials| AuthSvc[Authentication Service]
  AuthSvc -->|token| SPA

  SPA -->|token + GET leads| LeadAPI[Lead Information API]
  SPA -->|token + GET activities| ActAPI[Activities API]

  SPA -->|grounded lead data| Bedrock[Claude on Amazon Bedrock]
  Bedrock -->|AI sections| SPA

  SPA --> Cache[(Analysis Cache)]
```

**Key flows:**
1. **Sign-in:** Rep submits credentials → `AuthService` calls Authentication Service → token stored in memory → redirect to Leads.
2. **Lead Analysis:** `LeadAnalysisComponent` reads cached analysis. If stale, `AnalysisCacheService` fetches fresh lead + activity data, runs code rules (Snapshot, Fit, Activity), calls Bedrock for three AI sections, stores result, then serves it.

---

## 4. Components

| Component | Responsibility | Inputs → Outputs | Requirements | New / changed |
|---|---|---|---|---|
| `AuthService` | Token exchange, in-memory storage, sign-out, 401 handling | Credentials → token; token → void | R2, R3, R15 | New |
| `AuthGuard` | Redirect unauthenticated users to sign-in | Route → allow / redirect | R1, R3 | New |
| `HttpTokenInterceptor` | Attach token to every outbound API request | Outbound request → request + header | R2, NFR3 | New |
| `SignInComponent` | Sign-in form, validation, failure message | User input → `AuthService.signIn()` | R1, R2 | New |
| `LeadsComponent` | Fetch and display leads list | Token → lead list | R4, R5 | New |
| `LeadDetailComponent` | Read-only lead record + "Analyse lead" button | Lead ID → lead fields + activities | R6, R7 | New |
| `LeadAnalysisComponent` | Orchestrate six section sub-components | Lead ID → rendered analysis | R8, R12, R13, R14 | New |
| `SnapshotComponent` | Snapshot section (code) | Lead data → status, source, owner, age, completeness | R9 | New |
| `FitComponent` | ICP matching (versioned rules, code) | Lead data → field-by-field ICP result | R10 | New |
| `ActivityComponent` | Timeline + 30/60/90-day trend (code) | Activities → timeline, trend | R11 | New |
| `AiSummaryComponent` | AI summary section | Lead data → ≤120-word summary with source links | R16 | New |
| `RisksComponent` | Risks and gaps section | Lead data + activities → risk list | R17 | New |
| `NextActionComponent` | Next best action + Accept/Dismiss | Lead data → one action; rep decision → log | R18, R20 | New |
| `AnalysisCacheService` | Store, serve, and refresh cached analysis | Lead ID → cached `AnalysisRecord` | R14, NFR1, NFR2 | New |
| `AiPayloadBuilder` | Build Bedrock payload, strip excluded fields | Lead data → sanitised payload | R16, NFR5 | New |
| `DecisionLogService` | Persist Accept/Dismiss with user ID + timestamp | Decision → log entry | R20, NFR10 | New |
| `RuleEngineService` | Versioned ICP rule evaluation | Lead data + rule version → fit result | R10, R2 (intent) | New |

---

## 5. Data model

| Entity | Field | Type | Required | Personal data? | Notes |
|---|---|---|---|---|---|
| `AnalysisRecord` | `leadId` | string | Yes | No | |
| | `generatedAt` | ISO 8601 datetime | Yes | No | Shown on page (R13) |
| | `icpRuleVersion` | string | Yes | No | Shown on page (R13) |
| | `snapshot` | object | Yes | No | |
| | `fit` | object | Yes | No | |
| | `activity` | object | Yes | No | |
| | `aiSummary` | object | Yes | No | Includes `text`, `sources[]` |
| | `risks` | object | Yes | No | |
| | `nextAction` | object | Yes | No | Includes `action`, `reason`, `decision`, `decidedAt`, `decidedBy` |
| | `modelId` | string | Yes | No | Bedrock model identifier (R19) |
| | `promptVersion` | string | Yes | No | Per AI section (R19) |
| `DecisionLog` | `leadId` | string | Yes | No | |
| | `userId` | string | Yes | No | Zoho/PlayClay user ID |
| | `action` | enum: `accept`, `dismiss` | Yes | No | |
| | `decidedAt` | ISO 8601 datetime | Yes | No | |

**Personal data fields never stored server-side or sent to Bedrock:** email, phone, gender.

---

## 6. Interfaces

| Interface | Method | Request | Response | Errors | Requirements |
|---|---|---|---|---|---|
| Authentication Service | `POST /auth/token` | `{ username, password }` | `{ token }` | 401 invalid credentials | R2 |
| Lead Information API | `GET /leads` | Header: `Authorization: Bearer <token>` | `Lead[]` | 401, 500 | R4 |
| Lead Information API | `GET /leads/:id` | Header: `Authorization: Bearer <token>` | `Lead` | 401, 404, 500 | R6 |
| Activities API | `GET /leads/:id/activities` | Header: `Authorization: Bearer <token>` | `Activity[]` | 401, 404, 500 | R11 |
| Analysis Cache (internal) | `GET /analysis/:leadId` | — | `AnalysisRecord` | 404 → trigger generation | R8, R14 |
| Decision Log (internal) | `POST /analysis/:leadId/decision` | `{ action, userId, decidedAt }` | `{ id }` | 400, 500 | R20 |

**UI routes:**

| Route | Component | Entry point |
|---|---|---|
| `/sign-in` | `SignInComponent` | App start / session expiry |
| `/leads` | `LeadsComponent` | After sign-in |
| `/leads/:id` | `LeadDetailComponent` | From leads list |
| `/leads/:id/analysis` | `LeadAnalysisComponent` | "Analyse lead" button |

**Loading / empty / error states:** Each section sub-component renders a skeleton loader while fetching, a "No data available" message if its data is empty, and an inline error message if its request fails — without blocking other sections (R12).

---

## 7. AI components

| Item | Detail |
|---|---|
| **Purpose** | Generate AI summary (≤120 words), risks and gaps, and next best action for the Lead Analysis page |
| **Model / environment** | Claude on Amazon Bedrock, approved staging account and region |
| **Prompt locations** | `prompts/ai-summary/v1.md`, `prompts/risks-gaps/v1.md`, `prompts/next-action/v1.md` |
| **Input (grounding data)** | Lead fields (excluding gender, email, phone) and activity records, assembled by `AiPayloadBuilder` |
| **Output contract** | JSON: `{ text: string, sources: { fieldId, value }[] }` for summary and risks; `{ action: string, reason: string, sources: [] }` for next action |
| **Grounding rules** | Every statement must cite a `fieldId` from the input payload; uncited statements are discarded (R-AI1) |
| **Guardrails** | Denied topics: speculation, external data, personal data not in payload; PII fields stripped before dispatch (NFR5) |
| **Human in the loop** | Rep accepts or dismisses the next best action; decision logged with user ID and timestamp (R20) |
| **Failure handling** | Invalid or uncited output → retry once → if still invalid, section shows "Analysis unavailable" (R-AI2) |
| **Caching / refresh** | AI output is part of `AnalysisRecord`; regenerated within 15 minutes of a lead or activity change (R14, NFR2) |

---

## 8. Error handling and edge cases

| Scenario | Expected behaviour | Requirement |
|---|---|---|
| Sign-in with wrong credentials | Show generic failure message; do not indicate which field is wrong | R2 |
| Token expires mid-session | 401 interceptor discards token, shows session-expiry message, redirects to sign-in | R3 |
| Lead list is empty | Leads page shows "No leads found" | R4 |
| Lead has no activities | Activity section shows "No activity yet" | R11 |
| Lead has missing ICP fields | Fit section flags each missing field; does not treat as non-match | R10 |
| AI output contains uncited statement | Statement discarded; if all statements are uncited, section shows "Analysis unavailable" | R-AI1, R-AI2 |
| Bedrock call fails or times out | Retry once; on second failure, section shows "Analysis unavailable"; other sections unaffected | R12, R-AI2 |
| No next best action data | Next best action section shows "No suggestion available"; Accept/Dismiss not shown | R18, R20 |
| Browser back after sign-out | `AuthGuard` redirects to sign-in | R15 |

---

## 9. Security and privacy

- **Authentication:** Token obtained from Authentication Service, held only in Angular service memory. Never written to localStorage, sessionStorage, cookies, or logs (NFR3).
- **Token transport:** `HttpTokenInterceptor` attaches token to every API request header. On 401/403, session is ended and user is redirected to sign-in (NFR4).
- **Personal data:** Gender, email, and phone are excluded from every Bedrock payload by `AiPayloadBuilder` (NFR5). No lead personal data is sent outside the approved environment (NFR6).
- **Secrets management:** API keys, Bedrock credentials, and environment URLs are held in environment variables injected at build time by the CI/CD pipeline — never in source code.
- **Threats considered:** Token leakage via browser storage (mitigated — in-memory only); sensitive fields in AI payloads (mitigated — `AiPayloadBuilder` exclusion list); session fixation (mitigated — token discarded on sign-out and expiry).

---

## 10. Performance, scalability and observability

| Concern | Design decision | Target |
|---|---|---|
| Page load latency | Lead Analysis served from `AnalysisCacheService`; no live AI call on page open | p95 < 3 s (NFR1) |
| Cache freshness | Background refresh triggered within 15 min of lead/activity change | ≤ 15 min (NFR2) |
| Section independence | Each section fetches and renders independently; one slow section does not block others | R12 |
| Logging | Each API call logs request ID, status code, and duration; no personal data or tokens in logs | NFR3, NFR10 |
| NBA decisions | Every Accept/Dismiss stored with user ID and ISO 8601 timestamp via `DecisionLogService` | NFR10 |

---

## 11. Test strategy

| Level | What is tested | Requirements | Tooling |
|---|---|---|---|
| Unit | `AuthService`, `RuleEngineService`, `AiPayloadBuilder`, `AnalysisCacheService`, each section component | R2, R3, R10, R14, R16–R19 | Jest |
| Integration | API calls with mock server: lead fetch, activity fetch, Bedrock invocation, decision log write | R4, R6, R11, R20 | Jest + MSW |
| AI output | Schema validation, grounding check (all statements cite a source), empty-data case, 120-word cap | R16, R17, R18, R-AI1–R-AI4 | Jest + golden fixtures |
| UI / end-to-end | Sign-in flow, leads list, lead details, six sections present, accept/dismiss | R1–R8, R20 | Playwright |
| Non-functional | Page load < 3 s (cached), no credentials in storage, WCAG 2.1 AA axe scan | NFR1, NFR3, NFR9 | k6, axe-core |

**Test data:** synthetic lead and activity fixtures generated from a seed script at `test/fixtures/generate.ts`; no real PlayClay data used in tests.

---

## 12. Decisions and alternatives

| ID | Decision | Alternatives considered | Reason |
|---|---|---|---|
| ADR-1 | Token held in Angular service memory only | sessionStorage, cookie (httpOnly) | In-memory is simplest and avoids any browser-storage leakage; session ends on tab close, which is acceptable for a staging app |
| ADR-2 | Six sections load independently (parallel fetches) | Load all sections together after all data arrives | Avoids a slow AI call blocking the three code-computed sections; meets R12 and improves perceived performance |
| ADR-3 | AI sections cached as part of `AnalysisRecord` | Call Bedrock on every page open | Meets the 3-second load target (NFR1); Bedrock latency would otherwise exceed it |
| ADR-4 | `AiPayloadBuilder` exclusion list for PII | Field allowlist (send only approved fields) | Allowlist is safer and easier to audit; reduces risk of accidentally adding a PII field later |

---

## 13. Rollout and rollback

- **Environments:** Staging only. No production deployment in v1 (NFR8).
- **CI/CD:** GitHub Actions pipeline — lint → unit tests → build → deploy to staging on every push to `main` (NFR11).
- **Rollback:** Revert the offending commit and re-run the pipeline; staging redeploys in one pipeline run.
- **Monitoring after release:** Check pipeline build status, staging smoke test (sign-in → leads list → lead analysis page loads), and decision log write on first Accept/Dismiss.

---

## 14. Risks and open questions

| # | Item | Owner | Status |
|---|---|---|---|
| Q1 | Activities API endpoint, auth format, and field names not yet confirmed (Intent §3, open question 3) | Sai Pabboju | Open |
| Q2 | Full fixed list of next best actions needed before `next-action/v1` prompt can be finalised | Madhuri Yedida | Open |
| Q3 | ICP field list and values needed to implement `RuleEngineService` v1 | Madhuri Yedida | Open |
| Q4 | Duplicate-detection logic for Risks section (by name, email, company, or combination) needs confirmation | Madhuri Yedida | Open |
| Q5 | Cache invalidation trigger mechanism (webhook vs. polling) depends on what the Lead Information API supports | Sai Pabboju | Open |

---

## 15. Approval — Gate G3

| Role | Name | Decision | Date |
|---|---|---|---|
| Tech lead | Sai Pabboju | | |
| Security reviewer | | | |

---

## 16. Change log

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 2026-12-16 | Sai Pabboju | Initial draft |
