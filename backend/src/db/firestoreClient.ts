import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

let cachedApp: App | null = null;
let cachedDb: Firestore | null = null;

function parseServiceAccount(raw: string): ServiceAccount | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    // Support either raw JSON or base64-encoded JSON in Render environment variables
    const jsonText = trimmed.startsWith('{')
      ? trimmed
      : Buffer.from(trimmed, 'base64').toString('utf8');
    const parsed = JSON.parse(jsonText) as ServiceAccount;
    return parsed;
  } catch {
    return null;
  }
}

export function isFirestoreConfigured(): boolean {
  if (env.FIREBASE_SERVICE_ACCOUNT_JSON.trim().length > 0) {
    return parseServiceAccount(env.FIREBASE_SERVICE_ACCOUNT_JSON) !== null;
  }
  return Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS);
}

export function getAdminFirestore(): Firestore {
  if (cachedDb) return cachedDb;

  const serviceAccount = parseServiceAccount(env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (!serviceAccount && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new AppError(
      503,
      'Cloud Firestore is not configured on the backend. Add FIREBASE_SERVICE_ACCOUNT_JSON in Render/backend environment variables.',
      'DB_UNAVAILABLE'
    );
  }

  try {
    if (!cachedApp) {
      if (getApps().length > 0) {
        cachedApp = getApps()[0];
      } else if (serviceAccount) {
        cachedApp = initializeApp({
          credential: cert(serviceAccount),
          projectId: env.FIREBASE_PROJECT_ID || serviceAccount.projectId,
        });
      } else {
        cachedApp = initializeApp({
          projectId: env.FIREBASE_PROJECT_ID || undefined,
        });
      }
    }

    cachedDb = getFirestore(cachedApp);
    cachedDb.settings({ ignoreUndefinedProperties: true });
    return cachedDb;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to initialize Firestore';
    throw new AppError(503, `Firestore initialization failed: ${msg}`, 'DB_UNAVAILABLE');
  }
}
