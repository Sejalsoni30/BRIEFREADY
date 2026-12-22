<div align="center">

# BriefReady

**From vague client requests to clear project decisions.**

[![Live App](https://img.shields.io/badge/Live_Demo-Vercel-3978E8?style=flat-square&logo=vercel&logoColor=white)](https://frontend-19dh.vercel.app)
[![Backend Health](https://img.shields.io/badge/API_Health-Render-69B9AD?style=flat-square&logo=render&logoColor=white)](https://briefready-dwy9.onrender.com/api/health)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0F172A)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-%40google%2Fgenai-3978E8?style=flat-square&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Zod](https://img.shields.io/badge/Zod-3.24-3E67B1?style=flat-square)](https://zod.dev/)

</div>

---

## Live Deployment

- **Frontend (Vercel):** https://frontend-19dh.vercel.app
- **Backend Health Check (Render):** https://briefready-dwy9.onrender.com/api/health

> **Note:** On Render's free tier, the backend can take up to ~50 seconds to wake up after inactivity. The workspace displays a friendly wake-up banner automatically while `/api/health` retries.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [How to Use](#2-how-to-use)
3. [Key Features](#3-key-features)
4. [Clarity Index Formula](#4-clarity-index-formula)
5. [Technology Stack](#5-technology-stack)
6. [Installation and Local Setup](#6-installation-and-local-setup)
7. [Project Architecture and Folder Structure](#7-project-architecture-and-folder-structure)
8. [Configuration and Environment Variables](#8-configuration-and-environment-variables)
9. [AI Pipeline and API Documentation](#9-ai-pipeline-and-api-documentation)
10. [Testing and Quality Assurance](#10-testing-and-quality-assurance)
11. [License](#11-license)
12. [Contact and Author](#12-contact-and-author)

---

## 1. Project Overview

**BriefReady** is an LLM-powered **Project Requirement Intelligence Platform** built for freelancers, developers, agencies, and small teams. It transforms vague, unstructured client emails and chat messages into structured, evidence-backed, editable project briefs **before development begins**.

> **Core Principle:** *"Never convert an assumption into a confirmed client requirement."*

BriefReady does **not** build websites or applications for clients. It analyzes any project request (e.g., e-commerce, portfolio, SaaS dashboard, booking platform, mobile app, business website), verifies every confirmed claim against verbatim source quotes, and flags ambiguities, missing decisions, and contradictions for human review.

---

## 2. How to Use

1. Open **https://frontend-19dh.vercel.app** and click **Analyze a Request** (no login required).
2. Paste any client request (10–20,000 characters) or pick one of the 4 example presets, then click **Analyze Request** (or **Load Example Analysis** to preview without calling the API).
3. Watch all **9 stages** stream live progress (`Pending`, `Running`, `Completed`, `Needs Review`, or `Failed` with retry).
4. Review each tab: **Overview** (summary, Evidence Validation Gate report, Scope Risk Radar), **Requirements**, **Ambiguities**, **Missing**, **Contradictions**, **Dependencies** (visual graph), **Deliverables**, and **Questions**.
5. Click any quote pill to highlight the exact matching text inside the read-only **Original Client Request** panel.
6. Edit any item inline (**Edit / Save / Cancel / Revert**), add/remove deliverables, acceptance criteria, or client questions, and mark items resolved/approved/answered. Edits persist in `localStorage` per session.
7. Use **Ask BriefReady** for grounded Q&A or **Scope Compare** to diff an updated client message against the original.
8. Click **Copy Full Brief** (Markdown) or **Export JSON** — both include your edits marked with `[Edited]` / `"edited": true` alongside the verbatim original request.

---

## 3. Key Features

- **9-Stage Modular LLM Pipeline** with sequential + parallel orchestration (`Promise.all`) and live Server-Sent Events (SSE) progress streaming.
- **Automatic Gemini Model Fallback Chain** (`gemini-3.5-flash-lite` -> `gemini-2.5-flash-lite` -> `gemini-3.1-flash-lite` -> `gemini-3.5-flash`) with 30s per-attempt timeouts and transient backoff on `503`/`429`/`404`.
- **Deterministic Evidence Gate & `Needs Review` Explanation:** Verifies supporting quotes verbatim (normalized match) against `originalRequest`, downgrades unverified `confirmed` requirements to `unsupported`, reclassifies unquoted `confirmed` deliverables to `proposed`, flags duplicates, and explains why items need human review.
- **Requirement Extraction, Ambiguity Intelligence & Missing Decisions:** Checks 14 project dimensions (always checking `budget` and `timeline` if omitted) and preserves explicit client exclusions.
- **Contradiction Detection:** Flags conflicting statements only when backed by at least two exact verbatim source quotes.
- **Visual Dependency Graph:** Maps `explicit`, `potential`, and `optional_recommendation` dependencies plus unresolved scope decisions.
- **Scope Risk Radar:** Surfaces high-risk and critical contradictions, missing decisions, and ambiguities.
- **Prioritized Client Questions:** Non-repetitive questions with priority tags, rationale, **Mark Answered**, `clientAnswer` recording, and custom question CRUD.
- **Editable Brief Across All 7 Tabs + Overview Summary:** Inline **Edit / Save / Cancel / Revert** on Requirements, Ambiguities, Missing, Contradictions, Dependencies, Deliverables (including individual Acceptance Criteria), Questions, and Executive Summary, with `Edited` badges and toast confirmations.
- **Read-Only Verbatim Source Lock:** Locks **Original Client Request** as read-only while viewing/editing a brief so edits never alter the source text (`New Request` unlocks for a fresh analysis).
- **Per-Session Persistence & Revert:** Stores the active brief, immutable AI-generated baseline, and edited flags in `localStorage`.
- **Ask BriefReady:** Evidence-grounded Q&A (`POST /api/ask`) that separates `evidenceQuotes` from `inferences` and explicitly states *"This information is not available in the brief."* when details are missing.
- **Scope Change Comparison:** Diffs two client request versions (`POST /api/compare`) to detect added, removed, and modified requirements.
- **Copy Full Brief (Markdown) & Export JSON:** Reflects all edits, marks modified items, and keeps `originalRequest` verbatim.
- **Public-Use Safety:** Friendly Render cold-start wake-up banner, readable error messages for rate limits/timeouts/busy models, responsive mobile layout, rate limiting, and **Terms & Conditions** modal.

---

## 4. Clarity Index Formula

BriefReady calculates a transparent **ratio-based Clarity Index** (0–100) in `backend/src/pipeline/intelligence/scopeRiskRadar.ts`:

```text
clarityScore = round(
  100 * confirmed / (
    confirmed
    + 3 * contradictions
    + unresolved_ambiguities
    + applicable_missing_decisions
    + inferred_or_unverified_requirements
  )
)
```

- Returns **`0`** when `confirmed` is `0`.
- Contradictions carry a `3×` weight because conflicting expectations block implementation.
- Resolved ambiguities and non-applicable missing decisions are excluded from the denominator.
- This is a **deterministic structural clarity ratio**, never an AI accuracy score or probability of project success.

---

## 5. Technology Stack

| Category | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.7, Vite 6.1, Tailwind CSS 3.4, Framer Motion 12, Lucide React |
| **Backend** | Node.js (ESM), Express 4.21, TypeScript 5.7, `cors`, `dotenv`, `tsx` |
| **AI / LLM** | Google Gemini API via `@google/genai` (`^3.11.1`, default model `gemini-3.5-flash-lite` + fallback chain) |
| **Validation & Contracts** | Zod (`^3.24.2`) shared via `@briefready/shared` |
| **Persistence** | Cloud Firestore via **backend-only `firebase-admin`** (`POST /api/projects`, versioned `v1`/`v2`, `/share/:shareId` read-only links) + browser `localStorage` cache |
| **Database (MongoDB)** | **Not implemented.** `MONGODB_URI` is reserved in `.env.example` as an optional future placeholder only. |
| **Testing & Tooling** | Node.js built-in test runner (`node --test`), `node:assert/strict`, npm workspaces |
| **Deployment** | Vercel (`frontend/vercel.json`) + Render (`render.yaml`) |

---

## 6. Installation and Local Setup

### Prerequisites
- **Node.js** `>= 20`
- **npm** `>= 10`
- A **Google Gemini API Key** (required for live analysis; optional for **Load Example Analysis**)

```bash
git clone https://github.com/Sejalsoni30/BRIEFREADY.git
cd BRIEFREADY
npm install
cp .env.example .env   # Add GEMINI_API_KEY
npm run build
```

Run in development (two terminals):
```bash
npm run dev:backend    # http://localhost:4000
npm run dev:frontend   # http://localhost:5173 (proxies /api -> localhost:4000)
```

---

## 7. Project Architecture and Folder Structure

```mermaid
flowchart TB
  subgraph Client["Frontend (React 19 + Vite + Tailwind)"]
    LP["LandingPage"]
    WS["AnalysisWorkspace (Split-Screen)"]
    LS["localStorage (brief, baseline, edits)"]
  end

  subgraph Backend["Backend (Express + TypeScript)"]
    MW["CORS + Rate Limiter + Zod Validation"]
    ORCH["ModularBriefPipeline Orchestrator"]
    EV["Deterministic Evidence Gate"]
    SR["Scope Risk Radar & Clarity Index"]
  end

  subgraph Stages["9 LLM Stages (Gemini via @google/genai)"]
    S1["1: Request Understanding"]
    S2["2: Requirements"]
    S3["3: Ambiguities"]
    S4["4: Missing Decisions"]
    S5["5: Contradictions"]
    S6["6: Dependencies"]
    S7["7: Client Questions"]
    S8["8: Deliverables"]
    S9["9: Brief Synthesis"]
  end

  LP --> WS
  WS -->|"POST /api/analyze?stream=true"| MW
  MW --> ORCH
  ORCH --> S1
  S1 --> S2 & S3 & S4
  S2 --> S5 & S6
  S3 & S4 & S5 & S6 --> S7
  S2 & S6 --> S8
  S2 & S5 & S8 --> EV
  EV --> S9
  S3 & S4 & S5 & S7 --> SR
  S9 & SR -->|"Validated ProjectBrief JSON"| WS
  WS --> LS
```

```text
BRIEFREADY/
├── .env.example
├── firestore.rules                             # Strict Firestore security rules
├── render.yaml                                 # Render backend blueprint
├── package.json                                # npm workspaces root
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DEPLOYMENT.md
│   ├── EVALUATION.md
│   └── FIRESTORE_SETUP.md                      # Firestore setup & key security guide
├── shared/src/
│   ├── index.ts
│   ├── schemas.ts                              # Zod schemas & API contracts
│   └── schemas.test.ts
├── backend/src/
│   ├── app.ts / app.test.ts / server.ts
│   ├── config/env.ts
│   ├── llm/geminiClient.ts                     # Fallback chain, timeouts, retries
│   ├── middleware/                             # errorHandler, rateLimit, validate
│   ├── routes/briefRoutes.ts                   # /api/analyze, /api/ask, /api/compare
│   ├── eval/                                   # 15-case suite & invariant tests
│   └── pipeline/
│       ├── orchestrator.ts / orchestrator.test.ts
│       ├── intelligence/                       # scopeRiskRadar.ts + .test.ts
│       ├── validation/                         # evidenceValidator.ts + .test.ts
│       └── stages/                             # stage1–stage9, askBriefReady, scopeComparison
└── frontend/
    ├── .env.example                            # Placeholder frontend env vars
    ├── vercel.json                             # Vercel frontend config
    └── src/
        ├── App.tsx                             # /share/:shareId routing & Render wake-up UX
        ├── lib/
        │   ├── api.ts                          # VITE_API_BASE_URL helper
        │   └── projectApi.ts                   # Backend project/version/share API client
        ├── data/examplePresets.ts
        └── components/
            ├── BriefReadyLogo.tsx
            ├── BriefItemControls.tsx           # EditedBadge, Edit/Save/Cancel/Revert, Toast
            ├── DocumentIntelligenceBg.tsx
            ├── LandingPage.tsx
            ├── SharedBriefView.tsx             # Public read-only /share/:shareId view
            ├── TermsModal.tsx
            └── AnalysisWorkspace.tsx
```

---

## 8. Configuration and Environment Variables

### Backend (`.env` / Render)
```env
PORT=4000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
MAX_REQUEST_CHARS=20000
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=20
# Backend-only Firestore credentials (see docs/FIRESTORE_SETUP.md)
FIREBASE_SERVICE_ACCOUNT_JSON=
# Not implemented in MVP; reserved for optional future persistence
MONGODB_URI=
```

### Frontend (Vercel)
```env
VITE_API_BASE_URL=https://briefready-dwy9.onrender.com
```

---

## 9. AI Pipeline and API Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server status, `llmConfigured`, `dbConfigured`, and active Gemini model. |
| `POST` | `/api/analyze` | Runs the 9-stage pipeline + Evidence Gate (`?stream=true` streams SSE `stage`, `error`, and `complete` events). |
| `POST` | `/api/ask` | Grounded Q&A over an analyzed `ProjectBrief`, separating `evidenceQuotes` from `inferences`. |
| `POST` | `/api/compare` | Compares `originalRequest` vs. `updatedRequest` for added, removed, and modified requirements. |
| `POST` | `/api/projects` | Saves brief as `v1` in Firestore, returning `projectId` + private `editToken` (SHA-256 hashed in DB). |
| `GET` | `/api/projects/:projectId/versions` | Lists saved versions (`X-Edit-Token` required). |
| `GET` | `/api/projects/:projectId/versions/:version` | Loads a saved version (`X-Edit-Token` required). |
| `PATCH` | `/api/projects/:projectId/versions/:version` | Updates edits while keeping `originalRequest` & `baseline` immutable (`X-Edit-Token` required). |
| `POST` | `/api/projects/:projectId/versions` | Saves an updated analysis as next version `v(N+1)` (`X-Edit-Token` required). |
| `POST` | `/api/projects/:projectId/compare` | Compares two saved Firestore versions (`X-Edit-Token` required). |
| `POST` | `/api/projects/:projectId/shares` | Creates a random read-only share ID (`X-Edit-Token` required). |
| `GET` | `/api/shares/:shareId` | Public read-only fetch for `/share/:shareId` (no login, no edit token). |

---

## 10. Testing and Quality Assurance

```bash
npm test              # Runs shared (4 tests) + backend (8 tests)
npm run test:schemas  # Zod schema validation tests only
npm run typecheck     # TypeScript check across all 3 workspaces
npm run build         # Full production build (shared + backend + frontend)
```

All **4/4** `@briefready/shared` tests and **8/8** `@briefready/backend` tests pass locally (including Clarity Index formula verification, Evidence Gate quote downgrading, API validation, 9-stage orchestration, and the 15-case evaluation invariants). Formal code coverage percentage has not been measured.

---

## 11. License

No `LICENSE` file is currently present in this repository. Licensing terms have not yet been specified.

---

## 12. Contact and Author

- **Author:** Sejal Soni
- **GitHub:** https://github.com/Sejalsoni30
- **Repository:** https://github.com/Sejalsoni30/BRIEFREADY.git
