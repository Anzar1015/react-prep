import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `This city search asks the server on every key press. Type **ber** quickly and the list briefly shows Berlin and Bern, then jumps back to a long list of every city with a **b** in it.

The pretend server answers short queries more slowly, as real search back ends often do. The answer for \`b\` therefore arrives *after* the answer for \`ber\`.

## Expected behaviour

- However fast you type, the list ends up showing the results for the text that is in the box.
- An empty box shows no results.

Make sure an old answer can never overwrite a newer one.`,

  starter: `function App() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (!query) {
      setResults([]);
      return;
    }
    fetch('/api/search?q=' + encodeURIComponent(query))
      .then((response) => response.json())
      .then((data) => setResults(data.results));
  }, [query]);

  return (
    <div>
      <input aria-label="Search cities" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul>
        {results.map((city) => (
          <li key={city}>{city}</li>
        ))}
      </ul>
    </div>
  );
}
`,

  solution: `function App() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (!query) {
      setResults([]);
      return;
    }
    // Each run of the effect gets its own controller. The cleanup cancels
    // the old request as soon as the query changes.
    const controller = new AbortController();
    fetch('/api/search?q=' + encodeURIComponent(query), { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setResults(data.results))
      .catch((error) => {
        if (error.name !== 'AbortError') throw error;
      });
    return () => controller.abort();
  }, [query]);

  return (
    <div>
      <input aria-label="Search cities" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul>
        {results.map((city) => (
          <li key={city}>{city}</li>
        ))}
      </ul>
    </div>
  );
}
`,

  hints: [
    'Each key press starts a new request, and nothing stops the older ones. Whichever answer arrives last wins.',
    "The effect's cleanup runs just before the effect runs again, which is exactly when the old request stops mattering.",
    'Either set `let ignore = false` in the effect and `ignore = true` in the cleanup, then skip `setResults` when ignored, or cancel the request with an `AbortController`.',
  ],

  tests: [
    {
      name: 'Fast typing ends on the newest results',
      run: `const box = 'input';
await type(box, 'b');
await type(box, 'e');
await type(box, 'r');
await wait(700);
expect($$('li').map((li) => li.textContent), 'Results for "ber"').toEqual(['Berlin', 'Bern']);`,
    },
    {
      name: 'Clearing the box clears the results',
      run: `await type('input', 'rom');
await waitFor(() => expect($$('li').length).toBe(1));
await clear('input');
await wait(600);
expect($$('li').length).toBe(0);`,
    },
  ],
};
