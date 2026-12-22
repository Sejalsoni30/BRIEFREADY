# BriefReady — Cloud Firestore Setup & Security Guide

BriefReady supports **Cloud Firestore** to persist analyzed briefs, immutable AI baselines, and inline edits across sessions while keeping `localStorage` as an instant cache and offline fallback.

> **Important Security Note:** Firebase web configuration values (`VITE_FIREBASE_*`) are intentionally **not committed to GitHub**. Store them only in `frontend/.env.local` (gitignored) and in your **Vercel Environment Variables**. Because Vite bundles `VITE_*` variables into the client JS, **real database security is enforced by Firestore Security Rules and Google Cloud API key referrer restrictions**, not by hiding the Firebase web config alone.

---

## 1. Local Configuration (`frontend/.env.local`)

Copy `frontend/.env.example` to `frontend/.env.local` (already gitignored via `.gitignore`):

```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## 2. Vercel Deployment Configuration

In **Vercel -> Project Settings -> Environment Variables**, add the 6 `VITE_FIREBASE_*` keys above for **Production** (and Preview if desired), then trigger a redeploy.

## 3. Publish Strict Firestore Security Rules

1. Open **Firebase Console -> Firestore Database -> Rules**.
2. Paste the contents of [`firestore.rules`](../firestore.rules) from this repository and click **Publish**.

What [`firestore.rules`](../firestore.rules) enforces:
- **`allow list: if false;`** — Prevents anyone from scraping or enumerating all saved briefs.
- **Unguessable UUID document IDs** (`briefs/{briefId}` with `size >= 16`).
- **Schema & size validation** (`originalRequest` between 10 and 20,000 chars, strict field allow-list, `schemaVersion == 1`).
- **Immutability of `originalRequest` and `baseline`** on updates — BriefReady's Core Principle enforced at the database layer.
- **Default deny** for all other collections/paths.

> **Optional Upgrade (Multi-Device Per-User Isolation):** If you later enable **Firebase Authentication** (Anonymous or Google Sign-In), add an `ownerUid` field to saved documents and tighten `allow get, update, delete` to `request.auth != null && request.auth.uid == resource.data.ownerUid`.

## 4. Restrict Your Firebase API Key (Recommended)

In **Google Cloud Console -> APIs & Services -> Credentials**:
1. Select your Firebase Browser API key.
2. Under **Application restrictions**, choose **Websites (HTTP referrers)** and add:
   - `https://frontend-19dh.vercel.app/*`
   - `http://localhost:5173/*`
3. Under **API restrictions**, restrict it to the Firebase APIs your project uses (e.g., **Cloud Firestore API**, **Firebase Installations API**).
