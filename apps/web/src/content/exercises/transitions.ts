import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Some updates are urgent: the letter you just typed must appear right away. Others can wait a moment, such as re-filtering a huge list. React lets you mark the second kind as **non-urgent**, so it never blocks the first.

**useDeferredValue** gives you a copy of a value that lags behind while React is busy:

\`\`\`jsx
const deferredQuery = useDeferredValue(query);
// <input> uses query (urgent); the slow list gets deferredQuery
<SlowList query={deferredQuery} />
\`\`\`

React renders the input with the new \`query\` straight away, then re-renders the list in the background. If you type again before that finishes, React drops the stale work.

This only helps when the slow child can **skip** the urgent render, so wrap it in \`memo\`.

**useTransition** is the same idea for when you own the state update: \`startTransition(() => setTab(next))\`. While the transition runs, \`isPending\` is \`true\`.

## Your task

Typing in the search box feels sluggish, because every keystroke waits for \`SlowList\` to re-render.

1. Pass \`SlowList\` a deferred copy of \`query\`.
2. Wrap \`SlowList\` in \`memo\`.
3. While the list is behind the input, give the list's wrapper the class \`stale\`.`,

  starter: `const words = Array.from({ length: 200 }, (_, i) => 'item ' + i);

function SlowItem({ text }) {
  const start = performance.now();
  while (performance.now() - start < 0.3) {
    // Pretend each row is expensive to render.
  }
  return <li>{text}</li>;
}

function SlowList({ query }) {
  const matches = words.filter((word) => word.includes(query));
  return (
    <ul>
      {matches.map((word) => (
        <SlowItem key={word} text={word} />
      ))}
    </ul>
  );
}

function App() {
  const [query, setQuery] = useState('');

  return (
    <div>
      <input aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="results">
        <SlowList query={query} />
      </div>
    </div>
  );
}
`,

  solution: `const words = Array.from({ length: 200 }, (_, i) => 'item ' + i);

function SlowItem({ text }) {
  const start = performance.now();
  while (performance.now() - start < 0.3) {
    // Pretend each row is expensive to render.
  }
  return <li>{text}</li>;
}

const SlowList = memo(function SlowList({ query }) {
  const matches = words.filter((word) => word.includes(query));
  return (
    <ul>
      {matches.map((word) => (
        <SlowItem key={word} text={word} />
      ))}
    </ul>
  );
});

function App() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;

  return (
    <div>
      <input aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className={isStale ? 'results stale' : 'results'}>
        <SlowList query={deferredQuery} />
      </div>
    </div>
  );
}
`,

  hints: [
    'In `App`, add `const deferredQuery = useDeferredValue(query);` and pass `deferredQuery` to `SlowList`.',
    'Declare `const SlowList = memo(function SlowList({ query }) { … });`.',
    'The list is stale whenever `query !== deferredQuery`. Use that to add the `stale` class.',
  ],

  tests: [
    {
      name: 'Uses useDeferredValue and memo',
      run: `expect(source(), 'Pass SlowList a value from useDeferredValue').toMatch(/useDeferredValue\\(/);
expect(source(), 'Wrap SlowList in memo so it can skip the urgent render').toMatch(/memo\\(/);`,
    },
    {
      name: 'The input updates and the list catches up',
      run: `await type('input', '19');
expect(value('input')).toBe('19');
await waitFor(() => expect($$('li').length, 'item 19, item 119 and item 190–199').toBe(12));`,
    },
    {
      name: 'The stale class goes away once the list catches up',
      run: `await type('input', '5');
await waitFor(() => expect($('.results').className).toBe('results'));
expect(text('li')).toBe('item 5');`,
    },
  ],
};
