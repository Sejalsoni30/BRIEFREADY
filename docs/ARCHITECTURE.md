# BriefReady — System Architecture & Technical Design

## 1. System Architecture Diagram

```mermaid
flowchart TB
  subgraph Client["Frontend (React + Vite + TypeScript + Tailwind)"]
    LP["Landing Page"]
    WS["Split-Screen Analysis Workspace"]
    DB["Analysis Dashboard & Risk Radar"]
    LS["LocalStorage Persistence & Export"]
  end

  subgraph API["Backend API (Node.js + Express + TypeScript)"]
    VAL["Zod Request & Rate-Limit Middleware"]
    ORCH["Modular Pipeline Orchestrator"]
    EV["Deterministic Evidence & Quote Validator"]
    ASK["Ask BriefReady Grounded Q&A"]
    CMP["Scope Change Comparison Engine"]
  end

  subgraph Pipeline["9-Stage + Validation LLM Pipeline (Gemini API)"]
    S1["Stage 1: Request Understanding"]
    S2["Stage 2: Requirement Extraction"]
    S3["Stage 3: Ambiguity Detection"]
    S4["Stage 4: Missing Info Detection"]
    S5["Stage 5: Contradiction Detection"]
    S6["Stage 6: Dependency & Scope"]
    S7["Stage 7: Client Questions"]
    S8["Stage 8: Deliverables & Criteria"]
    S9["Stage 9: Final Brief Synthesis"]
  end

  LP --> WS
  WS -->|"POST /api/analyze (JSON)"| VAL
  VAL --> ORCH
  ORCH --> S1
  S1 --> S2
  S1 --> S3
  S1 --> S4
  S2 --> S5
  S2 --> S6
  S3 & S4 & S5 & S6 --> S7
  S2 & S6 --> S8
  S7 & S8 --> EV
  EV --> S9
  S9 -->|"Validated ProjectBrief JSON"| DB
  DB --> LS
  DB -->|"POST /api/ask"| ASK
  DB -->|"POST /api/compare"| CMP
```

## 2. Orchestration Strategy (Sequential + Parallel)

- **Sequential Stage 1**: `Request Understanding Engine` establishes project category, domain, objective, users, constraints, and terminology.
- **Parallel Fan-Out (Stages 2, 3, 4)**:
  - `Requirement Extraction` (Stage 2)
  - `Ambiguity Intelligence` (Stage 3)
  - `Missing Information Detection` (Stage 4)
  These three stages depend only on Stage 1 + the original client request, so running them in parallel minimizes latency.
- **Parallel Dependent Analysis (Stages 5, 6)**:
  - `Contradiction Detection` (Stage 5) — uses Stage 2 requirements + original text.
  - `Dependency & Scope Intelligence` (Stage 6) — uses Stage 2 requirements.
- **Parallel Synthesis Preparation (Stages 7, 8)**:
  - `Client Question Generation` (Stage 7) — deduplicates against explicit facts and prioritizes blockers.
  - `Deliverables & Acceptance Criteria` (Stage 8) — separates `confirmed`, `proposed`, and `unresolved`.
- **Deterministic Evidence & Validation Gate**:
  - Verifies that every `confirmed` requirement's `supportingQuote` exists verbatim (case-insensitive normalized match) in `originalRequest`.
  - Downgrades unsupported claims to `unsupported` or `needs_review`.
  - Flags duplicate requirements and cross-section contradictions.
- **Final Stage 9**: `Final Brief Synthesis` + `Scope Risk Radar` + `Scope Clarity Overview`.

## 3. Frontend-Backend Communication

- **Transport**: RESTful JSON over HTTP (`Content-Type: application/json`), proxied in development via Vite (`/api -> http://localhost:4000`).
- **Endpoints (Planned & Implemented)**:
  - `GET /api/health` — Backend health, model configuration, and readiness check *(Implemented in Phase 1)*.
  - `POST /api/analyze` — Runs the multi-stage pipeline and returns `ProjectBrief` *(Phase 3–4)*.
  - `POST /api/ask` — Grounded Q&A against an analyzed `ProjectBrief` *(Phase 9)*.
  - `POST /api/compare` — Diffs two client request versions *(Phase 9)*.
- **Validation**: All payloads are validated at runtime using `@briefready/shared` Zod schemas (`AnalyzeRequestPayloadSchema`, `ProjectBriefSchema`, etc.).

## 4. Database & Persistence Decisions

- **MVP Primary Storage**: Structured `ProjectBrief` JSON persisted in browser `localStorage` so users can edit checklists, resolve ambiguities, answer client questions, and export briefs without requiring external database setup.
- **Optional MongoDB Integration**: `MONGODB_URI` is supported in backend environment configuration for optional server-side brief history in later phases.
- **Immutability Guarantee**: `originalRequest` is stored verbatim and never mutated when users edit deliverables, questions, or resolutions.

## 5. UI Wireframes

### Landing Page
```text
+-------------------------------------------------------------------+
|  BriefReady                              [How It Works] [Launch]  |
+-------------------------------------------------------------------+
|  "Your client's idea. Your project's clarity."                    |
|  Turn vague project requests into structured, evidence-backed     |
|  briefs before a single line of code is written.                  |
|  [ Start Analyzing -> ]   [ View Example Analysis ]               |
+-------------------------------------------------------------------+
|  3-Step Flow | Feature Showcase | Example Brief | Benefits        |
+-------------------------------------------------------------------+
```

### Split-Screen Analysis Workspace
```text
+------------------------------+------------------------------------+
| ORIGINAL CLIENT REQUEST      | ANALYSIS DASHBOARD                 |
| [Example Presets v]          | Clarity Score | Risks | Validation |
| +--------------------------+ | [Overview][Reqs][Ambiguities]      |
| | "Build a modern website  | | [Missing][Contradictions][Deps]    |
| |  quickly with login..."  | | [Deliverables][Questions][Ask AI]  |
| +--------------------------+ |------------------------------------|
| 142 / 20,000 chars           | REQ-1 [Confirmed]                  |
| [ Analyze Request ] [Reset]  | "Users can log in..."              |
|                              | Quote: "with login" (clickable)    |
+------------------------------+------------------------------------+
```
