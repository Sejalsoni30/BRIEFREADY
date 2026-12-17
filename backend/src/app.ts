import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { createBriefRouter } from './routes/briefRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import type { BriefPipelineService } from './pipeline/types.js';

export function createApp(pipelineService?: BriefPipelineService) {
  const app = express();

  const allowedOrigins = env.FRONTEND_URL.split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: false,
    })
  );

  app.use(express.json({ limit: '150kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'briefready-backend',
      timestamp: new Date().toISOString(),
      llmConfigured: Boolean(
        env.GEMINI_API_KEY && env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
      ),
      model: env.GEMINI_MODEL,
    });
  });

  app.use('/api', createBriefRouter(pipelineService));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use(errorHandler);

  return app;
}
