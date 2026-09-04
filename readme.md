# CivicAudit — Citizen Auditor System
### Blockchain-Based Civic Transparency & Audit Platform

![License](https://img.shields.io/badge/license-MIT-green)
![Status](https://img.shields.io/badge/status-active-success)
![Stack](https://img.shields.io/badge/stack-React%20%7C%20Express%20%7C%20PostgreSQL-blue)
![AI](https://img.shields.io/badge/AI-Google%20Gemini-orange)
![Currency](https://img.shields.io/badge/currency-Indian%20Rupee%20%E2%82%B9-informational)

---

## Overview

**CivicAudit** (Citizen Auditor System) is a civic transparency platform that enhances accountability in public infrastructure projects across India. It seamlessly connects **Citizens, Contractors, and Government Administrators** through a unified dashboard — tracking civic issues from initial report submission all the way to project completion and public verification.

The platform integrates **AI-powered computer vision & component extraction**, **SHA-256 blockchain-style audit trails**, **multilingual reporting with automated translation**, **anti-corruption whistleblower monitoring**, and **public transparency dashboards** to ensure public infrastructure projects remain honest and auditable.

---

## Technical Architecture & Core Workflows

```text
Frontend (React 18 + Vite 7 + Wouter + TanStack Query v5)
    ↓ HTTPS / Cookie-authenticated JSON APIs
Backend API (Node.js + Express 5 + TypeScript + Zod)
    ↓ Controller orchestration & Middleware
Services (Auth, Storage, Vision, Component Extraction, Pricing, Translation)
    ↓
Data Stores & Services (PostgreSQL + Drizzle ORM | Upstash Redis | Google Gemini AI)
```

### Key Pillars
1. **Public Unauthenticated Ledger (`/api/public-ledger`, `/api/blockchain/verify`)**:
   Allows any member of the public to view verified civic projects, hash chain integrity, and trust scores without requiring login.
2. **Session Authentication & Scrypt Hashing**:
   Uses Redis session storage (`redis_session:<randomId>`), scrypt password derivation, and HttpOnly cookies.
3. **AI Vision & Cost Estimation Pipeline**:
   Triggered post-admin verification. Uses Google Gemini to perform issue-specific vision analysis (potholes, garbage, water leaks, road damage), matches components against database material catalogs, and computes cost estimates in Indian Rupees (₹).
4. **Multilingual Auto-Translation**:
   Supports Indian regional languages (Hindi, Marathi, Bengali, Tamil, Telugu, etc.) with automatic translation to English via Google Gemini, supported by a 3-key sequential rotation mechanism.
5. **Anti-Corruption & Whistleblower Engine**:
   Calculates trust scores (0–100) based on direct contractor assignments, single-bid contracts, and whistleblower flags. Reports flagged with >10% budget inflation automatically escalate to "Under Investigation".

---

## Project Structure

```text
civicaudit/
├── backend/
│   └── src/
│       ├── auth/            # Scrypt password hashing & session management
│       ├── cache/           # Upstash Redis client & memory LRU fallback
│       ├── config/          # Environment configuration
│       ├── constants/       # Inflation thresholds, department mappings
│       ├── controllers/     # Handlers (auth, reports, bids, flags, admin, transparency, cost-estimation)
│       ├── db/
│       │   ├── index.ts     # Drizzle ORM + pg connection pool
│       │   ├── seed.ts      # Data seeding scripts
│       │   └── schemas/     # Domain schemas (users, citizens, contractors, admins, reports, bids, flags)
│       ├── middlewares/     # Auth checks, Zod request validation, rate limits, error logger
│       ├── routes/          # Express domain routers
│       ├── services/
│       │   ├── ai.service.ts                 # Gemini client with sequential key rotation
│       │   ├── vision.service.ts             # Image analysis & issue classification
│       │   ├── component-extraction.service.ts # DB material lookup & quantity estimation
│       │   ├── pricing.service.ts            # Cost engine calculations (INR)
│       │   ├── translate.service.ts          # Language detection & auto-translation
│       │   └── storage/                      # Drizzle-backed database storage implementations
│       ├── types/           # TypeScript type definitions
│       ├── zod/             # Request schemas & validation middleware
│       ├── app.ts           # Express application setup
│       └── index.ts         # Server entry point
│
├── frontend/
│   └── src/
│       ├── components/      # shadcn/ui components, CostEstimationPanel, ReportCard, etc.
│       ├── contexts/        # AuthContext provider & state machine
│       ├── hooks/           # TanStack Query hooks (useAuth, useReports, usePublicLedger, etc.)
│       ├── lib/             # API helpers (apiJson, apiRequest, queryClient)
│       └── pages/           # AuthPage, Dashboard, CreateReport, AdminMap, PublicLedger, TransparencyAnalytics
│
├── shared/
│   ├── models/              # Shared data model interfaces
│   ├── routes.ts            # Type-safe API route declarations
│   └── schema.ts            # Drizzle table schemas & Zod definitions
│
├── docs/
│   ├── documents/           # Architectural specs, request flow documentation, & phase audits
│   ├── assets/              # Data model diagrams
│   └── images/              # Application screenshots & UI mockups
│
├── drizzle.config.ts        # Drizzle Kit configuration
├── vite.config.ts           # Vite frontend build configuration
├── tsconfig.json            # TypeScript compiler configuration
└── package.json             # Dependencies and scripts
```

---

## Documentation & Architecture Reference

The `docs/documents/` directory contains comprehensive guides detailing the repository design, request lifecycles, and implementation phases:

- 📘 **[project-flow.md](file:///d:/Projects,%20Code,%20practice/Citizen%20Auditor%20System/docs/documents/project-flow.md)**: **The primary source of truth** for repo architecture, request lifecycles, authentication state machine, role gating rules, and data flows.
- 📙 **[final-phase.md](file:///d:/Projects,%20Code,%20practice/Citizen%20Auditor%20System/docs/documents/final-phase.md)**: Summary of completed implementation phases, request gating, cost flow integration, and API correctness.
- 📕 **[report.md](file:///d:/Projects,%20Code,%20practice/Citizen%20Auditor%20System/docs/documents/report.md)**: Deep dive into civic report submission, image asset persistence, Zod validation, and role authorization.
- 📗 **[public-ledger.md](file:///d:/Projects,%20Code,%20practice/Citizen%20Auditor%20System/docs/documents/public-ledger.md)**: Architecture for the unauthenticated public ledger, tamper detection, and UUID hash verification.
- 📑 **[phases.md](file:///d:/Projects,%20Code,%20practice/Citizen%20Auditor%20System/docs/documents/phases.md)**: Detailed phase-by-phase implementation audit (Auth, Profile, API Correctness, Admin Polling, CV/Cost).
- 📜 **[history.md](file:///d:/Projects,%20Code,%20practice/Citizen%20Auditor%20System/docs/documents/history.md)**: Repository context, Redis session rules, scrypt auth details, and architectural guidelines.
- 📝 **[prompt.md](file:///d:/Projects,%20Code,%20practice/Citizen%20Auditor%20System/docs/documents/prompt.md)**: Multi-phase requirements and constraint specifications.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript 5.9, Vite 7, Tailwind CSS 3.4, shadcn/ui, TanStack Query v5, Wouter, Framer Motion, Recharts, MapLibre GL |
| **Backend** | Node.js, Express 5, TypeScript, tsx, Zod, Cookie-Parser, Helmet, Express Rate Limit |
| **Database & Cache** | PostgreSQL (Supabase), Drizzle ORM, Drizzle-Zod, Upstash Redis (ioredis + memory LRU fallback) |
| **AI & Vision** | Google Gemini 2.5 Flash / Vision (`@google/genai`, `@google/generative-ai`) |
| **Blockchain Audit** | Built-in SHA-256 hash chaining (`crypto` module) |
| **Authentication** | Custom Scrypt password hashing, Redis session store, HttpOnly cookies |

---

## Key User Roles & Capabilities

| Role | Capabilities & Access |
|---|---|
| **Public / Unauthenticated** | View public ledger (`/api/public-ledger`), inspect project hash verification (`/api/blockchain/verify`), view overall trust scores |
| **Citizen** | Submit civic reports with photo evidence, use AI report generator, view personal reports (`/api/reports/me`), submit project feedback & ratings, flag suspicious reports |
| **Contractor** | Browse open contract marketplace (`/api/reports/contracts`), submit competitive bids, track owned bids (`/api/bids/mine`), update progress on assigned infrastructure projects |
| **Admin** | Review & verify citizen reports, trigger AI vision & budget cost estimation (`/api/cost-estimation/*`), allocate budgets, manage bidding marketplace & accept bids, review whistleblower flags, monitor anti-corruption metrics |

---

## AI & Failover Configuration

### Multi-Key API Failover
Google Gemini AI service calls utilize a sequential failover strategy using three API keys:

```text
COMPONENT_EXTRACTION_API_1  ← Primary active key
COMPONENT_EXTRACTION_API_2  ← Used if Key 1 encounters quota/rate limit
COMPONENT_EXTRACTION_API_3  ← Used if Key 2 encounters quota/rate limit
```

When a rate limit (`429`) or quota depletion occurs on the active key, the system automatically switches to the next available key and retries the request seamlessly.

---

## Environment Variables

To run the application locally or in production, configure the following in `.env`:

```env
# Database & Cache
DATABASE_URL=postgresql://user:password@host:5432/dbname
REDIS_URL=rediss://default:password@host:port

# Session Security
SESSION_SECRET=your-random-32-character-secret

# Google Gemini AI Keys
GOOGLE_API_KEY=your_primary_gemini_key
COMPONENT_EXTRACTION_API_1=your_gemini_key_1
COMPONENT_EXTRACTION_API_2=your_gemini_key_2
COMPONENT_EXTRACTION_API_3=your_gemini_key_3

# Environment
NODE_ENV=development
PORT=5000
```

---

## Local Development & Setup

```bash
# 1. Install dependencies
npm install

# 2. Push database schema to PostgreSQL
npm run db:push

# 3. Start development server (Backend + Frontend served on port 5000)
npm run dev

# 4. Type check
npm run check

# 5. Production build and start
npm run build
npm run start
```

---

## Roadmap & Future Enhancements

- On-Chain Smart Contract Integration (Ethereum / Polygon / Hyperledger)
- Mobile Application (React Native / Flutter) for on-the-go citizen reporting
- Automated IoT sensor integration for water level and road vibration monitoring
- Government Open API integration for automatic municipality dispatch
