import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `In a **controlled** form, state holds every value and the inputs only display it. You always know what the form contains, so you can validate, disable buttons or show a preview while the person types.

\`\`\`jsx
<input value={name} onChange={(e) => setName(e.target.value)} />
<select value={plan} onChange={(e) => setPlan(e.target.value)}>…</select>
<input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
\`\`\`

Checkboxes use \`checked\` and \`event.target.checked\` instead of \`value\`.

Handle the form's \`onSubmit\`, not the button's \`onClick\`, so pressing Enter works too. Call \`event.preventDefault()\` first: otherwise the browser reloads the page and everything in state is lost.

## Your task

1. Keep the name, plan and checkbox in state. The plan starts as \`Free\`.
2. Disable **Sign up** until there is a name and the box is ticked.
3. On submit, show \`<p role="status">Thanks, Ana! You chose the Pro plan.</p>\` without reloading the page.`,

  starter: `function App() {
  // 1. Keep each field in state.
  // 2. Handle the submit without reloading the page.

  return (
    <form>
      <label htmlFor="name">Name</label>
      <input id="name" />

      <label htmlFor="plan">Plan</label>
      <select id="plan">
        <option value="Free">Free</option>
        <option value="Pro">Pro</option>
        <option value="Team">Team</option>
      </select>

      <label>
        <input id="agree" type="checkbox" />
        I agree to the terms
      </label>

      <button type="submit">Sign up</button>
    </form>
  );
}
`,

  solution: `function App() {
  const [name, setName] = useState('');
  const [plan, setPlan] = useState('Free');
  const [agreed, setAgreed] = useState(false);
  const [message, setMessage] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    setMessage('Thanks, ' + name.trim() + '! You chose the ' + plan + ' plan.');
  }

  const ready = name.trim() !== '' && agreed;

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="name">Name</label>
      <input id="name" value={name} onChange={(e) => setName(e.target.value)} />

      <label htmlFor="plan">Plan</label>
      <select id="plan" value={plan} onChange={(e) => setPlan(e.target.value)}>
        <option value="Free">Free</option>
        <option value="Pro">Pro</option>
        <option value="Team">Team</option>
      </select>

      <label>
        <input
          id="agree"
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        I agree to the terms
      </label>

      <button type="submit" disabled={!ready}>
        Sign up
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
`,

  hints: [
    "One `useState` per field: a string for the name, `'Free'` for the plan and `false` for the checkbox.",
    "The button is disabled when the form isn't ready: `disabled={!name.trim() || !agreed}`.",
    "Give the form `onSubmit={handleSubmit}` and start `handleSubmit` with `event.preventDefault()`. Keep the message in state and show it when it isn't empty.",
  ],

  tests: [
    {
      name: 'Sign up stays disabled until the form is ready',
      run: `expect($('button').disabled, 'Sign up should start disabled').toBe(true);
await type('#name', 'Ana');
expect($('button').disabled, 'It should stay disabled until the box is ticked').toBe(true);
await click('#agree');
expect($('button').disabled, 'With a name and the box ticked, Sign up should be enabled').toBe(false);`,
    },
    {
      name: 'Submitting shows a thank-you message',
      run: `await type('#name', 'Ana');
await select('#plan', 'Pro');
await click('#agree');
await submit();
expect(text('[role="status"]')).toBe('Thanks, Ana! You chose the Pro plan.');`,
    },
    {
      name: 'Submitting does not reload the page',
      run: `await type('#name', 'Ana');
await click('#agree');
await submit();
expect(formReloads(), 'Call event.preventDefault() in onSubmit').toBe(0);`,
    },
  ],
};
