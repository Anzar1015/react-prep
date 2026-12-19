import mongoose from 'mongoose';
import type { Logger } from '../config/logger.ts';

mongoose.set('strictQuery', true);
// While the database is unreachable, give up on a query after two seconds (the
// API answers 503) instead of the default ten.
mongoose.set('bufferTimeoutMS', 2000);

/** A write that broke a unique index, such as a second account for one email. */
export const isDuplicateKey = (error: unknown) =>
  error instanceof mongoose.mongo.MongoServerError && error.code === 11000;

export async function connectDatabase(uri: string) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

/** True when the database answers a ping right now. */
export async function isDatabaseReady() {
  const { connection } = mongoose;
  if (connection.readyState !== mongoose.ConnectionStates.connected || !connection.db) {
    return false;
  }
  try {
    await connection.db.admin().ping();
    return true;
  } catch {
    return false;
  }
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });

/**
 * Connects in the background, retrying with backoff, so the API starts (and
 * reports itself not ready) even while the database is unreachable. Once
 * connected, the driver reconnects by itself.
 */
export async function connectWithRetry(uri: string, logger: Logger, signal: AbortSignal) {
  for (let attempt = 1; !signal.aborted; attempt++) {
    try {
      await connectDatabase(uri);
      logger.info('Connected to MongoDB');
      return;
    } catch (error) {
      const delay = Math.min(30_000, 1000 * 2 ** (attempt - 1));
      const reason = error instanceof Error ? error.message : String(error);
      logger.warn({ reason, attempt, retryInMs: delay }, 'MongoDB connection failed');
      await wait(delay, signal);
    }
  }
}
