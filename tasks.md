# Tasks — PlayClay Lead Screens (Sign-in, Leads, Lead Details, Lead Analysis)

| Field | Value |
|---|---|
| Spec ID | `SPEC-PLAYCLAY-LEADS` |
| Design | `design.md` (v1.0) |
| Owner | Sai Pabboju |
| Status | Draft |
| Version | 1.0 |
| Last updated | 2026-12-16 |

---

## 1. Task overview

| ID | Task | Requirements | Depends on | Status |
|---|---|---|---|---|
| T1 | Project scaffold and routing | — | — | Not started |
| T2 | AuthService and HttpTokenInterceptor | R2, R3, R15 | T1 | Not started |
| T3 | Sign-in page | R1, R2, R3 | T2 | Not started |
| T4 | AuthGuard and session-expiry redirect | R1, R3, R15 | T2 | Not started |
| T5 | Leads list page | R4, R5 | T4 | Not started |
| T6 | Lead Details page | R6, R7 | T5 | Not started |
| T7 | RuleEngineService — Snapshot and Fit (code rules) | R9, R10 | T1 | Not started |
| T8 | ActivityComponent — timeline and trend (code rules) | R11 | T1 | Not started |
| T9 | AiPayloadBuilder and AnalysisCacheService skeleton | R14, NFR3, NFR5 | T1 | Not started |
| T10 | AI summary section (Bedrock) | R16, R-AI1, R-AI2, R-AI4 | T9 | Not started |
| T11 | Risks and gaps section (Bedrock) | R17, R-AI1, R-AI2 | T9 | Not started |
| T12 | Next best action section — AI + Accept/Dismiss + DecisionLogService | R18, R19, R20, R-AI3 | T9 | Not started |
| T13 | LeadAnalysisComponent — assemble six sections | R8, R12, R13, R14 | T7, T8, T10, T11, T12 | Not started |
| T14 | CI/CD pipeline and staging deployment | NFR8, NFR11 | T1 | Not started |
| T15 | Non-functional: performance, accessibility, security checks | NFR1, NFR3, NFR9 | T13 | Not started |

Status values: `Not started` · `In progress` · `In review` · `Done` · `Blocked`

---

## 2. Task details

### T1 — Project scaffold and routing

| Field | Value |
|---|---|
| Requirements | — |
| Depends on | — |
| Design reference | `design.md` §3, §6 (UI routes) |
| Estimated size | S |
| Branch | `feature/T1-scaffold` |

**Objective:** An Angular project exists with all four routes configured, a shared HTTP client module, and an environment file structure for staging.

**Files likely touched:**
- `angular.json`, `src/app/app.module.ts`, `src/app/app-routing.module.ts`
- `src/environments/environment.ts`, `src/environments/environment.staging.ts`
- Stub components for each route

**Implementation notes:**
- Routes: `/sign-in`, `/leads`, `/leads/:id`, `/leads/:id/analysis`
- Lazy-load each feature module
- No real API calls yet — stub services only

**Tests to add:**
- [ ] Router navigates to `/sign-in` by default
- [ ] All four routes resolve to their stub components without error

**Definition of done:**
- [ ] All four routes reachable in the browser
- [ ] Lint and build pass in CI
- [ ] No secrets or real data in code or fixtures
- [ ] PR references T1

---

### T2 — AuthService and HttpTokenInterceptor

| Field | Value |
|---|---|
| Requirements | R2 (R2.AC1–R2.AC3), R3 (R3.AC1), R15 (R15.AC1) |
| Depends on | T1 |
| Design reference | `design.md` §4 (`AuthService`, `HttpTokenInterceptor`) |
| Estimated size | M |
| Branch | `feature/T2-auth-service` |

**Objective:** `AuthService` exchanges credentials for a token, holds it in memory, exposes `signOut()`, and `HttpTokenInterceptor` attaches the token to every request and handles 401 responses.

**Files likely touched:**
- `src/app/auth/auth.service.ts`
- `src/app/auth/http-token.interceptor.ts`

**Implementation notes:**
- Token stored only as a private class field — never written to any browser storage
- On 401 from any API call, interceptor calls `AuthService.signOut()` and emits a session-expiry event
- `signOut()` clears the in-memory token

**Tests to add:**
- [ ] R2.AC1 — successful sign-in stores token in memory and returns it
- [ ] R2.AC2 — invalid credentials: service surfaces the error, no token stored
- [ ] R2.AC3 — after sign-in, localStorage / sessionStorage / cookies contain no token
- [ ] R3.AC1 — 401 response triggers sign-out and session-expiry event
- [ ] R15.AC1 — `signOut()` clears the token; subsequent calls return null

