import type { Health, Readiness } from '@reactprep/shared';
import { Router } from 'express';

interface HealthDeps {
  version: string;
  checkDatabase: () => Promise<boolean>;
}

/**
 * Liveness (`/`) says the process is running; a host restarts it when this
 * fails. Readiness (`/ready`) also checks the database; a host stops sending
 * traffic while this fails.
 */
export function healthRouter({ version, checkDatabase }: HealthDeps) {
  const router = Router();

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  router.get('/', (_req, res) => {
    const body: Health = {
      status: 'ok',
      version,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
    res.json(body);
  });

  router.get('/ready', async (_req, res) => {
    const database = (await checkDatabase()) ? 'up' : 'down';
    const body: Readiness = {
      status: database === 'up' ? 'ready' : 'unavailable',
      checks: { database },
    };
    res.status(database === 'up' ? 200 : 503).json(body);
  });

  return router;
}
