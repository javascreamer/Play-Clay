# Requirements — PlayClay Lead Screens (Sign-in, Leads, Lead Details, Lead Analysis)

<!--
SDD · Owner: Business Analyst · Gate G2 (Product owner)
Purpose: WHAT the system must do, in testable statements an agent can implement and QA can verify.
-->

| Field | Value |
|---|---|
| Spec ID | `SPEC-PLAYCLAY-LEADS` |
| Feature | `PlayClay Lead Screens — Sign-in, Leads, Lead Details, Lead Analysis` |
| Intent | `INT-PLAYCLAY-LEADS-01` (v2, 16 Dec 2026) |
| Business analyst (owner) | Madhuri Yedida |
| Product owner | Abdul Khadar Md |
| Status | Draft |
| Version | 1.0 |
| Last updated | 2026-12-16 |

---

## 1. Summary

This spec covers the standalone capstone web app that reads PlayClay lead data through an API. The app gives sales reps a single place to sign in, browse leads, view lead details, and run a structured lead analysis before a first call. It serves the intent outcome: a rep who selects "Analyse lead" on the Lead Details page immediately sees who the lead is, how well they fit, what they have done, what the risks are, and what to do next — with every statement traced to its source in PlayClay data.

---

## 2. Glossary

| Term | Definition |
|---|---|
| Lead | A prospect record retrieved from PlayClay via the Lead Information API. |
| Activity | An email, call, meeting, or note associated with a lead, retrieved from the Activities API. |
| ICP | Ideal Customer Profile — the versioned set of field criteria used to compute a lead's fit score. |
| Fit score | The result of matching a lead's fields against the ICP, computed by code (never AI). |
| Data completeness | The percentage of expected lead fields that have a non-empty value. |
| Authorisation token | The token returned by the Authentication Service after the rep signs in. It is passed with every API call. |
| Stalled engagement | A lead whose last recorded activity is more than 14 days ago. |
| Next best action (NBA) | A single suggested step chosen by AI from a fixed list, with a reason, that the rep can accept or dismiss. |
| Cached analysis | A stored copy of the most recent Lead Analysis result, used to meet the 3-second page-load target. |
| AI-grounded statement | A statement written by AI that is linked to the specific lead data field or record it came from. |

---

## 3. Epics and user stories

| Epic | Story ID | As a… | I want… | So that… | Requirements |
|---|---|---|---|---|---|
| E1 — Authentication | STORY-01 | Sales rep | to sign in with my PlayClay credentials | I can access lead data securely | R1, R2, R3 |
| E2 — Leads list | STORY-02 | Sales rep | to see a list of all leads in my organisation | I can find and pick the lead I need to call | R4, R5 |
| E3 — Lead Details | STORY-03 | Sales rep | to view a lead's full details in one place | I have all the context before I make the call | R6, R7 |
| E4 — Lead Analysis | STORY-04 | Sales rep | to open a structured analysis for a lead | I am prepared for a first call without assembling data by hand | R8, R9, R10, R11, R12, R13, R14, R15 |
| E5 — AI sections | STORY-05 | Sales rep | to see an AI-written summary, risks, and next best action grounded in the lead's data | I trust the analysis and can act on it | R16, R17, R18, R19 |
| E6 — Next best action | STORY-06 | Sales rep | to accept or dismiss the suggested next best action | My decision is recorded and I keep control | R20 |

---

## 4. Functional requirements

### R1 — Sign-in form

| Field | Value |
|---|---|
| Story | `STORY-01` |
| Priority | Must |
| Traces to | Intent §3 (data flow, step 1) · Intent §7 (Sign in) |

**Requirement (EARS)**
```
WHEN the user opens the app without a valid session
THE SYSTEM SHALL display a sign-in form with a user name field, a password field, and a submit action.
```

**Acceptance criteria**
```gherkin
R1.AC1
Given the user has no active session
When they navigate to any app route
Then the app redirects to the sign-in page and displays the user name field, password field, and submit button

R1.AC2  (edge case — empty fields)
Given the sign-in form is displayed
When the user submits without entering a user name or password
Then the form shows an inline validation message and does not call the Authentication Service
```

