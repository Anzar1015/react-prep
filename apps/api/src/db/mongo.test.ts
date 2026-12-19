import { pino } from 'pino';
import { afterAll, describe, expect, inject, it } from 'vitest';
import { connectWithRetry, disconnectDatabase, isDatabaseReady } from './mongo.ts';

const logger = pino({ level: 'silent' });

afterAll(async () => {
  await disconnectDatabase();
});

describe('database connection', () => {
  it('is not ready before connecting', async () => {
    expect(await isDatabaseReady()).toBe(false);
  });

  it('connects, reports ready, and stops being ready after disconnecting', async () => {
    await connectWithRetry(inject('mongoUri'), logger, new AbortController().signal);
    expect(await isDatabaseReady()).toBe(true);
    await disconnectDatabase();
    expect(await isDatabaseReady()).toBe(false);
  });

  it('stops retrying when asked', async () => {
    const stop = new AbortController();
    const attempt = connectWithRetry(
      'mongodb://127.0.0.1:1/unreachable',
      logger,
      stop.signal,
    );
    setTimeout(() => stop.abort(), 6000);
    await attempt;
    expect(await isDatabaseReady()).toBe(false);
  }, 20_000);
});
