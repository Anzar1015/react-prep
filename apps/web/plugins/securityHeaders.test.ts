import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy } from './securityHeaders';

function transform(html: string) {
  const hook = contentSecurityPolicy().transformIndexHtml;
  if (!hook || typeof hook === 'function' || !('handler' in hook)) {
    throw new Error('Expected an object hook');
  }
  return (hook.handler as (html: string) => string)(html);
}

const sha = (text: string) => createHash('sha256').update(text).digest('base64');

describe('contentSecurityPolicy', () => {
  it('allows inline scripts by hash, as the browser computes it', () => {
    // Saved with Windows line endings; browsers hash the LF version.
    const html = '<html><head><script>\r\n  a();\r\n</script></head></html>';
    const policy = transform(html);
    expect(policy).toContain(`'sha256-${sha('\n  a();\n')}'`);
    const scriptSrc = /script-src [^;]*/.exec(policy)?.[0] ?? '';
    expect(scriptSrc).not.toContain('unsafe-inline');
    expect(policy.indexOf('Content-Security-Policy')).toBeLessThan(
      policy.indexOf('<script>'),
    );
  });

  it('ignores external scripts', () => {
    const policy = transform('<head><script type="module" src="/a.js"></script></head>');
    expect(policy).toMatch(/script-src 'self';/);
  });
});
