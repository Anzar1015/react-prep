import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageMeta } from './PageMeta';

describe('PageMeta', () => {
  it('puts the title and description in the head', () => {
    render(<PageMeta title="Curriculum · ReactPrep" description="Every exercise." />);
    expect(document.title).toBe('Curriculum · ReactPrep');
    expect(
      document.head.querySelector('meta[name="description"]')?.getAttribute('content'),
    ).toBe('Every exercise.');
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('can keep a page out of search results', () => {
    render(<PageMeta title="Results" noIndex />);
    expect(
      document.head.querySelector('meta[name="robots"]')?.getAttribute('content'),
    ).toBe('noindex');
  });
});
