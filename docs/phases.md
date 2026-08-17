Phase Audit
Phase 1 — Authentication & Frontend Request Flow
Status: PARTIALLY COMPLETE

Evidence:

The documented Phase 1 requirements are to prevent public-page protected requests, fix session restoration, prevent repeated /api/auth/user, treat 401 as unauthenticated without retry loops, establish authenticated state directly after login/signup, gate role-specific queries, stop protected polling after logout, and resolve duplicate /api/auth/user and /api/users/me behavior. 

The current auth hook only restores the session when restoreSession is true, uses /api/auth/user as the React Query key, disables retries, and converts 401 from /api/auth/user into null while clearing the local restore marker. 

Login/signup directly seed the auth query cache with the returned user, which supports immediate authenticated state without requiring a second auth fetch. 

Logout clears the React Query cache and sets the auth query to null, which helps stop protected queries after logout. 

The app no longer renders the authenticated app when useAuth has no user; unauthenticated users are sent to AuthPage. 

useCurrentUser no longer calls /api/users/me; it reuses the /api/auth/user query key and maps that cached auth user into { user, profile }. It is explicitly disabled, so it does not independently trigger a profile/auth request. 

Role-specific dashboard queries are gated by role booleans: admin/contractor use all reports, citizen uses my reports, admin-only flags are enabled only for admin. 

However, some protected routes/pages still mount role-inappropriate or ungated protected requests after authentication. For example, /transparency is exposed to all authenticated roles in the router, while the Phase 4 requirement says admin polling must not run on public/citizen/contractor pages. 

The previously identified runtime issue is not fixed: validateRequest still assigns directly to req.query, which can cause TypeError: Cannot set property query of #<IncomingMessage> which has only a getter. 

Missing work:

Fix validateRequest so parsed query data is not assigned directly to req.query.

Re-check all protected queries and pages for authenticated + role gating, especially globally accessible authenticated routes like /transparency.

Add a small reusable way to gate protected queries based on auth/role, rather than relying on every page to remember the correct enabled expression.

Verify the request lifecycle manually or with tests after implementation.

Phase 2 — Profile
Status: PARTIALLY COMPLETE

Evidence:

The documentation says the project should choose either /api/auth/user as the user/profile source or a separate /api/users/me, and must not maintain two endpoints doing the same thing. 

The frontend has effectively chosen /api/auth/user as the source of truth: useCurrentUser uses AUTH_USER_QUERY_KEY, calls fetchAuthUser, is disabled by default, and derives { user, profile } from that auth user. 

The backend still registers /api/users/me, and it returns the same user/profile data from req.users. This duplicates the same user/profile responsibility even though the frontend no longer needs it. 

shared/routes.ts still advertises /api/users/me and even an unimplemented /api/users/role endpoint. 

useUpdateRole is a frontend mutation that validates role with Zod but always throws because the backend does not support role updates. 

Missing work:

Decide formally in code that /api/auth/user is the single frontend profile/auth identity source.

Remove or deprecate unused duplicate /api/users/me routing and stale route constants only if no remaining runtime code depends on them.

Address the stale /api/users/role route constant and useUpdateRole behavior. Since current auth signup/login includes role selection, likely this should not be exposed as an active profile-update path unless required by the UI.

Preserve Zod validation where validation is still relevant.

Phase 3 — API Correctness
Status: PARTIALLY COMPLETE

Evidence:

The Phase 3 requirements are to fix raw Response vs parsed JSON issues, inconsistent 401/403 behavior, and frontend/backend endpoint mismatches. 

The project has an apiJson helper that parses and unwraps API envelopes, and a separate apiRequest helper that intentionally returns a raw Response. 

Some hooks use apiJson and return parsed payloads, such as report list hooks. 

Many mutations still call apiRequest, then manually check res.ok and return res.json(), resulting in inconsistent caller behavior and mixed raw/envelope handling. 

The default query function throws on 401 and has retries disabled globally, which prevents retry loops but does not distinguish auth loss from authorization denial for non-auth queries. 

Backend admin routes are protected only by isAuthenticated; role checks appear to be enforced in controllers rather than at route level. The route layer itself does not express 403 semantics. 

shared/routes.ts includes /api/users/role, but I did not find a matching backend route in backend/src/routes/user.router.ts. 

