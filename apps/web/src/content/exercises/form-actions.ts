import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `In React 19 a form can take a function as its \`action\`. React calls the function with the form's \`FormData\` and handles \`preventDefault\` for you. Combined with \`useActionState\`, you also get the action's result and a pending flag:

\`\`\`jsx
async function subscribe(previousState, formData) {
  const email = formData.get('email');
  if (!email) return { error: 'Email is required.' };
  await api.subscribe(email);
  return { message: 'Subscribed!' };
}

function Newsletter() {
  const [state, formAction, isPending] = useActionState(subscribe, {});
  return (
    <form action={formAction}>
      <input name="email" />
      <button disabled={isPending}>{isPending ? 'Sending…' : 'Subscribe'}</button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
\`\`\`

The action receives the **previous state** first, then the form data. Whatever it returns becomes the new state.

Inputs don't need to be controlled: read them by \`name\` from \`formData\`.

## Your task

The form below loses everything on submit, because it never calls \`preventDefault\`, and it gives no feedback. Rewrite it with \`useActionState\`:

1. While saving, the button reads \`Saving…\` and is disabled.
2. On success, show \`<p role="status">Saved Ana.</p>\` with the saved name.
3. With an empty name, show \`<p role="alert">Please enter a name.</p>\` and don't call \`saveName\`.

\`saveName\` takes about 300 ms.`,

  starter: `function saveName(name) {
  return new Promise((resolve) => setTimeout(() => resolve(name), 300));
}

function App() {
  async function handleSubmit(event) {
    const name = new FormData(event.target).get('name');
    await saveName(name);
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Name <input name="name" />
      </label>
      <button type="submit">Save</button>
    </form>
  );
}
`,

  solution: `function saveName(name) {
  return new Promise((resolve) => setTimeout(() => resolve(name), 300));
}

async function save(previousState, formData) {
  const name = String(formData.get('name') ?? '').trim();
  if (!name) return { error: 'Please enter a name.' };
  const saved = await saveName(name);
  return { message: 'Saved ' + saved + '.' };
}

function App() {
  const [state, formAction, isPending] = useActionState(save, {});

  return (
    <form action={formAction}>
      <label>
        Name <input name="name" />
      </label>
      <button type="submit" disabled={isPending}>
        {isPending ? 'Saving…' : 'Save'}
      </button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.message && <p role="status">{state.message}</p>}
    </form>
  );
}
`,

  hints: [
    'Move the work into `async function save(previousState, formData)` outside the component. It returns `{ error }` or `{ message }`.',
    'In `App`: `const [state, formAction, isPending] = useActionState(save, {});`, then `<form action={formAction}>`.',
    "Use `isPending` for the button's text and `disabled`, and render `state.error` and `state.message` with the right roles.",
  ],

  tests: [
    {
      name: 'Submitting does not reload the page',
      run: `await type('input[name="name"]', 'Ana');
await submit();
expect(formReloads(), 'The page reloaded. Use a form action, or call preventDefault').toBe(0);`,
    },
    {
      name: 'Shows Saving… while the request runs',
      run: `await type('input[name="name"]', 'Ana');
await submit();
await waitFor(() => expect(text('button')).toBe('Saving…'));
expect($('button').disabled, 'Disable the button while saving').toBe(true);`,
    },
    {
      name: 'Confirms the saved name',
      run: `await type('input[name="name"]', 'Ana');
await submit();
await waitFor(() => expect(text('[role="status"]')).toBe('Saved Ana.'));
expect(text('button')).toBe('Save');`,
    },
    {
      name: 'Asks for a name when it is empty',
      run: `await submit();
await waitFor(() => expect(text('[role="alert"]')).toBe('Please enter a name.'));
expect($('[role="status"]')).toBeNull();`,
    },
  ],
};
