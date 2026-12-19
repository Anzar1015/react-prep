import { MongoMemoryServer } from 'mongodb-memory-server';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connectWithRetry, disconnectDatabase, isDatabaseReady } from './mongo.ts';

// A real, throwaway MongoDB: the first run downloads its binary.
let mongo: MongoMemoryServer | undefined;

beforeAll(async () => {
  // The first start can be slow while antivirus scans the binary.
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
});

describe('database connection', () => {
  it('is not ready before connecting', async () => {
    expect(await isDatabaseReady()).toBe(false);
  });

  it('connects, reports ready, and stops being ready after disconnecting', async () => {
    if (!mongo) throw new Error('MongoDB did not start');
    await connectWithRetry(
      mongo.getUri(),
      pino({ level: 'silent' }),
      new AbortController().signal,
    );
    expect(await isDatabaseReady()).toBe(true);
    await disconnectDatabase();
    expect(await isDatabaseReady()).toBe(false);
  });

  it('stops retrying when asked', async () => {
    const stop = new AbortController();
    const attempt = connectWithRetry(
      'mongodb://127.0.0.1:1/unreachable',
      pino({ level: 'silent' }),
      stop.signal,
    );
    setTimeout(() => stop.abort(), 6000);
    await attempt;
    expect(await isDatabaseReady()).toBe(false);
  }, 20_000);
});
