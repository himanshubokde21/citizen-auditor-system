# PROJECT_FLOW.md — Citizen Auditor System

This document records the current repository architecture and the intended request/data flow for the Citizen Auditor System. It is intended to be the source of truth for future fixes to frontend API timing, authentication, role gating, CV analysis, and cost-estimation flows.

## 1. System Architecture

```text
Frontend (React + Vite + TypeScript)
    ↓ HTTPS / cookie-authenticated JSON requests
Backend API (Node.js + Express + TypeScript)
    ↓ controller orchestration
Services (storage, auth, translation, AI, CV/cost services)
    ↓ persistence/cache/external calls
PostgreSQL / Redis / external services
```

### Frontend responsibilities

- Render the public role-selection and login/signup experience.
- Maintain UI-only state such as selected role, tabs, filters, dialogs, language/theme choices, and form state.
- Maintain authenticated-user state after login/signup/session restoration.
- Call backend APIs only when the required prerequisites exist:
  - public page rendered: no authenticated request required;
  - role selected: login/signup form may be shown;
  - authenticated user known: profile and authenticated application data may be loaded;
  - role known: role-specific APIs may be loaded.
- Use React Query for request caching, invalidation, polling, and mutation side effects.

### Backend API responsibilities

- Register Express routes and global middleware.
- Enforce authentication with `isAuthenticated` on protected endpoints.
- Validate route params, query strings, and bodies with Zod middleware.
- Apply security middleware, rate limiting, logging, and error handling.
- Return JSON responses, usually as `ApiResponse` envelopes with a `data` object.

### Services responsibilities

- `auth.service`: password hashing/verification, session creation, Redis session lookup, cookie set/clear, auth route handlers.
- `storage.service` and `services/storage/*`: PostgreSQL reads/writes through Drizzle-backed storage methods.
- `translate.service` and `ai.service`: external AI/translation calls.
- `vision.service`, `component-extraction.service`, and `pricing.service`: current cost-estimation building blocks. The intended future architecture should separate CV-only analysis from material lookup and pricing.
- `cache/redis`: Redis-backed cache with in-memory LRU fallback.

### Data stores and external services

- PostgreSQL: durable domain data such as users, reports, bids, feedback, flags, cost/material data, and transparency records.
- Redis or memory fallback: session IDs and short-lived cache entries.
- External AI/CV/translation providers: text generation, translation, and image/CV analysis. These must not own authentication/session/business-pricing responsibilities.

## 2. Public Application Flow

Intended public flow:

```text
Application opens
    ↓
Public role selection
    ↓
Citizen / Contractor / Admin selected
    ↓
Login or Signup form for selected role
    ↓
Authentication request
    ↓
Authenticated application shell
```

Rules:

- The public role-selection page must not require an authenticated user.
- The public role-selection page should render without calling protected or user-specific APIs.
- Selecting a role is UI state only until login/signup is submitted.
- Selecting a role must not trigger unrelated report, admin, bid, flag, profile, transparency, or CV/cost requests.
- Login/signup are the first role-dependent backend calls for a new visitor.

## 3. Authentication Flow

### Login

```text
Frontend login form
    ↓
POST /api/auth/login
    ↓
Validate email/password/role
    ↓
Find user by email
    ↓
Verify requested role and password
    ↓
Create random session ID
    ↓
Store <sessionId> → userId in Redis/cache with session TTL
    ↓
Set HttpOnly auth_user cookie
    ↓
Return authenticated user
    ↓
Frontend stores authenticated user state and enters app
```

Current backend notes:

- `POST /api/auth/login` is registered in `backend/src/auth/routes.ts`.
- Credentials are validated by `authBodySchema` in `backend/src/auth/auth.service.ts`.
- Passwords use scrypt hashes.
- Session IDs currently look like `redis_session:<randomHex>`.
- Session values are stored in `cache` with `TTL.THREE_DAYS`.
- Cookie name is `auth_user`, HttpOnly, SameSite=Lax, and secure in production.

### Signup

```text
Frontend signup form
    ↓
POST /api/auth/signup
    ↓
Validate email/password/role
    ↓
Reject duplicate email
    ↓
Hash password
    ↓
Create user in PostgreSQL
    ↓
Create session
    ↓
Set HttpOnly auth_user cookie
    ↓
Return user
    ↓
Frontend stores authenticated user state and enters app
```

### Current-user/session restoration

```text
Frontend app boot
    ↓
Decide whether an existing session should be restored
    ↓
GET /api/auth/user
    ↓
Read auth_user cookie or Authorization bearer token
    ↓
Redis/cache lookup sessionId → userId
    ↓
Fetch user from PostgreSQL
    ↓
Return user
```

