import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { account, createTestApp } from '../test/app.ts';

// No database in this file: the connection was never opened.
describe('without a database', () => {
  it('answers 503 within a few seconds instead of hanging', async () => {
    const started = Date.now();
    const res = await request(createTestApp()).post('/api/auth/register').send(account);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('unavailable');
    expect(Date.now() - started).toBeLessThan(5000);
  });

  it('still says who is signed in: nobody, without a session cookie', async () => {
    await request(createTestApp()).get('/api/auth/session').expect(200);
  });
});
