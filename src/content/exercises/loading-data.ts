import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Loading data means handling three situations: still waiting, it failed, and it arrived. A common pattern keeps a \`status\` in state and fetches in an effect:

\`\`\`jsx
useEffect(() => {
  let ignore = false;
  fetch('/api/users')
    .then((response) => {
      if (!response.ok) throw new Error('Request failed');
      return response.json();
    })
    .then((data) => {
      if (!ignore) setUsers(data);
    });
  return () => {
    ignore = true;
  };
}, []);
\`\`\`

\`fetch\` only rejects when the network fails. A server error such as 500 still resolves, so check \`response.ok\` yourself.

The \`ignore\` flag stops an old request from updating state after the component has moved on.

The preview has a small pretend server. \`GET /api/users\` answers after a short delay with four users, each with \`id\` and \`name\`.

## Your task

1. While the request is in progress, show \`<p>Loading…</p>\`.
2. When it succeeds, list each user's name in an \`<li>\`.
3. When it fails, show \`<p role="alert">Could not load users.</p>\` and a **Retry** button that tries again.`,

  starter: `function App() {
  const [users, setUsers] = useState([]);

  // Load the users from /api/users.

  return (
    <ul>
      {users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
`,

  solution: `function App() {
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    setStatus('loading');

    fetch('/api/users')
      .then((response) => {
        if (!response.ok) throw new Error('Request failed');
        return response.json();
      })
      .then((data) => {
        if (ignore) return;
        setUsers(data);
        setStatus('ready');
      })
      .catch(() => {
        if (!ignore) setStatus('error');
      });

    return () => {
      ignore = true;
    };
  }, [attempt]);

  if (status === 'loading') return <p>Loading…</p>;

  if (status === 'error') {
    return (
      <div>
        <p role="alert">Could not load users.</p>
        <button onClick={() => setAttempt(attempt + 1)}>Retry</button>
      </div>
    );
  }

  return (
    <ul>
      {users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
`,

  hints: [
    "Add `const [status, setStatus] = useState('loading');` and return early for the loading and error cases.",
    'Fetch in `useEffect`. Throw when `!response.ok`, so that `.catch` can set the error status.',
    "For Retry, keep an `attempt` counter in state and list it in the effect's dependencies. Clicking Retry adds one, which runs the effect again.",
  ],

  tests: [
    {
      name: 'Requests /api/users',
      run: `expect(requests(), 'Fetch the users from /api/users').toContain('/api/users');`,
    },
    {
      name: 'Shows Loading… while waiting',
      run: `expect(container.textContent).toBe('Loading…');`,
    },
    {
      name: 'Lists the users once they arrive',
      run: `await waitFor(() => expect($$('li').length).toBe(4));
expect(text('li')).toBe('Ana Silva');`,
    },
    {
      name: 'Shows an error with a Retry button',
      run: `failRequests('/api/users');
await remount();
await waitFor(() => expect(text('[role="alert"]')).toBe('Could not load users.'));
restoreRequests();
await click(button('Retry'));
await waitFor(() => expect($$('li').length, 'Retry should load the users').toBe(4));`,
    },
  ],
};
