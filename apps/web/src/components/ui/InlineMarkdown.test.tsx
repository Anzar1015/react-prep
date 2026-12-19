import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderInlineMarkdown } from './InlineMarkdown';

const html = (text: string) =>
  render(<p>{renderInlineMarkdown(text)}</p>).container.innerHTML;

describe('renderInlineMarkdown', () => {
  it('renders code, bold, emphasis and links', () => {
    const out = html('Use `useState`, **always**, *after* [docs](https://react.dev).');
    expect(out).toContain('<code');
    expect(out).toContain('>useState</code>');
    expect(out).toContain('>always</strong>');
    expect(out).toContain('<em>after</em>');
    expect(out).toContain('href="https://react.dev"');
  });

  it('leaves lone and spaced asterisks, and multiplication, alone', () => {
    expect(html('2 * 3 * 4 and a*b*c')).toBe('<p>2 * 3 * 4 and a*b*c</p>');
    expect(html('`a * b`')).toContain('>a * b</code>');
  });

  it('drops links that are not web pages or site paths', () => {
    const out = html('[click](javascript:alert) [home](/learn) [x](//evil.example)');
    expect(out).not.toContain('javascript');
    expect(out).not.toContain('evil.example"');
    expect(out).toContain('href="/learn"');
    expect(out).toContain('click');
  });
});
