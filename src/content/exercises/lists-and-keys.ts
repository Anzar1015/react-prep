import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `To show a list, turn an array of data into an array of elements with \`map\`:

\`\`\`jsx
<ul>
  {fruits.map((fruit) => (
    <li key={fruit.id}>{fruit.name}</li>
  ))}
</ul>
\`\`\`

Each item needs a **key**: a value that identifies it among its siblings. When the list changes, React matches old and new items by key, so it can keep the right state with the right item. Use an id from your data. The array index only works for lists that never reorder, shrink or grow in the middle.

Filter before you map: \`books.filter((book) => !book.read).map(…)\`.

## Your task

1. Render every book as an \`<li>\` that reads \`Dune by Frank Herbert\`, with the book's \`id\` as its key.
2. When **Show unread only** is ticked, list only the books that aren't read.
3. The count paragraph says how many books are listed, such as \`4 books\`.`,

  starter: `const books = [
  { id: 'b1', title: 'Dune', author: 'Frank Herbert', read: true },
  { id: 'b2', title: 'Kindred', author: 'Octavia E. Butler', read: false },
  { id: 'b3', title: 'Piranesi', author: 'Susanna Clarke', read: true },
  { id: 'b4', title: 'The Dispossessed', author: 'Ursula K. Le Guin', read: false },
];

function App() {
  const [unreadOnly, setUnreadOnly] = useState(false);

  return (
    <div>
      <label>
        <input
          type="checkbox"
          checked={unreadOnly}
          onChange={(event) => setUnreadOnly(event.target.checked)}
        />
        Show unread only
      </label>
      <p className="count">1 book</p>
      <ul>
        <li>Dune by Frank Herbert</li>
      </ul>
    </div>
  );
}
`,

  solution: `const books = [
  { id: 'b1', title: 'Dune', author: 'Frank Herbert', read: true },
  { id: 'b2', title: 'Kindred', author: 'Octavia E. Butler', read: false },
  { id: 'b3', title: 'Piranesi', author: 'Susanna Clarke', read: true },
  { id: 'b4', title: 'The Dispossessed', author: 'Ursula K. Le Guin', read: false },
];

function App() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const visible = unreadOnly ? books.filter((book) => !book.read) : books;

  return (
    <div>
      <label>
        <input
          type="checkbox"
          checked={unreadOnly}
          onChange={(event) => setUnreadOnly(event.target.checked)}
        />
        Show unread only
      </label>
      <p className="count">{visible.length} books</p>
      <ul>
        {visible.map((book) => (
          <li key={book.id}>
            {book.title} by {book.author}
          </li>
        ))}
      </ul>
    </div>
  );
}
`,

  hints: [
    'Work out the visible books first: `const visible = unreadOnly ? books.filter((book) => !book.read) : books;`',
    'Then map them: `{visible.map((book) => <li key={book.id}>{book.title} by {book.author}</li>)}`.',
    'The count is just `{visible.length} books`.',
  ],

  tests: [
    // React warns about missing keys only once per page, so this test runs first.
    {
      name: 'Gives every list item a key',
      run: `expect(
  logs().some((line) => line.includes('unique "key"')),
  'React warned that each list item needs a key prop',
).toBe(false);`,
    },
    {
      name: 'Lists all four books',
      run: `expect($$('li').map((li) => li.textContent)).toEqual([
  'Dune by Frank Herbert',
  'Kindred by Octavia E. Butler',
  'Piranesi by Susanna Clarke',
  'The Dispossessed by Ursula K. Le Guin',
]);`,
    },
    {
      name: 'Shows how many books are listed',
      run: `expect(text('.count')).toBe('4 books');`,
    },
    {
      name: 'Can show unread books only',
      run: `await click('input[type="checkbox"]');
expect($$('li').map((li) => li.textContent)).toEqual([
  'Kindred by Octavia E. Butler',
  'The Dispossessed by Ursula K. Le Guin',
]);
expect(text('.count')).toBe('2 books');`,
    },
  ],
};
