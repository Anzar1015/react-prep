import type { Router } from 'express';
import type { AuthConfig } from './auth/config.ts';
import { authRouter } from './auth/routes.ts';
import { loadSession } from './auth/sessions.ts';
import { meRouter } from './me/routes.ts';

/** Every route beyond the health checks. */
export function mountApiRoutes(api: Router, config: AuthConfig) {
  api.use(loadSession(config));
  api.use('/auth', authRouter(config));
  api.use('/me', meRouter(config));
}