**Definition of done:**
- [ ] All listed tests pass
- [ ] No token appears in any browser storage in E2E smoke run
- [ ] Lint and CI pass; PR references T2, R2, R3, R15

---

### T3 — Sign-in page

| Field | Value |
|---|---|
| Requirements | R1 (R1.AC1, R1.AC2), R2 (R2.AC2) |
| Depends on | T2 |
| Design reference | `design.md` §4 (`SignInComponent`), §6 (UI routes) |
| Estimated size | S |
| Branch | `feature/T3-sign-in-page` |

**Objective:** The sign-in page renders a username field, password field, and "Sign in" button; validates on submit; shows a failure message on bad credentials; and redirects to `/leads` on success.

**Files likely touched:**
- `src/app/sign-in/sign-in.component.ts`, `.html`, `.scss`

**Implementation notes:**
- No pre-fill or autocomplete on the form
- Failure message must not say which field is wrong
- On success, router navigates to `/leads`

**Tests to add:**
- [ ] R1.AC1 — unauthenticated navigation to any route lands on `/sign-in` with all three form elements
- [ ] R1.AC2 — submitting empty form shows inline validation; `AuthService.signIn()` not called
- [ ] R2.AC2 — wrong credentials show generic failure message; route unchanged

**Definition of done:**
- [ ] All listed tests pass; axe-core scan zero critical violations
- [ ] Lint and CI pass; PR references T3, R1, R2

---

### T4 — AuthGuard and session-expiry redirect

| Field | Value |
|---|---|
| Requirements | R1 (R1.AC1), R3 (R3.AC1, R3.AC2), R15 (R15.AC2) |
| Depends on | T2 |
| Design reference | `design.md` §4 (`AuthGuard`) |
| Estimated size | S |
| Branch | `feature/T4-auth-guard` |

**Objective:** `AuthGuard` blocks unauthenticated access to all protected routes and redirects to `/sign-in`, including after session expiry and browser back-navigation after sign-out.

**Files likely touched:**
- `src/app/auth/auth.guard.ts`
- `src/app/app-routing.module.ts` — apply guard to `/leads`, `/leads/:id`, `/leads/:id/analysis`

**Tests to add:**
- [ ] R1.AC1 — navigating to `/leads` without a token redirects to `/sign-in`
- [ ] R3.AC2 — after session expiry, re-signing-in starts a new session and navigates to `/leads`
- [ ] R15.AC2 — browser back after sign-out redirects to `/sign-in`

**Definition of done:**
- [ ] All listed tests pass
- [ ] Lint and CI pass; PR references T4, R1, R3, R15

---

### T5 — Leads list page

| Field | Value |
|---|---|
| Requirements | R4 (R4.AC1, R4.AC2), R5 (R5.AC1) |
| Depends on | T4 |
| Design reference | `design.md` §4 (`LeadsComponent`), §6 (Lead Information API `GET /leads`) |
| Estimated size | S |
| Branch | `feature/T5-leads-list` |

**Objective:** The Leads page fetches all leads from the Lead Information API and renders each with name, company, email, status, source, owner, and created date; selecting a lead navigates to `/leads/:id`.

**Files likely touched:**
- `src/app/leads/leads.component.ts`, `.html`, `.scss`
- `src/app/leads/lead.service.ts`

**Tests to add:**
- [ ] R4.AC1 — leads are fetched and each row shows all seven fields
- [ ] R4.AC2 — empty API response renders "No leads found" with no rows
- [ ] R5.AC1 — selecting a lead navigates to `/leads/:id`

**Definition of done:**
- [ ] All listed tests pass; axe-core scan zero critical violations
- [ ] Lint and CI pass; PR references T5, R4, R5

---

### T6 — Lead Details page

| Field | Value |
|---|---|
| Requirements | R6 (R6.AC1, R6.AC2), R7 (R7.AC1) |
| Depends on | T5 |
| Design reference | `design.md` §4 (`LeadDetailComponent`), §6 (Lead Information API `GET /leads/:id`, Activities API) |
| Estimated size | M |
| Branch | `feature/T6-lead-detail` |

**Objective:** The Lead Details page shows the read-only lead record (header, status path, summary tiles, all fields, activity timeline) and an "Analyse lead" button that navigates to `/leads/:id/analysis`.

**Files likely touched:**
- `src/app/lead-detail/lead-detail.component.ts`, `.html`, `.scss`

