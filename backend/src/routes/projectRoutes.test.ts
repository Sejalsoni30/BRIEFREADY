import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type {
  CreateProjectResponse,
  CreateShareResponse,
  EditedMap,
  ListVersionsResponse,
  ProjectBrief,
  ProjectVersionRecord,
  SharedBriefResponse,
} from '@briefready/shared';
import { createApp } from '../app.js';
import { hashEditToken, verifyEditToken, type ProjectRepository } from '../db/projectRepository.js';
import { AppError } from '../middleware/errorHandler.js';
import type { BriefPipelineService } from '../pipeline/types.js';

function makeSampleBrief(id: string, originalRequest: string, title = 'Sample Brief'): ProjectBrief {
  return {
    id,
    createdAt: '2026-12-22T00:00:00.000Z',
    originalRequest,
    understanding: {
      projectCategory: 'Web Application',
      businessDomain: 'Retail',
      primaryObjective: 'Launch online store',
      intendedUsers: ['Shoppers'],
      mentionedFeatures: ['Checkout'],
      constraints: [],
      technicalTerminology: ['Stripe'],
    },
    overview: {
      title,
      summary: 'Online store overview.',
      objectives: ['Accept payments'],
    },
    requirements: [],
    ambiguities: [],
    missingDecisions: [],
    contradictions: [],
    dependencies: [],
    unresolvedScopeDecisions: [],
    deliverables: [],
    clientQuestions: [],
    scopeRisks: [],
    clarityOverview: {
      totalConfirmedRequirements: 0,
      totalInferredOrUnverified: 0,
      ambiguitiesDetected: 0,
      missingDecisionsCount: 0,
      contradictionsFound: 0,
      questionsRequiringAnswers: 0,
      clarityScore: 0,
      scoreMethodology: 'Ratio formula',
    },
    validationReport: {
      passed: true,
      needsReview: false,
      issues: [],
      checkedAt: '2026-12-22T00:00:00.000Z',
    },
  };
}

class InMemoryProjectRepository implements ProjectRepository {
  private projects = new Map<
    string,
    { id: string; title: string; editTokenHash: string; latestVersion: number; createdAt: string; updatedAt: string }
  >();
  private versions = new Map<string, ProjectVersionRecord>();
  private shares = new Map<string, { shareId: string; projectId: string; version: number; createdAt: string }>();

  async createProject(input: {
    brief: ProjectBrief;
    baseline: ProjectBrief;
    editedMap: EditedMap;
  }): Promise<CreateProjectResponse> {
    const projectId = 'prj_test123456';
    const editToken = 'tok_secret_edit_token_123456789';
    const now = new Date().toISOString();
    this.projects.set(projectId, {
      id: projectId,
      title: input.brief.overview.title,
      editTokenHash: hashEditToken(editToken),
      latestVersion: 1,
      createdAt: now,
      updatedAt: now,
    });
    this.versions.set(`${projectId}:1`, {
      projectId,
      version: 1,
      title: input.brief.overview.title,
      originalRequest: input.baseline.originalRequest,
      brief: { ...input.brief, id: projectId },
      baseline: { ...input.baseline, id: projectId },
      editedMap: input.editedMap,
      createdAt: now,
      updatedAt: now,
    });
    return { projectId, editToken, version: 1, title: input.brief.overview.title, createdAt: now, updatedAt: now };
  }

  private auth(projectId: string, editToken: string) {
    const meta = this.projects.get(projectId);
    if (!meta) throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
    verifyEditToken(editToken, meta.editTokenHash);
    return meta;
  }

  async listVersions(projectId: string, editToken: string): Promise<ListVersionsResponse> {
    const meta = this.auth(projectId, editToken);
    const list = [...this.versions.values()]
      .filter((v) => v.projectId === projectId)
      .map((v) => ({ version: v.version, title: v.title, createdAt: v.createdAt, updatedAt: v.updatedAt }));
    return {
      projectId: meta.id,
      title: meta.title,
      latestVersion: meta.latestVersion,
      createdAt: meta.createdAt,
      updatedAt: meta.updatedAt,
      versions: list,
    };
  }

  async getVersion(projectId: string, version: number, editToken: string): Promise<ProjectVersionRecord> {
    this.auth(projectId, editToken);
    const v = this.versions.get(`${projectId}:${version}`);
    if (!v) throw new AppError(404, 'Version not found', 'VERSION_NOT_FOUND');
    return v;
  }

  async updateVersion(
    projectId: string,
    version: number,
    editToken: string,
    input: { brief: ProjectBrief; editedMap: EditedMap }
  ): Promise<ProjectVersionRecord> {
    const existing = await this.getVersion(projectId, version, editToken);
    const updated: ProjectVersionRecord = {
      ...existing,
      title: input.brief.overview.title,
      brief: { ...input.brief, id: projectId, originalRequest: existing.originalRequest },
      editedMap: input.editedMap,
      updatedAt: new Date().toISOString(),
    };
    this.versions.set(`${projectId}:${version}`, updated);
    return updated;
  }

