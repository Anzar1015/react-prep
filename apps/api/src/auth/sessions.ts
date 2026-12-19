import { createHash, randomBytes } from 'node:crypto';
import type { Request, RequestHandler, Response } from 'express';
import type { Types } from 'mongoose';
import { HttpError } from '../http/errors.ts';
import { Session } from '../models/session.ts';
import { User, type UserRecord } from '../models/user.ts';
import type { AuthConfig } from './config.ts';
import { baseCookie, readCookie } from './cookies.ts';

const DAY = 86_400_000;
export const SESSION_DAYS = 30;

/** The `__Host-` prefix makes browsers refuse the cookie unless it's Secure, host-only and site-wide. */
export const sessionCookieName = (secure: boolean) =>
  secure ? '__Host-rp_session' : 'rp_session';

const sessionCookie = (secure: boolean) => ({ ...baseCookie(secure), path: '/' });

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('base64url');

interface Auth {
  user: UserRecord;
  sessionId: Types.ObjectId;
}

// Kept beside the request rather than on it, so Express's types stay untouched.
const authByRequest = new WeakMap<Request, Auth>();

export function currentAuth(req: Request) {
  return authByRequest.get(req);
}

/** The signed-in user, or a 401 for everyone else. */
export function requireUser(req: Request): UserRecord {
  const auth = authByRequest.get(req);
  if (!auth) throw new HttpError(401, 'unauthorized', 'Sign in to continue.');
  return auth.user;
}

function setSessionCookie(
  res: Response,
  config: AuthConfig,
  token: string,
  expires: Date,
) {
  res.cookie(sessionCookieName(config.secureCookies), token, {
    ...sessionCookie(config.secureCookies),
    expires,
  });
}

export function clearSessionCookie(res: Response, config: AuthConfig) {
  res.clearCookie(
    sessionCookieName(config.secureCookies),
    sessionCookie(config.secureCookies),
  );
}

/** Signs the user in with a brand-new session, whatever the browser had before. */
export async function startSession(
  req: Request,
  res: Response,
  config: AuthConfig,
  userId: Types.ObjectId,
) {
  const previous = readCookie(req, sessionCookieName(config.secureCookies));
  if (previous) await Session.deleteOne({ tokenHash: hashToken(previous) });

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY);
  await Session.create({
    tokenHash: hashToken(token),
    userId,
    expiresAt,
    userAgent: req.get('user-agent')?.slice(0, 200),
  });
  setSessionCookie(res, config, token, expiresAt);
}

export async function endSession(req: Request, res: Response, config: AuthConfig) {
  const token = readCookie(req, sessionCookieName(config.secureCookies));
  if (token) await Session.deleteOne({ tokenHash: hashToken(token) });
  clearSessionCookie(res, config);
}

/**
 * Works out who is signed in. Sessions last 30 days and renew themselves when
 * used in the second half of that, so active learners stay signed in.
 */
export function loadSession(config: AuthConfig): RequestHandler {
  return async (req, res, next) => {
    const token = readCookie(req, sessionCookieName(config.secureCookies));
    if (!token) {
      next();
      return;
    }
    const session = await Session.findOne({
      tokenHash: hashToken(token),
      expiresAt: { $gt: new Date() },
    }).lean();
    const user = session && (await User.findById(session.userId).lean<UserRecord>());
    if (!session || !user) {
      clearSessionCookie(res, config);
      next();
      return;
    }

    authByRequest.set(req, { user, sessionId: session._id });
    if (session.expiresAt.getTime() - Date.now() < (SESSION_DAYS / 2) * DAY) {
      const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY);
      await Session.updateOne({ _id: session._id }, { expiresAt });
      setSessionCookie(res, config, token, expiresAt);
    }
    next();
  };
}
