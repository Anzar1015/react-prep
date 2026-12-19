import type { ExerciseContent } from '../exerciseContent';
import { content as previous } from './movie-browser-list';

export const content: ExerciseContent = {
  brief: `**Step 2: search by title and filter by genre.** You're starting from the finished code of step 1.

Keep only what the user chose in state: the search text and the genre. The visible list is **derived** from those and \`films\` on every render, so there's no need for a \`filteredFilms\` state.

## Your task

1. Add a search box, \`<input aria-label="Search titles">\`, that matches titles regardless of case.
2. Add \`<select aria-label="Genre">\` with the options \`All\`, \`Comedy\`, \`Drama\` and \`Sci-fi\`. \`All\` shows every genre.
3. Both filters apply together.
4. The count shows how many films match. When none match, show \`<p className="empty">No films match.</p>\` instead of the list.`,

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

  const needle = query.trim().toLowerCase();
  const matches = films.filter(
    (film) =>
      film.title.toLowerCase().includes(needle) && (genre === 'All' || film.genre === genre),
  );

  return (
    <main className="movies">
      <div className="filters">
        <input
          aria-label="Search titles"
          placeholder="Search titles"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select aria-label="Genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
          {genres.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <p className="count">
        {matches.length} {matches.length === 1 ? 'film' : 'films'}
      </p>
      {matches.length === 0 ? (
        <p className="empty">No films match.</p>
      ) : (
        <ul className="films">
          {matches.map((film) => (
            <FilmCard key={film.id} film={film} />
          ))}
        </ul>
      )}
    </main>
  );
}
`,

  hints: [
    'Add two pieces of state, `query` and `genre`, and wire each input to its own.',
    "Work out `matches` with one `filter`: the title includes the lower-cased query, **and** the genre is `All` or equals the film's genre.",
    'Render `matches` in place of `films`, and use a ternary to show the empty message.',
  ],

  tests: [
    {
      name: 'Search matches titles regardless of case',
      run: `await type('input[aria-label="Search titles"]', 'ER');
expect($$('.film h3').map((h) => h.textContent)).toEqual(['Interstellar', 'Her']);
expect(text('.count')).toBe('2 films');`,
    },
    {
      name: 'Filters by genre',
      run: `await select('select[aria-label="Genre"]', 'Drama');
expect($$('.film h3').map((h) => h.textContent)).toEqual(['Parasite', 'Moonlight']);`,
    },
    {
      name: 'Both filters work together',
      run: `await select('select[aria-label="Genre"]', 'Comedy');
await type('input[aria-label="Search titles"]', 'p');
expect($$('.film h3').map((h) => h.textContent)).toEqual(['The Grand Budapest Hotel', 'Paddington 2']);
await type('input[aria-label="Search titles"]', 'add');
expect(text('.count')).toBe('1 film');`,
    },
    {
      name: 'Says so when nothing matches',
      run: `await type('input[aria-label="Search titles"]', 'zzz');
expect(text('.empty')).toBe('No films match.');
expect($('.films'), 'Hide the list when it is empty').toBeNull();
expect(text('.count')).toBe('0 films');`,
    },
  ],
};