**Implementation notes:**
- All fields are display-only; no edit, delete, or create controls
- "Analyse lead" button always visible when the page is loaded

**Tests to add:**
- [ ] R6.AC1 — page shows header, status path, summary tiles, all lead fields, and activity timeline
- [ ] R6.AC2 — no create, edit, or delete controls exist on the page
- [ ] R7.AC1 — selecting "Analyse lead" navigates to `/leads/:id/analysis`

**Definition of done:**
- [ ] All listed tests pass; axe-core scan zero critical violations
- [ ] Lint and CI pass; PR references T6, R6, R7

---

### T7 — RuleEngineService — Snapshot and Fit

| Field | Value |
|---|---|
| Requirements | R9 (R9.AC1, R9.AC2), R10 (R10.AC1–R10.AC3) |
| Depends on | T1 |
| Design reference | `design.md` §4 (`RuleEngineService`, `SnapshotComponent`, `FitComponent`) |
| Estimated size | M |
| Branch | `feature/T7-rule-engine` |

**Objective:** `RuleEngineService` computes the Snapshot (status, source, owner, age, completeness %) and ICP Fit (field-by-field match against versioned rules) entirely in code with no AI involvement.

**Files likely touched:**
- `src/app/analysis/rule-engine.service.ts`
- `src/app/analysis/snapshot/snapshot.component.ts`, `.html`
- `src/app/analysis/fit/fit.component.ts`, `.html`

**Implementation notes:**
- Rule set identified by a version string (e.g. `icp-v1`) — stored as a constant in the service
- Company size and country always return "Not available"
- Missing ICP fields flagged, not counted as non-match

**Tests to add:**
- [ ] R9.AC1 — lead with all fields → 100% completeness, no missing fields listed
- [ ] R9.AC2 — lead with missing fields → completeness < 100%, each missing field named
- [ ] R10.AC1 — ICP match computed by rule set, no AI call made
- [ ] R10.AC2 — company size and country always show "Not available"
- [ ] R10.AC3 — missing ICP field flagged, not treated as non-match

**Definition of done:**
- [ ] All listed tests pass
- [ ] No AI call in this service — confirmed by test spy
- [ ] Lint and CI pass; PR references T7, R9, R10

---

### T8 — ActivityComponent — timeline and trend

| Field | Value |
|---|---|
| Requirements | R11 (R11.AC1, R11.AC2) |
| Depends on | T1 |
| Design reference | `design.md` §4 (`ActivityComponent`), §6 (Activities API) |
| Estimated size | S |
| Branch | `feature/T8-activity-section` |

**Objective:** `ActivityComponent` fetches activities, renders a timeline grouped by channel, and computes a 30/60/90-day trend — all in code; shows "No activity yet" when the list is empty.

**Files likely touched:**
- `src/app/analysis/activity/activity.component.ts`, `.html`, `.scss`

**Tests to add:**
- [ ] R11.AC1 — activities present → timeline grouped by channel and 30/60/90-day trend shown; no AI call
- [ ] R11.AC2 — no activities → "No activity yet" shown; no timeline or trend rendered

**Definition of done:**
- [ ] All listed tests pass
- [ ] No AI call — confirmed by test spy
- [ ] Lint and CI pass; PR references T8, R11

---

### T9 — AiPayloadBuilder and AnalysisCacheService skeleton

| Field | Value |
|---|---|
| Requirements | R14 (R14.AC1, R14.AC2), NFR3, NFR5 |
| Depends on | T1 |
| Design reference | `design.md` §4 (`AiPayloadBuilder`, `AnalysisCacheService`), §5 (`AnalysisRecord`) |
| Estimated size | M |
| Branch | `feature/T9-cache-payload` |

**Objective:** `AiPayloadBuilder` assembles the sanitised lead payload (gender, email, phone excluded) for Bedrock calls; `AnalysisCacheService` stores, retrieves, and invalidates `AnalysisRecord` entries.

**Files likely touched:**
- `src/app/analysis/ai-payload-builder.ts`
- `src/app/analysis/analysis-cache.service.ts`
- `src/app/analysis/analysis-record.model.ts`

**Implementation notes:**
- `AnalysisRecord` must include `generatedAt`, `icpRuleVersion`, `modelId`, `promptVersion`
- Cache miss triggers regeneration; cache hit serves immediately
- Refresh triggered within 15 min of a lead/activity change (mechanism TBD per Q5 — use polling as interim)

