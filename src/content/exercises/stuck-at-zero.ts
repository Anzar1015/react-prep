import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `A like button keeps count in a variable. The console shows the number going up on every click, \`1\`, \`2\`, \`3\`, yet the page keeps saying **0 likes**.

## Expected behaviour

- Each click on **Like** adds one: \`1 like\`, then \`2 likes\`.
- The count survives other re-renders of the component.

Work out why the screen never changes, then fix it.`,

  starter: `function App() {
  let likes = 0;

  function handleLike() {
    likes = likes + 1;
    console.log('likes is now', likes);
  }

  return (
    <div>
      <p className="likes">
        {likes} {likes === 1 ? 'like' : 'likes'}
      </p>
      <button onClick={handleLike}>Like</button>
    </div>
  );
}
`,

  solution: `function App() {
  // A plain variable is recreated on every render, and changing it never
  // asks React to render again. State does both jobs.
  const [likes, setLikes] = useState(0);

  function handleLike() {
    setLikes((count) => count + 1);
  }

  return (
    <div>
      <p className="likes">
        {likes} {likes === 1 ? 'like' : 'likes'}
      </p>
      <button onClick={handleLike}>Like</button>
    </div>
  );
}
`,

  hints: [
    "Changing a local variable doesn't tell React that anything happened, so nothing re-renders.",
    'Even if something did re-render, `let likes = 0` would run again and reset the count.',
    'Keep the count in `useState(0)` and call its setter in the click handler.',
  ],

  tests: [
    {
      name: 'One click shows 1 like',
      run: `await click(button('Like'));
expect(text('.likes')).toBe('1 like');`,
    },
    {
      name: 'Three clicks show 3 likes',
      run: `for (let i = 0; i < 3; i++) await click(button('Like'));
expect(text('.likes')).toBe('3 likes');`,
    },
  ],
};
