import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `An admin screen edits one user at a time. Choose **Ben** from the menu and the heading changes to Ben, but the name box still says **Ana Silva**. Edits made for one user also carry over to the next.

## Expected behaviour

- Choosing a user fills the box with that user's name.
- Unsaved edits for one user don't follow you to another.

Find out why the box ignores the new user, then fix it. The \`EditUser\` form should keep its own editing state.`,

  starter: `const people = [
  { id: 1, name: 'Ana Silva' },
  { id: 2, name: 'Ben Okafor' },
  { id: 3, name: 'Chen Wei' },
];

function EditUser({ user }) {
  const [name, setName] = useState(user.name);
  return (
    <section>
      <h2>Editing user #{user.id}</h2>
      <input aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} />
    </section>
  );
}

function App() {
  const [selectedId, setSelectedId] = useState(1);
  const user = people.find((person) => person.id === selectedId);

  return (
    <div>
      <select aria-label="User" value={selectedId} onChange={(e) => setSelectedId(Number(e.target.value))}>
        {people.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </select>
      <EditUser user={user} />
    </div>
  );
}
`,

  solution: `const people = [
  { id: 1, name: 'Ana Silva' },
  { id: 2, name: 'Ben Okafor' },
  { id: 3, name: 'Chen Wei' },
];

function EditUser({ user }) {
  const [name, setName] = useState(user.name);
  return (
    <section>
      <h2>Editing user #{user.id}</h2>
      <input aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} />
    </section>
  );
}

function App() {
  const [selectedId, setSelectedId] = useState(1);
  const user = people.find((person) => person.id === selectedId);

  return (
    <div>
      <select aria-label="User" value={selectedId} onChange={(e) => setSelectedId(Number(e.target.value))}>
        {people.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </select>
      {/* A new key means a new EditUser, with fresh state from its props. */}
      <EditUser key={user.id} user={user} />
    </div>
  );
}
`,

  hints: [
    '`useState(user.name)` uses its argument only the first time the component mounts. After that, the prop can change without affecting the state.',
    'Switching users keeps the same `EditUser` instance in the same place, so its state survives.',
    'Give it `key={user.id}`. A different key makes React start a fresh `EditUser` for each user.',
  ],

  tests: [
    {
      name: 'Choosing another user shows their name',
      run: `await select('select', '2');
expect(text('h2')).toBe('Editing user #2');
expect(value('input'), 'The box should show Ben\\'s name').toBe('Ben Okafor');`,
    },
    {
      name: 'Edits do not follow you to the next user',
      run: `await type('input', ' Jr');
expect(value('input')).toBe('Ana Silva Jr');
await select('select', '3');
expect(value('input')).toBe('Chen Wei');`,
    },
  ],
};