**Notes / examples:** The form must not pre-fill or remember credentials. The submit button label is "Sign in".

---

### R2 — Authentication via Authentication Service

| Field | Value |
|---|---|
| Story | `STORY-01` |
| Priority | Must |
| Traces to | Intent §3 (data flow, step 1) · Intent §11 (constraints) |

**Requirement (EARS)**
```
WHEN the user submits valid credentials
THE SYSTEM SHALL pass them to the Authentication Service, receive an authorisation token, store the token in memory only, and redirect the user to the Leads page.
```

**Acceptance criteria**
```gherkin
R2.AC1
Given the user enters a correct user name and password
When they submit the sign-in form
Then the app calls the Authentication Service, receives a token, holds it in memory, and navigates to the Leads page

R2.AC2  (edge case — invalid credentials)
Given the user enters an incorrect user name or password
When they submit the sign-in form
Then the app displays a clear failure message on the sign-in page and does not navigate away

R2.AC3  (edge case — credentials not persisted)
Given a successful sign-in
When the browser is inspected (localStorage, sessionStorage, cookies, logs)
Then no user name, password, or token is found outside of in-memory state
```

**Notes / examples:** Failure message must not reveal which field is wrong (security).

---

### R3 — Session expiry

| Field | Value |
|---|---|
| Story | `STORY-01` |
| Priority | Must |
| Traces to | Intent §7 (Sign in — expired sessions return to sign-in) |

**Requirement (EARS)**
```
IF the authorisation token has expired or been invalidated
THEN THE SYSTEM SHALL discard the token, display a session-expiry message, and return the user to the sign-in page.
```

**Acceptance criteria**
```gherkin
R3.AC1
Given the user has a valid session
When the token expires and the user triggers an API call
Then the app discards the token, shows a session-expiry message, and redirects to the sign-in page

R3.AC2
Given the user is on the sign-in page after a session expiry
When they sign in again with valid credentials
Then a new session starts and the app navigates to the Leads page
```

---

### R4 — Leads list display

| Field | Value |
|---|---|
| Story | `STORY-02` |
| Priority | Must |
| Traces to | Intent §7 (Leads) · Intent §10 (access) |

**Requirement (EARS)**
```
WHEN the authenticated user opens the Leads page
THE SYSTEM SHALL display all leads returned by the Lead Information API, showing for each lead: name, company, email, status, source, owner, and created date.
```

**Acceptance criteria**
```gherkin
R4.AC1
Given the user is authenticated
When they navigate to the Leads page
Then the page shows a list of leads, each displaying name, company, email, status, source, owner, and created date

R4.AC2  (edge case — no leads returned)
Given the Lead Information API returns an empty list
When the user opens the Leads page
Then the page shows a "No leads found" message and no list rows
```

---

### R5 — Navigate to Lead Details from Leads list

| Field | Value |
|---|---|
| Story | `STORY-02` |
| Priority | Must |
| Traces to | Intent §3 (solution flow) · Intent §7 (Leads) |

**Requirement (EARS)**
```
WHEN the user selects a lead on the Leads page
THE SYSTEM SHALL navigate to the Lead Details page for that lead.
```

**Acceptance criteria**
```gherkin
R5.AC1
Given the Leads page is showing a list of leads
When the user selects a lead
Then the app navigates to the Lead Details page for that lead and displays its data
```

---

### R6 — Lead Details read-only view

| Field | Value |
|---|---|
| Story | `STORY-03` |
| Priority | Must |
| Traces to | Intent §7 (Lead Details) · Intent §5 (non-goals — read-only) |

**Requirement (EARS)**
```
WHEN the user opens the Lead Details page for a lead
THE SYSTEM SHALL display a read-only view containing: header, status path, summary tiles, all lead fields, and an activity timeline.
```

**Acceptance criteria**
```gherkin
R6.AC1
Given the user navigates to a Lead Details page
When the page loads
Then the page shows the lead header, status path, summary tiles, all available lead fields, and the activity timeline

R6.AC2  (edge case — read-only enforcement)
Given the Lead Details page is displayed
When the user interacts with the page
Then no field, status, or activity can be created, edited, or deleted through the app
```