Rules:

- Do not call `GET /api/auth/user` repeatedly on public pages.
- A 401 from `GET /api/auth/user` means “not authenticated”. It must set frontend auth state to unauthenticated and must not create an infinite retry loop.
- React Query retry for auth-user checks should be disabled or explicitly controlled.
- Session restoration should happen once per app boot when there is a real reason to attempt restoration.

### Logout

```text
Frontend logout action
    ↓
POST /api/logout
    ↓
Backend reads session token
    ↓
Delete Redis/cache session key
    ↓
Clear auth_user cookie
    ↓
Frontend clears authenticated user/profile/query state
    ↓
Return to unauthenticated public flow
```

Rules:

- Logout must not immediately re-trigger protected requests from still-mounted role pages.
- Logout should clear or invalidate user-specific React Query caches.
- A 401 during logout cleanup should not loop.

## 4. Role-Based Flow

### Public pages

These pages/concepts should be accessible before authentication:

- Initial application shell.
- Role selection.
- Login/signup form after role selection.

No authenticated API is required to render them.

### Citizen flow

```text
Citizen selected
    ↓
Login/signup as citizen
    ↓
Authenticated citizen dashboard
    ↓
GET /api/users/me or auth user/profile source
    ↓
GET /api/reports/me for citizen-owned reports
    ↓
Citizen can create reports, submit feedback, flag eligible reports, and translate/report text on demand
```

Citizen APIs should not run until authentication is established and the user role is known to be `citizen` when the data is citizen-specific.

### Contractor flow

```text
Contractor selected
    ↓
Login/signup as contractor
    ↓
Authenticated contractor dashboard / marketplace
    ↓
GET contractor-relevant reports/contracts
    ↓
GET /api/bids/mine as needed
    ↓
Submit bids and update assigned work progress
```

Contractor APIs should not run until authentication is established and the role is known to be `contractor`.

### Admin flow

```text
Admin selected
    ↓
Login/signup as admin
    ↓
Authenticated admin dashboard
    ↓
Load report queue/admin analytics/map/flag review data
    ↓
Verify reports, allocate budgets, accept bids, approve/dismiss flags
```

Admin APIs and polling must not run until authentication is established and the role is known to be `admin`.

## 5. User Profile Flow

There are two distinct identity/profile concepts in the current code:

### Authentication identity

- Endpoint: `GET /api/auth/user`.
- Current backend source: session cookie/Redis lookup, then user table lookup.
- Purpose: establish whether the browser has a valid authenticated session and return the authenticated user.
- Appropriate timing:
  - after login/signup response has established a session;
  - during session restoration when the frontend intentionally attempts to restore a previous session.
- Inappropriate timing:
  - continuously on the public role-selection page;
  - repeatedly after a 401;
  - as a substitute for every profile fetch if the app already has fresh user/profile state.

### User/profile information

- Intended endpoint: `GET /api/users/me`.
- Current frontend caller: `useCurrentUser` in `frontend/src/hooks/use-user-profile.ts`.
- Current backend mismatch: no `/api/users/me` route is registered in `backend/src/app.ts` or route files discovered in this repository.
- Intended purpose: provide profile information needed by the app after authentication, especially role and profile metadata.
- Appropriate timing:
  - after authentication is established;
  - once per authenticated app entry, then reused from cache;
  - refetched after profile-changing mutations.

### Avoiding redundant calls

The frontend should not call both `GET /api/auth/user` and `GET /api/users/me` for the same purpose unless the code clearly needs distinct data from each. A clean architecture should define one source for authenticated identity and one source for extended profile data, then cache and share those values instead of mounting duplicate user queries in nested components.

## 6. API Request Lifecycle

The table below lists every frontend API request discovered by searching `frontend/src` for `fetch()`, `apiRequest`, `apiJson`, `useQuery`, and `useMutation`. “Auth required?” is based on current backend route registration where present; “role required?” is based on current controller checks and intended UI flow.