The validation middleware bug is also an API correctness blocker because almost every Zod-validated route that parses query can hit the req.query setter issue. 

Missing work:

Fix the Zod query parsing runtime error.

Standardize frontend API helpers so data-returning hooks/mutations parse JSON consistently while still allowing raw response access only where status-specific handling is needed.

Remove or fix stale frontend/shared endpoint definitions that do not exist on the backend.

Confirm 401 means unauthenticated/session invalid and 403 means authenticated but role-forbidden, especially admin-only operations.

Phase 4 — Admin Polling
Status: PARTIALLY COMPLETE

Evidence:

Phase 4 requires admin polling to run only for authenticated admins, stop on logout, stop/back off on 401/403/429, and not run on public/citizen/contractor pages. 

Dashboard admin flag polling is gated by isAdmin; useAdminFlags polls only when enabled is true. 

The admin map page polls /api/reports every 30 seconds without local role/auth gating inside the page. It is only protected by the route being conditionally registered for admins. 

The transparency analytics page polls three endpoints every 30 seconds with no auth/role gating. 

/transparency is routed for all authenticated users, not admin-only. 

The polling queries do not implement stop/backoff behavior for 401/403/429 beyond global retry: false; refetchInterval remains configured. 

Missing work:

Gate all admin/operational polling on authenticated admin state, not just route visibility.

Decide whether /transparency is public, all-authenticated, or admin-only. If it remains authenticated-admin operational polling, gate it as admin-only.

Stop or disable polling on 401/403/429 responses rather than continuing the interval.

Confirm logout clears active polling queries in real navigation/session flow.

Phase 5 — CV & Cost Architecture
Status: PARTIALLY COMPLETE**

Evidence:

The intended Phase 5 architecture is: admin verifies report → CV dispatcher → report type → specific CV service → CV result → material cache/DB → cost engine. 

There is an admin-only cost-estimation controller split into explicit steps: vision, components, then pricing/save. 

The vision service has report-type-specific prompt dispatch inside buildPrompt, covering water, sewage/drainage, street light/electrical, garbage/sanitation, bridge/flyover, and default road damage. 

Component extraction uses DB-backed materials based on normalized complaint type and severity. 

Pricing is separated into a cost calculation step and saves the result after components exist. 

However, I did not find evidence that this pipeline is automatically tied to “admin verifies report” in the report status update flow. The current Phase 5 requirement specifically starts at admin verification, while the inspected cost architecture appears exposed as separate cost-estimation steps. 

Missing work:

Inspect and, if needed, connect the admin verification/status transition to the CV/cost pipeline without over-engineering.

Confirm whether “specific CV service” means the existing prompt dispatcher is sufficient or whether separate service modules are expected by the intended architecture.

Add/adjust tests or manual verification around admin verification triggering the intended CV/cost sequence.

Phase 6 — Verification & Optimization
Status: NOT IMPLEMENTED

Evidence:

Phase 6 requires manually and/or programmatically verifying ten request/session/role/error flows, including fresh visitor zero protected requests, role-specific login flows, refresh behavior, logout, invalid credentials, wrong role, profile request duplication, and server failure behavior. 

I did not find dedicated verification artifacts or tests for these flows during this audit.

Current code still has unresolved issues that would make Phase 6 fail, especially the Zod req.query runtime error, duplicate profile endpoint surface area, and ungated polling on TransparencyAnalytics. 

Missing work:

After implementation of incomplete Phases 1–5, run typecheck/build and verify the ten Phase 6 flows.

Add lightweight automated checks where feasible; otherwise document manual request sequences clearly.

Do not optimize until correctness is verified.

Implementation Plan
Only incomplete phases/components are included below.

Phase 1 — Authentication & Frontend Request Flow
Fix backend/src/zod/validate.middleware.ts so query validation does not assign directly to req.query.

Re-inspect authenticated route rendering and protected query hooks after the middleware fix.

Add minimal role/auth gating where protected queries can currently run without sufficient state.

Preserve the existing auth cache/session approach because it already prevents unnecessary initial /api/auth/user calls when no stored auth marker exists.

Phase 2 — Profile
Keep /api/auth/user as the frontend’s single user/profile source because the current frontend already uses it that way.

