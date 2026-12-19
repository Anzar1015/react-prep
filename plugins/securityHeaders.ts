import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

/**
 * Headers safe for every response, the sandbox page included. Mirrored in
 * netlify.toml and vercel.json; `vite preview` serves them too.
 *
 * The full Content Security Policy is not here: headers stack, and the sandbox
 * needs a looser policy (it evaluates learner code) than the app. Each page
 * carries its own in a <meta> tag instead. Only frame-ancestors, which a
 * <meta> tag can't set, goes in a header.
 */
export const securityHeaders = {
  'Content-Security-Policy': "frame-ancestors 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

// Browsers hash a script after the HTML parser has turned CRLF and CR into LF,
// so a file saved with Windows line endings must be normalised first.
const hash = (source: string) =>
  `'sha256-${createHash('sha256').update(source.replace(/\r\n?/g, '\n')).digest('base64')}'`;

/**
 * Adds the app's Content Security Policy to the built index.html. Inline
 * scripts (the theme script that prevents a flash) are allowed by hash, so
 * editing them can never silently break the page. Dev builds skip it, since
 * Vite's hot reloading relies on inline scripts and WebSockets.
 */
export function contentSecurityPolicy(): Plugin {
  return {
    name: 'reactprep:content-security-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const inlineScripts = [
          ...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g),
        ].map((match) => hash(match[1] ?? ''));
        const policy = [
          "default-src 'self'",
          `script-src 'self' ${inlineScripts.join(' ')}`.trim(),
          // CodeMirror adds its styles at runtime.
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob:",
          // Vite inlines very small font files as data: URLs.
          "font-src 'self' data:",
          "connect-src 'self'",
          // The sandbox page that runs learner code.
          "frame-src 'self'",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; ');
        return html.replace(
          '<head>',
          `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
        );
      },
    },
  };
}
