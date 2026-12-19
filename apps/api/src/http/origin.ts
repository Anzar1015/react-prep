import type { RequestHandler } from 'express';
import { HttpError } from './errors.ts';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Refuses writes sent by pages on other sites (cross-site request forgery),
 * on top of the session cookie's SameSite=Lax. Browsers always send Origin
 * with these requests; requests without one come from other programs, which
 * can't borrow a learner's cookies anyway.
 */
export function sameOriginWrites(allowedOrigins: string[]): RequestHandler {
  const allowed = new Set(allowedOrigins);
  return (req, _res, next) => {
    const origin = req.get('origin');
    if (SAFE_METHODS.has(req.method) || origin === undefined || allowed.has(origin)) {
      next();
      return;
    }
    next(new HttpError(403, 'forbidden', 'Requests from other sites are not allowed.'));
  };
}
