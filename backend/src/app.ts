import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: false,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'briefready-backend',
      timestamp: new Date().toISOString(),
      llmConfigured: Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY !== 'your_gemini_api_key_here'),
      model: env.GEMINI_MODEL,
    });
  });

  return app;
}
