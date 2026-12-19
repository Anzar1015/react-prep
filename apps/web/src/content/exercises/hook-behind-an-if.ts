import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Signed-out visitors see a **Sign in** button. Clicking it should show a welcome message and a like counter, but the page crashes instead with an error about hooks.

## Expected behaviour

- Signed out: only the **Sign in** button.
- After signing in: \`Welcome back, Ana!\` and a **Like** button that counts.

Read the error in the preview, then reorganise the component so it follows the rules of hooks.`,

  starter: `function App() {
  const [user, setUser] = useState(null);

  if (!user) {
    return <button onClick={() => setUser({ name: 'Ana' })}>Sign in</button>;
  }

  const [likes, setLikes] = useState(0);

  return (
    <div>
      <p className="welcome">Welcome back, {user.name}!</p>
      <button onClick={() => setLikes(likes + 1)}>Like ({likes})</button>
    </div>
  );
}
`,

  solution: `function App() {
  const [user, setUser] = useState(null);
  // Hooks run on every render, in the same order, before any early return.
  const [likes, setLikes] = useState(0);

  if (!user) {
    return <button onClick={() => setUser({ name: 'Ana' })}>Sign in</button>;
  }

  return (
    <div>
      <p className="welcome">Welcome back, {user.name}!</p>
      <button onClick={() => setLikes(likes + 1)}>Like ({likes})</button>
    </div>
  );
}
`,

  hints: [
    'React tells hooks apart only by the order they are called in on each render.',
    "Signed out, the component calls one hook. Signed in, it calls two. React can't match them up, so it crashes.",
    'Move `useState(0)` for the likes above the `if`, so that every render calls the same hooks in the same order.',
  ],

  tests: [
    {
      name: 'Signing in shows the welcome message',
      run: `await click(button('Sign in'));
expect(text('.welcome')).toBe('Welcome back, Ana!');`,
    },
    {
      name: 'The like button counts',
      run: `await click(button('Sign in'));
await click(button('Like (0)'));
await click(button('Like (1)'));
expect(button('Like (2)')).toBeTruthy();`,
    },
  ],
};