| Method | Endpoint | Frontend caller/hook/component | Auth required? | Role required? | When it should execute | Data returned | 401 behavior | 403 behavior | 429 behavior | Auto retry? |
|---|---|---|---|---|---|---|---|---|---|---|
| GET | `/api/auth/user` | `useAuth` | Session restore only | Any authenticated user | Once during intentional session restoration, not first public render | Authenticated user | Mark unauthenticated; stop retrying | Treat as auth failure if returned | Back off; do not retry aggressively | No |
| POST | `/api/auth/login` | `useAuth.login` / `AuthPage` | No | Submitted role | On login form submit only | Authenticated user | Show invalid credentials | Show access/permission error | Show rate-limit message | No |
| POST | `/api/auth/signup` | `useAuth.signUp` / `AuthPage` | No | Submitted role | On signup form submit only | Created/authenticated user | Show auth error | Show access/permission error | Show rate-limit message | No |
| POST | `/api/logout` | `useAuth.logout` | Yes | Any authenticated user | On logout action only | Logout success envelope | Clear frontend auth anyway | Clear frontend auth or show error | Do not retry aggressively | No |
| GET | `/api/users/me` | `useCurrentUser` | Intended yes; current backend missing | Any authenticated user | After auth is established; cache for app shell/role | Profile/user envelope | Mark unauthenticated or redirect to public flow | Show permission error | Back off | No |
| POST | `/api/users/role` | `useUpdateRole` | Intended yes; current mutation throws before request | Any authenticated user | Only if backend supports role update after auth | Updated profile | Redirect/login | Show permission error | Back off | No |
| GET | `/api/reports` | `useReports`, `AdminMap`, `PublicLedger` | Yes in backend | Admin for full admin queue; contractor may need assigned/global contracts depending design | After auth and after role/page requires global reports | `AllReports` | Redirect/clear auth | Show insufficient permission | Back off; no tight polling | No, except intentional polling should pause on errors |
| GET | `/api/reports/me` | `useMyReports` | Yes | Citizen/user-owned context | Citizen dashboard after auth+role | `MyReports` | Redirect/clear auth | Show insufficient permission | Back off | No |
| GET | `/api/reports/contracts` | `useAvailableContracts` | Yes | Contractor | Contractor marketplace after auth+role | `Contracts` | Redirect/clear auth | Show contractor-only message | Back off | No |
| GET | `/api/reports/:id` | `useReport` | Yes | User with access to report | When a report id exists and detail is needed | `Report` or null on 404 | Redirect/clear auth | Show permission error | Back off | No |
| POST | `/api/reports` | `useCreateReport` | Yes | Citizen | On create-report submit only | Created `Report` | Redirect/clear auth | Show citizen-only/permission error | Show rate-limit/backoff | No |
| POST | `/api/reports/generate` | `useGenerateAiReport` | Yes | Citizen/create-report context | On explicit AI-generate action only | Draft report fields | Redirect/clear auth | Show permission error | Show AI rate-limit; no retry loop | No |
| PATCH | `/api/reports/:id/status` | `useUpdateReportStatus` | Yes | Admin intended | On admin status action only | Updated `Report` | Redirect/clear auth | Show admin-only error | Back off | No |
| POST | `/api/reports/:id/assign` | `useAssignContractor` | Yes | Admin intended | On admin assign action only | Updated `Report` | Redirect/clear auth | Show admin-only error | Back off | No |
| POST | `/api/reports/:id/feedback` | `useSubmitFeedback` | Yes | Citizen/owner intended | On feedback submit only | Updated `Report` | Redirect/clear auth | Show permission error | Back off | No |
| PATCH | `/api/reports/:id/progress` | `useUpdateProgress` | Yes | Contractor assigned to report | On contractor progress submit only | Updated `Report` | Redirect/clear auth | Show permission error | Back off | No |
| POST | `/api/reports/translate` | `useTranslateText` | Yes | Authenticated user | On explicit free-text translate action | Translation result | Redirect/clear auth | Show permission error | AI rate-limit message | No |
| POST | `/api/reports/:id/translate` | `ReportCard` translation mutation | Yes | Authenticated user with report visibility | On explicit translate click unless cached | Translation result | Redirect/clear auth | Show permission error | Back off | No |
| GET | `/api/blockchain/verify` | `useBlockchainVerification` / `PublicLedger` | No in backend | Public or authenticated page depending UI | On ledger page if verification is displayed, or explicit verify click | Validity and invalid block ids | Not applicable if public | Show permission if later protected | Back off | No |
| POST | `/api/reports/:id/bids` | `useSubmitBid` | Yes | Contractor | On bid submit only | Created `Bid` | Redirect/clear auth | Show contractor-only/permission error | Back off | No |
| GET | `/api/reports/:id/bids` | `useReportBids`, `PublicLedger.useBidsForReport` | Yes | Admin intended | When admin opens bid list for a report | `Bids` | Redirect/clear auth | Show admin-only error | Back off | No |
| GET | `/api/reports/:id/bids/mine` | `useMyBidOnContract` | Yes | Contractor | When contractor views a specific contract id | `Bid` or null | Redirect/clear auth | Show contractor-only error | Back off | No |
| GET | `/api/bids/mine` | `useMyBids`, `PublicLedger.useAllBids` | Yes | Contractor | Contractor dashboard/marketplace after auth+role | `ContractorBids` | Redirect/clear auth | Show contractor-only error | Back off | No |
| POST | `/api/bids/:bidId/accept` | `useAcceptBid` | Yes | Admin | On admin accept bid action only | Updated report/bid acceptance result | Redirect/clear auth | Show admin-only error | Back off | No |
| GET | `/api/flags/counts` | `useFlagCounts` | Yes | Admin or authenticated dashboard context | When flag summary is shown, generally admin/corruption views | `FlagCount` | Redirect/clear auth or return empty only intentionally | Show permission error | Back off | No |
| POST | `/api/reports/:id/flag` | `useFlagReport` | Yes | Citizen | On citizen flag submit only | Created flag or validation info | Redirect/clear auth | Show citizen-only error | Back off | No |
| GET | `/api/admin/flags` | `useAdminFlags`, `FlagReviewTab` | Yes | Admin | Admin flag review only; polling allowed after admin role known | `FlagReports` | Redirect/clear auth; stop polling | Show admin-only error | Stop/back off polling | Polling okay only while admin page visible/auth valid |
| POST | `/api/admin/flags/:id/approve` | `useApproveFlag` | Yes | Admin | On admin approve action only | Approve result | Redirect/clear auth | Show admin-only error | Back off | No |
| POST | `/api/admin/flags/:id/dismiss` | `useDismissFlag` | Yes | Admin | On admin dismiss action only | Success envelope | Redirect/clear auth | Show admin-only error | Back off | No |
| GET | `/api/admin/corruption-stats` | `useCorruptionStats` / `AntiCorruption` | Yes | Admin | Admin anti-corruption page after auth+role | Corruption stats | Redirect/clear auth | Show admin-only error | Back off | No |
| POST | `/api/admin/allocate-budget/:reportId` | `AssignContractorDialog` | Yes | Admin | On admin allocation submit after estimate exists | Report, inflation percentage/status | Redirect/clear auth | Show admin-only error | Back off | No |
| GET | `/api/transparency/projects` | `TransparencyAnalytics` | Yes in backend | Authenticated user currently; concept may be public analytics | Transparency project rows | Redirect/clear auth; stop polling | Show permission error | Stop/back off polling | Polling okay only while page active/auth valid |
| GET | `/api/transparency/contractors` | `TransparencyAnalytics` | Yes in backend | Authenticated user currently | Contractor stats | Redirect/clear auth; stop polling | Show permission error | Stop/back off polling | Polling okay only while page active/auth valid |
| GET | `/api/transparency/admins` | `TransparencyAnalytics` | Yes in backend | Authenticated user currently | Admin stats | Redirect/clear auth; stop polling | Show permission error | Stop/back off polling | Polling okay only while page active/auth valid |
| POST | `/api/cost-estimation/step/vision` | `CostEstimationPanel` | Intended yes; current backend route missing | Admin after report approval | Explicit admin cost-estimation run, after report verified | CV vision result | Redirect/clear auth | Show admin-only error | Show quota/backoff | No |
| POST | `/api/cost-estimation/step/components` | `CostEstimationPanel` | Intended yes; current backend route missing | Admin after CV result | Step 2 of explicit estimate flow | Material/component extraction | Redirect/clear auth | Show admin-only error | Back off | No |
| POST | `/api/cost-estimation/step/pricing-and-save/:id` | `CostEstimationPanel` | Intended yes; current backend route missing | Admin after components | Step 3 of explicit estimate flow | Pricing/audit/saved id | Redirect/clear auth | Show admin-only error | Back off | No |

