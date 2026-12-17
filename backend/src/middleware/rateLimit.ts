import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';

interface RateLimitEntry {
  timestamps: number[];
}

const store = new Map<string, RateLimitEntry>();

export function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const windowStart = now - env.RATE_LIMIT_WINDOW_MS;

  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

  res.setHeader('X-RateLimit-Limit', String(env.RATE_LIMIT_MAX_REQUESTS));
  res.setHeader(
    'X-RateLimit-Remaining',
    String(Math.max(0, env.RATE_LIMIT_MAX_REQUESTS - entry.timestamps.length))
  );

  if (entry.timestamps.length >= env.RATE_LIMIT_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many requests. Please wait before submitting another analysis.',
    });
    return;
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  next();
}