Remove or make inert the duplicate /api/users/me path only if repo-wide references confirm it is unused.

Remove stale shared route constants for unsupported profile update routes if no code depends on them.

Keep Zod validation and avoid adding a role-update workaround unless the backend architecture explicitly supports it.

Phase 3 — API Correctness
Standardize response parsing where mutations currently mix raw Response and parsed JSON unnecessarily.

Keep raw Response only for call sites that genuinely need status-specific branching.

Remove or correct frontend/shared route constants that point to missing backend endpoints.

Ensure backend returns 401 for unauthenticated and 403 for authenticated-but-forbidden cases.

Phase 4 — Admin Polling
Gate AdminMap polling by authenticated admin role, not only by conditional route registration.

Gate or reclassify TransparencyAnalytics polling. If it is admin-only operational transparency, restrict route/query execution to admins.

Add polling stop/backoff behavior for 401/403/429.

Confirm logout clears polling queries and no intervals continue after auth state is cleared.

Phase 5 — CV & Cost Architecture
Inspect report.controller status-update/verification code path.

If admin verification does not trigger the existing CV/components/pricing flow, add the minimal integration point.

Reuse existing vision.service, component-extraction.service, pricing service, and cost-estimation storage; do not rewrite the CV/cost architecture.

Avoid automatic database seeding or destructive database changes.

Phase 6 — Verification & Optimization
Run typecheck/build after implementation.

Verify all ten documented request flows.

Document exact request flow before/after where feasible.

Only consider optimization after correctness passes.

Inspection Commands Used
✅ pwd && find .. -name AGENTS.md -print

✅ sed -n '1,260p' docs/history.txt

✅ sed -n '1,320p' docs/prompt.txt

⚠️ sed -n '1,240p' docs/HISTORY.md — warning: file does not exist under the requested name.

⚠️ sed -n '1,260p' docs/CODEX_PROMPT.md — warning: file does not exist under the requested name.

⚠️ sed -n '1,320p' PROJECT_FLOW.md — warning: file does not exist in the repository.

✅ find /workspace/citizen-auditor-system -maxdepth 5 -type f | rg -n "PROJECT_FLOW|flow|FLOW|project"

✅ find . -maxdepth 3 -type d | sort | sed -n '1,220p'

✅ rg -n "auth/user|users/me|useAuth|use-user-profile|setInterval|refetchInterval|poll|validate.middleware|query =|request\\(|apiRequest|fetch\\(" backend frontend shared -S

✅ sed -n '1,220p' frontend/src/hooks/use-auth.ts && sed -n '1,140p' frontend/src/App.tsx && sed -n '1,180p' frontend/src/hooks/use-user-profile.ts

✅ sed -n '1,220p' backend/src/auth/routes.ts && sed -n '1,220p' backend/src/routes/user.routes.ts 2>/dev/null || true && sed -n '1,120p' backend/src/zod/validate.middleware.ts

✅ find backend/src -maxdepth 3 -type f | sort | sed -n '1,220p'

✅ find frontend/src -maxdepth 3 -type f | sort | sed -n '1,260p'

✅ sed -n '1,260p' backend/src/auth/auth.service.ts && sed -n '1,220p' backend/src/middlewares/auth.middleware.ts && sed -n '1,220p' backend/src/app.ts

✅ sed -n '1,470p' frontend/src/hooks/use-reports.ts

✅ sed -n '1,260p' backend/src/controllers/cost-estimation.controller.ts && sed -n '1,240p' backend/src/services/vision.service.ts && sed -n '1,180p' backend/src/services/component-extraction.service.ts

✅ sed -n '1,220p' frontend/src/pages/Dashboard.tsx && sed -n '1,120p' frontend/src/pages/ContractMarketplace.tsx && sed -n '1,170p' frontend/src/pages/AdminMap.tsx && sed -n '1,170p' frontend/src/pages/TransparencyAnalytics.tsx

✅ sed -n '1,260p' backend/src/routes/user.router.ts && sed -n '1,260p' backend/src/routes/report.router.ts && sed -n '1,220p' backend/src/routes/admin.router.ts

✅ sed -n '1,110p' frontend/src/lib/queryClient.ts && sed -n '1,220p' shared/routes.ts