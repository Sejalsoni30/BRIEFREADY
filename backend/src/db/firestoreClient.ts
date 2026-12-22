import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

let cachedApp: App | null = null;
let cachedDb: Firestore | null = null;

function unwrapQuotes(value: string): string {
  const s = value.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    return s.slice(1, -1).trim();
  }
  return s;
}

function parseServiceAccount(raw: string): ServiceAccount | null {
  let trimmed = unwrapQuotes(raw);
  if (!trimmed) return null;

  try {
    // Support either raw JSON or base64-encoded JSON in Render environment variables
    const candidate = trimmed.startsWith('{')
      ? trimmed
      : Buffer.from(trimmed.replace(/\s+/g, ''), 'base64').toString('utf8').trim();
    const jsonText = unwrapQuotes(candidate);
    const parsed = JSON.parse(jsonText) as ServiceAccount & {
      client_email?: string;
      private_key?: string;
      project_id?: string;
    };

    const privateKey = parsed.private_key ?? parsed.privateKey;
    const clientEmail = parsed.client_email ?? parsed.clientEmail;
    if (!privateKey || !clientEmail) return null;

    // Normalize escaped \n sequences inside private keys
    const normalizedKey = privateKey.replace(/\\n/g, '\n');
    return {
      ...parsed,
      privateKey: normalizedKey,
      clientEmail,
      projectId: parsed.project_id ?? parsed.projectId,
    };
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

  const hasRawEnv = env.FIREBASE_SERVICE_ACCOUNT_JSON.trim().length > 0;
  const serviceAccount = parseServiceAccount(env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (!serviceAccount && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new AppError(
      503,
      hasRawEnv
        ? 'FIREBASE_SERVICE_ACCOUNT_JSON is set but could not be parsed as valid service-account JSON or base64.'
        : 'Cloud Firestore is not configured on the backend. Add FIREBASE_SERVICE_ACCOUNT_JSON in Render/backend environment variables.',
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
