import { expect, it } from 'vitest';
import { highlight } from './highlight';

const sample = `// Adds one
const add = () => setCount(count + 1);
return <button onClick={add}>Add</button>;`;

it('keeps the code unchanged', () => {
  expect(
    highlight(sample)
      .map(({ text }) => text)
      .join(''),
  ).toBe(sample);
});

it('labels the parts of a JSX sample', () => {
  expect(highlight(sample)).toEqual(
    expect.arrayContaining([
      { kind: 'comment', text: '// Adds one' },
      { kind: 'keyword', text: 'const' },
      { kind: 'function', text: 'setCount' },
      { kind: 'number', text: '1' },
      { kind: 'tag', text: '<button' },
    ]),
  );
});