---

### R7 — "Analyse lead" button on Lead Details

| Field | Value |
|---|---|
| Story | `STORY-03` |
| Priority | Must |
| Traces to | Intent §6 (R1) · Intent §7 (Lead Details) |

**Requirement (EARS)**
```
WHEN the Lead Details page is displayed
THE SYSTEM SHALL show an "Analyse lead" button that, when selected, navigates to `/leads/{id}/analysis` for that lead.
```

**Acceptance criteria**
```gherkin
R7.AC1
Given the user is on the Lead Details page for lead with id {id}
When they select "Analyse lead"
Then the app navigates to /leads/{id}/analysis
```

---

### R8 — Lead Analysis page — six sections present

| Field | Value |
|---|---|
| Story | `STORY-04` |
| Priority | Must |
| Traces to | Intent §6 (R1) · Intent §7 (Lead Analysis — six sections) |

**Requirement (EARS)**
```
WHEN the user navigates to `/leads/{id}/analysis`
THE SYSTEM SHALL render all six sections: Snapshot, Fit, Activity, AI summary, Risks and gaps, and Next best action.
```

**Acceptance criteria**
```gherkin
R8.AC1
Given the user navigates to /leads/{id}/analysis
When the page loads
Then all six sections — Snapshot, Fit, Activity, AI summary, Risks and gaps, and Next best action — are present on the page

R8.AC2  (edge case — section with no data)
Given a section has no data to display
When the page loads
Then that section shows a "No data available" message, and all other sections still render
```

---

### R9 — Snapshot section

| Field | Value |
|---|---|
| Story | `STORY-04` |
| Priority | Must |
| Traces to | Intent §7 (Lead Analysis, section 1 — Snapshot) · Intent §6 (R3) |

**Requirement (EARS)**
```
WHEN the Lead Analysis page renders the Snapshot section
THE SYSTEM SHALL display: lead status, source, owner, lead age, data completeness percentage, and the names of any missing fields.
```

**Acceptance criteria**
```gherkin
R9.AC1
Given a lead with all expected fields populated
When the Snapshot section renders
Then it shows status, source, owner, lead age, and 100% data completeness with no missing fields listed

R9.AC2  (edge case — missing fields)
Given a lead with one or more expected fields empty
When the Snapshot section renders
Then data completeness is below 100% and each missing field is named
```

---

### R10 — Fit section — ICP matching by code

| Field | Value |
|---|---|
| Story | `STORY-04` |
| Priority | Must |
| Traces to | Intent §6 (R2) · Intent §7 (Lead Analysis, section 2 — Fit) · Intent §8 (AI behaviour) |

**Requirement (EARS)**
```
WHEN the Lead Analysis page renders the Fit section
THE SYSTEM SHALL compute the ICP match using versioned rules in code, display the result field by field, flag missing fields, and show "Not available" for company size and country.
```

**Acceptance criteria**
```gherkin
R10.AC1
Given a lead with ICP-relevant fields populated (excluding company size and country)
When the Fit section renders
Then each ICP criterion is shown with its match result, computed by the versioned rule set, and no AI is involved

R10.AC2  (edge case — unavailable criteria)
Given any lead
When the Fit section renders
Then company size and country criteria each display "Not available"

R10.AC3  (edge case — missing ICP field)
Given a lead where an ICP field other than company size or country is missing
When the Fit section renders
Then that field is flagged as missing rather than treated as a non-match
```

**Notes / examples:** The rule-set version number must be shown on the page (see R15).

---

### R11 — Activity section — timeline and trend

| Field | Value |
|---|---|
| Story | `STORY-04` |
| Priority | Must |
| Traces to | Intent §6 (R2, R3) · Intent §7 (Lead Analysis, section 3 — Activity) · Intent §3 (activity data) |

**Requirement (EARS)**
```
WHEN the Lead Analysis page renders the Activity section
THE SYSTEM SHALL display an activity timeline grouped by channel and a 30/60/90-day activity trend, computed from Activities API data using code.
```

