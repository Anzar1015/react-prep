import type { ExerciseContent } from '../exerciseContent';
import { content as previous } from './checkout-form';

export const content: ExerciseContent = {
  brief: `**Step 2: split it into delivery, payment and review.** You're starting from the finished code of step 1.

The checkout now has several things that change together: the field values, the current step, and whether the order has been placed. That's a good moment for \`useReducer\`. Each button dispatches what happened, and one reducer decides the next state.

## Your task

1. Show one step at a time inside a single \`<form>\`, with an \`<h2>\` naming it and \`<p className="progress">Step 1 of 3</p>\`:
   - **Delivery**: name, email and address.
   - **Payment**: the card number.
   - **Review**: the order summary from step 1, without the "Order summary" heading.
2. **Next** (a submit button) moves forward. **Back** returns to the previous step and keeps everything typed. Hide **Back** on the first step.
3. On **Review**, the submit button reads **Place order**. It replaces the form with \`<p role="status">Order placed. Thank you, Ana Silva!</p>\`.
4. Manage the state with \`useReducer\`. Submitting must never reload the page.`,

  starter: previous.solution,

  solution: `const steps = ['Delivery', 'Payment', 'Review'];

const initialState = {
  step: 0,
  placed: false,
  form: { name: '', email: '', address: '', card: '' },
};

function checkoutReducer(state, action) {
  switch (action.type) {
    case 'changed':
      return { ...state, form: { ...state.form, [action.name]: action.value } };
    case 'next':
      return { ...state, step: Math.min(state.step + 1, steps.length - 1) };
    case 'back':
      return { ...state, step: Math.max(state.step - 1, 0) };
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

function App() {
  const [state, dispatch] = useReducer(checkoutReducer, initialState);
  const { form, step } = state;
  const isLast = step === steps.length - 1;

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

  return (
    <form className="checkout" onSubmit={handleSubmit}>
      <h2>{steps[step]}</h2>
      <p className="progress">
        Step {step + 1} of {steps.length}
      </p>

      {step === 0 && (
        <>
          <label>
            Full name <input name="name" value={form.name} onChange={handleChange} />
          </label>
          <label>
            Email <input name="email" type="email" value={form.email} onChange={handleChange} />
          </label>
          <label>
            Address <input name="address" value={form.address} onChange={handleChange} />
          </label>
        </>
      )}

      {step === 1 && (
        <label>
          Card number{' '}
          <input name="card" inputMode="numeric" value={form.card} onChange={handleChange} />
        </label>
      )}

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
    'Keep `{ step, placed, form }` in a reducer, with actions `changed`, `next`, `back` and `placed`.',
    'Render the fields for the current step with `{step === 0 && (…)}`. The values stay in the reducer, so Back keeps them even though the inputs unmount.',
    'Give **Back** `type="button"` so that it doesn\'t submit. In `onSubmit`, call `preventDefault()`, then dispatch `next` or `placed`.',
  ],

  tests: [
    {
      name: 'Uses useReducer',
      run: `expect(source(), 'Manage the checkout state with useReducer').toMatch(/useReducer\\(/);`,
    },
    {
      name: 'Starts on Delivery without a Back button',
      run: `expect(text('h2')).toBe('Delivery');
expect(text('.progress')).toBe('Step 1 of 3');
expect($$('input').map((input) => input.name)).toEqual(['name', 'email', 'address']);
expect($$('button').map((b) => b.textContent)).toEqual(['Next']);`,
    },
    {
      name: 'Next and Back move between steps and keep the values',
      run: `await type('input[name="name"]', 'Ana Silva');
await click(button('Next'));
expect(text('h2')).toBe('Payment');
expect(formReloads(), 'Next must not reload the page').toBe(0);
await type('input[name="card"]', '4242424242424242');
await click(button('Back'));
expect(value('input[name="name"]'), 'Back should keep what was typed').toBe('Ana Silva');
await click(button('Next'));
expect(value('input[name="card"]')).toBe('4242424242424242');`,
    },
    {
      name: 'Review shows the summary and places the order',
      run: `await type('input[name="name"]', 'Ana Silva');
await type('input[name="email"]', 'ana@example.com');
await type('input[name="address"]', '1 Rua Augusta');
await click(button('Next'));
await type('input[name="card"]', '4242424242424242');
await click(button('Next'));
expect(text('h2')).toBe('Review');
expect(text('.summary .card')).toBe('Card: •••• 4242');
await click(button('Place order'));
expect(text('[role="status"]')).toBe('Order placed. Thank you, Ana Silva!');
expect(formReloads()).toBe(0);`,
    },
  ],
};
