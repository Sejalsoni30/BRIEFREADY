# BriefReady

**Your client's idea. Your project's clarity.**  
Turn vague, unstructured client project requests into evidence-backed, structured, editable, and actionable project briefs before a single line of code is written.

---

## Core Principle

> **NEVER convert an assumption into a confirmed client requirement.**

Every confirmed requirement in BriefReady must trace back to an exact supporting quote from the original client request. AI-generated recommendations and inferred dependencies are explicitly labeled as suggestions.

---

## Project Architecture

BriefReady uses a **modular, multi-stage LLM pipeline** orchestrated by a TypeScript/Express backend, paired with a React + Vite + Tailwind CSS frontend and a shared Zod schema package (`@briefready/shared`).

For the full system diagram, orchestration strategy, API contracts, database decisions, and UI wireframes, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Folder Structure

```text
BRIEFREADY/
├── shared/                  # Shared Zod schemas & TypeScript contracts (@briefready/shared)
│   └── src/
│       ├── schemas.ts       # All 9 stage schemas, Evidence layer, Risk Radar, API contracts
│       ├── schemas.test.ts  # Node test suite for schema validation
│       └── index.ts
├── backend/                 # Node.js + Express + TypeScript API (@briefready/backend)
│   └── src/
│       ├── config/env.ts    # Zod-validated environment configuration
│       ├── app.ts           # Express app, CORS, JSON limits, /api/health
│       └── server.ts        # HTTP server entry point
├── frontend/                # React + Vite + TypeScript + Tailwind CSS (@briefready/frontend)
│   └── src/
│       ├── App.tsx          # Application shell
│       ├── main.tsx
│       └── index.css
├── docs/
│   └── ARCHITECTURE.md      # Mermaid architecture diagram, pipeline, wireframes
├── .env.example             # Environment variable template
├── package.json             # npm workspaces root
└── tsconfig.base.json       # Shared TypeScript compiler options
```

---

## Setup Instructions

### Prerequisites
- **Node.js** >= 20
- **npm** >= 10

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the project root:
```bash
cp .env.example .env
```
Add your `GEMINI_API_KEY` when running LLM-powered stages (Phase 4+).

### 3. Build & Verify
```bash
npm test
npm run typecheck
npm run build
```

### Documentation
- [System Architecture & Wireframes](docs/ARCHITECTURE.md)
- [Evaluation Suite & Trust Verification](docs/EVALUATION.md)
- [Deployment Guide](docs/DEPLOYMENT.md)

### 4. Run in Development
```bash
# Terminal 1 — Backend (http://localhost:4000)
npm run dev:backend

# Terminal 2 — Frontend (http://localhost:5173)
npm run dev:frontend
```

---

## Development Roadmap Progress

- [x] **Phase 1: Architecture and project setup** — Monorepo workspaces (`shared`, `backend`, `frontend`), Zod JSON schemas for all 9 pipeline stages + evidence layer, Express `/api/health`, Vite + React + Tailwind + Framer Motion + Lucide setup, architecture docs & wireframes.
- [x] **Phase 2: Frontend UI and landing page** — SaaS Landing Page (hero, how it works, feature showcase, example analysis, benefits, footer), Split-Screen Analysis Workspace, 8-tab Analysis Dashboard, Scope Clarity Overview, quote traceability highlight, interactive deliverables/ambiguity controls, and Markdown brief copy.
- [x] **Phase 3: Backend and API structure** — Express routes (`/api/analyze` with SSE progress stream support, `/api/ask`, `/api/compare`), Zod request validation middleware, sliding-window rate limiter, centralized error handler, and modular `BriefPipelineService` interface.
- [x] **Phase 4: LLM integration and structured analysis** — `@google/genai` structured JSON client with automatic Zod validation & retry recovery, Stage 1 (Request Understanding), Stage 2 (Requirement Extraction), Stage 8 (Deliverables & Acceptance Criteria), Stage 9 (Brief Synthesis), and `ModularBriefPipeline` orchestrator.
- [x] **Phase 5: Evidence traceability and validation** — Deterministic `validateBriefEvidence()` gate verifying quotes against `originalRequest`, auto-downgrading unsupported claims/deliverables, flagging duplicates, and generating `ValidationReport`.
- [x] **Phase 6: Ambiguity, missing information and contradiction detection** — Parallel execution of Stage 2 (Requirements), Stage 3 (Ambiguity Intelligence), and Stage 4 (Missing Decisions), followed by Stage 5 (Contradiction Detection with dual-quote verification).
- [x] **Phase 7: Scope Risk Radar and dependency intelligence** — Stage 6 (`Dependency & Scope Intelligence`) distinguishing `explicit`, `potential`, and `optional_recommendation` dependencies, plus `buildScopeRiskRadar()` and `computeScopeClarity()` with transparent methodology.
- [x] **Phase 8: Editable briefs, checklist, and client questions** — Stage 7 (`Client Question Generation`) prioritizing blockers without duplicating explicit answers, inline editing for overview/deliverables/questions, `localStorage` persistence, JSON export, and SSE stage streaming.
- [x] **Phase 9: Scope change comparison and Ask BriefReady** — Grounded `POST /api/ask` separating direct evidence quotes from analytical inferences, genuine two-version `POST /api/compare` diffing, and interactive frontend tabs.
- [x] **Phase 10: Testing, optimization and deployment preparation** — 15-case diverse client request evaluation suite, deterministic trust/traceability verification across all cases, [docs/EVALUATION.md](docs/EVALUATION.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
