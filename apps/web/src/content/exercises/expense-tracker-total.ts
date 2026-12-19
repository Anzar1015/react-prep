import type { ExerciseContent } from '../exerciseContent';
import { content as previous } from './expense-tracker-add';

export const content: ExerciseContent = {
  brief: `**Step 2: delete entries and show the total.** You're starting from the finished code of step 1.

The total is **derived data**: it can be worked out from the list at any time. Don't store it in its own state, because two copies of the same fact eventually disagree. Calculate it while rendering:

\`\`\`jsx
const total = expenses.reduce((sum, e) => sum + e.amount, 0);
\`\`\`

## Your task

1. Give each expense a **Delete** button that removes only that expense.
2. Below the list, show \`<p className="total">Total: $15.00</p>\`. It reads \`Total: $0.00\` when the list is empty.`,

  starter: previous.solution,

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

  // Derived from the list on every render, so it can never drift out of date.
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  function handleSubmit(event) {
    event.preventDefault();
    const value = Number(amount);
    if (!description.trim() || !(value > 0)) return;
    setExpenses([...expenses, { id: createId(), description: description.trim(), amount: value }]);
    setDescription('');
    setAmount('');
  }

  function handleDelete(id) {
    setExpenses(expenses.filter((expense) => expense.id !== id));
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
            <button onClick={() => handleDelete(expense.id)}>Delete</button>
          </li>
        ))}
      </ul>
      <p className="total">Total: {formatMoney(total)}</p>
    </div>
  );
}
`,

  hints: [
    "Delete with `filter`: keep every expense whose `id` isn't the one clicked.",
    'Remember the arrow function: `onClick={() => handleDelete(expense.id)}`.',
    'Calculate `const total = expenses.reduce((sum, e) => sum + e.amount, 0);` in the component body, and format it with `formatMoney`.',
  ],

  tests: [
    {
      name: 'Shows $0.00 with no expenses',
      run: `expect(text('.total')).toBe('Total: $0.00');`,
    },
    {
      name: 'Adds up every expense',
      run: `for (const [what, cost] of [['Coffee', '3'], ['Lunch', '12']]) {
  await type('input[aria-label="Description"]', what);
  await type('input[aria-label="Amount"]', cost);
  await submit();
}
expect(text('.total')).toBe('Total: $15.00');`,
    },
    {
      name: 'Delete removes one expense and updates the total',
      run: `for (const [what, cost] of [['Coffee', '3'], ['Lunch', '12'], ['Book', '20']]) {
  await type('input[aria-label="Description"]', what);
  await type('input[aria-label="Amount"]', cost);
  await submit();
}
await click($$('.expenses li')[1].querySelector('button'));
expect($$('.expenses .description').map((s) => s.textContent)).toEqual(['Coffee', 'Book']);
expect(text('.total')).toBe('Total: $23.00');`,
    },
  ],
};
