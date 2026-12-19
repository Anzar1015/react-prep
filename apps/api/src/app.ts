import { randomUUID } from 'node:crypto';
import cors from 'cors';
import express, { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Env } from './config/env.ts';
import type { Logger } from './config/logger.ts';
import { errorHandler, HttpError, notFound } from './http/errors.ts';
import { sameOriginWrites } from './http/origin.ts';
import { healthRouter } from './routes/health.ts';

export interface AppDeps {
  env: Pick<
    Env,
    | 'NODE_ENV'
    | 'CORS_ORIGINS'
    | 'TRUST_PROXY'
    | 'RATE_LIMIT_PER_MINUTE'
    | 'APP_VERSION'
    | 'PUBLIC_APP_URL'
  >;
  logger: Logger;
  checkDatabase: () => Promise<boolean>;
  /** Adds routes under /api, after the shared middleware. */
  mountRoutes?: (api: Router) => void;
}

/** The web app's `npm run preview` server, allowed to write outside production. */
export const LOCAL_PREVIEW_URL = 'http://localhost:4180';

/** Routes that take more than the usual 100 kB: a whole device's saved work. */
const LARGE_BODY_PATHS = new Set(['/api/me/data/merge']);

/** A request id from a trusted proxy, if it looks like one. */
const REQUEST_ID = /^[\w.-]{1,100}$/;

/**
 * Builds the Express app without starting it, so tests can drive it with
 * supertest and production can wrap it in a server.
 */
export function createApp({ env, logger, checkDatabase, mountRoutes }: AppDeps) {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(
    pinoHttp({
      logger,
      genReqId(req, res) {
        const incoming = req.headers['x-request-id'];
        const id =
          typeof incoming === 'string' && REQUEST_ID.test(incoming)
            ? incoming
            : randomUUID();
        res.setHeader('X-Request-Id', id);
        return id;
      },
      // Enough to trace a request, without headers (and whatever is in them).
      serializers: {
        req: (req: { id: unknown; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          url: req.url,
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
      // Health checks run every few seconds; logging them is noise.
      autoLogging: { ignore: (req) => req.url?.startsWith('/api/health') ?? false },
    }),
  );
  app.use(helmet());
  if (env.CORS_ORIGINS.length > 0) {
    app.use(cors({ origin: env.CORS_ORIGINS, credentials: true }));
  }
  app.use(
    sameOriginWrites([
      env.PUBLIC_APP_URL,
      ...env.CORS_ORIGINS,
      ...(env.NODE_ENV === 'production' ? [] : [LOCAL_PREVIEW_URL]),
    ]),
  );
  const json = express.json({ limit: '100kb' });
  const largeJson = express.json({ limit: '2mb' });
  app.use((req, res, next) => {
    (LARGE_BODY_PATHS.has(req.path) ? largeJson : json)(req, res, next);
  });

  const api = Router();
  // Before the rate limit: hosts poll these constantly.
  api.use('/health', healthRouter({ version: env.APP_VERSION, checkDatabase }));
  api.use(
    rateLimit({
      windowMs: 60_000,
      limit: env.RATE_LIMIT_PER_MINUTE,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (_req, _res, next) => {
        next(
          new HttpError(429, 'rate_limited', 'Too many requests. Try again in a minute.'),
        );
      },
    }),
  );
  mountRoutes?.(api);
  app.use('/api', api);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
