import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `JSX is JavaScript, so you choose what to show with ordinary JavaScript.

- A **ternary** picks one of two things: \`{loggedIn ? <Logout /> : <Login />}\`.
- **&&** shows something or nothing: \`{hasErrors && <ErrorList />}\`.
- An **early return** handles a whole case up front: \`if (!user) return <p>Sign in</p>;\`

Watch out with \`&&\`: if the left side is the number \`0\`, React shows the \`0\`. Write \`count > 0 && …\` rather than \`count && …\`.

## Your task

The notification bar always says "You have N new notifications". Make it read naturally:

1. With 0 notifications: \`No new notifications\`.
2. With 1: \`1 new notification\`, without the "s".
3. With more: \`3 new notifications\`.
4. Only show the **Mark all read** button when there is something to mark.`,

  starter: `function App() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p className="status">You have {count} new notifications</p>
      <button onClick={() => setCount(count + 1)}>Receive</button>
      <button onClick={() => setCount(0)}>Mark all read</button>
    </div>
  );
}
`,

  solution: `function App() {
  const [count, setCount] = useState(0);

  let status;
  if (count === 0) {
    status = 'No new notifications';
  } else {
    status = count + ' new ' + (count === 1 ? 'notification' : 'notifications');
  }

  return (
    <div>
      <p className="status">{status}</p>
      <button onClick={() => setCount(count + 1)}>Receive</button>
      {count > 0 && <button onClick={() => setCount(0)}>Mark all read</button>}
    </div>
  );
}
`,

  hints: [
    'Work out the sentence in a variable before the `return`, with an `if` for the zero case.',
    "For one versus many: `count === 1 ? 'notification' : 'notifications'`.",
    'Wrap the button: `{count > 0 && <button …>Mark all read</button>}`.',
  ],

  tests: [
    {
      name: 'Says when there is nothing new',
      run: `expect(text('.status')).toBe('No new notifications');`,
    },
    {
      name: 'Uses the singular for one',
      run: `await click(button('Receive'));
expect(text('.status')).toBe('1 new notification');`,
    },
    {
      name: 'Uses the plural for more than one',
      run: `await click(button('Receive'));
await click(button('Receive'));
await click(button('Receive'));
expect(text('.status')).toBe('3 new notifications');`,
    },
    {
      name: 'Mark all read appears only when needed',
      run: `const labels = () => $$('button').map((b) => b.textContent);
expect(labels(), 'Only Receive should show at first').toEqual(['Receive']);
await click(button('Receive'));
expect(labels()).toEqual(['Receive', 'Mark all read']);
await click(button('Mark all read'));
expect(labels(), 'The button should hide again once everything is read').toEqual(['Receive']);
expect(text('.status')).toBe('No new notifications');`,
    },
  ],
};
