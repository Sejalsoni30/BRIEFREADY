# BriefReady — Deployment Guide

## Architecture Overview
BriefReady consists of:
- **Frontend (`frontend/`)**: Static React + Vite SPA.
- **Backend (`backend/`)**: Node.js + Express API calling the Google Gemini API (`@google/genai`).
- **Shared (`shared/`)**: TypeScript + Zod contracts compiled before backend/frontend builds.

## 1. Environment Variables

Configure these variables on your **Backend** host (never expose `GEMINI_API_KEY` in frontend env vars):

```env
PORT=4000
NODE_ENV=production
FRONTEND_URL=https://your-frontend-domain.vercel.app
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
MAX_REQUEST_CHARS=20000
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=20
```

## 2. Build Commands (Monorepo)

```bash
npm install
npm run build
```

This builds `shared`, `backend` (`backend/dist/server.js`), and `frontend` (`frontend/dist/`).

## 3. Deploying the Backend (Render / Railway / Fly.io)
- **Root Directory**: Repository root (`.`)
- **Build Command**: `npm install && npm --workspace=shared run build && npm --workspace=backend run build`
- **Start Command**: `npm --workspace=backend run start`
- **Health Check Path**: `/api/health`

## 4. Deploying the Frontend (Vercel / Netlify)
- **Build Command**: `npm --workspace=shared run build && npm --workspace=frontend run build`
- **Output Directory**: `frontend/dist`
- **API Routing**: Configure a rewrite/proxy from `/api/*` to your deployed backend URL (e.g. `https://briefready-api.onrender.com/api/$1`).