## 7. Initial Page Request Audit

### Valid on first public load

- Static frontend assets from Vite/build output.
- No JSON API call is required to display the public role-selection/login entry state for a new visitor.
- Optional one-time session restoration may be valid only when the frontend has a reliable reason to believe a prior session exists.

### Invalid/premature on first public load

These requests are invalid if triggered before role selection/authentication:

- `GET /api/auth/user` repeatedly or unconditionally on every public mount.
- `GET /api/users/me` before authentication is established.
- `GET /api/reports`, `/api/reports/me`, `/api/reports/contracts` before role/app page requires them.
- `GET /api/bids/mine` or `/api/reports/:id/bids*` before contractor/admin context exists.
- `GET /api/admin/*` before admin role is known.
- `GET /api/flags/counts` before a page/role needs flag summary.
- `GET /api/transparency/*` before authenticated transparency page is mounted, if those endpoints remain protected.
- Any polling request before authenticated role/page context is known.

### Root causes to audit before future fixes

- Top-level auth hooks that fetch on mount.
- Nested components each calling `useCurrentUser` independently.
- React Query defaults or per-query polling/refetch settings.
- Query functions without `enabled` guards for role/id prerequisites.
- Components rendered for all roles while their hooks call role-specific APIs.
- Logout leaving protected components mounted long enough to refetch.

