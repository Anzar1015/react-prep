import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { User } from '../models/user.ts';
import { account, APP_URL, createTestApp } from '../test/app.ts';
import { useTestDatabase } from '../test/database.ts';
import type { GoogleConfig } from './config.ts';
import { readIdToken } from './google.ts';
import { safeReturnTo } from './routes.ts';

useTestDatabase();

const google: GoogleConfig = {
  clientId: 'client-123',
  clientSecret: 'secret',
  redirectUri: `${APP_URL}/api/auth/google/callback`,
};

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

function idToken(claims: Record<string, unknown>) {
  return [
    encode({ alg: 'RS256' }),
    encode({
      iss: 'https://accounts.google.com',
      aud: google.clientId,
      sub: 'google-user-1',
      exp: Math.floor(Date.now() / 1000) + 3600,
      email: 'Grace@Example.com',
      email_verified: true,
      name: 'Grace',
      ...claims,
    }),
    'signature',
  ].join('.');
}

/** Stands in for Google's token endpoint, answering with an ID token whose nonce matches. */
function fakeGoogle(claims: Record<string, unknown> = {}) {
  let nonce = '';
  const fetch = vi.fn((_url: string | URL | Request, init?: RequestInit) => {
    const body = new URLSearchParams(String(init?.body));
    expect(body.get('code')).toBe('the-code');
    expect(body.get('code_verifier')).toBeTruthy();
    return Promise.resolve(
      Response.json({ id_token: idToken({ nonce, ...claims }), access_token: 'x' }),
    );
  });
  return {
    fetch: fetch as unknown as typeof globalThis.fetch,
    setNonce: (value: string) => {
      nonce = value;
    },
  };
}

/** Runs the whole round trip: start, Google's redirect back, and the callback. */
async function signInWithGoogle(
  claims: Record<string, unknown> = {},
  returnTo = '/learn/state',
) {
  const fake = fakeGoogle(claims);
  const agent = request.agent(createTestApp({ google, fetch: fake.fetch }));
  const start = await agent.get('/api/auth/google').query({ returnTo }).expect(303);
  const authorize = new URL(start.headers.location ?? '');
  fake.setNonce(authorize.searchParams.get('nonce') ?? '');
  const callback = await agent
    .get('/api/auth/google/callback')
    .query({ code: 'the-code', state: authorize.searchParams.get('state') });
  return { agent, start, authorize, callback };
}

describe('Google sign-in', () => {
  it('sends the browser to Google with state, nonce and PKCE', async () => {
    const { authorize, start } = await signInWithGoogle();
    expect(authorize.origin + authorize.pathname).toBe(
      'https://accounts.google.com/o/oauth2/v2/auth',
    );
    expect(Object.fromEntries(authorize.searchParams)).toMatchObject({
      client_id: google.clientId,
      redirect_uri: google.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      code_challenge_method: 'S256',
    });
    expect(authorize.searchParams.get('state')).toHaveLength(43);
    expect(String(start.headers['set-cookie'])).toMatch(
      /rp_google=.*Path=\/api\/auth\/google.*HttpOnly/,
    );
  });

  it('creates an account and returns to the page the learner came from', async () => {
    const { agent, callback } = await signInWithGoogle();
    expect(callback.status).toBe(303);
    expect(callback.headers.location).toBe(`${APP_URL}/learn/state`);

    const { body } = await agent.get('/api/auth/session');
    expect(body.user).toMatchObject({
      email: 'grace@example.com',
      name: 'Grace',
      google: true,
      hasPassword: false,
    });
  });

  it('signs the same Google account into the same ReactPrep account', async () => {
    await signInWithGoogle();
    await signInWithGoogle({ email: 'grace.new@example.com' });
    expect(await User.countDocuments()).toBe(1);
  });

  it('does not take over an existing password account', async () => {
    await request(createTestApp())
      .post('/api/auth/register')
      .send({ ...account, email: 'grace@example.com' });
    const { callback, agent } = await signInWithGoogle();
    expect(callback.headers.location).toBe(`${APP_URL}/signin?error=account_exists`);
    expect((await agent.get('/api/auth/session')).body.user).toBeNull();
  });

  it('fails safely when the state does not match', async () => {
    const fake = fakeGoogle();
    const agent = request.agent(createTestApp({ google, fetch: fake.fetch }));
    await agent.get('/api/auth/google');
    const res = await agent
      .get('/api/auth/google/callback')
      .query({ code: 'the-code', state: 'forged' })
      .expect(303);
    expect(res.headers.location).toBe(`${APP_URL}/signin?error=google_failed`);
    expect(fake.fetch).not.toHaveBeenCalled();
  });

  it('fails when there was no sign-in attempt from this browser', async () => {
    const res = await request(createTestApp({ google }))
      .get('/api/auth/google/callback')
      .query({ code: 'the-code', state: 'anything' });
    expect(res.headers.location).toBe(`${APP_URL}/signin?error=google_failed`);
  });

  it('reports a cancelled sign-in', async () => {
    const res = await request(createTestApp({ google }))
      .get('/api/auth/google/callback')
      .query({ error: 'access_denied' });
    expect(res.headers.location).toBe(`${APP_URL}/signin?error=google_cancelled`);
  });

  it('refuses unverified emails and tokens meant for another app', async () => {
    for (const claims of [{ email_verified: false }, { aud: 'someone-else' }]) {
      const { callback } = await signInWithGoogle(claims);
      expect(callback.headers.location).toBe(`${APP_URL}/signin?error=google_failed`);
    }
    expect(await User.countDocuments()).toBe(0);
  });

  it('says so when Google sign-in is not set up', async () => {
    const res = await request(createTestApp()).get('/api/auth/google').expect(303);
    expect(res.headers.location).toBe(`${APP_URL}/signin?error=google_unavailable`);
  });
});

describe('readIdToken', () => {
  const options = { clientId: google.clientId, nonce: 'n', now: Date.now() };

  it('rejects expired tokens, wrong issuers, wrong nonces and junk', () => {
    expect(() => readIdToken(idToken({ nonce: 'n', exp: 1 }), options)).toThrow(
      /expired/,
    );
    expect(() =>
      readIdToken(idToken({ nonce: 'n', iss: 'https://evil.example' }), options),
    ).toThrow(/issuer/);
    expect(() => readIdToken(idToken({ nonce: 'other' }), options)).toThrow(/Nonce/);
    expect(() => readIdToken('junk', options)).toThrow(/malformed/);
  });
});

describe('safeReturnTo', () => {
  it('keeps paths on this site and drops everything else', () => {
    expect(safeReturnTo('/learn/state?tab=tests')).toBe('/learn/state?tab=tests');
    for (const unsafe of [
      '//evil.example',
      '/\\evil.example',
      'https://evil.example',
      42,
    ]) {
      expect(safeReturnTo(unsafe)).toBe('/learn');
    }
  });
});
