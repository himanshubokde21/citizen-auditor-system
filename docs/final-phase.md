Final Phase Status
Phase	Status	Changes
Phase 1 — Authentication & Frontend Request Flow	COMPLETE	Fixed Zod query validation without mutating req.query, preserved body/params/query validation, and gated admin-only frontend polling/routes by authenticated admin role. 
Phase 2 — Profile	COMPLETE	Kept /api/auth/user as the frontend’s single user/profile source, removed stale /api/users shared route constants and backend registration, removed the obsolete UserProfile type alias, and removed unsupported role-update behavior from use-user-profile. 
Phase 3 — API Correctness	COMPLETE	Added status-aware API errors, retained parsed JSON via apiJson, converted budget allocation and translation calls to parsed response handling, accepted current DB status values plus UI display labels, and normalized display/write report statuses at the storage boundary. 
Phase 4 — Admin Polling	COMPLETE	Gated AdminMap, TransparencyAnalytics, and admin flags polling by admin state and disabled polling after terminal 401/403/429 errors. 
Phase 5 — CV & Cost Architecture	COMPLETE	Connected admin verification to the existing cost pipeline through a minimal service that reuses existing component extraction, pricing, and cost-estimation storage; it reuses any existing saved estimate and only creates one if missing. 
Phase 6 — Verification & Optimization	PARTIALLY COMPLETE	Static checks and repository inspections were performed, but typecheck/build were blocked by the environment’s incomplete node_modules and npm registry 403 errors. No optimization work was done beyond correctness fixes.
Committed changes on the current branch:

Commit: 17c9488 Fix auth flow gating and cost verification pipeline

I attempted to create a PR with gh pr create, but PR creation is blocked because no make_pr tool is available in this session and GitHub CLI is not authenticated (gh auth login/GH_TOKEN required).

Data Model Changes
The current schema uses users, citizens, admins, and contractors; no userProfile table/model was recreated. 

Backend request authentication now types req.users directly as the current User row, including role information from the current schema. 

Report storage now resolves role-specific current-model rows (citizens, contractors, admins) by userId before querying report ownership/assignment fields, instead of treating users.id as every role table’s primary key. 

Citizen report creation now maps the authenticated users.id to the current citizens.id, assigns the report to an existing admin row, and inserts through the current reports table fields. 

userProfile/UserProfile references were removed from the codebase; backend/src/types/storage.types.ts no longer exports the obsolete alias. 

Demo Data
No startup seed was added. The startup path still leaves seed execution commented out, and normal application startup registers API routers without running seed/reset logic. 

Existing Supabase demo data reaches the frontend through the real flow:

frontend React Query hook

backend API route

controller

storage service

Drizzle query against current tables

API envelope/JSON response

frontend rendering

Report listing uses Drizzle-backed storage with Redis caching and returns current Supabase rows through /api/reports. 

Citizen/contractor/admin scoped report data is now resolved through current role tables before querying reports. 

Request Flow
Fresh Visitor / No Stored Session
App checks local restore marker before enabling /api/auth/user.

If no marker exists, auth restoration query is disabled.

User sees auth/role login flow.

No protected dashboard/admin polling is mounted.

This preserves the existing auth restoration design, where useCurrentUser only reads the shared /api/auth/user cache and does not fire a separate profile request. 

Login / Signup
Frontend posts credentials to /api/auth/login or /api/auth/signup.

Backend creates Redis session and sets HttpOnly cookie.

Frontend seeds the /api/auth/user React Query cache directly.

Authenticated app renders based on cached current user/profile data.

Authenticated App
/api/auth/user is the identity/profile source.

Role-specific routes and nav links are rendered from the cached user role.

Admin routes are conditionally mounted only for admins. 

Admin navigation links are shown only to admins. 

Protected Query / Polling Flow
Data queries use apiJson for parsed JSON/envelope unwrapping.

API failures throw ApiStatusError with real HTTP status.

Polling checks stop on 401, 403, and 429. 

Admin map, transparency analytics, and admin flags are enabled only for admin state. 

CV/Cost Flow
Final flow after this change:

Citizen creates report.

Backend stores report through current citizens/admins/reports model. 

Admin updates report status to Admin Verified.

Backend stores normalized DB status and returns display status. 

Admin verification invokes ensureReportCostEstimation. 

The cost pipeline first reuses an existing saved estimate if one exists. 

If no estimate exists, it reuses existing component extraction, pricing, and cost-estimation storage. 

Citizen images are not sent to CV before admin verification by this integration. The automatic verification path uses existing report text/type/impact with component extraction and pricing; the existing manual cost-estimation step endpoints remain available for admin-initiated image analysis after verification.

Tests
✅ git diff --check

✅ rg -n "userProfile|UserProfile|/api/users|api\\.users|useUpdateRole|getUserProfile|req\\.query\\s*=" backend frontend shared -S || true

✅ rg -n "seedDatabase\\(|seedDatabase|db\\.delete\\(|app\\.use\\(\"/api/users|user.router|req\\.query\\s*=" backend/src frontend/src shared -S || true

⚠️ npm run check — blocked by environment/dependency state. Initial run exposed deprecated baseUrl; I added ignoreDeprecations: "6.0" to keep the configured TypeScript version usable, but the next run failed because node_modules is incomplete and package/type modules such as express, drizzle-orm, React types, and Node types are unavailable. 

⚠️ npm install — blocked by npm registry access: 403 Forbidden - GET https://registry.npmjs.org/@supabase%2fserver.

⚠️ npx --yes --package typescript@5.6.3 tsc --noEmit --pretty false — blocked by npm registry access: 403 Forbidden - GET https://registry.npmjs.org/typescript.

⚠️ npm run build — blocked because cross-env/tsx are missing from incomplete node_modules.

Remaining Issues
PR creation is blocked in this environment: no make_pr tool is exposed, and gh pr create failed because GitHub CLI is not authenticated.

Full typecheck/build verification is blocked until dependencies can be installed or a complete node_modules is provided.

Manual browser verification against Supabase/Redis was not possible in this non-interactive environment, but the code paths now use backend APIs, Drizzle storage, and current schema tables rather than frontend-only demo data or direct frontend database access.