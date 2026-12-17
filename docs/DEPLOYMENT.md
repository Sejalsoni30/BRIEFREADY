# BriefReady — Production Deployment Guide

BriefReady uses a split deployment architecture so the **Express + SSE streaming backend** runs without serverless timeout limits while the **React + Vite frontend** serves globally from a CDN.

---

## Step 1: Deploy Backend on Render (Free Blueprint)

1. Go to **[Render Dashboard](https://dashboard.render.com/)** -> **New +** -> **Blueprint**.
2. Connect your GitHub repository: `Sejalsoni30/BRIEFREADY`.
3. Render automatically detects [`render.yaml`](../render.yaml) at the repository root.
4. Set the two required secret/environment values:
   - `GEMINI_API_KEY`: Your Google Gemini API key.
   - `FRONTEND_URL`: Your Vercel frontend URL (you can set `https://your-app.vercel.app` after Step 2 and redeploy, or `*` temporarily).
5. Click **Apply**. Once live, copy your backend URL (e.g. `https://briefready-backend.onrender.com`) and verify `https://briefready-backend.onrender.com/api/health` returns `"status": "ok"`.

---

## Step 2: Deploy Frontend on Vercel

1. Go to **[Vercel Dashboard](https://vercel.com/new)** -> **Import Git Repository** -> select `Sejalsoni30/BRIEFREADY`.
2. Set **Root Directory** to `frontend`.
3. Vercel automatically uses [`frontend/vercel.json`](../frontend/vercel.json) (`buildCommand` & `outputDirectory`).
4. Add one Environment Variable:
   - `VITE_API_BASE_URL` = `https://briefready-backend.onrender.com` *(your Render URL from Step 1, no trailing slash)*
5. Click **Deploy**.
6. Copy your live Vercel URL (e.g. `https://briefready-sejal.vercel.app`), paste it into `FRONTEND_URL` on Render (Step 1), and trigger a quick **Manual Deploy** on Render so CORS allows your Vercel domain.

---

## Environment Variables Reference

### Backend (`render.yaml` / `.env`)
```env
PORT=4000
NODE_ENV=production
FRONTEND_URL=https://your-frontend.vercel.app
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
MAX_REQUEST_CHARS=20000
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=20
```

### Frontend (Vercel)
```env
VITE_API_BASE_URL=https://your-backend.onrender.com
```
