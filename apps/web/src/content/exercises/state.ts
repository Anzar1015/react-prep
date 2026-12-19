import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `A normal variable forgets its value each time a component runs, and changing it doesn't update the page. **State** solves both problems.

\`\`\`jsx
const [count, setCount] = useState(0);
\`\`\`

\`useState\` returns two things: the current value, and a function that replaces it. Calling the setter stores the new value **and** tells React to render the component again, so the page shows it.

Never change state directly. \`count = count + 1\` does nothing useful; \`setCount(count + 1)\` works.

## Your task

The counter below never changes. Make it work:

1. Keep the count in state, starting at \`0\`.
2. **Increase** adds one.
3. **Decrease** takes one away.
4. **Reset** puts it back to \`0\`.

The count should stay inside the \`<p className="count">\`.`,

  starter: `function App() {
  // 1. Keep the count in state, starting at 0.

  return (
    <div>
      <p className="count">0</p>
      <button>Decrease</button>
      <button>Increase</button>
      <button>Reset</button>
    </div>
  );
}
`,

  solution: `function App() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p className="count">{count}</p>
      <button onClick={() => setCount(count - 1)}>Decrease</button>
      <button onClick={() => setCount(count + 1)}>Increase</button>
      <button onClick={() => setCount(0)}>Reset</button>
    </div>
  );
}
`,

  hints: [
    'Start with `const [count, setCount] = useState(0);` at the top of `App`, then show `{count}` in the paragraph.',
    'Buttons take a function: `onClick={() => setCount(count + 1)}`. Passing `setCount(count + 1)` without the arrow would call it immediately.',
    'Reset only needs to set a fixed value: `setCount(0)`.',
  ],

  tests: [
    {
      name: 'Starts at 0',
      run: `expect(text('.count')).toBe('0');`,
    },
    {
      name: 'Increase adds one each click',
      run: `await click(button('Increase'));
await click(button('Increase'));
expect(text('.count'), 'After two clicks on Increase the count should be 2').toBe('2');`,
    },
    {
      name: 'Decrease takes one away',
      run: `await click(button('Decrease'));
expect(text('.count'), 'After one click on Decrease the count should be -1').toBe('-1');`,
    },
    {
      name: 'Reset goes back to 0',
      run: `await click(button('Increase'));
await click(button('Increase'));
await click(button('Reset'));
expect(text('.count'), 'Reset should set the count back to 0').toBe('0');`,
    },
  ],
};
