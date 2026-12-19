import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { preloadFonts } from './plugins/preloadFonts.ts';
import { sandboxRuntime } from './plugins/sandboxRuntime.ts';
import { contentSecurityPolicy, securityHeaders } from './plugins/securityHeaders.ts';
import { siteFiles } from './plugins/siteFiles.ts';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, '');
  // Where /api goes in development and `npm run preview`. In production the
  // host forwards /api to the API (see netlify.toml and vercel.json).
  const api = { '/api': { target: env.API_PROXY_TARGET ?? 'http://localhost:4000' } };

  return {
    plugins: [
      react(),
      tailwindcss(),
      sandboxRuntime(),
      // The body and heading fonts, Latin only: other scripts load if a page needs them.
      preloadFonts([
        /hanken-grotesk-latin-wght-normal/,
        /bricolage-grotesque-latin-wght-normal/,
      ]),
      contentSecurityPolicy(),
      siteFiles({
        // Set VITE_SITE_URL (in .env.production or the host's settings) to get a
        // sitemap and absolute link-preview URLs.
        siteUrl: env.VITE_SITE_URL,
        exercisesDir: fileURLToPath(new URL('./src/content/exercises', import.meta.url)),
      }),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    // The same headers the hosting config sets, so `npm run preview` behaves like production.
    server: { proxy: api },
    preview: { headers: securityHeaders, proxy: api },
    build: {
      // The code editor chunk (CodeMirror) is about 510 kB. It loads only on
      // exercise pages, after the page itself, so the default warning is noise.
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          // The chunk shared by the practice and interview pages would otherwise be
          // named after whichever of its modules comes first, such as a hook.
          chunkFileNames: (chunk) =>
            chunk.moduleIds.some((id) => /[\\/]workspace[\\/]layouts[\\/]/.test(id))
              ? 'assets/workspace-[hash].js'
              : 'assets/[name]-[hash].js',
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      restoreMocks: true,
    },
  };
});
