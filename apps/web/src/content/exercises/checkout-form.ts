import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Over three steps you'll grow one long form into a guided checkout that catches mistakes.

**Step 1: build the form with one state object.** Four fields, each with its own \`useState\` and its own handler, quickly get repetitive. Keep one object instead, and one handler that uses each input's \`name\`:

\`\`\`jsx
function handleChange(event) {
  const { name, value } = event.target;
  setForm({ ...form, [name]: value });
}
\`\`\`

## Your task

1. Keep all four fields, \`name\`, \`email\`, \`address\` and \`card\`, in **one** \`useState\` object, and make every input controlled with a single \`handleChange\`.
2. Fill in the live order summary beside the form:
   - \`Name: Ana Silva\`, \`Email: …\` and \`Address: …\` show what was typed.
   - \`Card: •••• 4242\` shows only the last four digits. Show nothing after \`Card:\` until at least 4 digits are typed.`,

  starter: `function App() {
  return (
    <div className="checkout">
      <form>
        <label>
          Full name <input name="name" />
        </label>
        <label>
          Email <input name="email" type="email" />
        </label>
        <label>
          Address <input name="address" />
        </label>
        <label>
          Card number <input name="card" inputMode="numeric" />
        </label>
      </form>
      <aside className="summary">
        <h2>Order summary</h2>
        {/* <p className="name">Name: …</p> and so on */}
      </aside>
    </div>
  );
}
`,

  solution: `const emptyForm = { name: '', email: '', address: '', card: '' };

function lastFour(card) {
  const digits = card.replace(/\\D/g, '');
  return digits.length >= 4 ? '•••• ' + digits.slice(-4) : '';
}

function App() {
  const [form, setForm] = useState(emptyForm);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  }

  return (
    <div className="checkout">
      <form>
        <label>
          Full name <input name="name" value={form.name} onChange={handleChange} />
        </label>
        <label>
          Email <input name="email" type="email" value={form.email} onChange={handleChange} />
        </label>
        <label>
          Address <input name="address" value={form.address} onChange={handleChange} />
        </label>
        <label>
          Card number{' '}
          <input name="card" inputMode="numeric" value={form.card} onChange={handleChange} />
        </label>
      </form>
      <aside className="summary">
        <h2>Order summary</h2>
        <p className="name">Name: {form.name}</p>
        <p className="email">Email: {form.email}</p>
        <p className="address">Address: {form.address}</p>
        <p className="card">Card: {lastFour(form.card)}</p>
      </aside>
    </div>
  );
}
`,

  hints: [
    "Start with `useState({ name: '', email: '', address: '', card: '' })`, and give every input `value={form.x}` and `onChange={handleChange}`.",
    'In `handleChange`, the computed key `[name]: value` copies the form and replaces only the field that changed.',
    "For the card, strip out non-digits with `card.replace(/\\D/g, '')`, then take `slice(-4)` once there are at least 4.",
  ],

  tests: [
    {
      name: 'Keeps the form in one state object',
      run: `expect((source().match(/useState\\(/g) || []).length, 'Use a single useState for the whole form').toBe(1);`,
    },
    {
      name: 'The summary follows the typing',
      run: `await type('input[name="name"]', 'Ana Silva');
await type('input[name="email"]', 'ana@example.com');
await type('input[name="address"]', '1 Rua Augusta, Lisbon');
expect(text('.summary .name')).toBe('Name: Ana Silva');
expect(text('.summary .email')).toBe('Email: ana@example.com');
expect(text('.summary .address')).toBe('Address: 1 Rua Augusta, Lisbon');`,
    },
    {
      name: 'Shows only the last four card digits',
      run: `await type('input[name="card"]', '424');
expect(text('.summary .card'), 'Fewer than 4 digits shows nothing yet').toBe('Card:');
await type('input[name="card"]', '2 4242 4242 4242');
expect(text('.summary .card')).toBe('Card: •••• 4242');`,
    },
  ],
};
