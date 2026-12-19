import { authResponseSchema, sessionResponseSchema } from '@reactprep/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { Session } from '../models/session.ts';
import { User } from '../models/user.ts';
import { account, APP_URL, createTestApp } from '../test/app.ts';
import { useTestDatabase } from '../test/database.ts';

useTestDatabase();

const sessionCookie = (res: request.Response) =>
  ([] as string[])
    .concat(res.headers['set-cookie'] ?? [])
    .find((cookie) => cookie.startsWith('rp_session='));

describe('registering', () => {
  it('creates the account, signs it in and never returns the hash', async () => {
    const agent = request.agent(createTestApp());
    const res = await agent.post('/api/auth/register').send(account).expect(201);

    const { user } = authResponseSchema.parse(res.body);
    expect(user).toMatchObject({ email: account.email, name: 'Ada', hasPassword: true });
    expect(JSON.stringify(res.body)).not.toContain('scrypt');
    expect(sessionCookie(res)).toMatch(/HttpOnly/);
    expect(sessionCookie(res)).toMatch(/SameSite=Lax/);

    const session = await agent.get('/api/auth/session').expect(200);
    expect(sessionResponseSchema.parse(session.body).user?.email).toBe(account.email);
    // Only a hash of the cookie's token is stored.
    const token = /rp_session=([^;]+)/.exec(sessionCookie(res) ?? '')?.[1];
    expect(await Session.exists({ tokenHash: token })).toBeNull();
  });

  it('normalises the email and refuses a second account for it', async () => {
    const app = createTestApp();
    await request(app)
      .post('/api/auth/register')
      .send({ ...account, email: '  Ada@Example.COM ' })
      .expect(201);
    expect(await User.countDocuments({ email: account.email })).toBe(1);

    const res = await request(app).post('/api/auth/register').send(account).expect(409);
    expect(res.body.error.code).toBe('conflict');
  });

  it('explains what is wrong with the input', async () => {
    const res = await request(createTestApp())
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: 'short' })
      .expect(400);
    expect(res.body.error.issues).toEqual([
      { path: 'email', message: 'Enter a valid email address.' },
      { path: 'password', message: 'Use at least 8 characters.' },
    ]);
  });

  it('refuses the email address as the password', async () => {
    const res = await request(createTestApp())
      .post('/api/auth/register')
      .send({ email: account.email, password: account.email })
      .expect(400);
    expect(res.body.error.issues[0].path).toBe('password');
  });
});

describe('signing in and out', () => {
  it('signs in with the right password, and out again', async () => {
    const app = createTestApp();
    await request(app).post('/api/auth/register').send(account);

    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .send({ email: 'ADA@example.com', password: account.password })
      .expect(200);
    expect((await agent.get('/api/auth/session')).body.user.email).toBe(account.email);

    await agent.post('/api/auth/logout').expect(204);
    expect((await agent.get('/api/auth/session')).body.user).toBeNull();
    expect(await Session.countDocuments()).toBe(1); // only the sign-up's session is left
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const app = createTestApp();
    await request(app).post('/api/auth/register').send(account);

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: account.email, password: 'not the password' })
      .expect(401);
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'not the password' })
      .expect(401);
    expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
  });

  it('starts a new session on every sign-in', async () => {
    const app = createTestApp();
    const agent = request.agent(app);
    const first = await agent.post('/api/auth/register').send(account);
    const second = await agent
      .post('/api/auth/login')
      .send({ email: account.email, password: account.password });
    expect(sessionCookie(second)).not.toBe(sessionCookie(first));
    expect(await Session.countDocuments()).toBe(1);
  });

  it('forgets sessions that have expired or been deleted', async () => {
    const agent = request.agent(createTestApp());
    await agent.post('/api/auth/register').send(account);
    await Session.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });

    const res = await agent.get('/api/auth/session');
    expect(res.body.user).toBeNull();
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it('slows down password guessing', async () => {
    const app = createTestApp({ signInAttempts: 2 });
    const guess = () =>
      request(app)
        .post('/api/auth/login')
        .send({ email: account.email, password: 'guess-guess' });
    await guess().expect(401);
    await guess().expect(401);
    const res = await guess().expect(429);
    expect(res.body.error.code).toBe('rate_limited');
  });

  it('uses Secure, host-only cookies over HTTPS', async () => {
    const res = await request(createTestApp({ secureCookies: true }))
      .post('/api/auth/register')
      .send(account)
      .expect(201);
    const cookie = ([] as string[]).concat(res.headers['set-cookie'] ?? [])[0];
    expect(cookie).toMatch(
      /^__Host-rp_session=.*; Path=\/;.*HttpOnly; Secure; SameSite=Lax/,
    );
  });
});

describe('cross-site requests', () => {
  it('refuses writes from other sites and allows the app', async () => {
    const app = createTestApp();
    const res = await request(app)
      .post('/api/auth/register')
      .set('Origin', 'https://evil.example')
      .send(account)
      .expect(403);
    expect(res.body.error.code).toBe('forbidden');

    await request(app)
      .post('/api/auth/register')
      .set('Origin', APP_URL)
      .send(account)
      .expect(201);
  });
});

describe('the session endpoint', () => {
  it('says which providers are available', async () => {
    const off = await request(createTestApp()).get('/api/auth/session');
    expect(off.body).toEqual({ user: null, providers: { google: false, ai: false } });
    expect(off.headers['cache-control']).toBe('no-store');

    const on = await request(
      createTestApp({ google: { clientId: 'id', clientSecret: 's', redirectUri: 'r' } }),
    ).get('/api/auth/session');
    expect(on.body.providers.google).toBe(true);
  });
});