## 8. Authentication State Machine

```text
UNKNOWN / INITIALIZING
    ├─ if restoring existing session → one GET /api/auth/user
    │       ├─ 200 → AUTHENTICATED
    │       └─ 401/network handled → UNAUTHENTICATED
    └─ if no restoration needed → UNAUTHENTICATED

UNAUTHENTICATED
    ↓ role selected in public UI
LOGIN_OR_SIGNUP_READY
    ↓ POST /api/auth/login or POST /api/auth/signup
AUTHENTICATED
    ↓ load profile/role-specific application data
ROLE_APP_READY

AUTHENTICATED
    ↓ POST /api/logout
UNAUTHENTICATED
```

Rules:

- `UNKNOWN / INITIALIZING` is temporary and should not generate repeated requests.
- 401 during initialization transitions to `UNAUTHENTICATED`, not to retrying initialization.
- Login/signup success transitions directly to `AUTHENTICATED` using the returned user and session cookie.
- Role-specific queries wait for `AUTHENTICATED` plus role/profile availability.

## 9. Error Handling

### 401 Unauthorized

Meaning: not authenticated, missing/expired session, or invalid session.

Expected frontend behavior:

- Update auth state to unauthenticated.
- Clear stale authenticated caches if needed.
- Redirect/render public login/role-selection flow.
- Do not endlessly retry.

### 403 Forbidden

Meaning: authenticated but insufficient permissions.

Expected frontend behavior:

- Keep user authenticated.
- Show access-denied or role-appropriate messaging.
- Do not redirect to login unless the backend actually returns 401.

### 429 Too Many Requests

Meaning: rate limit exceeded.

Expected frontend behavior:

- Show rate-limit/quota messaging.
- Disable aggressive retry and polling.
- Let the user retry manually later or after server-provided guidance.

### 500 Backend failure

Expected frontend behavior:

- Show a recoverable error state/toast.
- Keep current auth state unless the error is actually a 401.
- Avoid invalidation/refetch loops.

### Network failure

Expected frontend behavior:

- Show offline/network error state.
- Do not assume logout or unauthenticated unless confirmed.
- Do not create repeated immediate retries.

## 10. Data Flow

### PostgreSQL

Durable data belongs in PostgreSQL:

- users and password hashes;
- reports and report lifecycle fields;
- report assets/images and metadata;
- bids and contractor selections;
- feedback and ratings;
- flags and corruption/inflation review data;
- transparency project rows and analytics source data;
- material catalog, equipment, inflation, and estimated-cost records.

### Redis/cache

Short-lived or cache data belongs in Redis or memory fallback:

- session key: `redis_session:*` → userId;
- short-lived report/bid/material lookup caches where implemented;
- expensive or frequently read material catalog snapshots.

Do not store unnecessary large objects in Redis. Store IDs, compact snapshots, or short-lived computed results with clear TTLs.

### Frontend state

Frontend-only state belongs in React/component/query state:

- selected public role before login/signup;
- authenticated user/session restoration state;
- profile/role cache after auth;
- UI filters, tabs, dialogs, form inputs, language/theme settings;
- transient mutation/loading/error states.

## 11. Civic Report Flow

Intended report lifecycle:

```text
Citizen
    ↓
Create report
    ↓
Upload/provide image evidence
    ↓
Store report/image in durable storage
    ↓
Admin receives report
    ↓
Admin verifies report legitimacy
    ↓
Approved / rejected
```

Important rule:

- Citizen-uploaded images must not be sent to the CV model before admin verification.
- Before admin verification, image data is evidence only.
- CV/cost analysis starts after admin approval, not at citizen submission time.

Current repository note:

- The current report creation path stores report data and may translate text, but no registered backend cost-estimation route is present in `backend/src/app.ts`.
- `CostEstimationPanel` indicates the backend should fetch citizen images from DB during admin-triggered analysis, which matches the intended “after verification” direction, but the matching Express routes are not registered in the current repository.

