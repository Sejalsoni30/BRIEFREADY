# BriefReady — Firestore Backend Setup & Security Guide

BriefReady performs **all Cloud Firestore reads and writes through the Express backend using `firebase-admin`**, never directly from the browser.

This architecture:
1. Keeps Firestore rules **100% locked** (`allow read, write: if false;`).
2. Reuses the backend's rate limiter and Zod validation middleware.
3. Keeps your Firebase service-account key strictly on **Render** (never in frontend JS or GitHub).
4. Supports **private edit tokens** (SHA-256 hashed in Firestore), **versioned project history** (`v1`, `v2`, ...), **Firestore-backed Scope Compare**, and **public read-only share links** (`/share/<shareId>`).

---

## Step 1: Lock Firestore Rules

1. Open **Firebase Console → Firestore Database → Rules**.
2. Paste the contents of [`firestore.rules`](../firestore.rules):

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

3. Click **Publish**.

---

## Step 2: Generate a Firebase Service Account Key

1. Open **Firebase Console → Project Settings → Service accounts**.
2. Click **Generate new private key** to download a JSON file.
3. **NEVER commit this JSON file to GitHub.**

---

## Step 3: Set `FIREBASE_SERVICE_ACCOUNT_JSON` on Render (and Local `.env`)

- **On Render:** Open your backend service (`briefready-dwy9`) → **Environment** → add:
  - Key: `FIREBASE_SERVICE_ACCOUNT_JSON`
  - Value: Paste the **entire JSON** from Step 2 (or its base64-encoded string — the backend accepts both!).
- **Locally (`.env`, gitignored):**
  - Put `FIREBASE_SERVICE_ACCOUNT_JSON={...}` on a single line (or base64-encoded) in root `.env`.
- Verify via `GET https://briefready-dwy9.onrender.com/api/health` — it will report `"dbConfigured": true`.

---

## Step 4: How the 5-Step Flow Works

1. **Analyze** a client request as usual in the workspace.
2. **Save project** (`POST /api/projects`) — Backend saves `versions/1` in Firestore, returns `{ projectId, editToken }`. Browser stores the private `editToken` in `localStorage`. Only the SHA-256 hash is stored in Firestore.
3. **Save v2 & Compare** (`POST /api/projects/:projectId/versions` + `POST /api/projects/:projectId/compare`) — Client replies; paste updated request and click **Save as v2 & Compare**. Backend stores `versions/2` and compares `v1` and `v2` directly from Firestore.
4. **Share** (`POST /api/projects/:projectId/shares`) — Backend creates a random URL-safe `shareId` and returns `https://frontend-19dh.vercel.app/share/<shareId>`.
5. **Client opens link** (`GET /api/shares/:shareId`) — Backend reads Firestore and returns the brief **read-only** with no login and no edit token exposure.

---

## Firestore Document Structure

- `projects/{projectId}` — `{ id, title, editTokenHash, latestVersion, createdAt, updatedAt }`
- `projects/{projectId}/versions/{version}` — `{ projectId, version, title, originalRequest, brief, baseline, editedMap, createdAt, updatedAt }` *(one version per document, immutable `originalRequest` and `baseline`)*
- `shares/{shareId}` — `{ shareId, projectId, version, createdAt, revoked }`
