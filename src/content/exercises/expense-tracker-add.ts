import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Over three steps you'll build a small expense tracker. Each step starts from the finished code of the one before it.

**Step 1: add expenses from a form.** The form is already on the page, but submitting it does nothing yet.

## Your task

1. Keep the list of expenses in state. Each expense is \`{ id, description, amount }\`, with \`amount\` as a number.
2. On submit, add the new expense to the **end** of the list, then clear both inputs.
3. Render each expense as:
   \`\`\`jsx
   <li>
     <span className="description">Coffee</span>
     <span className="amount">$3.00</span>
   </li>
   \`\`\`
   Format the amount with \`'$' + amount.toFixed(2)\`.
4. Ignore the submit if the description is blank or the amount isn't more than 0.

Make each \`id\` unique. You'll need that in the next step.`,

  starter: `function App() {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    // Add the expense to the list.
  }

  return (
    <div className="tracker">
      <form onSubmit={handleSubmit}>
        <input
          aria-label="Description"
          placeholder="What did you buy?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input
          aria-label="Amount"
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <button type="submit">Add</button>
      </form>
      <ul className="expenses">{/* Expenses go here. */}</ul>
    </div>
  );
}
`,

  solution: `function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function formatMoney(value) {
  return '$' + value.toFixed(2);
}

function App() {
  const [expenses, setExpenses] = useState([]);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const value = Number(amount);
    if (!description.trim() || !(value > 0)) return;
    setExpenses([...expenses, { id: createId(), description: description.trim(), amount: value }]);
    setDescription('');
    setAmount('');
  }

  return (
    <div className="tracker">
      <form onSubmit={handleSubmit}>
        <input
          aria-label="Description"
          placeholder="What did you buy?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input
          aria-label="Amount"
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <button type="submit">Add</button>
      </form>
      <ul className="expenses">
        {expenses.map((expense) => (
          <li key={expense.id}>
            <span className="description">{expense.description}</span>
            <span className="amount">{formatMoney(expense.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
`,

  hints: [
    'Add `const [expenses, setExpenses] = useState([]);`. Input values are strings, so convert the amount with `Number(amount)`.',
    "Add with `setExpenses([...expenses, newExpense])`, then call `setDescription('')` and `setAmount('')`.",
    'A simple unique id: `Date.now().toString(36) + Math.random().toString(36).slice(2)`. Use it as the `key` too.',
  ],

  tests: [
    {
      name: 'Adds an expense to the list',
      run: `await type('input[aria-label="Description"]', 'Coffee');
await type('input[aria-label="Amount"]', '3');
await submit();
expect(text('.expenses li .description')).toBe('Coffee');
expect(text('.expenses li .amount')).toBe('$3.00');`,
    },
    {
      name: 'New expenses go at the end, and the inputs clear',
      run: `await type('input[aria-label="Description"]', 'Coffee');
await type('input[aria-label="Amount"]', '3');
await submit();
await type('input[aria-label="Description"]', 'Train ticket');
await type('input[aria-label="Amount"]', '12');
await submit();
expect($$('.expenses .description').map((s) => s.textContent)).toEqual(['Coffee', 'Train ticket']);
expect(value('input[aria-label="Description"]')).toBe('');
expect(value('input[aria-label="Amount"]')).toBe('');`,
    },
    {
      name: 'Ignores a blank description or zero amount',
      run: `await type('input[aria-label="Amount"]', '5');
await submit();
await clear('input[aria-label="Amount"]');
await type('input[aria-label="Description"]', 'Nothing');
await type('input[aria-label="Amount"]', '0');
await submit();
expect($$('.expenses li').length).toBe(0);`,
    },
  ],
};
