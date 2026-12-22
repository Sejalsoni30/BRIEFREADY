import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import type { ProjectBrief } from '@briefready/shared';
import { getFirestoreDb, isFirebaseConfigured } from './firebase.js';

export type CloudSyncStatus = 'disabled' | 'idle' | 'saving' | 'synced' | 'error';

export interface SavedBriefIndexEntry {
  id: string;
  title: string;
  updatedAt: string;
}

export interface StoredBriefSession {
  id: string;
  title: string;
  originalRequest: string;
  brief: ProjectBrief;
  baseline: ProjectBrief;
  editedMap: Record<string, boolean>;
  createdAt: string;
  updatedAt: string;
  schemaVersion: 1;
}

const INDEX_KEY = 'briefready_brief_index';
const MAX_HISTORY_ITEMS = 25;

/** Recursively removes `undefined` keys so Firestore accepts clean objects. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export function isCloudDbEnabled(): boolean {
  return isFirebaseConfigured;
}

export function loadLocalBriefIndex(): SavedBriefIndexEntry[] {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedBriefIndexEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertLocalBriefIndex(entry: SavedBriefIndexEntry): SavedBriefIndexEntry[] {
  const existing = loadLocalBriefIndex().filter((item) => item.id !== entry.id);
  const next = [entry, ...existing].slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(INDEX_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeLocalBriefIndex(id: string): SavedBriefIndexEntry[] {
  const next = loadLocalBriefIndex().filter((item) => item.id !== id);
  try {
    localStorage.setItem(INDEX_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function makeCloudSafeBriefId(rawId: string): string {
  // Ensure Firestore document IDs meet the >=16 char UUID rule (avoid collisions on demo IDs)
  if (rawId.length >= 16 && !rawId.startsWith('example-brief')) {
    return rawId;
  }
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `brief-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export async function saveBriefToCloud(session: {
  brief: ProjectBrief;
  baseline: ProjectBrief;
  editedMap: Record<string, boolean>;
}): Promise<{ ok: boolean; error?: string }> {
  const db = getFirestoreDb();
  if (!db) {
    return { ok: false, error: 'Firestore not configured' };
  }

  try {
    const originalRequest = session.baseline.originalRequest ?? session.brief.originalRequest;
    const payload: StoredBriefSession = {
      id: session.brief.id,
      title: session.brief.overview.title || 'Untitled Project Brief',
      originalRequest,
      brief: stripUndefined({ ...session.brief, originalRequest }),
      baseline: stripUndefined({ ...session.baseline, originalRequest }),
      editedMap: stripUndefined(session.editedMap),
      createdAt: session.baseline.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      schemaVersion: 1,
    };

    const ref = doc(db, 'briefs', session.brief.id);
    await setDoc(ref, payload);
    upsertLocalBriefIndex({
      id: payload.id,
      title: payload.title,
      updatedAt: payload.updatedAt,
    });
    return { ok: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Cloud save failed';
    return { ok: false, error: msg };
  }
}

export async function loadBriefFromCloud(
  briefId: string
): Promise<StoredBriefSession | null> {
  const db = getFirestoreDb();
  if (!db) return null;

  try {
    const snap = await getDoc(doc(db, 'briefs', briefId));
    if (!snap.exists()) return null;
    return snap.data() as StoredBriefSession;
  } catch {
    return null;
  }
}

export async function deleteBriefFromCloud(briefId: string): Promise<boolean> {
  removeLocalBriefIndex(briefId);
  const db = getFirestoreDb();
  if (!db) return false;

  try {
    await deleteDoc(doc(db, 'briefs', briefId));
    return true;
  } catch {
    return false;
  }
}