**Tests to add:**
- [ ] NFR5 — `AiPayloadBuilder` output never contains gender, email, or phone fields
- [ ] R14.AC1 — cache hit serves `AnalysisRecord` without calling Bedrock
- [ ] R14.AC2 — after a lead change, cache is invalidated and regenerated within 15 min

**Definition of done:**
- [ ] All listed tests pass
- [ ] Automated CI check confirms excluded fields absent from every payload
- [ ] Lint and CI pass; PR references T9, R14, NFR3, NFR5

---

### T10 — AI summary section

| Field | Value |
|---|---|
| Requirements | R16 (R16.AC1–R16.AC3), R-AI1, R-AI2, R-AI4 |
| Depends on | T9 |
| Design reference | `design.md` §7 (AI components — summary), §4 (`AiSummaryComponent`) |
| Estimated size | M |
| Branch | `feature/T10-ai-summary` |

**Objective:** `AiSummaryComponent` calls Bedrock with the sanitised payload, validates that every statement cites a source, enforces the 120-word cap, and renders the result with source links.

**Files likely touched:**
- `src/app/analysis/ai-summary/ai-summary.component.ts`, `.html`
- `prompts/ai-summary/v1.md`

**Implementation notes:**
- Discard any statement without a `fieldId` source citation
- If all statements are discarded, show "Analysis unavailable"
- Retry once on failure; fallback to "Analysis unavailable"
- Record `modelId` and `promptVersion` on `AnalysisRecord`

**Tests to add:**
- [ ] R16.AC1 — summary ≤ 120 words; every statement has a source link
- [ ] R16.AC2 — insufficient data → "Analysis unavailable", no ungrounded statements
- [ ] R16.AC3 — gender, email, phone absent from Bedrock request payload
- [ ] R-AI1 — uncited statement in model response is discarded
- [ ] R-AI4 — `modelId` and `promptVersion` present in stored `AnalysisRecord`

**Definition of done:**
- [ ] All listed tests pass using golden fixtures (no live Bedrock calls in CI)
- [ ] Lint and CI pass; PR references T10, R16, R-AI1, R-AI2, R-AI4

---

### T11 — Risks and gaps section

| Field | Value |
|---|---|
| Requirements | R17 (R17.AC1–R17.AC3), R-AI1, R-AI2 |
| Depends on | T9 |
| Design reference | `design.md` §7 (AI components — risks), §4 (`RisksComponent`) |
| Estimated size | M |
| Branch | `feature/T11-risks-section` |

**Objective:** `RisksComponent` calls Bedrock to identify missing data, missing owner, stalled engagement (> 14 days), and possible duplicates — grounded in lead data only — and renders each risk with its source.

**Files likely touched:**
- `src/app/analysis/risks/risks.component.ts`, `.html`
- `prompts/risks-gaps/v1.md`

**Tests to add:**
- [ ] R17.AC1 — no activity for > 14 days → "stalled engagement" flagged with last activity date
- [ ] R17.AC2 — no owner → "no owner" listed as a risk
- [ ] R17.AC3 — no risks found → section states "No risks or gaps found"
- [ ] R-AI2 — insufficient data → section states data is insufficient; no fabricated risks shown

**Definition of done:**
- [ ] All listed tests pass using golden fixtures
- [ ] Lint and CI pass; PR references T11, R17, R-AI1, R-AI2

---

### T12 — Next best action section and DecisionLogService

| Field | Value |
|---|---|
| Requirements | R18 (R18.AC1, R18.AC2), R19 (R19.AC1), R20 (R20.AC1–R20.AC3), R-AI3 |
| Depends on | T9 |
| Design reference | `design.md` §7 (AI components — next action), §4 (`NextActionComponent`, `DecisionLogService`) |
| Estimated size | M |
| Branch | `feature/T12-next-action` |

**Objective:** `NextActionComponent` renders one AI-suggested action from the fixed list with its reason; the rep can Accept or Dismiss; `DecisionLogService` writes the decision with user ID and timestamp.

**Files likely touched:**
- `src/app/analysis/next-action/next-action.component.ts`, `.html`
- `src/app/analysis/decision-log.service.ts`
- `prompts/next-action/v1.md`

**Tests to add:**
- [ ] R18.AC1 — exactly one action from the fixed list shown with a cited reason
- [ ] R18.AC2 — insufficient data → "No suggestion available", no Accept/Dismiss shown
- [ ] R20.AC1 — Accept logs decision with user ID and timestamp; UI reflects accepted state
- [ ] R20.AC2 — Dismiss logs decision with user ID and timestamp; UI reflects dismissed state
- [ ] R20.AC3 — no action available → no Accept/Dismiss control rendered
- [ ] R19.AC1 — `modelId` and `promptVersion` present in stored record
- [ ] R-AI3 — decision stored with user identity and timestamp; verified by service spy

