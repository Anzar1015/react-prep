import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Read @reactprep/shared from its TypeScript source, so tests need no build.
  resolve: { conditions: ['source'] },
  ssr: { resolve: { conditions: ['source'] } },
  test: {
    environment: 'node',
    restoreMocks: true,
    // Starts the MongoDB the database tests share. The first run downloads it.
    globalSetup: './src/test/globalSetup.ts',
    hookTimeout: 120_000,
  },
});
