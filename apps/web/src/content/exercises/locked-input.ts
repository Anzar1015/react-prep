import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `The country search box starts out showing \`land\`, but you can't change it: every key press is ignored. The console also shows a warning from React about the field.

## Expected behaviour

- The box starts with \`land\` and the matching countries.
- Typing changes the text, and the list updates to match.

Read the warning in the Console tab, then fix the input.`,

  starter: `const countries = ['Finland', 'France', 'Iceland', 'Ireland', 'Poland', 'Portugal', 'Spain'];

function App() {
  const [query, setQuery] = useState('land');
  const matches = countries.filter((country) =>
    country.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div>
      <input aria-label="Search countries" value={query} />
      <ul>
        {matches.map((country) => (
          <li key={country}>{country}</li>
        ))}
      </ul>
    </div>
  );
}
`,

  solution: `const countries = ['Finland', 'France', 'Iceland', 'Ireland', 'Poland', 'Portugal', 'Spain'];

function App() {
  const [query, setQuery] = useState('land');
  const matches = countries.filter((country) =>
    country.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div>
      {/* A controlled input needs onChange to let the state follow the typing. */}
      <input
        aria-label="Search countries"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <ul>
        {matches.map((country) => (
          <li key={country}>{country}</li>
        ))}
      </ul>
    </div>
  );
}
`,

  hints: [
    'With `value={query}`, React keeps the input showing whatever `query` holds, whatever you type.',
    'Nothing ever calls `setQuery`, so `query` never changes.',
    'Add `onChange={(event) => setQuery(event.target.value)}`.',
  ],

  tests: [
    {
      name: 'Starts with the matches for "land"',
      run: `expect($$('li').map((li) => li.textContent)).toEqual(['Finland', 'Iceland', 'Ireland', 'Poland']);`,
    },
    {
      name: 'Typing changes the text and the list',
      run: `await clear('input');
await type('input', 'fr');
expect(value('input'), 'The input should accept typing').toBe('fr');
expect($$('li').map((li) => li.textContent)).toEqual(['France']);`,
    },
  ],
};
