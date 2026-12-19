import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `The profile card loads and looks fine, but the server team reports that one open profile page sends **hundreds of requests a minute** to \`/api/users/1\`.

## Expected behaviour

- The card shows the user's name and city.
- The page fetches the profile once. In development, Strict Mode deliberately runs effects twice when a component first appears, so two requests are fine.

Find out what keeps triggering the request, then fix it.`,

  starter: `function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch('/api/users/1')
      .then((response) => response.json())
      .then((data) => setUser(data));
  });

  if (!user) return <p>Loading…</p>;

  return (
    <article className="profile">
      <h2>{user.name}</h2>
      <p>{user.city}</p>
    </article>
  );
}
`,

  solution: `function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    let ignore = false;
    fetch('/api/users/1')
      .then((response) => response.json())
      .then((data) => {
        if (!ignore) setUser(data);
      });
    return () => {
      ignore = true;
    };
    // Empty dependencies: run after the first render only, not after every one.
  }, []);

  if (!user) return <p>Loading…</p>;

  return (
    <article className="profile">
      <h2>{user.name}</h2>
      <p>{user.city}</p>
    </article>
  );
}
`,

  hints: [
    'With no dependency array, an effect runs after **every** render.',
    'The effect calls `setUser`, which causes a render, which runs the effect again, and so on forever. A fresh object from `json()` is never equal to the old one, so it never settles.',
    "Add `[]` as the second argument so it fetches once. An `ignore` flag in the cleanup keeps Strict Mode's second run tidy.",
  ],

  tests: [
    {
      name: 'Shows the profile',
      run: `await waitFor(() => expect(text('.profile h2')).toBe('Ana Silva'));
expect(text('.profile p')).toBe('Lisbon');`,
    },
    {
      name: 'Fetches once, not over and over',
      run: `await waitFor(() => expect($('.profile')).toBeTruthy());
await wait(700);
expect(requests().length, 'Requests sent: ' + requests().length + '. Expected no more than 2.').toBeLessThan(3);`,
    },
  ],
};