## 12. CV Analysis Flow

Intended post-approval flow:

```text
Admin approves report
    ↓
CV Router / Dispatcher
    ↓
Determine report type
    ↓
Call corresponding CV service/model
    ↓
Analyze image
    ↓
Return structured measurement/result
```

Examples:

- `pothole` → pothole CV model/service.
- `garbage` → garbage CV model/service.
- `road damage` → road-damage CV model/service.

CV model responsibilities:

- image analysis only;
- issue classification/measurement/confidence;
- structured image-derived output.

CV model must not:

- determine final materials;
- calculate final cost;
- manage authentication;
- manage Redis sessions;
- contain business pricing logic;
- mutate report lifecycle state directly.

## 13. Material + Cost Flow

Intended flow after CV analysis:

```text
CV result
    ↓
Report type
    ↓
Material configuration
    ↓
Redis material cache lookup
    ├─ cache hit → use cached materials
    └─ cache miss → PostgreSQL material catalogue → update Redis
    ↓
Cost Engine
    ↓
Final estimated cost
```

Rules:

- Material cache target TTL: 10 minutes.
- Material catalog data belongs durably in PostgreSQL.
- Redis should cache compact material/config snapshots, not large unrelated objects.
- The cost engine should combine CV measurements, material configuration, labor/equipment/transport rules, inflation rules, and persisted catalog prices.
- Pricing/business logic belongs in cost/pricing services, not CV services.

## 14. CV Service Architecture

Intended simple modular structure:

```text
cv/
├── router/
│   └── dispatcher.ts
├── services/
│   ├── pothole/
│   ├── garbage/
│   └── road_damage/
├── models/
└── README.md
```

Guidance:

- Keep routing/dispatch separate from model-specific services.
- Keep CV outputs structured and small.
- Do not over-engineer performance before the functional role/auth/report/CV/cost flow is correct.
- Performance optimization should happen after correctness, clear request gating, and route ownership are established.

## 15. End-to-End Flow

```text
Citizen
 ↓
Role selection
 ↓
Login/signup
 ↓
Session cookie + frontend auth state
 ↓
Citizen dashboard
 ↓
Citizen creates report with evidence
 ↓
Report stored in PostgreSQL
 ↓
Admin receives report
 ↓
Admin verifies report
 ↓
CV Router
 ↓
Report-specific CV model
 ↓
Analysis result
 ↓
Material cache / PostgreSQL catalogue
 ↓
Cost engine
 ↓
Final estimated cost
 ↓
Admin reviews/allows budget or contract flow
 ↓
Contractor marketplace/bidding if applicable
 ↓
Admin selects contractor
 ↓
Contractor updates progress
 ↓
Citizen/admin sees result and audit trail
```

## 16. Known Current Problems

## Implementation vs Intended Flow

### 1. Public auth initialization can become a premature request source

- Current behavior: the auth hook contains `GET /api/auth/user`; depending on how `useAuth` is mounted and enabled, it can run before role selection.
- Expected behavior: first public load should render role selection without protected API calls; session restoration should be intentional and one-shot.
- File/component responsible: `frontend/src/App.tsx`, `frontend/src/hooks/use-auth.ts`, `frontend/src/pages/AuthPage.tsx`.
- Why it is a problem: unconditional auth checks create visible 401 noise and can combine with retries/refetches into loops.
- Suggested direction: keep an explicit auth state machine and enable auth-user restoration only when restoring an existing session.

### 2. Duplicate identity/profile concepts are not fully reconciled

- Current behavior: frontend uses both `GET /api/auth/user` and `GET /api/users/me` concepts. `GET /api/users/me` is referenced by shared routes and frontend hooks, but no backend route is registered in the inspected Express app.
- Expected behavior: define whether `/api/auth/user` returns all app-needed user/profile fields or whether `/api/users/me` is the post-auth profile source; implement/cache accordingly.
- File/component responsible: `shared/routes.ts`, `frontend/src/hooks/use-user-profile.ts`, `backend/src/app.ts`, `backend/src/auth/routes.ts`.
- Why it is a problem: duplicate or missing profile endpoints cause redundant calls, broken profile loading, and unclear role gating.
- Suggested direction: add/register a real profile route or replace frontend profile calls with the auth-user response if it is sufficient.

### 3. Role-specific dashboard requests can be mounted before role prerequisites

