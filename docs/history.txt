# Citizen Auditor System — Project History & Context

You are continuing development of an existing project called:

Citizen Auditor System / CivicAudit

This is a full-stack civic auditing platform connecting:
- Citizens
- Contractors
- Government Administrators

The goal is to allow citizens to report civic issues, admins to verify/manage them, contractors to handle assigned work, and the system to maintain transparent/auditable records.

IMPORTANT:
This is an existing project. Do not assume a greenfield architecture.
Inspect the repository before making architectural changes.

---

# 1. Technology Stack

Frontend:
- React
- Vite
- TypeScript
- React Query
- MUI/Tailwind-style UI components where already used

Backend:
- Node.js
- Express
- TypeScript
- Drizzle ORM
- PostgreSQL
- Redis
- Zod
- Cookie-based authentication/session system

Other:
- AI services
- CV/image analysis
- Map/geospatial functionality
- SHA-256 based audit trail/blockchain-style verification

---

# 2. Repository Structure

The backend is primarily under:

backend/src/

Important areas include:

backend/src/auth/
backend/src/cache/
backend/src/config/
backend/src/controllers/
backend/src/db/
backend/src/graphql/
backend/src/middlewares/
backend/src/routes/
backend/src/services/
backend/src/types/
backend/src/utils/
backend/src/zod/

Frontend:

frontend/

Shared types/schema/routes:

shared/

The exact structure may have changed, so always inspect the repository before assuming a file exists.

---

# 3. Architecture Style

We prefer clear separation of responsibilities.

Backend routing style:

routes
   ↓
controllers
   ↓
services
   ↓
database/cache/external services

Routes should primarily configure endpoints and middleware.

Business logic belongs in controllers/services rather than putting large logic directly inside route registration.

---

# 4. Authentication Architecture

The authentication system uses:

PostgreSQL
+
Redis session storage
+
HttpOnly cookie

The intended session flow is:

Login
 ↓
Verify credentials
 ↓
Generate random session ID
 ↓
Redis:
session:<randomSessionId> → userId
 ↓
Set HttpOnly cookie containing random session ID
 ↓
Frontend authenticated

The browser should NOT store the user ID directly as the authentication credential.

Redis session TTL is currently intended to be approximately 3 days.

Logout:

Browser
 ↓
logout endpoint
 ↓
delete Redis session
 ↓
clear cookie
 ↓
clear frontend auth state

---

# 5. Password Authentication

Passwords use scrypt.

Hash format is conceptually:

scheme:salt:derivedKey

Verification:
- extract salt and stored derived key
- derive a key from submitted password
- compare derived key with stored key
- timingSafeEqual is preferred for the final comparison

Do not replace this architecture unless there is a specific reason.

---

# 6. Redis

Redis is used for:
- authentication sessions
- short-lived caching

There is an abstraction:

ICache
 ↓
RedisCache
or
MemoryCache fallback

Redis is currently hosted using Upstash.

The application uses ioredis with the Upstash TCP/Redis connection.

The connection URL is a `rediss://...` URL.

Do not switch to Upstash REST unless there is a specific architectural reason; the existing implementation uses ioredis.

Important Redis lesson discovered during development:

Redis errors must NOT be swallowed.

Bad:

client.on("error", () => {});

Prefer logging the actual error during development.

---

# 7. Authentication Frontend Problem We Were Debugging

One major problem was that the frontend was calling:

GET /api/auth/user

before the user had selected Citizen / Contractor / Admin and before login/signup.

This produced:

401 Unauthorized

on the public role-selection page.

We determined that this is not necessarily a backend authentication bug.

The real issue is frontend request lifecycle/auth initialization.

The intended public flow is:

Application opens
 ↓
Role selection
 ↓
Citizen / Contractor / Admin
 ↓
Login / Signup
 ↓
Authentication
 ↓
Authenticated application

The public page should not depend on authenticated APIs.

---

# 8. Another Profile Problem

The frontend also calls:

GET /api/users/me

through:

use-user-profile.ts

This created another request dependency after authentication.

The project currently has two concepts:

GET /api/auth/user
→ authentication identity/session restoration

GET /api/users/me
→ extended profile information

However, `/api/users/me` was discovered to be referenced by the frontend but not properly registered in the backend at that point.

Do not blindly keep both endpoints.

Decide whether:
1. `/api/auth/user` already provides enough user/profile information, or
2. `/api/users/me` should be a separate profile endpoint.

There must be a clear separation and no redundant requests.

---

# 9. Frontend Authentication State

The intended state machine is:

UNKNOWN / INITIALIZING
        ↓
AUTHENTICATED
        OR
UNAUTHENTICATED

Then:

UNAUTHENTICATED
 ↓
Role selected
 ↓
Login / Signup
 ↓
AUTHENTICATED
 ↓
Role-specific application

A 401 during session restoration means:

UNAUTHENTICATED

It must NOT mean:

retry → retry → retry → retry

No infinite authentication request loops.

---

# 10. Role-Based Application

There are three roles:

Citizen
Contractor
Admin

Role selection before authentication is UI state only.

Citizen APIs should only execute after:
- authentication exists
- citizen role is known

Contractor APIs should only execute after:
- authentication exists
- contractor role is known

Admin APIs/polling should only execute after:
- authentication exists
- admin role is known
- admin page requires the data

Do not mount all role-specific queries globally.

React Query `enabled` conditions should be used where appropriate.

---

# 11. Known Request Problems

