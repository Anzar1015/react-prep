import {
  loginInputSchema,
  registerInputSchema,
  type AuthResponse,
  type SessionResponse,
  type SignInErrorCode,
} from '@reactprep/shared';
import { Router, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { isDuplicateKey } from '../db/mongo.ts';
import { HttpError } from '../http/errors.ts';
import { parseInput } from '../http/validate.ts';
import { User, type UserRecord } from '../models/user.ts';
import type { AuthConfig } from './config.ts';
import { baseCookie, readCookie } from './cookies.ts';
import {
  decodeAttempt,
  encodeAttempt,
  exchangeGoogleCode,
  googleAuthorizeUrl,
  newGoogleAttempt,
} from './google.ts';
import { dummyHash, hashPassword, verifyPassword } from './password.ts';
import { currentAuth, endSession, startSession } from './sessions.ts';
import { toPublicUser } from './user.ts';

const GOOGLE_COOKIE = 'rp_google';
const GOOGLE_COOKIE_PATH = '/api/auth/google';

/** A path on this site, never another site (`//evil.example` or `/\evil.example`). */
export function safeReturnTo(value: unknown) {
  return typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\') &&
    value.length <= 500
    ? value
    : '/learn';
}

/** `offers.ai`: whether the AI tutor is configured, which the session reports. */
export function authRouter(config: AuthConfig, offers: { ai: boolean } = { ai: false }) {
  const router = Router();

  // Slows down password guessing. Successful sign-ins don't count.
  const attempts = rateLimit({
    windowMs: 15 * 60_000,
    limit: config.signInAttempts ?? 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(
        new HttpError(
          429,
          'rate_limited',
          'Too many attempts. Wait 15 minutes, then try again.',
        ),
      );
    },
  });

  const signedIn = (res: Response, user: UserRecord, status = 200) => {
    const body: AuthResponse = { user: toPublicUser(user) };
    res.status(status).json(body);
  };

  router.get('/session', (req, res) => {
    const auth = currentAuth(req);
    const body: SessionResponse = {
      user: auth ? toPublicUser(auth.user) : null,
      providers: { google: Boolean(config.google), ai: offers.ai },
    };
    res.set('Cache-Control', 'no-store').json(body);
  });

  router.post('/register', attempts, async (req, res) => {
    const input = parseInput(registerInputSchema, req.body);
    const conflict = new HttpError(
      409,
      'conflict',
      'An account with this email already exists. Sign in instead.',
    );
    if (await User.exists({ email: input.email })) throw conflict;

    let user;
    try {
      user = await User.create({
        email: input.email,
        name: input.name,
        passwordHash: await hashPassword(input.password),
      });
    } catch (error) {
      // Two sign-ups with the same email at once: the unique index decides.
      if (isDuplicateKey(error)) throw conflict;
      throw error;
    }
    await startSession(req, res, config, user._id);
    signedIn(res, user.toObject(), 201);
  });

  router.post('/login', attempts, async (req, res) => {
    const input = parseInput(loginInputSchema, req.body);
    const user = await User.findOne({ email: input.email }).lean<UserRecord>();
    // The same work, and the same answer, whether or not the account exists.
    const valid = await verifyPassword(
      input.password,
      user?.passwordHash ?? (await dummyHash()),
    );
    if (!user?.passwordHash || !valid) {
      throw new HttpError(401, 'unauthorized', 'Email or password is incorrect.');
    }
    await startSession(req, res, config, user._id);
    signedIn(res, user);
  });

  router.post('/logout', async (req, res) => {
    await endSession(req, res, config);
    res.status(204).end();
  });

  const backToSignIn = (res: Response, error: SignInErrorCode) => {
    res.redirect(303, `${config.publicAppUrl}/signin?error=${error}`);
  };

  router.get('/google', (req, res) => {
    if (!config.google) {
      backToSignIn(res, 'google_unavailable');
      return;
    }
    const attempt = newGoogleAttempt(safeReturnTo(req.query.returnTo));
    res.cookie(GOOGLE_COOKIE, encodeAttempt(attempt), {
      ...baseCookie(config.secureCookies),
      path: GOOGLE_COOKIE_PATH,
      maxAge: 10 * 60_000,
    });
    res.redirect(303, googleAuthorizeUrl(config.google, attempt));
  });

  router.get('/google/callback', async (req: Request, res: Response) => {
    const attempt = decodeAttempt(readCookie(req, GOOGLE_COOKIE));
    res.clearCookie(GOOGLE_COOKIE, {
      ...baseCookie(config.secureCookies),
      path: GOOGLE_COOKIE_PATH,
    });
    const { code, state, error } = req.query;

    if (!config.google) return backToSignIn(res, 'google_unavailable');
    // The learner pressed Cancel on Google's page.
    if (error === 'access_denied') return backToSignIn(res, 'google_cancelled');
    if (!attempt || typeof code !== 'string' || state !== attempt.state) {
      req.log.warn('Google sign-in: missing or mismatched state');
      return backToSignIn(res, 'google_failed');
    }

    let profile;
    try {
      profile = await exchangeGoogleCode(
        config.google,
        { code, attempt },
        config.fetch ?? fetch,
      );
    } catch (failure) {
      req.log.warn({ reason: (failure as Error).message }, 'Google sign-in failed');
      return backToSignIn(res, 'google_failed');
    }

    let user = await User.findOne({ googleId: profile.googleId }).lean<UserRecord>();
    if (!user) {
      // An existing account isn't linked automatically: without email
      // verification, whoever registered the address first might not own it.
      if (await User.exists({ email: profile.email })) {
        return backToSignIn(res, 'account_exists');
      }
      try {
        user = (
          await User.create({
            email: profile.email,
            name: profile.name,
            googleId: profile.googleId,
          })
        ).toObject();
      } catch (failure) {
        if (isDuplicateKey(failure)) return backToSignIn(res, 'account_exists');
        throw failure;
      }
    }

    await startSession(req, res, config, user._id);
    res.redirect(303, `${config.publicAppUrl}${attempt.returnTo}`);
  });

  return router;
}
