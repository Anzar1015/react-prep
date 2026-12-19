import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Read @reactprep/shared from its TypeScript source, so tests need no build.
  resolve: { conditions: ['source'] },
  ssr: { resolve: { conditions: ['source'] } },
  test: {
    environment: 'node',
    restoreMocks: true,
    // The first run downloads a MongoDB binary for the database tests.
    hookTimeout: 120_000,
  },
});
