import { pino } from 'pino';
import { createApp, type AppDeps } from '../app.ts';
import type { AiConfig } from '../ai/config.ts';
import type { AuthConfig } from '../auth/config.ts';
import { mountApiRoutes } from '../routes.ts';

export const APP_URL = 'http://app.test';

export const testEnv: AppDeps['env'] = {
  NODE_ENV: 'test',
  PUBLIC_APP_URL: APP_URL,
  CORS_ORIGINS: [],
  TRUST_PROXY: 0,
  RATE_LIMIT_PER_MINUTE: 1000,
  APP_VERSION: 'test',
};

/** The whole API, as production builds it, with test settings. */
export function createTestApp(auth: Partial<AuthConfig> = {}, ai?: AiConfig) {
  const config: AuthConfig = { publicAppUrl: APP_URL, secureCookies: false, ...auth };
  return createApp({
    env: testEnv,
    logger: pino({ level: 'silent' }),
    checkDatabase: () => Promise.resolve(true),
    mountRoutes: (api) => {
      mountApiRoutes(api, config, ai);
    },
  });
}

export const account = {
  name: 'Ada',
  email: 'ada@example.com',
  password: 'correct horse battery',
};