**Acceptance criteria**
```gherkin
R11.AC1
Given a lead with one or more activities
When the Activity section renders
Then it shows a timeline of activities by channel and a 30/60/90-day trend, computed by code without AI

R11.AC2  (edge case — no activity)
Given a lead with no activities
When the Activity section renders
Then the section displays "No activity yet" and no timeline or trend is shown
```

---

### R12 — Sections load independently

| Field | Value |
|---|---|
| Story | `STORY-04` |
| Priority | Must |
| Traces to | Intent §7 (Lead Analysis — "each section loads on its own") |

**Requirement (EARS)**
```
WHEN the Lead Analysis page loads
THE SYSTEM SHALL load each of the six sections independently so that a delay or failure in one section does not block the others from rendering.
```

**Acceptance criteria**
```gherkin
R12.AC1
Given the Lead Analysis page is loading
When one section's data is delayed
Then the other five sections render as soon as their data is available

R12.AC2  (edge case — section failure)
Given one section fails to load
When the page renders
Then the failed section shows an error or "No data available" message, and the remaining sections display their content
```

---

### R13 — Analysis timestamp and rule version displayed

| Field | Value |
|---|---|
| Story | `STORY-04` |
| Priority | Must |
| Traces to | Intent §8 (AI behaviour — "shows when the analysis was done and which version of the ICP rules was used") |

**Requirement (EARS)**
```
WHEN the Lead Analysis page is displayed
THE SYSTEM SHALL show the date and time the analysis was last generated and the version identifier of the ICP rule set used.
```

**Acceptance criteria**
```gherkin
R13.AC1
Given a Lead Analysis page has loaded
When the user views the page
Then the analysis timestamp and ICP rule-set version are both visible on the page
```

---

### R14 — Analysis cache and refresh

| Field | Value |
|---|---|
| Story | `STORY-04` |
| Priority | Must |
| Traces to | Intent §6 (R7, R8) · Intent §8 (AI behaviour — cache and refresh) |

**Requirement (EARS)**
```
WHEN the Lead Analysis page is opened
THE SYSTEM SHALL serve the cached analysis.
WHEN a lead's data or activities change
THE SYSTEM SHALL regenerate the cached analysis within 15 minutes of that change.
```

**Acceptance criteria**
```gherkin
R14.AC1
Given a cached analysis exists for a lead
When the user opens /leads/{id}/analysis
Then the page serves the cached analysis and loads within 3 seconds

R14.AC2
Given a lead's data or activities have changed
When 15 minutes have elapsed since the change
Then the cached analysis for that lead reflects the updated data
```

---

### R15 — Sign out

| Field | Value |
|---|---|
| Story | `STORY-01` |
| Priority | Must |
| Traces to | Intent §7 (Sign in — sign out) |

**Requirement (EARS)**
```
WHEN the authenticated user selects sign out
THE SYSTEM SHALL discard the in-memory token and return the user to the sign-in page.
```

**Acceptance criteria**
```gherkin
R15.AC1
Given the user is authenticated
When they select sign out
Then the token is discarded from memory and the app navigates to the sign-in page

R15.AC2  (edge case — back navigation after sign out)
Given the user has signed out
When they use the browser back button to navigate to a protected route
Then the app redirects them to the sign-in page
```

---

### R16 — AI summary — grounded, 120 words or fewer

| Field | Value |
|---|---|
| Story | `STORY-05` |
| Priority | Must |
| Traces to | Intent §6 (R5) · Intent §7 (Lead Analysis, section 4 — AI summary) · Intent §8 (AI behaviour) |

**Requirement (EARS)**
```
WHEN the Lead Analysis page renders the AI summary section
THE SYSTEM SHALL generate a summary of 120 words or fewer in which every statement is linked to the lead data field or record it came from, using Claude on Amazon Bedrock.
```

**Acceptance criteria**
```gherkin
R16.AC1
Given a lead with sufficient data
When the AI summary section renders
Then the summary is 120 words or fewer, every statement has a source link to the relevant lead data, and the model is Claude on Amazon Bedrock

R16.AC2  (edge case — insufficient data)
Given a lead with insufficient data for a meaningful summary
When the AI summary section renders
Then the section says the data is insufficient and no ungrounded statements are shown

R16.AC3  (privacy constraint)
Given any lead
When the AI summary is generated
Then gender, email, and phone are not included in the data sent to the model
```

