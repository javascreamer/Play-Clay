# PlayClay Leads

A standalone Angular app for PlayClay sales reps. A rep signs in with a PlayClay account, finds a lead, and opens a short brief before the first call: who the lead is, how well they fit, what they have done, what is missing, and what to do next.

This app reads PlayClay through its APIs. It does not change PlayClay’s own UI or database.

## Screens

| Route | Page | What it shows |
|---|---|---|
| `/sign-in` | Sign in | User name and password. A failed sign-in stays on this page. An expired session returns here with a notice. |
| `/leads` | Leads | Paged list (30 per page) with name, company, email, phone, enquiry source, and status. Name and company filters apply to the current page. |
| `/leads/:id` | Lead details | Profile, status path (New, Open, Working, Converted, Not Converted), summary tiles, about fields, activity timeline, and every returned field. |
| `/leads/:id/analysis` | Lead analysis | Six sections: Snapshot, Fit, Activity, AI summary, Risks and gaps, and Next best action. |

`/` and any unknown path redirect to `/leads`. Leads, lead details, and analysis require a signed-in session. Without one, the app sends the user to `/sign-in`.

## How a session works

1. Sign-in posts the user name and password to the PlayClay authentication service. The password is not stored.
2. The token from that response is kept in memory for the tab. It is not written to `localStorage`, `sessionStorage`, or a cookie.
3. Later API calls send `Authorization: Bearer <token>`.
4. A `401` or `403` on a signed-in call clears the session and returns the user to sign-in.
5. **Sign out** in the header clears the in-memory token.

## Lead analysis

Snapshot, Fit, and Activity are calculated in the browser from the lead and activity payloads.

| Section | Source | What it uses |
|---|---|---|
| Snapshot | `RuleEngineService` | Status, source, owner, lead age, and how many of name, company, email, phone, status, source, owner, and created date are filled. |
| Fit | `RuleEngineService` (`icp-v1`) | Company, source, status, and owner. Statuses such as unqualified, junk, or lost do not match. Company size and country are reported as not available because the leads API does not return them. |
| Activity | `RuleEngineService` | Counts for the last 30, 60, and 90 days, grouped by email, call, meeting, note, and other. |
| AI summary | `GroundedNarrativeService` | Short statements, each tied to a field or activity. Capped at 120 words. |
| Risks and gaps | `GroundedNarrativeService` | Missing fields, stalled activity, and possible duplicates among leads already loaded. |
| Next best action | `GroundedNarrativeService` | One suggestion from a fixed list (assign an owner, complete fields, review a duplicate, follow up, call, or schedule a meeting). **Accept** and **Dismiss** are recorded in memory for the session. |

Claude on Amazon Bedrock is not connected. The three narrative sections are written by local grounding rules (`grounded-rules`, `local-grounded-v1`). Each analysis is cached in memory for 15 minutes. Refreshing the tab clears the cache, the token, and accept/dismiss decisions.

## Repository layout

```
frontend/                 Angular 19 application
  src/app/sign-in/        Sign-in form
  src/app/leads/          Leads list
  src/app/lead-detail/    Lead details
  src/app/analysis/       Lead analysis
  src/app/core/           Auth, API client, rules, narrative, cache
  src/environments/       API URLs and org id
.github/workflows/ci.yml  Test and production build
intent.md                 Why the product exists
requirements.md           Testable requirements
design.md                 Design and decisions
tasks.md                  Implementation tasks
```

## Prerequisites

- Node.js 22 (Angular 19 also accepts Node 18.19.1+ or 20.11.1+)
- npm
- Google Chrome, used by the unit tests

## Run locally

```bash
cd frontend
npm install
npm start
```

Open [http://localhost:4200/](http://localhost:4200/). `npm start` runs `ng serve` with `proxy.conf.json`.

| Script | What it does |
|---|---|
| `npm start` | Development server on port 4200 |
| `npm run build` | Production build in `frontend/dist/playclay-leads` |
| `npm test` | Karma unit tests in Chrome. CI runs them headless with `--watch=false --browsers=ChromeHeadlessCI` |

## Configuration

API endpoints and the default organisation id live in:

- `frontend/src/environments/environment.ts` — local development
- `frontend/src/environments/environment.staging.ts` — staging values

| Setting | Role |
|---|---|
| `authUrl` | Sign-in endpoint |
| `leadsUrl` | Lead list and single-lead fetch |
| `activitiesUrl` | Activities for one lead |
| `orgId` | Organisation sent with lead and activity requests when sign-in does not return one |
| `pageSize` | Leads per page (30) |

The dev proxy in `frontend/proxy.conf.json` forwards `/baton` to the auth host and `/playclay-api` to the PlayClay API host. The app currently calls the absolute URLs in the environment files.

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` and on pull requests. On Ubuntu, with Node 22, it installs `frontend` dependencies, runs the unit tests in headless Chrome, and runs the production build. There is no production deploy in this pipeline.

## Further reading

Product intent, requirements, design, and the task breakdown are in `intent.md`, `requirements.md`, `design.md`, and `tasks.md`.
