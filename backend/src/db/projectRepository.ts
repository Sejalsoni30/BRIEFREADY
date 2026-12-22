import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type {
  CreateProjectResponse,
  CreateShareResponse,
  EditedMap,
  ListVersionsResponse,
  ProjectBrief,
  ProjectVersionRecord,
  ProjectVersionSummary,
  SharedBriefResponse,
} from '@briefready/shared';
import { AppError } from '../middleware/errorHandler.js';
import { getAdminFirestore } from './firestoreClient.js';

export function hashEditToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function verifyEditToken(provided: string | undefined, expectedHash: string): void {
  if (!provided || !provided.trim()) {
    throw new AppError(401, 'Missing X-Edit-Token header.', 'EDIT_TOKEN_REQUIRED');
  }
  const actualBuf = Buffer.from(hashEditToken(provided.trim()), 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    throw new AppError(403, 'Invalid edit token for this project.', 'EDIT_TOKEN_INVALID');
  }
}

function generateId(bytes = 12): string {
  return randomBytes(bytes).toString('base64url');
}

function generateEditToken(): string {
  return randomBytes(24).toString('base64url');
}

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

export interface ProjectRepository {
  createProject(input: {
    brief: ProjectBrief;
    baseline: ProjectBrief;
    editedMap: EditedMap;
  }): Promise<CreateProjectResponse>;
  listVersions(projectId: string, editToken: string): Promise<ListVersionsResponse>;
  getVersion(
    projectId: string,
    version: number,
    editToken: string
  ): Promise<ProjectVersionRecord>;
  updateVersion(
    projectId: string,
    version: number,
    editToken: string,
    input: { brief: ProjectBrief; editedMap: EditedMap }
  ): Promise<ProjectVersionRecord>;
  createVersion(
    projectId: string,
    editToken: string,
    input: { brief: ProjectBrief; baseline: ProjectBrief; editedMap: EditedMap }
  ): Promise<ProjectVersionRecord>;
  createShare(
    projectId: string,
    version: number,
    editToken: string
  ): Promise<CreateShareResponse>;
  getSharedBrief(shareId: string): Promise<SharedBriefResponse>;
}

interface StoredProjectMeta {
  id: string;
  title: string;
  editTokenHash: string;
  latestVersion: number;
  createdAt: string;
  updatedAt: string;
}

interface StoredShareDoc {
  shareId: string;
  projectId: string;
  version: number;
  createdAt: string;
  revoked: boolean;
}

export class FirestoreProjectRepository implements ProjectRepository {
  async createProject(input: {
    brief: ProjectBrief;
    baseline: ProjectBrief;
    editedMap: EditedMap;
  }): Promise<CreateProjectResponse> {
    const db = getAdminFirestore();
    const projectId = `prj_${generateId(9)}`;
    const editToken = generateEditToken();
    const now = new Date().toISOString();
    const originalRequest = input.baseline.originalRequest || input.brief.originalRequest;
    const title = input.brief.overview.title || 'Untitled Project Brief';

    const meta: StoredProjectMeta = {
      id: projectId,
      title,
      editTokenHash: hashEditToken(editToken),
      latestVersion: 1,
      createdAt: now,
      updatedAt: now,
    };

    const versionRecord: ProjectVersionRecord = {
      projectId,
      version: 1,
      title,
      originalRequest,
      brief: stripUndefined({ ...input.brief, id: projectId, originalRequest }),
      baseline: stripUndefined({ ...input.baseline, id: projectId, originalRequest }),
      editedMap: stripUndefined(input.editedMap),
      createdAt: now,
      updatedAt: now,
    };

    const projectRef = db.collection('projects').doc(projectId);
    const versionRef = projectRef.collection('versions').doc('1');

    const batch = db.batch();
    batch.set(projectRef, meta);
    batch.set(versionRef, versionRecord);
    await batch.commit();

    return {
      projectId,
      editToken,
      version: 1,
      title,
      createdAt: now,
      updatedAt: now,
    };
  }

  private async getAuthorizedProject(
    projectId: string,
    editToken: string
  ): Promise<StoredProjectMeta> {
    const db = getAdminFirestore();
    const snap = await db.collection('projects').doc(projectId).get();
    if (!snap.exists) {
      throw new AppError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }
    const meta = snap.data() as StoredProjectMeta;
    verifyEditToken(editToken, meta.editTokenHash);
    return meta;
  }

  async listVersions(projectId: string, editToken: string): Promise<ListVersionsResponse> {
    const meta = await this.getAuthorizedProject(projectId, editToken);
    const db = getAdminFirestore();
    const snaps = await db
      .collection('projects')
      .doc(projectId)
      .collection('versions')
      .get();

    const versions: ProjectVersionSummary[] = snaps.docs
      .map((doc) => {
        const d = doc.data() as ProjectVersionRecord;
        return {
          version: d.version,
          title: d.title,
          createdAt: d.createdAt,
          updatedAt: d.updatedAt,
        };
      })
      .sort((a, b) => a.version - b.version);

    return {
      projectId: meta.id,
      title: meta.title,
      latestVersion: meta.latestVersion,
      createdAt: meta.createdAt,
      updatedAt: meta.updatedAt,
      versions,
    };
  }