---

### R17 — Risks and gaps — AI-grounded

| Field | Value |
|---|---|
| Story | `STORY-05` |
| Priority | Must |
| Traces to | Intent §7 (Lead Analysis, section 5 — Risks and gaps) · Intent §8 (AI behaviour) |

**Requirement (EARS)**
```
WHEN the Lead Analysis page renders the Risks and gaps section
THE SYSTEM SHALL use AI to identify and display: missing data, missing owner, stalled engagement (no activity for 14 days), and possible duplicates — grounded only in lead data.
```

**Acceptance criteria**
```gherkin
R17.AC1
Given a lead with no activity for more than 14 days
When the Risks and gaps section renders
Then "stalled engagement" is flagged with the date of the last activity

R17.AC2  (edge case — no owner assigned)
Given a lead with no owner
When the Risks and gaps section renders
Then "no owner" is listed as a risk

R17.AC3  (edge case — no risks identified)
Given a lead where no risks or gaps are found
When the Risks and gaps section renders
Then the section states no risks or gaps were found
```

---

### R18 — Next best action — AI picks from fixed list

| Field | Value |
|---|---|
| Story | `STORY-05` |
| Priority | Must |
| Traces to | Intent §7 (Lead Analysis, section 6 — Next best action) · Intent §8 (AI behaviour) |

**Requirement (EARS)**
```
WHEN the Lead Analysis page renders the Next best action section
THE SYSTEM SHALL use AI to select one action from a fixed list and display it with the reason, grounded in the lead's data.
```

**Acceptance criteria**
```gherkin
R18.AC1
Given a lead with enough data for a recommendation
When the Next best action section renders
Then exactly one action from the fixed list is shown, with a reason that cites the lead data it is based on

R18.AC2  (edge case — insufficient data)
Given a lead with insufficient data for a recommendation
When the Next best action section renders
Then the section states no action can be suggested, and no ungrounded action is shown
```

---

### R19 — AI prompt and model version recorded

| Field | Value |
|---|---|
| Story | `STORY-05` |
| Priority | Must |
| Traces to | Intent §8 (AI behaviour) · Template R-AI4 |

**Requirement (EARS)**
```
WHEN AI generates any section of the Lead Analysis
THE SYSTEM SHALL record the model identifier and prompt version alongside the AI output.
```

**Acceptance criteria**
```gherkin
R19.AC1
Given AI has generated output for any section
When the stored analysis is inspected
Then the model identifier and prompt version are present in the stored record
```

---

### R20 — Next best action accept or dismiss

| Field | Value |
|---|---|
| Story | `STORY-06` |
| Priority | Must |
| Traces to | Intent §6 (R6) · Intent §8 (AI behaviour — rep decides) |

**Requirement (EARS)**
```
WHEN the Next best action section is displayed
THE SYSTEM SHALL allow the rep to accept or dismiss the suggested action and SHALL log the decision with the user identity and timestamp.
```

**Acceptance criteria**
```gherkin
R20.AC1
Given the Next best action section is showing a suggested action
When the rep selects Accept
Then the decision, user identity, and timestamp are logged, and the UI reflects the accepted state

R20.AC2
Given the Next best action section is showing a suggested action
When the rep selects Dismiss
Then the decision, user identity, and timestamp are logged, and the UI reflects the dismissed state

R20.AC3  (edge case — no action displayed)
Given no next best action is available
When the Next best action section renders
Then no Accept or Dismiss control is shown
```

---

## 5. Non-functional requirements

