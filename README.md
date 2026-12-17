<div align="center">

<!-- Project Banner Placeholder -->
![BriefReady Banner](https://via.placeholder.com/1200x320/F8FAFC/172554?text=BriefReady+%E2%80%94+Project+Requirement+Intelligence+Platform)

# BriefReady

**Turn vague client requests into clear, evidence-backed project briefs.**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0F172A)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-%40google%2Fgenai-3978E8?style=flat-square&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Zod](https://img.shields.io/badge/Zod-3.24-3E67B1?style=flat-square)](https://zod.dev/)

</div>

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Key Features](#2-key-features)
3. [Technology Stack](#3-technology-stack)
4. [Installation and Setup](#4-installation-and-setup)
5. [Usage Guide](#5-usage-guide)
6. [Project Architecture and Folder Structure](#6-project-architecture-and-folder-structure)
7. [Configuration and Environment Variables](#7-configuration-and-environment-variables)
8. [AI Pipeline and API Documentation](#8-ai-pipeline-and-api-documentation)
9. [Testing and Quality Assurance](#9-testing-and-quality-assurance)
10. [Contributing Guidelines](#10-contributing-guidelines)
11. [License](#11-license)
12. [Contact and Author](#12-contact-and-author)

---

## 1. Project Overview

**BriefReady** — *Turn vague client requests into clear, evidence-backed project briefs.*

BriefReady is an LLM-powered **Project Requirement Intelligence Platform** designed for freelancers, agencies, developers, and small product teams. It converts unstructured client emails, chat threads, and discovery notes into structured, editable, and verifiable project briefs.

### The Problem
Freelancers and engineering teams routinely receive incomplete, ambiguous requests such as:
- *"Build a modern website quickly."*
- *"Create an application similar to Amazon."*
- *"I need a professional dashboard with all important features."*

Misinterpreting vague phrasing or silently assuming unstated requirements leads to scope creep, unexpected engineering costs, missed deadlines, and client disputes.

### How BriefReady Solves It
Instead of passing a client message to a single generic prompt, BriefReady runs a **9-stage modular LLM pipeline** paired with a **deterministic Evidence & Quote Validation Gate**.

> **Core Principle:** *"Never turn an assumption into a confirmed requirement."*

Every requirement marked `confirmed` must trace back to a verbatim supporting quote in the original client text. Unverified claims are automatically downgraded to `unsupported`, and AI-suggested deliverables or interpretations are explicitly labeled as proposals.

---

## 2. Key Features

| Feature | Description & Practical Value |
| :--- | :--- |
| **AI-Powered Request Analysis** | Runs a structured multi-stage pipeline via `@google/genai` with live Server-Sent Events (SSE) progress updates in the workspace. |
| **Requirement Extraction** | Classifies requirements into `functional`, `non_functional`, `business`, `design`, `technical`, and `constraint` categories, each paired with an `evidenceStatus` and `supportingQuote`. |
| **Ambiguity Detection** | Flags subjective or open-ended phrases (e.g., *"modern"*, *"quickly"*, *"all standard features"*), explains why they are ambiguous, and lists **possible interpretations** without inventing a commitment. |
| **Missing Information Detection** | Evaluates 14 project dimensions (budget, timeline, auth, content ownership, third-party services, deployment, etc.) and flags only gaps relevant to the specific project. |
| **Contradiction Detection** | Identifies conflicting statements (e.g., public catalog browsing vs. login required on every page) backed by at least two exact source quotes. |
| **Dependency Analysis** | Maps `explicit`, `potential`, and `optional_recommendation` technical/workflow dependencies and surfaces unresolved scope decisions. |
| **Requirement Evidence Traceability** | Clicking any requirement or contradiction quote highlights and selects the exact matching text in the preserved original request panel. |
| **Scope Risk Radar** | Surfaces high-risk and critical unresolved items (contradictions, missing deadlines/budgets, high-impact ambiguities) with mitigation questions. |
| **Client Clarification Questions** | Generates non-technical, non-repetitive questions prioritized by `critical_blocker`, `important_scope`, `timeline_budget`, and `optional_enhancement`. |
| **Editable Deliverables Checklist** | Separates `confirmed`, `proposed`, and `unresolved` deliverables with testable acceptance criteria, completion checkboxes, and Approve/Reject toggles. |
| **Ask BriefReady Assistant** | Context-grounded Q&A (`POST /api/ask`) that answers questions about the analyzed brief while separating direct `evidenceQuotes` from `inferences`. |
| **Scope Change Comparison** | Compares an original client request against an updated version (`POST /api/compare`) to identify added, removed, and modified requirements. |
| **Brief Export & Copying** | Exports the complete brief as structured JSON or copies formatted Markdown briefs and individual client questions to the clipboard. |

---

## 3. Technology Stack

Only technologies verified in the repository's `package.json` and source files are listed below:

| Category | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.7, Vite 6.1, Tailwind CSS 3.4, Framer Motion 12, Lucide React |
| **Backend** | Node.js (ESM), Express 4.21, TypeScript 5.7, `cors`, `dotenv`, `tsx` |
| **AI / LLM** | Google Gemini API via `@google/genai` (`^3.11.1`, default model `gemini-2.5-flash`) |
| **Validation & Contracts** | Zod (`^3.24.2`) shared across `@briefready/shared`, `@briefready/backend`, and `@briefready/frontend` |
| **Persistence (MVP)** | Browser `localStorage` (`briefready_saved_brief`) and JSON file export. *(`MONGODB_URI` is present in `.env.example` as an optional placeholder, but MongoDB database persistence is not implemented in the current MVP.)* |
| **Testing & Tooling** | Node.js built-in test runner (`node --test`), `node:assert/strict`, npm workspaces, PostCSS, Autoprefixer |
| **Deployment** | Documented static frontend (Vercel / Netlify) + Node.js backend (Render / Railway / Fly.io) setup in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |

---

## 4. Installation and Setup

### Prerequisites
- **Node.js** `>= 20` (verified on `v24.14.1`)
- **npm** `>= 10`
- A **Google Gemini API Key** (required for live LLM analysis; optional if exploring the built-in interactive example brief)

### Step-by-Step Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/Sejalsoni30/BRIEFREADY.git
   cd BRIEFREADY
   ```

2. **Install all workspace dependencies** (`shared`, `backend`, `frontend`)
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` in the repository root and add your `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```

4. **Build the shared contracts and workspaces**
   ```bash
   npm run build
   ```

5. **Run the development servers**
   Open two terminals in the repository root:
   ```bash
   # Terminal 1 — Backend API (http://localhost:4000)
   npm run dev:backend

   # Terminal 2 — Frontend Vite App (http://localhost:5173)
   npm run dev:frontend
   ```
   Vite proxies `/api/*` requests to `http://localhost:4000` automatically (configured in `frontend/vite.config.ts`).

6. **Production build & start**
   ```bash
   npm run build
   npm --workspace=backend run start
   ```

---

## 5. Usage Guide

1. **Open BriefReady** at `http://localhost:5173`.
   - *Screenshot Placeholder — Landing Page:* Light-themed hero section with abstract document-intelligence background, **"Analyze a Request"** CTA, and interactive scenario preview switcher.
2. **Paste a Client Project Request** in the left-hand editor (up to 20,000 characters), or select one of the four built-in example presets.
3. **Start AI Analysis** by clicking **Analyze Request** (or click **Load Example Analysis** to inspect a pre-loaded brief without an API key).
   - *Screenshot Placeholder — Split-Screen Workspace:* Original request editor on the left and 9-stage pipeline progress indicator on the right.
4. **Review Confirmed Requirements** in the **Requirements** tab. Click any supporting quote pill to highlight and focus that exact phrase in the original request.
5. **Explore Ambiguities & Missing Decisions** in the **Ambiguities** and **Missing** tabs to see vague phrases, possible interpretations, and unaddressed project decisions.
6. **Review Contradictions & Dependencies** in the **Contradictions** and **Dependencies** tabs, plus critical alerts on the **Overview** tab's **Scope Risk Radar**.
   - *Screenshot Placeholder — Analysis Dashboard & Scope Risk Radar:* Scope Clarity Overview metrics strip, sliding tab navigation, and Risk Radar cards.
7. **Review & Edit Client Questions** in the **Questions** tab, edit wording inline, or copy individual questions.
8. **Edit Deliverables** in the **Deliverables** tab: approve/reject proposed items, check off completed deliverables, and review acceptance criteria.
9. **Query or Compare Scope** using **Ask BriefReady** (evidence-grounded Q&A) or **Scope Compare** (diffing an updated client message against the original).
10. **Copy or Export the Final Brief** using **Copy Full Brief** (Markdown) or **Export JSON** in the top bar.

---

## 6. Project Architecture and Folder Structure

### Architecture Overview
- **Frontend (`frontend/`)**: Single-page React 19 + TypeScript application with two primary views—`LandingPage` and `AnalysisWorkspace`—styled with Tailwind CSS and animated with Framer Motion. Edits to deliverables, summaries, and questions persist to `localStorage` without mutating `originalRequest`.
- **Backend (`backend/`)**: Express server with Zod request validation, sliding-window rate limiting, centralized error handling, and a modular `ModularBriefPipeline` orchestrator that fans out independent LLM stages in parallel (`Promise.all`) and streams progress over SSE.
- **Shared (`shared/`)**: Single source of truth for all Zod schemas and inferred TypeScript types (`@briefready/shared`).

```mermaid
flowchart TB
  subgraph Client["Frontend (React 19 + Vite + Tailwind)"]
    LP["LandingPage"]
    WS["AnalysisWorkspace (Split-Screen)"]
    LS["localStorage & JSON/Markdown Export"]
  end

  subgraph Backend["Backend (Express + TypeScript)"]
    MW["Rate Limiter + Zod Validation"]
    ORCH["ModularBriefPipeline Orchestrator"]
    EV["Deterministic Evidence Validator"]
    SR["Scope Risk Radar & Clarity Calculator"]
  end

  subgraph Stages["LLM Stages (Google Gemini via @google/genai)"]
    S1["Stage 1: Request Understanding"]
    S2["Stage 2: Requirements"]
    S3["Stage 3: Ambiguities"]
    S4["Stage 4: Missing Info"]
    S5["Stage 5: Contradictions"]
    S6["Stage 6: Dependencies"]
    S7["Stage 7: Client Questions"]
    S8["Stage 8: Deliverables"]
    S9["Stage 9: Brief Synthesis"]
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

### Actual Folder Structure

```text
BRIEFREADY/
├── .env.example
├── .gitignore
├── package.json                                  # npm workspaces root scripts
├── tsconfig.base.json                            # Shared TypeScript settings
├── README.md
├── docs/
│   ├── ARCHITECTURE.md                           # Architecture diagrams, pipeline & wireframes
│   ├── DEPLOYMENT.md                             # Production deployment instructions
│   └── EVALUATION.md                             # 15-case evaluation suite report
├── shared/
│   ├── package.json                              # @briefready/shared
│   └── src/
│       ├── index.ts
│       ├── schemas.ts                            # Zod schemas for all 9 stages & API contracts
│       └── schemas.test.ts                       # Schema validation unit tests
├── backend/
│   ├── package.json                              # @briefready/backend
│   └── src/
│       ├── app.ts                                # Express app setup & /api/health
│       ├── app.test.ts                           # API route & validation tests
│       ├── server.ts                             # HTTP server entry point
│       ├── config/env.ts                         # Zod-validated environment config
│       ├── llm/geminiClient.ts                   # @google/genai structured JSON + retry client
│       ├── middleware/
│       │   ├── errorHandler.ts
│       │   ├── rateLimit.ts
│       │   └── validate.ts
│       ├── pipeline/
│       │   ├── types.ts                          # BriefPipelineService interface
│       │   ├── orchestrator.ts                   # Sequential + parallel stage orchestration
│       │   ├── orchestrator.test.ts
│       │   ├── intelligence/scopeRiskRadar.ts    # Risk Radar & Clarity Index calculator
│       │   ├── validation/
│       │   │   ├── evidenceValidator.ts          # Deterministic quote & assumption gate
│       │   │   └── evidenceValidator.test.ts
│       │   └── stages/                           # Stage 1–9, askBriefReady, scopeComparison
│       └── eval/
│           ├── sampleRequests.ts                 # 15 diverse client request test cases
│           └── evaluation.test.ts                # Traceability & risk invariants tests
└── frontend/
    ├── package.json                              # @briefready/frontend
    ├── index.html
    ├── vite.config.ts                            # Dev server & /api proxy
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── index.css
        ├── data/examplePresets.ts                # 4 presets + interactive example brief
        └── components/
            ├── DocumentIntelligenceBg.tsx        # Custom SVG & glassmorphic background
            ├── LandingPage.tsx                   # Light-themed SaaS landing page
            └── AnalysisWorkspace.tsx             # Split-screen workspace & 10-tab dashboard
```

---

## 7. Configuration and Environment Variables

All backend environment variables are validated at startup in `backend/src/config/env.ts` using Zod. Never place `GEMINI_API_KEY` or other secrets in frontend code.

```env
# Backend Server
PORT=4000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Google Gemini API (required for live LLM pipeline)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Request & Rate Limiting
MAX_REQUEST_CHARS=20000
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=20

# Optional MongoDB Persistence (not implemented in MVP; reserved for future use)
MONGODB_URI=
```

---

## 8. AI Pipeline and API Documentation

### Multi-Stage Processing Pipeline
1. **Stage 1 — Request Understanding (`stage1Understanding.ts`)**: Extracts category, business domain, primary objective, intended users, mentioned features, constraints, and technical terminology.
2. **Stage 2 — Requirement Extraction (`stage2Requirements.ts`)**: *(Parallel)* Extracts individual requirements with `supportingQuote` and `evidenceStatus`.
3. **Stage 3 — Ambiguity Intelligence (`stage3Ambiguities.ts`)**: *(Parallel)* Flags vague phrasing and lists possible interpretations without committing to one.
4. **Stage 4 — Missing Information (`stage4MissingInfo.ts`)**: *(Parallel)* Identifies missing project decisions relevant to the domain.
5. **Stage 5 — Contradiction Detection (`stage5Contradictions.ts`)**: *(Parallel after Stage 2)* Finds conflicting statements backed by at least two exact quotes.
6. **Stage 6 — Dependency & Scope Intelligence (`stage6Dependencies.ts`)**: *(Parallel after Stage 2)* Classifies `explicit`, `potential`, and `optional_recommendation` dependencies.
7. **Stage 7 — Client Questions (`stage7Questions.ts`)**: *(Parallel)* Generates prioritized, non-repetitive client questions.
8. **Stage 8 — Deliverables & Acceptance Criteria (`stage8Deliverables.ts`)**: *(Parallel)* Separates `confirmed`, `proposed`, and `unresolved` deliverables.
9. **Deterministic Evidence Validation Gate (`evidenceValidator.ts`)**: Verifies quotes verbatim (case/whitespace-normalized) against `originalRequest`, downgrades unverified `confirmed` requirements to `unsupported`, reclassifies unquoted `confirmed` deliverables to `proposed`, and flags duplicates.
10. **Stage 9 — Final Brief Synthesis (`stage9Synthesis.ts`) + Scope Risk Radar (`scopeRiskRadar.ts`)**: Produces the executive summary, Risk Radar, and heuristic Clarity Index.

### API Endpoints

#### `GET /api/health`
Returns server status and whether `GEMINI_API_KEY` is configured.
```json
{
  "status": "ok",
  "service": "briefready-backend",
  "timestamp": "2026-12-17T06:26:14.009Z",
  "llmConfigured": true,
  "model": "gemini-2.5-flash"
}
```

#### `POST /api/analyze` (optional `?stream=true` for SSE)
Runs the 9-stage pipeline + validation gate on a client request (`10`–`20,000` chars).
- **Request:**
  ```json
  {
    "requestText": "Build a responsive e-commerce site with Stripe checkout."
  }
  ```
- **Response (`200 OK`):** Returns a Zod-validated `ProjectBrief` JSON object (or SSE `stage` and `complete` events when `?stream=true`).
- **Errors:** `400` (Zod validation failure), `429` (rate limit exceeded), `502` (LLM output failed schema validation after retries), `503` (`GEMINI_API_KEY` not configured).

#### `POST /api/ask`
Answers a question grounded in an analyzed `ProjectBrief`, separating `evidenceQuotes` from `inferences`.
- **Request:** `{ "brief": <ProjectBrief>, "question": "What is the biggest unresolved decision?" }`
- **Response (`200 OK`):** `{ "answer": "...", "evidenceQuotes": ["..."], "inferences": ["..."] }`

#### `POST /api/compare`
Compares two client request versions (`originalRequest` and `updatedRequest`).
- **Request:** `{ "originalRequest": "...", "updatedRequest": "..." }`
- **Response (`200 OK`):** `{ "newRequirements": [...], "removedRequirements": [...], "modifiedRequirements": [...], "newAmbiguities": [...], "potentialScopeImpact": "..." }`

---

## 9. Testing and Quality Assurance

### Test Commands
```bash
# Run all shared schema tests + backend unit, API, and 15-case evaluation tests
npm test

# Run only Zod schema contract tests
npm run test:schemas

# Run TypeScript typechecking across shared, backend, and frontend
npm run typecheck

# Run full production build
npm run build
```

### Verification & Hallucination Prevention
- **Deterministic Evidence Gate (`evidenceValidator.ts`)**: Tested with hallucinated quotes to verify that any `confirmed` requirement lacking a matching substring in `originalRequest` is automatically downgraded to `unsupported` (`quoteVerified: false`), and unquoted `confirmed` deliverables are reclassified as `proposed`.
- **15-Case Evaluation Suite (`backend/src/eval/sampleRequests.ts`, `evaluation.test.ts`)**: Covers 15 diverse scenarios (vague websites, e-commerce, mobile apps, dashboards, conflicting access rules, missing deadline/budget, explicit exclusions, technical constraints, multi-tenant SaaS, AI assistants, healthcare intake, etc.).
- **Current Test Status**: 4/4 `@briefready/shared` schema tests and 6/6 `@briefready/backend` tests pass deterministically without external API calls. *(Formal code coverage percentage has not been measured.)*

---

## 10. Contributing Guidelines

1. **Fork** the repository and create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. **Follow code standards**:
   - Keep Zod schemas in `shared/src/schemas.ts` as the single source of truth.
   - Never relax evidence validation rules or present inferred suggestions as confirmed requirements.
   - Preserve existing tests and add unit tests for any new pipeline stage or validation rule.
3. **Verify before opening a Pull Request**:
   ```bash
   npm test && npm run typecheck && npm run build
   ```
4. **Submit a Pull Request** with a clear summary of changes and test results.

---

## 11. License

No `LICENSE` file is currently present in this repository. Licensing terms have not yet been specified.

---

## 12. Contact and Author

- **Author:** Sejal Soni
- **GitHub Profile:** https://github.com/Sejalsoni30
- **Project Repository:** https://github.com/Sejalsoni30/BRIEFREADY.git
