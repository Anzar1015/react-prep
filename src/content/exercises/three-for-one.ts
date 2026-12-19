import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `A quiz awards a bonus worth three points. The button calls \`setScore\` three times, once per point, but players only ever get **one** point per click.

## Expected behaviour

- One click on **Add 3 points** shows \`Score: 3\`.
- A second click shows \`Score: 6\`.

Find out why the three updates collapse into one, then fix it while keeping three separate calls.`,

  starter: `function App() {
  const [score, setScore] = useState(0);

  function addThree() {
    setScore(score + 1);
    setScore(score + 1);
    setScore(score + 1);
  }

  return (
    <div>
      <p className="score">Score: {score}</p>
      <button onClick={addThree}>Add 3 points</button>
    </div>
  );
}
`,

  solution: `function App() {
  const [score, setScore] = useState(0);

  function addThree() {
    // An updater receives the latest value, including earlier updates
    // queued in this same click.
    setScore((s) => s + 1);
    setScore((s) => s + 1);
    setScore((s) => s + 1);
  }

  return (
    <div>
      <p className="score">Score: {score}</p>
      <button onClick={addThree}>Add 3 points</button>
    </div>
  );
}
`,

  hints: [
    'Inside one click, `score` is a fixed number from the current render. What does each call ask React to set it to?',
    'All three calls say "set it to 0 + 1". React applies them in order, and the result is 1.',
    'Pass a function instead of a value: `setScore((s) => s + 1)`. React calls it with the newest value.',
  ],

  tests: [
    {
      name: 'One click adds 3 points',
      run: `await click(button('Add 3 points'));
expect(text('.score'), 'One click should show Score: 3').toBe('Score: 3');`,
    },
    {
      name: 'Two clicks add 6 points',
      run: `await click(button('Add 3 points'));
await click(button('Add 3 points'));
expect(text('.score'), 'Two clicks should show Score: 6').toBe('Score: 6');`,
    },
  ],
};
