Public Ledger Diagnosis
Root cause 1: /public-ledger was using authenticated report/flag/bid hooks for a public page, including per-report bid requests to protected endpoints such as /api/reports/:id/bids, which caused 403s and could destabilize rendering. The page now uses a dedicated public ledger query and no longer calls protected bid APIs from the Public Ledger page. 

Root cause 2: bid response parsing and bid data assumptions were unsafe for the Public Ledger because the backend bid APIs are role-protected and return an API envelope, while the page treated failures as empty arrays and treated bid data as directly renderable. The bid table flow was removed from Public Ledger rather than weakening authorization. 

Root cause 3: ledger verification sorted UUID report IDs with numeric subtraction, which is invalid for the current UUID data model and could produce incorrect chain verification behavior. Verification now sorts by timestamp/createdAt and uses UUID-safe string tie-breaking. 

Root cause 4: verification/API failures were not clearly separated from actual invalid-ledger results, allowing “Tampering Detected” to be shown for non-tampering failures. The page now shows a separate “verification unavailable” warning and only renders “Tampering Detected” when verification returns isValid: false. 

Root cause 5: rendering paths lacked robust empty/error/null/date handling. The Public Ledger now handles loading, API failure, empty ledger data, invalid dates, and empty activity timelines without white-screening. 

Fixes
Added a dedicated public-safe backend route at /api/public-ledger that returns only the Public Ledger’s directly required report and flag-count data through the backend, without requiring authentication or bid access. 

Added the getPublicLedger controller to fetch the existing report list and aggregate flag counts from storage in one public ledger payload. 

Added a shared route entry for /api/public-ledger and a typed usePublicLedger hook so the frontend no longer depends on /api/reports, /api/flags/counts, or /api/reports/:id/bids for the Public Ledger page. 

Typed blockchain verification responses as { isValid, invalidBlocks }, making invalid-block handling explicit and avoiding unsafe response assumptions. 

Updated Public Ledger rendering to:

compute trust score safely from available public data. 

guard invalid/missing dates. 

show explicit load and API-error states. 

show verification failures separately from true ledger tampering. 

render empty table/timeline states. 

Replaced the protected bid ledger table with a public contractor-assignment/milestone explanation, preserving authorization instead of weakening /bids. 

Fixed blockchain verification for UUID-backed reports and added basic hash-presence/previous-link validation so “Tampering Detected” reflects actual invalid ledger data. 

Verification
✅ rg "useBidsForReport|useMyBids|/api/reports/.*/bids|bidStatusStyles|Clock" frontend/src/pages/PublicLedger.tsx || true

Confirmed the Public Ledger page no longer calls the protected bid endpoints or imports the removed bid helpers.

⚠️ npm ci --no-audit --no-fund

Blocked by registry/environment access: @supabase/server returned 403 Forbidden, so dependencies could not be restored after the interrupted install attempt.

⚠️ npm run check

Blocked by missing/incomplete dependencies after install failure; TypeScript reported many missing modules such as express, zod, vite, and React types.

⚠️ npm run build

Blocked by missing dependencies; cross-env was not available because dependency installation could not complete.

⚠️ gh pr create --title "Fix public ledger flow" --body ...

Blocked by missing GitHub authentication: GitHub CLI requested gh auth login or GH_TOKEN.

Network Behavior
Public Ledger now requires:

GET /api/public-ledger for report + flag-count ledger data. 

GET /api/blockchain/verify for ledger integrity verification. 

Public Ledger no longer needs or calls:

GET /api/reports/:id/bids

GET /api/bids/mine

protected report/flag endpoints for initial public rendering.

Console / Runtime Behavior
The Public Ledger render path now avoids throwing on missing report arrays, missing flag counts, missing/invalid dates, verification errors, and empty datasets. 
