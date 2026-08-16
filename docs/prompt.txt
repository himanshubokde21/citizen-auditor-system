Now implement the fixes from PROJECT_FLOW.md.

IMPORTANT:
Do this in phases and verify each phase before moving to the next.

PHASE 1 — Authentication and request flow

Fix only:
1. Public page must not trigger unnecessary protected API requests.
2. Fix useAuth/session restoration behavior.
3. Prevent repeated /api/auth/user requests.
4. 401 must transition to UNAUTHENTICATED without retry loops.
5. Login/signup must directly establish AUTHENTICATED state.
6. Ensure role-specific queries only execute after authentication + role are known.
7. Prevent protected queries/polling from running after logout.
8. Fix duplicate /api/auth/user and /api/users/me behavior.

Do NOT redesign the UI.
Do NOT touch CV/cost estimation yet.

After Phase 1:
- run typecheck
- run tests
- inspect all relevant frontend request hooks
- report the exact request sequence before and after

PHASE 2 — Profile

After Phase 1 is correct:

Decide based on the existing architecture whether:
A. /api/auth/user is sufficient as the authenticated user/profile source
OR
B. /api/users/me should be a separate profile endpoint.

Do not maintain two endpoints doing the same thing.

If /api/users/me is required:
- implement/register it properly
- protect it with authentication
- make frontend call it only after authentication
- cache it appropriately

PHASE 3 — API correctness

Fix:
- raw Response vs parsed JSON issue
- inconsistent 401/403 behavior
- incorrect frontend/backend endpoint mismatches

Do not modify unrelated functionality.

PHASE 4 — Admin polling

Fix polling so:
- admin polling only runs for authenticated admin
- polling stops on logout
- polling stops/backoffs on 401/403/429
- polling does not run on public/citizen/contractor pages

PHASE 5 — CV/COST

Only after authentication/request flow is stable:

Implement the intended separation:

Admin verifies report
        ↓
CV dispatcher
        ↓
report type
        ↓
specific CV service
        ↓
CV result
        ↓
material cache/DB
        ↓
cost engine

Do not over-engineer it.

PHASE 6 — Verification

After all changes:

Test these flows manually and/or with tests:

1. Fresh visitor
   → role selection
   → ZERO unnecessary authenticated API requests

2. Citizen
   → select Citizen
   → login
   → authenticated state
   → citizen APIs only

3. Contractor
   → select Contractor
   → login
   → contractor APIs only

4. Admin
   → select Admin
   → login
   → admin APIs/polling only

5. Refresh authenticated page
   → one session restoration
   → no auth request loop

6. Logout
   → session cleared
   → auth state cleared
   → no protected request loop

7. Invalid credentials
   → 401
   → no retry loop

8. Wrong role
   → 403/appropriate error
   → user remains authenticated if applicable

9. Profile
   → exactly the intended profile request
   → no duplicate user/profile requests

10. Network/server failure
   → no infinite retry loop

For every phase, do not hide errors or suppress requests just to make the Network tab look clean.

Fix the underlying lifecycle/dependency problem.

At the end provide:

## Changes Made
## Request Flow Before
## Request Flow After
## Tests Performed
## Remaining Problems