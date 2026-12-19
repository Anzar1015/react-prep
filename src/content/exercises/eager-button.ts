import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `A shopping list should start with three items, each with its own **Remove** button. Instead the list is already empty when the page loads, before anyone has clicked anything.

## Expected behaviour

- The page loads with **Milk**, **Bread** and **Eggs**.
- Clicking **Remove** next to an item removes only that item.

Find out what is calling \`remove\` so early, then fix it.`,

  starter: `function App() {
  const [items, setItems] = useState([
    { id: 1, name: 'Milk' },
    { id: 2, name: 'Bread' },
    { id: 3, name: 'Eggs' },
  ]);

  function remove(id) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <span>{item.name}</span>
          <button onClick={remove(item.id)}>Remove</button>
        </li>
      ))}
    </ul>
  );
}
`,

  solution: `function App() {
  const [items, setItems] = useState([
    { id: 1, name: 'Milk' },
    { id: 2, name: 'Bread' },
    { id: 3, name: 'Eggs' },
  ]);

  function remove(id) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <span>{item.name}</span>
          {/* Pass a function to call later, not the result of calling it now. */}
          <button onClick={() => remove(item.id)}>Remove</button>
        </li>
      ))}
    </ul>
  );
}
`,

  hints: [
    '`onClick={remove(item.id)}` runs `remove` while the list renders, and passes whatever it returns as the handler.',
    'React needs a function that it can call later, when the click happens.',
    'Wrap the call in an arrow function: `onClick={() => remove(item.id)}`.',
  ],

  tests: [
    {
      name: 'All three items are there on load',
      run: `expect($$('li span').map((s) => s.textContent)).toEqual(['Milk', 'Bread', 'Eggs']);`,
    },
    {
      name: 'Remove deletes only that item',
      run: `await click($$('li')[1].querySelector('button'));
expect($$('li span').map((s) => s.textContent)).toEqual(['Milk', 'Eggs']);`,
    },
  ],
};
