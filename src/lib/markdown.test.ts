import { expect, it } from 'vitest';
import { parseMarkdown } from './markdown';

it('parses the lesson subset of Markdown', () => {
  const source = `Intro line one
continues here.

## Your task

1. First
2. Second

- Bullet

\`\`\`jsx
<p>{x}</p>
\`\`\``;

  expect(parseMarkdown(source)).toEqual([
    { type: 'paragraph', text: 'Intro line one continues here.' },
    { type: 'heading', level: 2, text: 'Your task' },
    { type: 'list', ordered: true, items: ['First', 'Second'] },
    { type: 'list', ordered: false, items: ['Bullet'] },
    { type: 'code', code: '<p>{x}</p>' },
  ]);
});