| ID | Category | Requirement (EARS) | Measure / threshold | Verified by |
|---|---|---|---|---|
| NFR1 | Performance | THE SYSTEM SHALL serve the Lead Analysis page using the cached analysis. | p95 page load < 3 seconds | Load test |
| NFR2 | Performance | THE SYSTEM SHALL regenerate the cached analysis after a lead or activity change. | Within 15 minutes of the change | Automated integration test |
| NFR3 | Security | THE SYSTEM SHALL NOT store user name, password, or authorisation token in code, the browser (localStorage / sessionStorage / cookies), or logs. | No credential found in browser storage or log output | SAST, manual review |
| NFR4 | Security | THE SYSTEM SHALL send the authorisation token with every API request and reject calls that return an authentication error by returning the user to sign-in. | 401/403 responses result in redirect to sign-in | Automated test |
| NFR5 | Privacy | THE SYSTEM SHALL NOT send gender, email, or phone fields to the AI model. | Automated check confirms excluded fields absent in outbound AI request | Automated check in CI |
| NFR6 | Privacy | THE SYSTEM SHALL NOT send any lead personal data to services outside the approved environment. | No outbound calls to unapproved hosts | Network-level test, SAST |
| NFR7 | AI safety | THE SYSTEM SHALL run AI only on Claude on Amazon Bedrock within the approved environment. | Model identifier in every AI output record matches approved model | Log / record check |
| NFR8 | Availability | THE SYSTEM SHALL be deployed to the staging/training environment only; no production deployment is in scope. | Deployment pipeline targets staging only | CI/CD config review |
| NFR9 | Accessibility | THE SYSTEM SHALL meet WCAG 2.1 AA for all pages. | Zero critical or serious accessibility violations | Automated axe scan + manual review |
| NFR10 | Observability | THE SYSTEM SHALL record every Next best action Accept or Dismiss with the user identity and timestamp. | Decision record includes user ID, action, and ISO 8601 timestamp | Automated test |
| NFR11 | CI/CD | THE SYSTEM SHALL build and deploy automatically from the repository via its own CI/CD pipeline. | Each push to the main branch triggers a build and deploy to staging | Pipeline run log |

---

## 6. AI behaviour requirements

| ID | Requirement (EARS) | Acceptance check |
|---|---|---|
| R-AI1 | THE SYSTEM SHALL only state facts present in the lead's PlayClay data and SHALL link each AI-written statement to the specific field or record it came from. | Every AI claim in the rendered page has a valid source reference to a lead data field or activity record |
| R-AI2 | IF source data is insufficient for a section THEN THE SYSTEM SHALL display a message stating the data is insufficient and SHALL NOT infer or fabricate missing facts. | Empty-data and partial-data test cases confirm no ungrounded statements appear |
| R-AI3 | WHEN AI suggests a next best action THE SYSTEM SHALL let the rep accept or dismiss it and SHALL log the decision with user identity and timestamp. | Decision stored with user ID, action (accept/dismiss), and timestamp; verified by automated test |
| R-AI4 | THE SYSTEM SHALL record the model identifier and prompt version alongside every AI-generated output. | Model identifier and prompt version fields are present in every stored AI output record |
| R-AI5 | THE SYSTEM SHALL NOT use AI to compute the Snapshot, Fit, or Activity sections; those sections SHALL be computed exclusively by versioned code rules. | Code review and test confirm no AI call is made for sections 1, 2, or 3 |
| R-AI6 | THE SYSTEM SHALL NOT send gender, email, or phone fields to the AI model for any lead. | CI check confirms those fields are absent from every outbound AI request payload |

---

## 7. EARS cheat sheet

| Pattern | Template | Use for |
|---|---|---|
| Ubiquitous | `THE SYSTEM SHALL <response>.` | Always-true behaviour |
| Event-driven | `WHEN <trigger> THE SYSTEM SHALL <response>.` | Reactions to events or user actions |
| State-driven | `WHILE <state> THE SYSTEM SHALL <response>.` | Behaviour during a state |
| Unwanted behaviour | `IF <condition> THEN THE SYSTEM SHALL <response>.` | Errors, missing data, invalid input |
| Optional feature | `WHERE <feature is enabled> THE SYSTEM SHALL <response>.` | Configurable or flagged behaviour |
| Complex | `WHILE <state>, WHEN <trigger> THE SYSTEM SHALL <response>.` | Combinations |

---

## 8. Out of scope