**Definition of done:**
- [ ] All listed tests pass using golden fixtures
- [ ] Lint and CI pass; PR references T12, R18, R19, R20, R-AI3

---

### T13 — LeadAnalysisComponent — assemble six sections

| Field | Value |
|---|---|
| Requirements | R8 (R8.AC1, R8.AC2), R12 (R12.AC1, R12.AC2), R13 (R13.AC1), R14 (R14.AC1) |
| Depends on | T7, T8, T10, T11, T12 |
| Design reference | `design.md` §4 (`LeadAnalysisComponent`), §6 (`GET /analysis/:leadId`) |
| Estimated size | M |
| Branch | `feature/T13-analysis-page` |

**Objective:** `LeadAnalysisComponent` orchestrates all six section sub-components, loads them in parallel, displays the analysis timestamp and ICP rule version, and serves the page from cache within 3 seconds.

**Files likely touched:**
- `src/app/analysis/lead-analysis.component.ts`, `.html`, `.scss`

**Implementation notes:**
- Each section loads independently — one failing section must not block others
- Timestamp (`generatedAt`) and ICP rule version (`icpRuleVersion`) shown from `AnalysisRecord`
- Section with no data shows "No data available" inline

**Tests to add:**
- [ ] R8.AC1 — all six sections present on page load
- [ ] R8.AC2 — section with no data shows "No data available"; other sections render
- [ ] R12.AC1 — delayed section does not block others from rendering
- [ ] R12.AC2 — failed section shows error message; others still display
- [ ] R13.AC1 — analysis timestamp and ICP rule version visible on page
- [ ] R14.AC1 — cached analysis served; page load < 3 s (measured in perf test, T15)

**Definition of done:**
- [ ] All listed tests pass
- [ ] Lint and CI pass; PR references T13, R8, R12, R13, R14

---

### T14 — CI/CD pipeline and staging deployment

| Field | Value |
|---|---|
| Requirements | NFR8, NFR11 |
| Depends on | T1 |
| Design reference | `design.md` §13 (Rollout) |
| Estimated size | S |
| Branch | `feature/T14-cicd` |

**Objective:** A GitHub Actions pipeline runs lint → unit tests → build → deploy to staging on every push to `main`.

**Files likely touched:**
- `.github/workflows/ci.yml`
- Staging environment config

**Implementation notes:**
- Secrets (API URLs, Bedrock credentials) injected as GitHub Actions secrets — never in source
- Pipeline fails the build if lint, tests, or build step fails
- Staging deploy only — no production target

**Tests to add:**
- [ ] NFR11 — pipeline runs end-to-end on a push to `main` and deploys to staging
- [ ] NFR8 — pipeline has no production deployment target

**Definition of done:**
- [ ] Pipeline green on `main`
- [ ] No secrets in source code
- [ ] PR references T14, NFR8, NFR11

---

### T15 — Non-functional checks: performance, accessibility, security

| Field | Value |
|---|---|
| Requirements | NFR1, NFR3, NFR9 |
| Depends on | T13 |
| Design reference | `design.md` §10, §11 (non-functional tests) |
| Estimated size | S |
| Branch | `feature/T15-nfr-checks` |

**Objective:** Automated checks confirm the analysis page loads within 3 seconds from cache, no credentials appear in browser storage, and all pages pass WCAG 2.1 AA.

**Files likely touched:**
- `tests/perf/analysis-load.k6.js`
- `tests/a11y/axe.spec.ts`
- `tests/security/storage.spec.ts`

**Tests to add:**
- [ ] NFR1 — k6 load test: cached analysis page p95 < 3 s
- [ ] NFR3 — after sign-in, localStorage / sessionStorage / cookies contain no token or credentials
- [ ] NFR9 — axe-core scan on all four pages: zero critical or serious violations

**Definition of done:**
- [ ] All three checks pass in CI
- [ ] Lint and CI pass; PR references T15, NFR1, NFR3, NFR9

---

## 3. Progress log

| Date | Task | Note |
|---|---|---|
| 2026-12-16 | All | Initial task breakdown created |

---

## 4. Change log

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 2026-12-16 | Sai Pabboju | Initial task breakdown from design.md v1.0 |
