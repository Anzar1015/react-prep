import { aiConfigFromEnv } from './ai/config.ts';
import { createApp } from './app.ts';
import { authConfigFromEnv } from './auth/config.ts';
import { loadEnv } from './config/env.ts';
import { createLogger } from './config/logger.ts';
import { connectWithRetry, disconnectDatabase, isDatabaseReady } from './db/mongo.ts';
import { mountApiRoutes } from './routes.ts';

const SHUTDOWN_TIMEOUT_MS = 10_000;

const env = loadEnv();
const logger = createLogger(env);

const auth = authConfigFromEnv(env);
const ai = aiConfigFromEnv(env);
const app = createApp({
  env,
  logger,
  checkDatabase: isDatabaseReady,
  mountRoutes: (api) => {
    mountApiRoutes(api, auth, ai);
  },
});
const server = app.listen(env.PORT, () => {
  logger.info(
    {
      port: env.PORT,
      version: env.APP_VERSION,
      google: Boolean(auth.google),
      ai: ai?.model ?? false,
    },
    'API listening',
  );
});

const stopConnecting = new AbortController();
void connectWithRetry(env.MONGODB_URI, logger, stopConnecting.signal);

/** Finish in-flight requests, close the database, then exit. */
async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down');
  setTimeout(() => {
    logger.error('Shutdown took too long; exiting');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();

  stopConnecting.abort();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await disconnectDatabase();
  process.exit(0);
}

process.once('SIGTERM', () => void shutdown('SIGTERM'));
process.once('SIGINT', () => void shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'Unhandled promise rejection');
  process.exit(1);
});
