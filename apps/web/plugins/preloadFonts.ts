import type { Plugin } from 'vite';

/**
 * Adds <link rel="preload"> tags for the built font files whose names match.
 * Fonts are otherwise found only after the CSS has downloaded and been parsed,
 * which delays the first paint of text.
 */
export function preloadFonts(patterns: RegExp[]): Plugin {
  let base = '/';
  return {
    name: 'reactprep:preload-fonts',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, context) {
        return Object.keys(context.bundle ?? {})
          .filter((file) => file.endsWith('.woff2') && patterns.some((p) => p.test(file)))
          .map((file) => ({
            tag: 'link',
            attrs: {
              rel: 'preload',
              href: base + file,
              as: 'font',
              type: 'font/woff2',
              crossorigin: '',
            },
            injectTo: 'head' as const,
          }));
      },
    },
  };
}
