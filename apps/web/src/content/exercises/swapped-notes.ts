import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Each guest on this list has a note box. Write a note next to **Ana**, then remove Ana, and her note jumps to **Ben**, the guest who moved up into her place.

## Expected behaviour

- A note always stays with the guest it was written for.
- Removing a guest removes their note too.

Find out why React gives the note to the wrong guest, then fix it.`,

  starter: `function Guest({ name, onRemove }) {
  const [note, setNote] = useState('');
  return (
    <li>
      <span>{name}</span>
      <input aria-label={'Note for ' + name} value={note} onChange={(e) => setNote(e.target.value)} />
      <button onClick={onRemove}>Remove</button>
    </li>
  );
}

function App() {
  const [guests, setGuests] = useState([
    { id: 'g1', name: 'Ana' },
    { id: 'g2', name: 'Ben' },
    { id: 'g3', name: 'Chen' },
  ]);

  return (
    <ul>
      {guests.map((guest, index) => (
        <Guest
          key={index}
          name={guest.name}
          onRemove={() => setGuests(guests.filter((g) => g.id !== guest.id))}
        />
      ))}
    </ul>
  );
}
`,

  solution: `function Guest({ name, onRemove }) {
  const [note, setNote] = useState('');
  return (
    <li>
      <span>{name}</span>
      <input aria-label={'Note for ' + name} value={note} onChange={(e) => setNote(e.target.value)} />
      <button onClick={onRemove}>Remove</button>
    </li>
  );
}

function App() {
  const [guests, setGuests] = useState([
    { id: 'g1', name: 'Ana' },
    { id: 'g2', name: 'Ben' },
    { id: 'g3', name: 'Chen' },
  ]);

  return (
    <ul>
      {guests.map((guest) => (
        // A key that belongs to the guest, so their state follows them.
        <Guest
          key={guest.id}
          name={guest.name}
          onRemove={() => setGuests(guests.filter((g) => g.id !== guest.id))}
        />
      ))}
    </ul>
  );
}
`,

  hints: [
    "React matches the old and new list items by their `key`, and each item's state stays with its key.",
    "With `key={index}`, removing the first guest makes Ben key 0, so he inherits the state that belonged to key 0, which was Ana's note.",
    'Use something that belongs to the guest: `key={guest.id}`.',
  ],

  tests: [
    {
      name: 'Notes stay with their guest after a removal',
      run: `await type('input[aria-label="Note for Ana"]', 'vegetarian');
await type('input[aria-label="Note for Ben"]', 'arrives late');
await click($$('li')[0].querySelector('button'));
expect(value('input[aria-label="Note for Ben"]'), "Ben should keep his own note").toBe('arrives late');
expect(value('input[aria-label="Note for Chen"]'), 'Chen had no note').toBe('');`,
    },
    {
      name: 'Removing a guest removes their row',
      run: `await click($$('li')[1].querySelector('button'));
expect($$('li span').map((s) => s.textContent)).toEqual(['Ana', 'Chen']);`,
    },
  ],
};
