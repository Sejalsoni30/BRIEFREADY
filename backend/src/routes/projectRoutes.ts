import { Router } from 'express';
import {
  CompareVersionsRequestSchema,
  CreateShareRequestSchema,
  SaveProjectRequestSchema,
  UpdateProjectVersionRequestSchema,
} from '@briefready/shared';
import { validateBody } from '../middleware/validate.js';
import { rateLimitMiddleware } from '../middleware/rateLimit.js';
import { AppError } from '../middleware/errorHandler.js';
import type { ProjectRepository } from '../db/projectRepository.js';
import type { BriefPipelineService } from '../pipeline/types.js';

function getParam(value: string | string[] | undefined, name: string): string {
  const str = Array.isArray(value) ? value[0] : value;
  if (!str || !str.trim()) {
    throw new AppError(400, `Missing route parameter: ${name}.`, 'INVALID_PARAM');
  }
  return str.trim();
}

function getEditToken(headerValue: string | string[] | undefined): string {
  const token = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (!token || !token.trim()) {
    throw new AppError(401, 'Missing X-Edit-Token header.', 'EDIT_TOKEN_REQUIRED');
  }
  return token.trim();
}

function parseVersionParam(raw: string): number {
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed <= 0 || String(parsed) !== raw) {
    throw new AppError(400, 'Version must be a positive integer.', 'INVALID_VERSION');
  }
  return parsed;
}

export function createProjectRouter(
  repository?: ProjectRepository,
  pipelineService?: BriefPipelineService
) {
  const router = Router();

  const requireRepo = () => {
    if (!repository) {
      throw new AppError(
        503,
        'Firestore database is not configured on the backend.',
        'DB_UNAVAILABLE'
      );
    }
    return repository;
  };

  // Step 2: Save project (creates version 1, returns projectId + private editToken)
  router.post(
    '/projects',
    rateLimitMiddleware,
    validateBody(SaveProjectRequestSchema),
    async (req, res, next) => {
      try {
        const repo = requireRepo();
        const created = await repo.createProject(req.body);
        res.status(201).json(created);
      } catch (err) {
        next(err);
      }
    }
  );

  // List all versions for a project (private edit token required)
  router.get('/projects/:projectId/versions', rateLimitMiddleware, async (req, res, next) => {
    try {
      const repo = requireRepo();
      const editToken = getEditToken(req.headers['x-edit-token']);
      const projectId = getParam(req.params.projectId, 'projectId');
      const result = await repo.listVersions(projectId, editToken);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // Get a specific version (private edit token required)
  router.get(
    '/projects/:projectId/versions/:version',
    rateLimitMiddleware,
    async (req, res, next) => {
      try {
        const repo = requireRepo();
        const editToken = getEditToken(req.headers['x-edit-token']);
        const projectId = getParam(req.params.projectId, 'projectId');
        const version = parseVersionParam(getParam(req.params.version, 'version'));
        const result = await repo.getVersion(projectId, version, editToken);
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // Save inline edits to an existing version (originalRequest & baseline stay immutable)
  router.patch(
    '/projects/:projectId/versions/:version',
    rateLimitMiddleware,
    validateBody(UpdateProjectVersionRequestSchema),
    async (req, res, next) => {
      try {
        const repo = requireRepo();
        const editToken = getEditToken(req.headers['x-edit-token']);
        const projectId = getParam(req.params.projectId, 'projectId');
        const version = parseVersionParam(getParam(req.params.version, 'version'));
        const result = await repo.updateVersion(
          projectId,
          version,
          editToken,
          req.body
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // Step 3a: Save an updated client request analysis as next version (e.g., version 2)
  router.post(
    '/projects/:projectId/versions',
    rateLimitMiddleware,
    validateBody(SaveProjectRequestSchema),
    async (req, res, next) => {
      try {
        const repo = requireRepo();
        const editToken = getEditToken(req.headers['x-edit-token']);
        const projectId = getParam(req.params.projectId, 'projectId');
        const created = await repo.createVersion(projectId, editToken, req.body);
        res.status(201).json(created);
      } catch (err) {
        next(err);
      }
    }
  );

  // Step 3b: Scope Compare reading two versions directly from Firestore
  router.post(
    '/projects/:projectId/compare',
    rateLimitMiddleware,
    validateBody(CompareVersionsRequestSchema),
    async (req, res, next) => {
      try {
        const repo = requireRepo();
        if (!pipelineService) {
          throw new AppError(
            503,
            'Analysis pipeline service is not initialized.',
            'PIPELINE_UNAVAILABLE'
          );
        }
        const editToken = getEditToken(req.headers['x-edit-token']);
        const { fromVersion, toVersion } = req.body as {
          fromVersion: number;
          toVersion: number;
        };

        const projectId = getParam(req.params.projectId, 'projectId');
        const [vFrom, vTo] = await Promise.all([
          repo.getVersion(projectId, fromVersion, editToken),
          repo.getVersion(projectId, toVersion, editToken),
        ]);

        const comparison = await pipelineService.compareScopes({
          originalRequest: vFrom.originalRequest,
          updatedRequest: vTo.originalRequest,
        });

        res.json({
          projectId,
          fromVersion,
          toVersion,
          originalRequest: vFrom.originalRequest,
          updatedRequest: vTo.originalRequest,
          comparison,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Step 4: Create a random public read-only share ID
  router.post(
    '/projects/:projectId/shares',
    rateLimitMiddleware,
    validateBody(CreateShareRequestSchema),
    async (req, res, next) => {
      try {
        const repo = requireRepo();
        const editToken = getEditToken(req.headers['x-edit-token']);
        const projectId = getParam(req.params.projectId, 'projectId');
        const { version } = req.body as { version: number };
        const share = await repo.createShare(projectId, version, editToken);
        res.status(201).json(share);
      } catch (err) {
        next(err);
      }
    }
  );

  // Step 5: Public read-only fetch by shareId (no login, no edit token)
  router.get('/shares/:shareId', rateLimitMiddleware, async (req, res, next) => {
    try {
      const repo = requireRepo();
      const shareId = getParam(req.params.shareId, 'shareId');
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(shareId)) {
        throw new AppError(400, 'Invalid share link identifier.', 'INVALID_SHARE_ID');
      }
      const shared = await repo.getSharedBrief(shareId);
      res.json(shared);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
