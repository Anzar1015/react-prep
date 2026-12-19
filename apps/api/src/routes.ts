import type { Router } from 'express';
import type { AiConfig } from './ai/config.ts';
import { aiRouter } from './ai/routes.ts';
import type { AuthConfig } from './auth/config.ts';
import { authRouter } from './auth/routes.ts';
import { loadSession } from './auth/sessions.ts';
import { meRouter } from './me/routes.ts';

/** Every route beyond the health checks. */
export function mountApiRoutes(api: Router, config: AuthConfig, ai?: AiConfig) {
  api.use(loadSession(config));
  api.use('/auth', authRouter(config, { ai: Boolean(ai) }));
  api.use('/me', meRouter(config));
  api.use('/ai', aiRouter(ai));
}
