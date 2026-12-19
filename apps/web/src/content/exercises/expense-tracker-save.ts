import type { ExerciseContent } from '../exerciseContent';
import { content as previous } from './expense-tracker-total';

export const content: ExerciseContent = {
  brief: `**Step 3: save the list in the browser.** Right now a reload wipes every expense. \`localStorage\` keeps strings between visits, so you can store the list as JSON.

Two parts:

- **Reading** happens once, when the component starts. Pass \`useState\` a function so the read doesn't run on every render:
  \`\`\`jsx
  const [items, setItems] = useState(() => load());
  \`\`\`
- **Writing** is a side effect: syncing state with something outside React. Do it in an effect that runs whenever the list changes.

Stored data can be missing, or broken by an older version of the app, so read it defensively.

## Your task

1. Save the expenses under the key \`expenses\` whenever the list changes.
2. Start with whatever is saved there, or with an empty list if nothing is saved or the data can't be read.`,

  starter: previous.solution,

  solution: `const STORAGE_KEY = 'expenses';

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function formatMoney(value) {
  return '$' + value.toFixed(2);
}

function loadExpenses() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function App() {
  // The function runs only on the first render.
  const [expenses, setExpenses] = useState(loadExpenses);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }, [expenses]);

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
    "Write a `loadExpenses()` function that reads `localStorage.getItem('expenses')` and runs `JSON.parse` inside `try`/`catch`.",
    'Start with `useState(loadExpenses)`. Passing the function itself, not calling it, means it runs only once.',
    "Save with `useEffect(() => localStorage.setItem('expenses', JSON.stringify(expenses)), [expenses]);`.",
  ],

  tests: [
    {
      name: 'Saves the list under "expenses"',
      run: `await type('input[aria-label="Description"]', 'Coffee');
await type('input[aria-label="Amount"]', '3');
await submit();
const saved = JSON.parse(localStorage.getItem('expenses') ?? 'null');
expect(Array.isArray(saved), 'localStorage "expenses" should hold a JSON array').toBe(true);
expect(saved[0].description).toBe('Coffee');
expect(saved[0].amount).toBe(3);`,
    },
    {
      name: 'Expenses survive a reload',
      run: `await type('input[aria-label="Description"]', 'Coffee');
await type('input[aria-label="Amount"]', '3');
await submit();
await remount();
expect(text('.expenses .description'), 'The expense should still be there after a reload').toBe('Coffee');
expect(text('.total')).toBe('Total: $3.00');`,
    },
    {
      name: 'Deleting is saved too',
      run: `await type('input[aria-label="Description"]', 'Coffee');
await type('input[aria-label="Amount"]', '3');
await submit();
await click(button('Delete'));
await remount();
expect($$('.expenses li').length).toBe(0);`,
    },
    {
      name: 'Starts empty when the saved data is broken',
      run: `localStorage.setItem('expenses', '{not json');
await remount();
expect($$('.expenses li').length).toBe(0);
expect(text('.total')).toBe('Total: $0.00');`,
    },
  ],
};