- Current behavior: dashboard code has historically mounted multiple report/admin/flag hooks together. Current local code includes `enabled` gates, but future changes must preserve role prerequisites.
- Expected behavior: citizen loads owned reports; contractor loads contractor data; admin loads admin/global data and polling only after role is known.
- File/component responsible: `frontend/src/pages/Dashboard.tsx`, `frontend/src/hooks/use-reports.ts`.
- Why it is a problem: non-role users can trigger 401/403s, unnecessary load, and admin polling.
- Suggested direction: keep hook-level `enabled` options and page-level role guards.

### 4. Admin polling must be strictly admin/page scoped

- Current behavior: `useAdminFlags` polls every 15 seconds when enabled; `AdminMap` polls `/api/reports` every 30 seconds; `TransparencyAnalytics` polls three transparency endpoints every 30 seconds.
- Expected behavior: polling only while the authenticated role and route require it, and polling should stop/back off on 401/403/429.
- File/component responsible: `frontend/src/hooks/use-reports.ts`, `frontend/src/pages/AdminMap.tsx`, `frontend/src/pages/TransparencyAnalytics.tsx`.
- Why it is a problem: polling protected endpoints with invalid auth causes repeated errors and noisy network traffic.
- Suggested direction: add explicit `enabled` guards based on auth/role/page visibility and disable polling on auth/rate-limit errors.

### 5. Transparency endpoints are named like public analytics but are protected

- Current behavior: `/api/transparency/projects`, `/contractors`, and `/admins` are protected by `isAuthenticated`, yet the UI/page language may imply public transparency.
- Expected behavior: decide whether transparency analytics is public or authenticated; align frontend route and backend middleware.
- File/component responsible: `backend/src/routes/transparency.router.ts`, `frontend/src/pages/TransparencyAnalytics.tsx`.
- Why it is a problem: public-looking pages can accidentally trigger protected requests or confuse expected 401 behavior.
- Suggested direction: document the access level and add frontend guards if protected, or remove auth middleware if intentionally public.

### 6. Cost-estimation frontend calls have no registered backend routes

- Current behavior: `CostEstimationPanel` calls `/api/cost-estimation/step/vision`, `/step/components`, and `/step/pricing-and-save/:id`, but no matching route registration was found in `backend/src/app.ts`.
- Expected behavior: registered authenticated/admin cost-estimation routes should exist, or the frontend should not expose the flow.
- File/component responsible: `frontend/src/components/CostEstimationPanel.tsx`, `backend/src/app.ts`, intended cost-estimation route/controller files.
- Why it is a problem: admin actions can fail with 404 or HTML error responses and make the cost flow appear broken.
- Suggested direction: add a backend router/controller for the existing service modules or update frontend calls to actual endpoints.

### 7. CV/cost pipeline is not fully separated by intended responsibilities

- Current behavior: current service files include generic `vision.service`, component extraction, and pricing services, but the intended modular `cv/router` and report-type-specific CV service tree does not exist.
- Expected behavior: CV router dispatches to report-type-specific CV services, then separate material and pricing services calculate costs.
- File/component responsible: `backend/src/services/vision.service.ts`, `backend/src/services/component-extraction.service.ts`, `backend/src/services/pricing.service.ts`.
- Why it is a problem: mixing CV, material, and pricing responsibilities makes the report lifecycle harder to verify and test.
- Suggested direction: introduce the simple `cv/` module layout after routes/request flow are correct.

### 8. Material cache TTL differs from target

- Current behavior: cache constants include `TTL.DAY` for repair materials, while the intended material cache target is 10 minutes.
- Expected behavior: material cache TTL should be 10 minutes for functional correctness while tuning is deferred.
- File/component responsible: `backend/src/cache/redis.ts`, material/component/pricing services.
- Why it is a problem: stale material pricing/config can persist longer than intended.
- Suggested direction: define a dedicated `MATERIALS` TTL of 10 minutes and use it consistently when material caching is implemented.

### 9. Error codes for role failures are inconsistent

- Current behavior: some admin/role checks throw 400 for role failures, while `allocateBudget` throws 403.
- Expected behavior: authenticated-but-wrong-role should consistently return 403.
- File/component responsible: `backend/src/controllers/admin.controller.ts`, `backend/src/controllers/bid.controller.ts`, `backend/src/controllers/flag.controller.ts`.
- Why it is a problem: frontend cannot reliably distinguish validation errors from permissions errors.
- Suggested direction: standardize role failures as 403 and validation/business-rule failures as 400/409/422.

### 10. `apiRequest` returns `Response`, but some components treat it like parsed JSON

