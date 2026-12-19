import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Every render runs your whole component function again. Usually that's cheap. When one calculation in it is slow, \`useMemo\` remembers the result until its inputs change:

\`\`\`jsx
const visible = useMemo(
  () => filterTodos(todos, tab), // only re-run…
  [todos, tab],                  // …when one of these changes
);
\`\`\`

The two other memoization tools:

- \`memo(Component)\` skips re-rendering a child whose props haven't changed.
- \`useCallback(fn, deps)\` keeps the same function between renders, so a memoized child doesn't see a "new" prop every time.

Measure before you memoize. All three add complexity, and a project using the React Compiler gets most of this automatically.

## Your task

\`filterProducts\` is slow, and it logs \`Filtering…\` to the console each time it runs. Right now it also runs on every keystroke in the unrelated **Note** box.

Make it run only when the search query changes. Search must still work as before.`,

  starter: `const products = [
  'Mechanical keyboard', 'Wireless mouse', 'USB-C hub', 'Laptop stand',
  'Noise-cancelling headphones', 'Webcam', 'Desk lamp', 'Monitor arm',
];

function filterProducts(items, query) {
  console.log('Filtering…');
  const start = performance.now();
  while (performance.now() - start < 20) {
    // Pretend this is an expensive search.
  }
  return items.filter((item) => item.toLowerCase().includes(query.toLowerCase()));
}

function App() {
  const [query, setQuery] = useState('');
  const [note, setNote] = useState('');

  const visible = filterProducts(products, query);

  return (
    <div>
      <input aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <input aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} />
      <ul>
        {visible.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
`,

  solution: `const products = [
  'Mechanical keyboard', 'Wireless mouse', 'USB-C hub', 'Laptop stand',
  'Noise-cancelling headphones', 'Webcam', 'Desk lamp', 'Monitor arm',
];

function filterProducts(items, query) {
  console.log('Filtering…');
  const start = performance.now();
  while (performance.now() - start < 20) {
    // Pretend this is an expensive search.
  }
  return items.filter((item) => item.toLowerCase().includes(query.toLowerCase()));
}

function App() {
  const [query, setQuery] = useState('');
  const [note, setNote] = useState('');

  const visible = useMemo(() => filterProducts(products, query), [query]);

  return (
    <div>
      <input aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <input aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} />
      <ul>
        {visible.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
`,

  hints: [
    'Open the Console tab and type in Note. Each keystroke logs `Filtering…`, because every render runs `filterProducts`.',
    'Wrap the call in `useMemo(() => …, [...])`.',
    '`products` never changes, so the only dependency you need is `[query]`.',
  ],

  tests: [
    {
      name: 'Typing a note does not re-run the filter',
      run: `const count = () => logs().filter((line) => line === 'Filtering…').length;
const before = count();
await type('input[aria-label="Note"]', 'buy');
expect(count() - before, 'filterProducts ran again while typing in Note').toBe(0);`,
    },
    {
      name: 'Search still filters the list',
      run: `await type('input[aria-label="Search"]', 'mo');
expect($$('li').map((li) => li.textContent)).toEqual(['Wireless mouse', 'Monitor arm']);`,
    },
    {
      name: 'Clearing the search shows everything again',
      run: `await type('input[aria-label="Search"]', 'lamp');
expect($$('li').length).toBe(1);
await clear('input[aria-label="Search"]');
expect($$('li').length).toBe(8);`,
    },
  ],
};
