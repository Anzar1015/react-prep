import { readdirSync } from 'node:fs';
import type { Plugin } from 'vite';

interface SiteFilesOptions {
  /** The deployed address, such as https://reactprep.example. Optional. */
  siteUrl: string | undefined;
  /** Folder of exercise content: one page per file. */
  exercisesDir: string;
}

/** Pages worth listing for search engines. */
const staticPaths = ['/', '/learn', '/interview'];

/**
 * Writes robots.txt on every build. When the site's address is known, also
 * writes sitemap.xml and makes the link-preview URLs absolute, which most
 * preview services require.
 */
export function siteFiles({ siteUrl, exercisesDir }: SiteFilesOptions): Plugin {
  const origin = siteUrl?.replace(/\/+$/, '');
  return {
    name: 'reactprep:site-files',
    apply: 'build',
    transformIndexHtml(html) {
      if (!origin) return html;
      return html
        .replace('content="/og-image.png"', `content="${origin}/og-image.png"`)
        .replace(
          '<meta property="og:type"',
          `<meta property="og:url" content="${origin}/" />\n    <meta property="og:type"`,
        );
    },
    generateBundle() {
      const robots = ['User-agent: *', 'Allow: /', 'Disallow: /interview/'];
      if (origin) {
        const exercisePaths = readdirSync(exercisesDir)
          .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
          .map((file) => `/learn/${file.replace(/\.ts$/, '')}`)
          .sort();
        const urls = [...staticPaths, ...exercisePaths]
          .map((path) => `  <url><loc>${origin}${path}</loc></url>`)
          .join('\n');
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        });
        robots.push('', `Sitemap: ${origin}/sitemap.xml`);
      }
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: robots.join('\n') + '\n',
      });
    },
  };
}
