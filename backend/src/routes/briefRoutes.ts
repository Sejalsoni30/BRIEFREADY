import { Router } from 'express';
import {
  AnalyzeRequestPayloadSchema,
  AskBriefReadyRequestSchema,
  ScopeComparisonRequestSchema,
} from '@briefready/shared';
import { validateBody } from '../middleware/validate.js';
import { rateLimitMiddleware } from '../middleware/rateLimit.js';
import { AppError } from '../middleware/errorHandler.js';
import type { BriefPipelineService } from '../pipeline/types.js';

export function createBriefRouter(pipelineService?: BriefPipelineService) {
  const router = Router();

  const requireService = () => {
    if (!pipelineService) {
      throw new AppError(
        503,
        'Analysis pipeline service is not initialized. Configure GEMINI_API_KEY in .env.',
        'PIPELINE_UNAVAILABLE'
      );
    }
    return pipelineService;
  };

  router.post(
    '/analyze',
    rateLimitMiddleware,
    validateBody(AnalyzeRequestPayloadSchema),
    async (req, res, next) => {
      try {
        const service = requireService();
        const { requestText } = req.body as { requestText: string };

        const wantsStream = req.query.stream === 'true';
        if (wantsStream) {
          res.setHeader('Content-Type', 'text/event-stream');
          res.setHeader('Cache-Control', 'no-cache');
          res.setHeader('Connection', 'keep-alive');

          try {
            const brief = await service.analyzeRequest(requestText, (status) => {
              res.write(`event: stage\ndata: ${JSON.stringify(status)}\n\n`);
            });

            res.write(`event: complete\ndata: ${JSON.stringify(brief)}\n\n`);
            res.end();
          } catch (streamErr) {
            const message =
              streamErr instanceof Error ? streamErr.message : 'Pipeline execution failed';
            res.write(`event: error\ndata: ${JSON.stringify({ error: message })}\n\n`);
            res.end();
          }
          return;
        }

        const brief = await service.analyzeRequest(requestText);
        res.json(brief);
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/ask',
    rateLimitMiddleware,
    validateBody(AskBriefReadyRequestSchema),
    async (req, res, next) => {
      try {
        const service = requireService();
        const result = await service.askBriefReady(req.body);
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/compare',
    rateLimitMiddleware,
    validateBody(ScopeComparisonRequestSchema),
    async (req, res, next) => {
      try {
        const service = requireService();
        const result = await service.compareScopes(req.body);
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
