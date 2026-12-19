import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { GoogleConfig } from './config.ts';

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);

/** One sign-in attempt's secrets, kept in a short-lived cookie until Google sends the browser back. */
export interface GoogleAttempt {
  /** Ties Google's answer to this browser (stops login CSRF). */
  state: string;
  /** Ties the ID token to this attempt (stops replayed tokens). */
  nonce: string;
  /** PKCE: only this server can trade the code for tokens. */
  verifier: string;
  /** Where to send the learner afterwards. */
  returnTo: string;
}

export function newGoogleAttempt(returnTo: string): GoogleAttempt {
  const random = () => randomBytes(32).toString('base64url');
  return { state: random(), nonce: random(), verifier: random(), returnTo };
}

export function googleAuthorizeUrl(config: GoogleConfig, attempt: GoogleAttempt) {
  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: createHash('sha256').update(attempt.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return url.toString();
}

export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
}

export class GoogleSignInError extends Error {}

const claimsSchema = z.object({
  iss: z.string(),
  aud: z.string(),
  sub: z.string().min(1),
  exp: z.number(),
  email: z.email(),
  email_verified: z.union([z.boolean(), z.literal('true'), z.literal('false')]),
  name: z.string().optional(),
  nonce: z.string().optional(),
});

/**
 * Checks an ID token's claims. It came straight from Google's token endpoint
 * over TLS, so OpenID Connect doesn't require checking its signature too
 * (Core 1.0, section 3.1.3.7); the claims still have to be right.
 */
export function readIdToken(
  idToken: string,
  { clientId, nonce, now }: { clientId: string; nonce: string; now: number },
): GoogleProfile {
  const payload = idToken.split('.')[1];
  if (!payload) throw new GoogleSignInError('The ID token is malformed');
  let claims: z.infer<typeof claimsSchema>;
  try {
    claims = claimsSchema.parse(JSON.parse(Buffer.from(payload, 'base64url').toString()));
  } catch {
    throw new GoogleSignInError('The ID token is malformed');
  }
  if (!ISSUERS.has(claims.iss)) throw new GoogleSignInError('Unexpected issuer');
  if (claims.aud !== clientId) throw new GoogleSignInError('Token is for another app');
  if (claims.exp * 1000 <= now) throw new GoogleSignInError('Token has expired');
  if (claims.nonce !== nonce) throw new GoogleSignInError('Nonce does not match');
  if (claims.email_verified !== true && claims.email_verified !== 'true') {
    throw new GoogleSignInError('Google has not verified this email address');
  }
  return {
    googleId: claims.sub,
    email: claims.email.toLowerCase(),
    name: claims.name?.trim().slice(0, 60) ?? '',
  };
}

/** Trades the authorization code for the learner's verified Google profile. */
export async function exchangeGoogleCode(
  config: GoogleConfig,
  { code, attempt }: { code: string; attempt: GoogleAttempt },
  fetchImpl: typeof fetch = fetch,
): Promise<GoogleProfile> {
  const response = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: 'authorization_code',
      code_verifier: attempt.verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new GoogleSignInError(`Google's token endpoint answered ${response.status}`);
  }
  const body: unknown = await response.json();
  const idToken =
    typeof body === 'object' && body !== null && 'id_token' in body
      ? body.id_token
      : undefined;
  if (typeof idToken !== 'string')
    throw new GoogleSignInError('No ID token in the answer');
  return readIdToken(idToken, {
    clientId: config.clientId,
    nonce: attempt.nonce,
    now: Date.now(),
  });
}

/** The attempt, as stored in its cookie. Anything unexpected reads as no attempt. */
export function encodeAttempt(attempt: GoogleAttempt) {
  return Buffer.from(JSON.stringify(attempt)).toString('base64url');
}

const attemptSchema = z.object({
  state: z.string().min(1),
  nonce: z.string().min(1),
  verifier: z.string().min(1),
  returnTo: z.string(),
});

export function decodeAttempt(value: string | undefined): GoogleAttempt | undefined {
  if (!value) return undefined;
  try {
    return attemptSchema.parse(JSON.parse(Buffer.from(value, 'base64url').toString()));
  } catch {
    return undefined;
  }
}