  async getVersion(
    projectId: string,
    version: number,
    editToken: string
  ): Promise<ProjectVersionRecord> {
    await this.getAuthorizedProject(projectId, editToken);
    const db = getAdminFirestore();
    const snap = await db
      .collection('projects')
      .doc(projectId)
      .collection('versions')
      .doc(String(version))
      .get();

    if (!snap.exists) {
      throw new AppError(404, `Version ${version} not found.`, 'VERSION_NOT_FOUND');
    }
    return snap.data() as ProjectVersionRecord;
  }

  async updateVersion(
    projectId: string,
    version: number,
    editToken: string,
    input: { brief: ProjectBrief; editedMap: EditedMap }
  ): Promise<ProjectVersionRecord> {
    await this.getAuthorizedProject(projectId, editToken);
    const db = getAdminFirestore();
    const projectRef = db.collection('projects').doc(projectId);
    const versionRef = projectRef.collection('versions').doc(String(version));
    const snap = await versionRef.get();

    if (!snap.exists) {
      throw new AppError(404, `Version ${version} not found.`, 'VERSION_NOT_FOUND');
    }

    const existing = snap.data() as ProjectVersionRecord;
    const now = new Date().toISOString();
    const title = input.brief.overview.title || existing.title;

    // Enforce BriefReady's Core Principle at the backend layer:
    // originalRequest and baseline stay immutable per version.
    const updated: ProjectVersionRecord = {
      projectId,
      version: existing.version,
      title,
      originalRequest: existing.originalRequest,
      brief: stripUndefined({
        ...input.brief,
        id: projectId,
        originalRequest: existing.originalRequest,
      }),
      baseline: existing.baseline,
      editedMap: stripUndefined(input.editedMap),
      createdAt: existing.createdAt,
      updatedAt: now,
    };

    const batch = db.batch();
    batch.set(versionRef, updated);
    batch.update(projectRef, { title, updatedAt: now });
    await batch.commit();

    return updated;
  }

  async createVersion(
    projectId: string,
    editToken: string,
    input: { brief: ProjectBrief; baseline: ProjectBrief; editedMap: EditedMap }
  ): Promise<ProjectVersionRecord> {
    const db = getAdminFirestore();
    const projectRef = db.collection('projects').doc(projectId);
    const now = new Date().toISOString();
    const originalRequest = input.baseline.originalRequest || input.brief.originalRequest;
    const title = input.brief.overview.title || 'Untitled Project Brief';

    return db.runTransaction(async (tx) => {
      const snap = await tx.get(projectRef);
      if (!snap.exists) {
        throw new AppError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
      }
      const meta = snap.data() as StoredProjectMeta;
      verifyEditToken(editToken, meta.editTokenHash);

      const nextVersion = meta.latestVersion + 1;
      const versionRecord: ProjectVersionRecord = {
        projectId,
        version: nextVersion,
        title,
        originalRequest,
        brief: stripUndefined({ ...input.brief, id: projectId, originalRequest }),
        baseline: stripUndefined({ ...input.baseline, id: projectId, originalRequest }),
        editedMap: stripUndefined(input.editedMap),
        createdAt: now,
        updatedAt: now,
      };

      const versionRef = projectRef.collection('versions').doc(String(nextVersion));
      tx.set(versionRef, versionRecord);
      tx.update(projectRef, {
        title,
        latestVersion: nextVersion,
        updatedAt: now,
      });

      return versionRecord;
    });
  }

  async createShare(
    projectId: string,
    version: number,
    editToken: string
  ): Promise<CreateShareResponse> {
    await this.getAuthorizedProject(projectId, editToken);
    const db = getAdminFirestore();
    const verSnap = await db
      .collection('projects')
      .doc(projectId)
      .collection('versions')
      .doc(String(version))
      .get();

    if (!verSnap.exists) {
      throw new AppError(404, `Version ${version} not found.`, 'VERSION_NOT_FOUND');
    }

    const shareId = generateId(9); // ~12 URL-safe chars e.g. x8Kq...
    const now = new Date().toISOString();
    const shareDoc: StoredShareDoc = {
      shareId,
      projectId,
      version,
      createdAt: now,
      revoked: false,
    };

    await db.collection('shares').doc(shareId).set(shareDoc);
    return { shareId, projectId, version, createdAt: now };
  }

  async getSharedBrief(shareId: string): Promise<SharedBriefResponse> {
    const db = getAdminFirestore();
    const shareSnap = await db.collection('shares').doc(shareId).get();
    if (!shareSnap.exists) {
      throw new AppError(404, 'Shared brief link not found.', 'SHARE_NOT_FOUND');
    }

    const share = shareSnap.data() as StoredShareDoc;
    if (share.revoked) {
      throw new AppError(410, 'This shared brief link has been revoked.', 'SHARE_REVOKED');
    }

    const verSnap = await db
      .collection('projects')
      .doc(share.projectId)
      .collection('versions')
      .doc(String(share.version))
      .get();

    if (!verSnap.exists) {
      throw new AppError(404, 'Referenced brief version was not found.', 'VERSION_NOT_FOUND');
    }

    const ver = verSnap.data() as ProjectVersionRecord;
    // Public read-only payload: never includes editTokenHash or edit token
    return {
      shareId,
      projectId: ver.projectId,
      version: ver.version,
      title: ver.title,
      originalRequest: ver.originalRequest,
      brief: ver.brief,
      editedMap: ver.editedMap ?? {},
      createdAt: ver.createdAt,
      updatedAt: ver.updatedAt,
    };
  }
}
