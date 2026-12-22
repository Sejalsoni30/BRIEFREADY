import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { createBriefRouter } from './routes/briefRoutes.js';
import { createProjectRouter } from './routes/projectRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { isFirestoreConfigured } from './db/firestoreClient.js';
import type { ProjectRepository } from './db/projectRepository.js';
import type { BriefPipelineService } from './pipeline/types.js';

export function createApp(
  pipelineService?: BriefPipelineService,
  projectRepository?: ProjectRepository
) {
  const app = express();

  const allowedOrigins = env.FRONTEND_URL.split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  // Allow Vercel preview/branch deployments belonging to this exact BriefReady project & team
  const vercelPreviewPattern =
    /^https:\/\/frontend-19dh(?:-[a-z0-9-]+)*-sejalsoni30s-projects\.vercel\.app$/;

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (
          allowedOrigins.includes('*') ||
          allowedOrigins.includes(normalized) ||
          vercelPreviewPattern.test(normalized)
        ) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: false,
    })
  );

  app.use(express.json({ limit: '500kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'briefready-backend',
      timestamp: new Date().toISOString(),
      llmConfigured: Boolean(
        env.GEMINI_API_KEY && env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
      ),
      dbConfigured: isFirestoreConfigured(),
      model: env.GEMINI_MODEL,
    });
  });

  app.use('/api', createBriefRouter(pipelineService));
  app.use('/api', createProjectRouter(projectRepository, pipelineService));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use(errorHandler);

  return app;
}