- Current behavior: `apiRequest` returns a raw `Response`. Some code calls `.json()`, while `CostEstimationPanel` casts it to `any` and reads fields directly.
- Expected behavior: callers should either parse JSON consistently or use a helper that returns unwrapped JSON.
- File/component responsible: `frontend/src/lib/queryClient.ts`, `frontend/src/components/CostEstimationPanel.tsx`, mutation callers.
- Why it is a problem: runtime undefined values and broken error handling are likely.
- Suggested direction: introduce and use a parsed JSON helper for JSON-returning mutations.

### 11. `PublicLedger` contains unused bid query helpers

- Current behavior: `PublicLedger` defines `useBidsForReport` and `useAllBids`, but they are not used in the displayed flow discovered in the file.
- Expected behavior: remove unused hooks or gate/use them only when a ledger sub-view needs the data.
- File/component responsible: `frontend/src/pages/PublicLedger.tsx`.
- Why it is a problem: unused hooks can become accidental request sources if later invoked without prerequisites.
- Suggested direction: keep ledger data dependencies explicit and public/auth status clear.

### 12. Query error behavior needs endpoint-specific policy

- Current behavior: global React Query defaults disable retry and window focus refetch, but some pages override polling/refetch behavior.
- Expected behavior: 401/403/429 should stop retries and polling; intentional polling should be active only while prerequisites are valid.
- File/component responsible: `frontend/src/lib/queryClient.ts`, `frontend/src/pages/AdminMap.tsx`, `frontend/src/pages/TransparencyAnalytics.tsx`, `frontend/src/hooks/use-reports.ts`.
- Why it is a problem: page-specific polling can bypass safe global defaults.
- Suggested direction: centralize protected query behavior or wrap protected polling with auth/role-aware hooks.

## Request Dependency Graph

```text
App mount
├─ Public first visit
│  └─ render role selection / auth entry UI
│     └─ no API required
│
├─ Existing-session restoration path
│  └─ GET /api/auth/user
│     ├─ 200 user → authenticated app
│     │  └─ profile/role source
│     │     ├─ GET /api/users/me (intended profile source; current backend missing)
│     │     └─ or reuse auth user if profile fields are sufficient
│     └─ 401 → unauthenticated public role-selection/login flow
│
├─ Unauthenticated role selection
│  ├─ selectedRole=citizen
│  │  └─ POST /api/auth/login or /api/auth/signup with role=citizen
│  ├─ selectedRole=contractor
│  │  └─ POST /api/auth/login or /api/auth/signup with role=contractor
│  └─ selectedRole=admin
│     └─ POST /api/auth/login or /api/auth/signup with role=admin
│
└─ Authenticated role app
   ├─ Citizen role known
   │  ├─ GET /api/reports/me
   │  ├─ POST /api/reports (explicit create)
   │  ├─ POST /api/reports/generate (explicit AI assist)
   │  ├─ POST /api/reports/:id/feedback (explicit feedback)
   │  ├─ POST /api/reports/:id/flag (explicit flag)
   │  └─ POST /api/reports/:id/translate or /api/reports/translate (explicit translate)
   │
   ├─ Contractor role known
   │  ├─ GET /api/reports/contracts
   │  ├─ GET /api/bids/mine
   │  ├─ GET /api/reports/:id/bids/mine when reportId exists
   │  ├─ POST /api/reports/:id/bids (explicit bid)
   │  └─ PATCH /api/reports/:id/progress (explicit progress update)
   │
   ├─ Admin role known
   │  ├─ GET /api/reports
   │  ├─ GET /api/admin/flags (poll only while admin flag UI active)
   │  ├─ GET /api/admin/corruption-stats
   │  ├─ GET /api/flags/counts
   │  ├─ GET /api/reports/:id/bids when reportId exists
   │  ├─ PATCH /api/reports/:id/status (explicit status update)
   │  ├─ POST /api/admin/allocate-budget/:reportId (explicit allocation)
   │  ├─ POST /api/bids/:bidId/accept (explicit accept)
   │  ├─ POST /api/admin/flags/:id/approve (explicit approve)
   │  ├─ POST /api/admin/flags/:id/dismiss (explicit dismiss)
   │  └─ intended cost/CV flow after verification
   │     ├─ POST /api/cost-estimation/step/vision
   │     ├─ POST /api/cost-estimation/step/components
   │     └─ POST /api/cost-estimation/step/pricing-and-save/:id
   │
   └─ Authenticated transparency/ledger pages
      ├─ GET /api/blockchain/verify (currently public backend; page-dependent)
      └─ GET /api/transparency/projects|contractors|admins
         └─ poll only while authenticated/page active if endpoints stay protected
```
