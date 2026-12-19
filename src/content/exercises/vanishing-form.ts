import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `A feedback form shows **Thanks, Ana!** for a split second after **Send**, then the whole page reloads and the message is gone, along with whatever was typed.

## Expected behaviour

- Submitting the form doesn't reload the page.
- After sending, the page shows \`Thanks, Ana!\` with the name that was typed.

Find out what the browser is doing on submit, then stop it.`,

  starter: `function App() {
  const [name, setName] = useState('');
  const [sentBy, setSentBy] = useState(null);

  function handleSubmit() {
    setSentBy(name);
  }

  if (sentBy) return <p className="thanks">Thanks, {sentBy}!</p>;

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Your name <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <button type="submit">Send</button>
    </form>
  );
}
`,

  solution: `function App() {
  const [name, setName] = useState('');
  const [sentBy, setSentBy] = useState(null);

  function handleSubmit(event) {
    // A form's default action sends the data to the server and loads a new
    // page. Stop that, since React handles the submit here.
    event.preventDefault();
    setSentBy(name);
  }

  if (sentBy) return <p className="thanks">Thanks, {sentBy}!</p>;

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Your name <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <button type="submit">Send</button>
    </form>
  );
}
`,

  hints: [
    "Submitting a form has a default behaviour in the browser: it navigates to the form's action URL, which reloads this page.",
    'The submit handler receives an event object. Take it as a parameter.',
    'Call `event.preventDefault()` first thing in `handleSubmit`.',
  ],

  tests: [
    {
      name: 'Submitting does not reload the page',
      run: `await type('input', 'Ana');
await submit();
expect(formReloads(), 'The page reloaded on submit').toBe(0);`,
    },
    {
      name: 'Thanks the person by name',
      run: `await type('input', 'Ana');
await submit();
expect(text('.thanks')).toBe('Thanks, Ana!');`,
    },
  ],
};
