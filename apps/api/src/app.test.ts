import { healthSchema, readinessSchema, apiErrorSchema } from '@reactprep/shared';
import { pino } from 'pino';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp, type AppDeps } from './app.ts';
import { parseInput } from './http/validate.ts';

const env: AppDeps['env'] = {
  NODE_ENV: 'test',
  PUBLIC_APP_URL: 'http://app.test',
  CORS_ORIGINS: [],
  TRUST_PROXY: 0,
  RATE_LIMIT_PER_MINUTE: 1000,
  APP_VERSION: 'test-1',
};

function makeApp(overrides: Partial<AppDeps> = {}) {
  return createApp({
    env,
    logger: pino({ level: 'silent' }),
    checkDatabase: () => Promise.resolve(true),
    ...overrides,
  });
}

describe('health', () => {
  it('reports the process as alive', async () => {
    const res = await request(makeApp()).get('/api/health').expect(200);
    const body = healthSchema.parse(res.body);
    expect(body.version).toBe('test-1');
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('is ready when the database answers', async () => {
    const res = await request(makeApp()).get('/api/health/ready').expect(200);
    expect(readinessSchema.parse(res.body)).toEqual({
      status: 'ready',
      checks: { database: 'up' },
    });
  });

  it('is unavailable when the database does not', async () => {
    const app = makeApp({ checkDatabase: () => Promise.resolve(false) });
    const res = await request(app).get('/api/health/ready').expect(503);
    expect(res.body).toEqual({ status: 'unavailable', checks: { database: 'down' } });
  });
});

describe('errors', () => {
  it('answers unknown routes with a 404 in the shared shape', async () => {
    const res = await request(makeApp()).get('/api/nope').expect(404);
    const { error } = apiErrorSchema.parse(res.body);
    expect(error.code).toBe('not_found');
    expect(error.requestId).toBe(res.headers['x-request-id']);
  });

  it('rejects malformed JSON', async () => {
    const res = await request(makeApp())
      .post('/api/anything')
      .set('Content-Type', 'application/json')
      .send('{"broken":')
      .expect(400);
    expect(res.body.error.code).toBe('bad_request');
  });

  it('rejects bodies over 100 kB', async () => {
    const res = await request(makeApp())
      .post('/api/anything')
      .send({ text: 'x'.repeat(110_000) })
      .expect(413);
    expect(res.body.error.code).toBe('payload_too_large');
  });

  it('hides the details of unexpected errors', async () => {
    const app = makeApp({
      mountRoutes: (api) => {
        api.get('/boom', () => {
          throw new Error('database password is hunter2');
        });
      },
    });
    const res = await request(app).get('/api/boom').expect(500);
    expect(res.body.error).toMatchObject({
      code: 'internal',
      message: 'Something went wrong.',
    });
    expect(JSON.stringify(res.body)).not.toContain('hunter2');
  });

  it('lists every validation problem', async () => {
    const schema = z.object({ email: z.email(), age: z.number().int().min(13) });
    const app = makeApp({
      mountRoutes: (api) => {
        api.post('/signup', (req, res) => {
          res.status(201).json(parseInput(schema, req.body));
        });
      },
    });
    const bad = await request(app).post('/api/signup').send({ email: 'nope', age: 9 });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('validation_failed');
    expect(bad.body.error.issues.map((i: { path: string }) => i.path)).toEqual([
      'email',
      'age',
    ]);
    await request(app).post('/api/signup').send({ email: 'a@b.co', age: 30 }).expect(201);
  });
});

describe('request handling', () => {
  it('passes a request id through, or makes one', async () => {
    const app = makeApp();
    const given = await request(app).get('/api/health').set('X-Request-Id', 'abc-123');
    expect(given.headers['x-request-id']).toBe('abc-123');
    const made = await request(app)
      .get('/api/health')
      .set('X-Request-Id', 'bad id <script>');
    expect(made.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('sets security headers', async () => {
    const res = await request(makeApp()).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('limits request rates, but not health checks', async () => {
    const app = makeApp({ env: { ...env, RATE_LIMIT_PER_MINUTE: 2 } });
    for (let i = 0; i < 2; i++) await request(app).get('/api/nope').expect(404);
    const limited = await request(app).get('/api/nope').expect(429);
    expect(limited.body.error.code).toBe('rate_limited');
    await request(app).get('/api/health').expect(200);
  });

  it('allows only the configured origins', async () => {
    const app = makeApp({ env: { ...env, CORS_ORIGINS: ['https://app.example'] } });
    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'https://app.example');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://app.example');
    const other = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });
});