- No changes to the PlayClay application itself.
- No contacts, opportunities, or cases.
- No creating, editing, or deleting lead data (app is read-only).
- No ranking leads against each other.
- No auto-assigning leads to reps.
- No drafting emails to leads from the app.
- No adding lead information from outside sources (web or third-party data).
- No production deployment; staging/training only.
- No separate manager view or dashboard.
- Company size and country ICP criteria are out of scope (data not available from the API).

---

## 9. Traceability matrix

| Requirement | Story | Intent measure | Tasks | Tests | Status |
|---|---|---|---|---|---|
| R1 | STORY-01 | — | | | Not started |
| R2 | STORY-01 | — | | | Not started |
| R3 | STORY-01 | — | | | Not started |
| R4 | STORY-02 | — | | | Not started |
| R5 | STORY-02 | — | | | Not started |
| R6 | STORY-03 | — | | | Not started |
| R7 | STORY-03 | — | | | Not started |
| R8 | STORY-04 | M1 (share of leads opened in Lead Analysis) | | | Not started |
| R9 | STORY-04 | — | | | Not started |
| R10 | STORY-04 | — | | | Not started |
| R11 | STORY-04 | — | | | Not started |
| R12 | STORY-04 | — | | | Not started |
| R13 | STORY-04 | — | | | Not started |
| R14 | STORY-04 | — | | | Not started |
| R15 | STORY-01 | — | | | Not started |
| R16 | STORY-05 | M5 (AI statements with a valid source link) | | | Not started |
| R17 | STORY-05 | — | | | Not started |
| R18 | STORY-05 | — | | | Not started |
| R19 | STORY-05 | — | | | Not started |
| R20 | STORY-06 | M4 (Next best action accept rate) | | | Not started |
| NFR1 | — | — | | | Not started |
| NFR2 | — | — | | | Not started |
| NFR3 | — | — | | | Not started |
| NFR4 | — | — | | | Not started |
| NFR5 | — | — | | | Not started |
| NFR6 | — | — | | | Not started |
| NFR7 | — | — | | | Not started |
| NFR8 | — | — | | | Not started |
| NFR9 | — | — | | | Not started |
| NFR10 | — | M4 (Next best action accept rate) | | | Not started |
| NFR11 | — | — | | | Not started |
| R-AI1 | STORY-05 | M5 (AI statements with a valid source link) | | | Not started |
| R-AI2 | STORY-05 | — | | | Not started |
| R-AI3 | STORY-06 | M4 (Next best action accept rate) | | | Not started |
| R-AI4 | STORY-05 | — | | | Not started |
| R-AI5 | STORY-04 | — | | | Not started |
| R-AI6 | STORY-05 | — | | | Not started |

---

## 10. Open questions

| # | Question | Owner | Due | Status / answer |
|---|---|---|---|---|
| Q1 | What fields make up the data completeness calculation? The ICP fields list needs to be confirmed with the sponsor. | Madhuri Yedida | G1 | Open |
| Q2 | What is the full fixed list of Next best actions the AI must choose from? | Madhuri Yedida | G2 | Open |
| Q3 | What are the exact fields and endpoints for the Activities API? (Flagged as open in Intent §3.) | Sai Pabboju | G1 | Open |
| Q4 | How are possible duplicates detected in the Risks and gaps section — by name, email, company, or a combination? | Madhuri Yedida | G2 | Open |
| Q5 | What constitutes a "change" that triggers analysis regeneration — a webhook, polling, or another mechanism? | Sai Pabboju | G2 | Open |
| Q6 | Confirm the stalled engagement threshold (currently 14 days) with the sponsor. | Madhuri Yedida | G1 | Open |
| Q7 | Confirm the AI summary word limit (currently 120 words) with the sponsor. | Madhuri Yedida | G1 | Open |
| Q8 | Confirm the page load target (currently < 3 seconds at p95) with the sponsor. | Madhuri Yedida | G1 | Open |

---

## 11. Approval — Gate G2

| Role | Name | Decision | Date |
|---|---|---|---|
| Product owner | Abdul Khadar Md | | |
| Business analyst | Madhuri Yedida | | |
| QA lead (testability review) | | | |

---

## 12. Change log

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 2026-12-16 | Madhuri Yedida | Initial draft from Intent v2 |