We have been auditing the entire frontend request lifecycle rather than fixing individual 401/500 errors.

Important requests already observed:

GET /api/auth/user
GET /api/users/me
POST /api/auth/login

We also identified possible issues involving:
- duplicate user/profile requests
- premature protected requests
- React Query retry/refetch behavior
- role-specific queries running too early
- admin polling
- logout leaving protected components mounted
- API response parsing
- frontend/backend endpoint mismatches

The goal is:

NOT:
"hide the error"

Instead:

Fix the underlying request dependency/lifecycle.

---

# 12. Admin Polling

Admin pages contain polling such as:
- admin flags
- admin reports/map
- transparency analytics

Polling must only happen when:
- authenticated
- correct role
- relevant page/component is active

Polling should stop/back off on:
- 401
- 403
- 429

It must never create an error loop.

---

# 13. API Response Issue

There was also an identified issue where:

apiRequest()

returns a raw Response,

while some components treat it as if it were already parsed JSON.

For example, some callers use:

response.json()

while other code expects:

response.data

This needs to be made consistent.

Do not blindly cast responses to `any` to hide the problem.

---

# 14. Civic Report Flow

The intended report lifecycle is:

Citizen
 ↓
Create report
 ↓
Upload/provide image evidence
 ↓
Store report/image
 ↓
Admin receives report
 ↓
Admin verifies report
 ↓
Approved / Rejected

IMPORTANT:

Citizen-uploaded images must NOT be sent to the CV model before admin verification.

The image is evidence until the admin approves the report.

---

# 15. CV Architecture

We decided to use multiple CV models/services based on report type.

Intended flow:

Admin approves report
 ↓
CV Router / Dispatcher
 ↓
Determine report type
 ↓
Call specific CV service
 ↓
Analyze image
 ↓
Return structured CV result

Example:

pothole
 → pothole CV model

garbage
 → garbage CV model

road damage
 → road-damage CV model

The purpose of this design is simplicity and separation.

CV services should only handle image analysis.

They should NOT:
- calculate final cost
- determine business pricing
- manage authentication
- manage Redis sessions
- directly manage report lifecycle

---

# 16. Material + Cost Flow

After CV analysis:

CV result
 ↓
Report type
 ↓
Material configuration
 ↓
Redis cache
 ↓
cache hit → materials
cache miss → PostgreSQL → Redis
 ↓
Cost Engine
 ↓
Final estimated cost

Material cache target TTL:
10 minutes.

Materials remain durable data in PostgreSQL.

Redis stores compact cached material/configuration data.

The cost engine handles business/pricing logic.

---

# 17. Intended CV Structure

Keep the CV architecture simple and modular.

Conceptually:

cv/
├── router/
│   └── dispatcher.ts
├── services/
│   ├── pothole/
│   ├── garbage/
│   └── road_damage/
├── models/
└── README.md

Do not over-engineer it.

First make the functional pipeline correct.

Then optimize performance.

---

# 18. Cost Estimation Problem

The frontend currently references endpoints similar to:

POST /api/cost-estimation/step/vision

POST /api/cost-estimation/step/components

POST /api/cost-estimation/step/pricing-and-save/:id

At the time of the project audit, matching backend routes were not properly registered.

This needs to be reconciled with the actual repository.

Do not create arbitrary duplicate endpoints.

Trace:
frontend
→ route
→ controller
→ service
→ database/cache

and make the ownership clear.

---

# 19. Important HTTP Semantics

Expected behavior:

401
→ user is not authenticated
→ clear/transition auth state
→ do not retry endlessly

403
→ authenticated but insufficient permissions
→ keep user authenticated
→ show permission error

429
→ rate limited
→ no aggressive retry/polling

500
→ backend failure
→ show recoverable error
→ do not assume logout

Network failure
→ connection problem
→ do not automatically assume unauthenticated

---

# 20. Current Development Strategy

We recently generated:

PROJECT_FLOW.md

This is the current source of truth for:
- architecture
- request lifecycle
- authentication
- role gating
- profile flow
- CV flow
- cost estimation
- known implementation mismatches

READ PROJECT_FLOW.md BEFORE MAKING ARCHITECTURAL CHANGES.

It contains a detailed request dependency graph and a list of known problems.

Do not replace it with your own assumptions.

---

# 21. Current Priority

The immediate priority is NOT CV optimization.

The priority is:

PHASE 1
Authentication + frontend request lifecycle

PHASE 2
Profile architecture

PHASE 3
API correctness

PHASE 4
Admin polling

PHASE 5
CV/cost architecture

PHASE 6
Performance optimization

Correctness comes before optimization.

---

# 22. How You Should Work

Before modifying code:

1. Read PROJECT_FLOW.md.
2. Inspect the repository.
3. Trace the actual implementation.
4. Identify the root cause.
5. Explain what you intend to change.
6. Make the smallest architectural change that solves the problem.
7. Run typecheck/tests.
8. Inspect the resulting request flow.
9. Report what changed.

Do NOT:
- blindly rewrite the authentication system
- introduce unnecessary libraries
- hide errors
- use `any` to bypass type problems
- redesign unrelated UI
- create duplicate endpoints
- over-engineer the CV system
- optimize before correctness
- assume an endpoint exists without checking the backend
- assume a frontend request is valid simply because it currently exists

The existing repository is the implementation.
PROJECT_FLOW.md is the intended architecture.
When they differ, identify the difference and fix it deliberately.