import type { ExerciseContent } from '../exerciseContent';
import { content as previous } from './checkout-steps';

export const content: ExerciseContent = {
  brief: `**Step 3: validate each step before moving on.** You're starting from the finished code of step 2. Right now you can place an order with every field empty.

Like the total in the expense tracker, errors are **derived**: work them out from the form values with a plain function. The only new state is whether to *show* them yet, because nobody wants a red "required" message before they've typed anything.

Link each message to its field. Then a screen reader announces it when the field gets focus:

\`\`\`jsx
<input name="email" aria-invalid={Boolean(error)} aria-describedby="email-error" />
{error && <p role="alert" id="email-error">{error}</p>}
\`\`\`

## Your task

When **Next** is pressed, check the fields on the current step. If any are wrong, stay on the step and show each message under its field as \`<p role="alert">\`:

| Field | Rule | Message |
| --- | --- | --- |
| name | not blank | \`Enter your name.\` |
| email | contains \`@\` | \`Enter a valid email.\` |
| address | not blank | \`Enter your address.\` |
| card | exactly 16 digits, ignoring spaces | \`Card number must be 16 digits.\` |

Mark invalid inputs with \`aria-invalid="true"\`. Once errors are showing, fixing a field should clear its message as you type.`,

  starter: previous.solution,

  solution: `const steps = ['Delivery', 'Payment', 'Review'];
const fieldsByStep = [['name', 'email', 'address'], ['card'], []];

const rules = {
  name: (value) => (value.trim() ? '' : 'Enter your name.'),
  email: (value) => (value.includes('@') ? '' : 'Enter a valid email.'),
  address: (value) => (value.trim() ? '' : 'Enter your address.'),
  card: (value) => (/^\\d{16}$/.test(value.replace(/\\s/g, '')) ? '' : 'Card number must be 16 digits.'),
};

function validate(form, step) {
  const errors = {};
  for (const field of fieldsByStep[step]) {
    const message = rules[field](form[field]);
    if (message) errors[field] = message;
  }
  return errors;
}

const initialState = {
  step: 0,
  placed: false,
  showErrors: false,
  form: { name: '', email: '', address: '', card: '' },
};

function checkoutReducer(state, action) {
  switch (action.type) {
    case 'changed':
      return { ...state, form: { ...state.form, [action.name]: action.value } };
    case 'next': {
      // Errors stay hidden until the person tries to move on.
      if (Object.keys(validate(state.form, state.step)).length > 0) {
        return { ...state, showErrors: true };
      }
      return { ...state, showErrors: false, step: Math.min(state.step + 1, steps.length - 1) };
    }
    case 'back':
      return { ...state, showErrors: false, step: Math.max(state.step - 1, 0) };
    case 'placed':
      return { ...state, placed: true };
    default:
      return state;
  }
}

function lastFour(card) {
  const digits = card.replace(/\\D/g, '');
  return digits.length >= 4 ? '•••• ' + digits.slice(-4) : '';
}

function Field({ label, name, error, ...inputProps }) {
  const errorId = name + '-error';
  return (
    <div className="field">
      <label>
        {label}{' '}
        <input
          name={name}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? errorId : undefined}
          {...inputProps}
        />
      </label>
      {error && (
        <p role="alert" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

function App() {
  const [state, dispatch] = useReducer(checkoutReducer, initialState);
  const { form, step } = state;
  const isLast = step === steps.length - 1;
  const errors = state.showErrors ? validate(form, step) : {};

  function handleChange(event) {
    dispatch({ type: 'changed', name: event.target.name, value: event.target.value });
  }

  function handleSubmit(event) {
    event.preventDefault();
    dispatch({ type: isLast ? 'placed' : 'next' });
  }

  if (state.placed) {
    return <p role="status">Order placed. Thank you, {form.name}!</p>;
  }

  const field = (label, name, extra) => (
    <Field
      label={label}
      name={name}
      value={form[name]}
      onChange={handleChange}
      error={errors[name]}
      {...extra}
    />
  );

  return (
    <form className="checkout" onSubmit={handleSubmit} noValidate>
      <h2>{steps[step]}</h2>
      <p className="progress">
        Step {step + 1} of {steps.length}
      </p>

      {step === 0 && (
        <>
          {field('Full name', 'name')}
          {field('Email', 'email', { type: 'email' })}
          {field('Address', 'address')}
        </>
      )}

      {step === 1 && field('Card number', 'card', { inputMode: 'numeric' })}

      {step === 2 && (
        <div className="summary">
          <p className="name">Name: {form.name}</p>
          <p className="email">Email: {form.email}</p>
          <p className="address">Address: {form.address}</p>
          <p className="card">Card: {lastFour(form.card)}</p>
        </div>
      )}

      <div className="actions">
        {step > 0 && (
          <button type="button" onClick={() => dispatch({ type: 'back' })}>
            Back
          </button>
        )}
        <button type="submit">{isLast ? 'Place order' : 'Next'}</button>
      </div>
    </form>
  );
}
`,

  hints: [
    "Write a `validate(form, step)` function that returns an object such as `{ email: 'Enter a valid email.' }` for the fields on that step.",
    'Add `showErrors` to the reducer state. `next` sets it to `true` and stays on the step when `validate` finds anything. When moving on, reset it to `false`.',
    'While rendering, `const errors = state.showErrors ? validate(form, step) : {};`. Because errors are worked out on every render, a message disappears as soon as its field is fixed.',
  ],

  tests: [
    {
      name: 'Blocks an empty delivery step',
      run: `await click(button('Next'));
expect(text('h2'), 'Stay on Delivery while there are errors').toBe('Delivery');
expect($$('[role="alert"]').map((p) => p.textContent)).toEqual([
  'Enter your name.',
  'Enter a valid email.',
  'Enter your address.',
]);`,
    },
    {
      name: 'Marks bad fields and clears them when fixed',
      run: `await type('input[name="name"]', 'Ana Silva');
await type('input[name="address"]', '1 Rua Augusta');
await type('input[name="email"]', 'ana.example.com');
await click(button('Next'));
expect($('input[name="email"]').getAttribute('aria-invalid')).toBe('true');
expect($$('[role="alert"]').map((p) => p.textContent)).toEqual(['Enter a valid email.']);
await clear('input[name="email"]');
await type('input[name="email"]', 'ana@example.com');
expect($('[role="alert"]'), 'The message should go once the email is valid').toBeNull();
await click(button('Next'));
expect(text('h2')).toBe('Payment');`,
    },
    {
      name: 'Card needs 16 digits',
      run: `await type('input[name="name"]', 'Ana Silva');
await type('input[name="email"]', 'ana@example.com');
await type('input[name="address"]', '1 Rua Augusta');
await click(button('Next'));
await type('input[name="card"]', '4242 4242');
await click(button('Next'));
expect(text('[role="alert"]')).toBe('Card number must be 16 digits.');
await type('input[name="card"]', ' 4242 4242');
await click(button('Next'));
expect(text('h2'), 'Spaces are fine, 16 digits pass').toBe('Review');`,
    },
    {
      name: 'No errors before the first Next',
      run: `await type('input[name="name"]', 'A');
expect($('[role="alert"]')).toBeNull();`,
    },
  ],
};
