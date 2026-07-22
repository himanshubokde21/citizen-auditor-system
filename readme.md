# CivicAudit
### Blockchain-Based Civic Transparency Platform

![License](https://img.shields.io/badge/license-MIT-green)
![Status](https://img.shields.io/badge/status-active-success)
![Stack](https://img.shields.io/badge/stack-React%20%7C%20Express%20%7C%20PostgreSQL-blue)
![AI](https://img.shields.io/badge/AI-Google%20Gemini-orange)
![Currency](https://img.shields.io/badge/currency-Indian%20Rupee%20%E2%82%B9-informational)

---

## Overview

**CivicAudit** is a civic transparency platform that improves accountability in public infrastructure projects across India. It connects **Citizens, Contractors, and Government Administrators** through a unified dashboard — tracking civic issues from initial report submission all the way to project completion and public audit.

The platform combines **AI-powered analysis**, **SHA-256 blockchain-style audit trails**, **multilingual support**, and **real-time public transparency dashboards** to ensure government infrastructure projects stay honest and trackable.

---

## Features

### Citizen Reporting
- Submit civic complaints (broken roads, water leakage, garbage, street lights, sewage, etc.)
- AI-assisted report generation from free-form text prompts
- Multilingual submission — reports in Hindi, Marathi, Bengali, Tamil, Telugu, and 18 other Indian languages are auto-detected and translated to English on submission
- All reports are geo-tagged and hashed into a blockchain chain

### AI-Powered Analysis
- **Report generation**: Citizens describe an issue in plain language; AI structures it into a standardised complaint form
- **Budget estimation**: Admins trigger AI-based cost breakdowns (material cost, labour cost, components) in Indian Rupees with realistic market rates
- **Language detection & translation**: Powered by Google Gemini with Unicode script detection as a fast first pass
- **Sequential API key rotation**: Three `COMPONENT_EXTRACTION_API` keys rotate automatically when a quota limit is hit — no downtime, no manual switching

### Blockchain Audit Trail
- Every report is linked via **SHA-256 hash chaining** (`previousHash` → `currentHash`)
- Tamper-resistant — any modification breaks the chain and is detected instantly
- `/api/blockchain/verify` endpoint returns chain validity and lists any broken blocks

### Contract Marketplace
- Admin allocates a budget and publishes a contract
- Contractors submit competitive bids (bid amount + estimated completion time)
- Admin reviews bids and accepts one — automatically updating the report status and recording inflation percentage
- Direct assignments (no bids) are flagged as potential corruption signals

### Transparency Dashboard
- Combines static historical projects with live report-derived data
- Shows per-project: estimated budget, final cost, inflation %, delay in days
- Per-contractor and per-admin performance stats (avg delay, avg inflation)
- All figures in Indian Rupees (₹)

### Whistleblower & Flag System
- Citizens can flag any active report under categories: Budget Inflation, Contractor Collusion, Bribe Suspected, Work Not Done, Poor Quality, Other
- Flags with budget inflation > 10% automatically escalate the report to "Under Investigation"
- Admins can approve (→ Cancelled) or dismiss (→ restores pre-flag status) each flag
- Citizens cannot double-flag the same report

### Anti-Corruption Monitor (Admin)
- Trust Score (0–100) calculated from flag frequency, direct assignments, and single-bid contracts
- Flagged reports ranked by flag count and top category
- Contractor concentration analysis — identifies if one contractor is winning disproportionately
- Single-bid contract detection

### Report Card & Public Ledger
- Full blockchain ledger view with hash chain visualisation
- Public trust score display
- Citizen feedback and star ratings on completed projects

---

## Project Structure

```
civicaudit/
├── backend/
│   └── src/
│       ├── config/          # Environment config
│       ├── constants/       # Inflation thresholds, department maps
│       ├── controllers/     # Route handlers (user, report, bid, admin, transparency, flag)
│       ├── db/
│       │   ├── index.ts     # Drizzle + pg pool
│       │   ├── seed.ts      # Demo data seeder
│       │   └── schemas/     # Per-domain schema re-exports
│       ├── middlewares/     # Auth, request logger, error handler
│       ├── replit_integrations/auth/  # OpenID Connect + session
│       ├── routes/          # Express routers per domain
│       ├── services/
│       │   ├── ai.service.ts        # Gemini client with key rotation
│       │   ├── translate.service.ts # Language detection + translation
│       │   └── storage.service.ts   # Full DatabaseStorage implementation
│       ├── types/           # Shared TypeScript types
│       ├── utils/           # Logger, SHA-256 hash helper
│       ├── app.ts           # Express app factory
│       ├── index.ts         # Server entry point
│       └── vite.ts          # Vite dev-server integration
│
├── frontend/
│   └── src/
│       ├── components/      # shadcn UI + custom components
│       ├── contexts/        # Auth context
│       ├── hooks/           # Custom React hooks
│       ├── lib/             # Query client, utils
│       └── pages/           # Dashboard, Reports, Admin, Transparency, etc.
│
├── backend/shared/
│   ├── schema.ts            # Drizzle table definitions + Zod schemas
│   ├── routes.ts            # Typed API route contracts
│   └── models/              # Auth + chat models
│
├── script/
│   └── build.ts             # esbuild + Vite production build
│
├── drizzle.config.ts
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query v5, Wouter, Recharts, Framer Motion, MapLibre GL |
| Backend | Node.js, Express 5, TypeScript, tsx |
| Database | PostgreSQL, Drizzle ORM, drizzle-zod |
| AI | Google Gemini 2.5 Flash (report generation, budget estimation, translation) |
| Auth | Replit OpenID Connect, express-session, connect-pg-simple |
| Blockchain | SHA-256 hash chaining (crypto, built-in) |
| Build | Vite 7 (frontend), esbuild (backend bundle) |

---

## API Key Rotation

AI calls use three `COMPONENT_EXTRACTION_API` keys with automatic sequential failover:

```
COMPONENT_EXTRACTION_API_1  ← active by default
COMPONENT_EXTRACTION_API_2  ← used when key 1 quota exhausted
COMPONENT_EXTRACTION_API_3  ← used when key 2 quota exhausted
```

When a quota/rate-limit error is detected on the active key, the service switches to the next key and retries the request in the same call — transparent to the user.

---

## User Roles

| Role | Capabilities |
|---|---|
| **Citizen** | Submit reports, view public ledger, bid tracking, submit feedback, raise whistleblower flags |
| **Contractor** | Browse open contracts, submit bids, update work progress |
| **Admin** | Verify reports, AI budget estimation, allocate budgets, accept bids, manage flags, view anti-corruption monitor |

---

## Demo Workflow

1. Citizen submits a civic issue (in any Indian language)
2. AI structures the report; language is auto-translated
3. Admin verifies → runs AI budget estimate → allocates budget
4. Contract goes live on the marketplace
5. Contractors submit competitive bids
6. Admin accepts the best bid → contractor is assigned
7. Contractor updates work progress
8. Work completed → citizen submits feedback and rating
9. Full record is hashed into the public blockchain ledger

---

## Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Express session signing secret |
| `GOOGLE_API_KEY` | Gemini API key (translation & language detection) |
| `COMPONENT_EXTRACTION_API_1` | Gemini key 1 (report generation, budget estimation) |
| `COMPONENT_EXTRACTION_API_2` | Gemini key 2 (failover) |
| `COMPONENT_EXTRACTION_API_3` | Gemini key 3 (failover) |
| `REPL_ID` | Set automatically by Replit (OpenID Connect) |

---

## Running Locally

```bash
# Install dependencies
npm install

# Push database schema
npm run db:push

# Start development server (backend + frontend on port 5000)
npm run dev

# Production build
npm run build
npm run start
```

---

## Roadmap

- Real on-chain blockchain integration (Ethereum / Hyperledger)
- Mobile app for citizen reporting
- ML-based anomaly detection for corruption patterns
- Government open-data API integrations
- SMS/WhatsApp notifications for report status updates
