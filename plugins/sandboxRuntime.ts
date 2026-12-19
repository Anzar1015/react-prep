import { fileURLToPath } from 'node:url';
import { build, type Plugin, type Rolldown } from 'vite';

const entry = fileURLToPath(new URL('../src/sandbox/runtime/main.ts', import.meta.url));
const watchedFolder = fileURLToPath(new URL('../src/sandbox/', import.meta.url));

/** Allows inline scripts and eval (learner code) but no network or embedding. */
const csp = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval'",
  "style-src 'unsafe-inline'",
  'img-src data: blob: https:',
  'media-src data: blob: https:',
  'font-src data:',
].join('; ');

/**
 * Bundles the sandbox runtime, React included, into one self-contained page.
 * The iframe runs with an opaque origin, so it can't load module scripts from
 * our server without CORS headers; an inline script avoids that on any host.
 * React's development build is used on purpose: learners need its warnings.
 */
async function buildSandboxPage() {
  const result = (await build({
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    define: { 'process.env.NODE_ENV': JSON.stringify('development') },
    build: {
      write: false,
      minify: true,
      emptyOutDir: false,
      lib: {
        entry,
        formats: ['iife'],
        name: 'ReactPrepSandbox',
        fileName: () => 'runtime.js',
      },
    },
  })) as Rolldown.RolldownOutput | Rolldown.RolldownOutput[];

  const [output] = Array.isArray(result) ? result : [result];
  const chunk = output?.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('The sandbox runtime build produced no code.');
  const script = chunk.code.replace(/<\/script/gi, '<\\/script');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>Preview</title>
</head>
<body>
<script>${script}</script>
</body>
</html>`;
}

export function sandboxRuntime(): Plugin {
  let page: Promise<string> | undefined;
  const getPage = () => (page ??= buildSandboxPage());

  return {
    name: 'reactprep:sandbox-runtime',
    configureServer(server) {
      server.watcher.on('change', (file) => {
        if (file.replaceAll('\\', '/').startsWith(watchedFolder.replaceAll('\\', '/'))) {
          page = undefined;
        }
      });
      server.middlewares.use('/sandbox.html', (_request, response, next) => {
        getPage().then(
          (html) => {
            response.setHeader('Content-Type', 'text/html; charset=utf-8');
            response.setHeader('Cache-Control', 'no-store');
            response.end(html);
          },
          (error: unknown) => {
            page = undefined;
            next(error);
          },
        );
      });
    },
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sandbox.html', source: await getPage() });
    },
  };
}
