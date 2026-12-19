import { MongoMemoryServer } from 'mongodb-memory-server';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    mongoUri: string;
  }
}

/** One MongoDB for the whole run; each test file gets its own database in it. */
export default async function setup(project: TestProject) {
  // Usually under a second, but antivirus scanning the binary can make it much
  // slower on some machines, so be patient and say why the run is slow.
  const started = Date.now();
  const server = await MongoMemoryServer.create({ instance: { launchTimeout: 180_000 } });
  const seconds = (Date.now() - started) / 1000;
  if (seconds > 5)
    console.warn(`MongoDB for the tests took ${seconds.toFixed(0)} s to start.`);
  project.provide('mongoUri', server.getUri());
  return async () => {
    await server.stop();
  };
}
