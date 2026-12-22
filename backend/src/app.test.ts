import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './app.js';

async function requestJson(
  server: http.Server,
  method: string,
  path: string,
  body?: unknown
): Promise<{ status: number; data: Record<string, unknown> }> {
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Server address unavailable');
  }
  const url = `http://127.0.0.1:${address.port}${path}`;
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as Record<string, unknown>;
  return { status: res.status, data };
}

test('Backend API routes validate inputs and return expected status codes', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    const health = await requestJson(server, 'GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    // Verify Vercel git-main preview origin is allowed by CORS
    const previewRes = await fetch(
      `http://127.0.0.1:${(server.address() as { port: number }).port}/api/health`,
      {
        headers: {
          Origin: 'https://frontend-19dh-git-main-sejalsoni30s-projects.vercel.app',
        },
      }
    );
    assert.equal(previewRes.status, 200);
    assert.equal(
      previewRes.headers.get('access-control-allow-origin'),
      'https://frontend-19dh-git-main-sejalsoni30s-projects.vercel.app'
    );

    const badAnalyze = await requestJson(server, 'POST', '/api/analyze', {
      requestText: 'too short',
    });
    assert.equal(badAnalyze.status, 400);
    assert.equal(badAnalyze.data.error, 'Validation failed');

    const unconfiguredAnalyze = await requestJson(server, 'POST', '/api/analyze', {
      requestText: 'Build a responsive client portal with login and billing.',
    });
    assert.equal(unconfiguredAnalyze.status, 503);
    assert.equal(unconfiguredAnalyze.data.code, 'PIPELINE_UNAVAILABLE');

    const badCompare = await requestJson(server, 'POST', '/api/compare', {
      originalRequest: 'short',
      updatedRequest: 'short',
    });
    assert.equal(badCompare.status, 400);

    const notFound = await requestJson(server, 'GET', '/api/nonexistent');
    assert.equal(notFound.status, 404);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
