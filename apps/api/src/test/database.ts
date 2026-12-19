import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, inject } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../db/mongo.ts';

/** A database of its own for one test file, emptied after every test. */
export function useTestDatabase() {
  beforeAll(async () => {
    const uri = new URL(inject('mongoUri'));
    uri.pathname = `/test-${randomUUID()}`;
    await connectDatabase(uri.toString());
    // Unique indexes must exist before the tests that rely on them.
    await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).init()));
  });

  afterEach(async () => {
    await Promise.all(
      Object.values(mongoose.connection.collections).map((collection) =>
        collection.deleteMany({}),
      ),
    );
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });
}
