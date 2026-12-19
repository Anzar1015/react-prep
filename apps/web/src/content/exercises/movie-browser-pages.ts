import type { ExerciseContent } from '../exerciseContent';
import { content as previous } from './movie-browser-search';

export const content: ExerciseContent = {
  brief: `**Step 3: sort the results and split them into pages.** You're starting from the finished code of step 2.

The pipeline gets one step longer: **filter → sort → slice**. Every step is derived, so only the choices live in state: query, genre, sort order and page number.

\`sort\` changes the array it's called on. Sort a copy, \`[...matches].sort(…)\`, or use \`toSorted\`.

## Your task

1. Add \`<select aria-label="Sort by">\` with these options:
   - \`title\`: A to Z, the default
   - \`year\`: newest first
   - \`score\`: highest first
2. Show **3 films per page**, with **Previous** and **Next** buttons and \`<p className="page">Page 1 of 3</p>\`.
3. Disable **Previous** on the first page and **Next** on the last.
4. Changing the search, genre or sort order goes back to page 1.
5. The count still shows the total number of matches, not only this page's.`,

  starter: previous.solution,

  solution: `const films = [
  { id: 'arrival', title: 'Arrival', year: 2016, genre: 'Sci-fi', score: 7.9 },
  { id: 'amelie', title: 'Amélie', year: 2001, genre: 'Comedy', score: 8.3 },
  { id: 'parasite', title: 'Parasite', year: 2019, genre: 'Drama', score: 8.5 },
  { id: 'interstellar', title: 'Interstellar', year: 2014, genre: 'Sci-fi', score: 8.7 },
  { id: 'budapest', title: 'The Grand Budapest Hotel', year: 2014, genre: 'Comedy', score: 8.1 },
  { id: 'moonlight', title: 'Moonlight', year: 2016, genre: 'Drama', score: 7.4 },
  { id: 'her', title: 'Her', year: 2013, genre: 'Sci-fi', score: 8.0 },
  { id: 'paddington', title: 'Paddington 2', year: 2017, genre: 'Comedy', score: 7.8 },
];

const genres = ['All', 'Comedy', 'Drama', 'Sci-fi'];
const PAGE_SIZE = 3;

const sorters = {
  title: (a, b) => a.title.localeCompare(b.title),
  year: (a, b) => b.year - a.year,
  score: (a, b) => b.score - a.score,
};

function FilmCard({ film }) {
  return (
    <li className="film">
      <h3>{film.title}</h3>
      <p>
        {film.year} · {film.genre} · {film.score.toFixed(1)}
      </p>
    </li>
  );
}

function App() {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');
  const [sortBy, setSortBy] = useState('title');
  const [page, setPage] = useState(1);

  const needle = query.trim().toLowerCase();
  const matches = films.filter(
    (film) =>
      film.title.toLowerCase().includes(needle) && (genre === 'All' || film.genre === genre),
  );
  const sorted = [...matches].sort(sorters[sortBy]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const visible = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Changing what is shown starts again from the first page.
  function changeFilter(update) {
    return (event) => {
      update(event.target.value);
      setPage(1);
    };
  }

  return (
    <main className="movies">
      <div className="filters">
        <input
          aria-label="Search titles"
          placeholder="Search titles"
          value={query}
          onChange={changeFilter(setQuery)}
        />
        <select aria-label="Genre" value={genre} onChange={changeFilter(setGenre)}>
          {genres.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <select aria-label="Sort by" value={sortBy} onChange={changeFilter(setSortBy)}>
          <option value="title">Title (A–Z)</option>
          <option value="year">Newest first</option>
          <option value="score">Highest score</option>
        </select>
      </div>
      <p className="count">
        {matches.length} {matches.length === 1 ? 'film' : 'films'}
      </p>
      {matches.length === 0 ? (
        <p className="empty">No films match.</p>
      ) : (
        <>
          <ul className="films">
            {visible.map((film) => (
              <FilmCard key={film.id} film={film} />
            ))}
          </ul>
          <nav className="pager" aria-label="Pages">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <p className="page">
              Page {page} of {pageCount}
            </p>
            <button disabled={page === pageCount} onClick={() => setPage(page + 1)}>
              Next
            </button>
          </nav>
        </>
      )}
    </main>
  );
}
`,

  hints: [
    'Add `sortBy` and `page` state. Sort a copy of `matches`, using a comparison function for each option.',
    '`pageCount = Math.ceil(sorted.length / 3)`, and this page is `sorted.slice((page - 1) * 3, page * 3)`.',
    "Call `setPage(1)` in each filter's `onChange`, next to the setter for that filter.",
  ],

  tests: [
    {
      name: 'Shows the first three titles A–Z',
      run: `expect($$('.film h3').map((h) => h.textContent)).toEqual(['Amélie', 'Arrival', 'Her']);
expect(text('.page')).toBe('Page 1 of 3');
expect(text('.count'), 'The count is still every match').toBe('8 films');`,
    },
    {
      name: 'Next and Previous move between pages',
      run: `expect(button('Previous').disabled, 'Previous is disabled on page 1').toBe(true);
await click(button('Next'));
await click(button('Next'));
expect(text('.page')).toBe('Page 3 of 3');
expect($$('.film h3').map((h) => h.textContent)).toEqual(['Parasite', 'The Grand Budapest Hotel']);
expect(button('Next').disabled, 'Next is disabled on the last page').toBe(true);
await click(button('Previous'));
expect(text('.page')).toBe('Page 2 of 3');`,
    },
    {
      name: 'Sorts by year and by score',
      run: `await select('select[aria-label="Sort by"]', 'year');
expect($$('.film h3').map((h) => h.textContent)).toEqual(['Parasite', 'Paddington 2', 'Arrival']);
await select('select[aria-label="Sort by"]', 'score');
expect($$('.film h3').map((h) => h.textContent)).toEqual(['Interstellar', 'Parasite', 'Amélie']);`,
    },
    {
      name: 'Changing a filter goes back to page 1',
      run: `await click(button('Next'));
await select('select[aria-label="Genre"]', 'Sci-fi');
expect(text('.page')).toBe('Page 1 of 1');
expect($$('.film h3').map((h) => h.textContent)).toEqual(['Arrival', 'Her', 'Interstellar']);`,
    },
  ],
};
