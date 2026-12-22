import type {
  CompareVersionsResponse,
  CreateProjectResponse,
  CreateShareResponse,
  EditedMap,
  ListVersionsResponse,
  ProjectBrief,
  ProjectVersionRecord,
  SharedBriefResponse,
} from '@briefready/shared';
import { apiUrl } from './api.js';

export interface LocalProjectRef {
  projectId: string;
  editToken: string;
  title: string;
  latestVersion: number;
  updatedAt: string;
}

const PROJECTS_INDEX_KEY = 'briefready_projects_index';
const ACTIVE_PROJECT_KEY = 'briefready_active_project';
const MAX_LOCAL_PROJECTS = 30;

export function loadLocalProjectsIndex(): LocalProjectRef[] {
  try {
    const raw = localStorage.getItem(PROJECTS_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalProjectRef[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertLocalProjectRef(ref: LocalProjectRef): LocalProjectRef[] {
  const rest = loadLocalProjectsIndex().filter((item) => item.projectId !== ref.projectId);
  const next = [ref, ...rest].slice(0, MAX_LOCAL_PROJECTS);
  try {
    localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeLocalProjectRef(projectId: string): LocalProjectRef[] {
  const next = loadLocalProjectsIndex().filter((item) => item.projectId !== projectId);
  try {
    localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export interface ActiveProjectState {
  projectId: string;
  editToken: string;
  version: number;
}

export function loadActiveProjectState(): ActiveProjectState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_PROJECT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveProjectState;
  } catch {
    return null;
  }
}

export function saveActiveProjectState(state: ActiveProjectState | null): void {
  try {
    if (state) {
      localStorage.setItem(ACTIVE_PROJECT_KEY, JSON.stringify(state));
    } else {
      localStorage.removeItem(ACTIVE_PROJECT_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

async function parseJsonOrThrow<T>(res: Response, fallbackMsg: string): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `${fallbackMsg} (HTTP ${res.status})`);
  }
  return (await res.json()) as T;
}

export async function createCloudProject(input: {
  brief: ProjectBrief;
  baseline: ProjectBrief;
  editedMap: EditedMap;
}): Promise<CreateProjectResponse> {
  const res = await fetch(apiUrl('/api/projects'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return parseJsonOrThrow<CreateProjectResponse>(res, 'Could not save project');
}

export async function listCloudVersions(
  projectId: string,
  editToken: string
): Promise<ListVersionsResponse> {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(projectId)}/versions`), {
    headers: { 'X-Edit-Token': editToken },
  });
  return parseJsonOrThrow<ListVersionsResponse>(res, 'Could not load versions');
}

export async function getCloudVersion(
  projectId: string,
  version: number,
  editToken: string
): Promise<ProjectVersionRecord> {
  const res = await fetch(
    apiUrl(`/api/projects/${encodeURIComponent(projectId)}/versions/${version}`),
    {
      headers: { 'X-Edit-Token': editToken },
    }
  );
  return parseJsonOrThrow<ProjectVersionRecord>(res, 'Could not load version');
}

export async function updateCloudVersion(
  projectId: string,
  version: number,
  editToken: string,
  input: { brief: ProjectBrief; editedMap: EditedMap }
): Promise<ProjectVersionRecord> {
  const res = await fetch(
    apiUrl(`/api/projects/${encodeURIComponent(projectId)}/versions/${version}`),
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Edit-Token': editToken,
      },
      body: JSON.stringify(input),
    }
  );
  return parseJsonOrThrow<ProjectVersionRecord>(res, 'Could not update version');
}

export async function createCloudVersion(
  projectId: string,
  editToken: string,
  input: { brief: ProjectBrief; baseline: ProjectBrief; editedMap: EditedMap }
): Promise<ProjectVersionRecord> {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(projectId)}/versions`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Edit-Token': editToken,
    },
    body: JSON.stringify(input),
  });
  return parseJsonOrThrow<ProjectVersionRecord>(res, 'Could not save new version');
}

export async function compareCloudVersions(
  projectId: string,
  editToken: string,
  fromVersion: number,
  toVersion: number
): Promise<CompareVersionsResponse> {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(projectId)}/compare`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Edit-Token': editToken,
    },
    body: JSON.stringify({ fromVersion, toVersion }),
  });
  return parseJsonOrThrow<CompareVersionsResponse>(res, 'Could not compare saved versions');
}

export async function createCloudShare(
  projectId: string,
  version: number,
  editToken: string
): Promise<CreateShareResponse> {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(projectId)}/shares`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Edit-Token': editToken,
    },
    body: JSON.stringify({ version }),
  });
  return parseJsonOrThrow<CreateShareResponse>(res, 'Could not create share link');
}

export async function getPublicSharedBrief(shareId: string): Promise<SharedBriefResponse> {
  const res = await fetch(apiUrl(`/api/shares/${encodeURIComponent(shareId)}`));
  return parseJsonOrThrow<SharedBriefResponse>(res, 'Could not load shared brief');
}