  async createVersion(
    projectId: string,
    editToken: string,
    input: { brief: ProjectBrief; baseline: ProjectBrief; editedMap: EditedMap }
  ): Promise<ProjectVersionRecord> {
    const meta = this.auth(projectId, editToken);
    const next = meta.latestVersion + 1;
    meta.latestVersion = next;
    const rec: ProjectVersionRecord = {
      projectId,
      version: next,
      title: input.brief.overview.title,
      originalRequest: input.baseline.originalRequest,
      brief: { ...input.brief, id: projectId },
      baseline: { ...input.baseline, id: projectId },
      editedMap: input.editedMap,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.versions.set(`${projectId}:${next}`, rec);
    return rec;
  }

  async createShare(projectId: string, version: number, editToken: string): Promise<CreateShareResponse> {
    await this.getVersion(projectId, version, editToken);
    const shareId = 'x8KqAbCdEf12';
    const createdAt = new Date().toISOString();
    this.shares.set(shareId, { shareId, projectId, version, createdAt });
    return { shareId, projectId, version, createdAt };
  }

  async getSharedBrief(shareId: string): Promise<SharedBriefResponse> {
    const share = this.shares.get(shareId);
    if (!share) throw new AppError(404, 'Not found', 'SHARE_NOT_FOUND');
    const ver = this.versions.get(`${share.projectId}:${share.version}`)!;
    return {
      shareId,
      projectId: ver.projectId,
      version: ver.version,
      title: ver.title,
      originalRequest: ver.originalRequest,
      brief: ver.brief,
      editedMap: ver.editedMap,
      createdAt: ver.createdAt,
      updatedAt: ver.updatedAt,
    };
  }
}

const mockPipeline: BriefPipelineService = {
  async analyzeRequest(requestText: string) {
    return makeSampleBrief('mock-id', requestText);
  },
  async askBriefReady() {
    return { answer: 'ok', evidenceQuotes: [], inferences: [] };
  },
  async compareScopes(input) {
    return {
      newRequirements: input.updatedRequest.includes('Razorpay') ? ['Use Razorpay'] : [],
      removedRequirements: input.originalRequest.includes('Stripe') ? ['Use Stripe'] : [],
      modifiedRequirements: [],
      newAmbiguities: [],
      potentialScopeImpact: 'Payment provider changed.',
    };
  },
};

test('Project routes enforce edit token, version immutability, compare, and public read-only shares', async () => {
  const repo = new InMemoryProjectRepository();
  const app = createApp(mockPipeline, repo);
  const server = app.listen(0);

  try {
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('No address');
    const base = `http://127.0.0.1:${addr.port}/api`;

    const v1Text = 'Build an online store with Stripe checkout.';
    const v2Text = 'Build an online store with Razorpay checkout.';

    // 1. Save project (creates version 1)
    const createRes = await fetch(`${base}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brief: makeSampleBrief('local-1', v1Text, 'Ceramics Store v1'),
        baseline: makeSampleBrief('local-1', v1Text, 'Ceramics Store v1'),
        editedMap: {},
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as CreateProjectResponse;
    assert.equal(created.version, 1);
    assert.ok(created.editToken.length >= 16);

    // 2. Reject missing or wrong edit token
    const noToken = await fetch(`${base}/projects/${created.projectId}/versions`);
    assert.equal(noToken.status, 401);
    const badToken = await fetch(`${base}/projects/${created.projectId}/versions`, {
      headers: { 'X-Edit-Token': 'wrong-token' },
    });
    assert.equal(badToken.status, 403);

    // 3. Patch version 1 preserves originalRequest immutably
    const patchRes = await fetch(`${base}/projects/${created.projectId}/versions/1`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Edit-Token': created.editToken,
      },
      body: JSON.stringify({
        brief: makeSampleBrief('local-1', 'TAMPERED TEXT ATTEMPT', 'Ceramics Store v1 Edited'),
        editedMap: { 'overview:summary': true },
      }),
    });
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()) as ProjectVersionRecord;
    assert.equal(patched.originalRequest, v1Text);
    assert.equal(patched.brief.originalRequest, v1Text);
    assert.equal(patched.title, 'Ceramics Store v1 Edited');

    // 4. Save version 2
    const v2Res = await fetch(`${base}/projects/${created.projectId}/versions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Edit-Token': created.editToken,
      },
      body: JSON.stringify({
        brief: makeSampleBrief('local-2', v2Text, 'Ceramics Store v2'),
        baseline: makeSampleBrief('local-2', v2Text, 'Ceramics Store v2'),
        editedMap: {},
      }),
    });
    assert.equal(v2Res.status, 201);
    const v2 = (await v2Res.json()) as ProjectVersionRecord;
    assert.equal(v2.version, 2);

    // 5. Compare version 1 and version 2 via backend DB
    const cmpRes = await fetch(`${base}/projects/${created.projectId}/compare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Edit-Token': created.editToken,
      },
      body: JSON.stringify({ fromVersion: 1, toVersion: 2 }),
    });
    assert.equal(cmpRes.status, 200);
    const cmp = (await cmpRes.json()) as { comparison: { newRequirements: string[]; removedRequirements: string[] } };
    assert.deepEqual(cmp.comparison.newRequirements, ['Use Razorpay']);
    assert.deepEqual(cmp.comparison.removedRequirements, ['Use Stripe']);

    // 6. Create share link & open publicly without edit token
    const shareRes = await fetch(`${base}/projects/${created.projectId}/shares`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Edit-Token': created.editToken,
      },
      body: JSON.stringify({ version: 1 }),
    });
    assert.equal(shareRes.status, 201);
    const share = (await shareRes.json()) as CreateShareResponse;

    const publicRes = await fetch(`${base}/shares/${share.shareId}`);
    assert.equal(publicRes.status, 200);
    const publicJson = (await publicRes.json()) as Record<string, unknown>;
    assert.equal(publicJson.originalRequest, v1Text);
    assert.equal('editTokenHash' in publicJson, false);
    assert.equal('editToken' in publicJson, false);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
