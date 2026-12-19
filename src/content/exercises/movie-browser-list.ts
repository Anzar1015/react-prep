import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Over three steps you'll turn a plain array of films into something you can search, sort and page through.

**Step 1: render the film list.** The data is ready. Nothing is on screen yet.

## Your task

1. Render every film as:
   \`\`\`jsx
   <li className="film">
     <h3>Arrival</h3>
     <p>2016 · Sci-fi · 7.9</p>
   </li>
   \`\`\`
   inside the existing \`<ul className="films">\`, in the order of the array.
2. Give each item a stable \`key\`. Every film has an \`id\`.
3. Above the list, show \`<p className="count">8 films</p>\`. Write \`1 film\` for one.`,

  starter: `const films = [
  { id: 'arrival', title: 'Arrival', year: 2016, genre: 'Sci-fi', score: 7.9 },
  { id: 'amelie', title: 'Amélie', year: 2001, genre: 'Comedy', score: 8.3 },
  { id: 'parasite', title: 'Parasite', year: 2019, genre: 'Drama', score: 8.5 },
  { id: 'interstellar', title: 'Interstellar', year: 2014, genre: 'Sci-fi', score: 8.7 },
  { id: 'budapest', title: 'The Grand Budapest Hotel', year: 2014, genre: 'Comedy', score: 8.1 },
  { id: 'moonlight', title: 'Moonlight', year: 2016, genre: 'Drama', score: 7.4 },
  { id: 'her', title: 'Her', year: 2013, genre: 'Sci-fi', score: 8.0 },
  { id: 'paddington', title: 'Paddington 2', year: 2017, genre: 'Comedy', score: 7.8 },
];

function App() {
  return (
    <main className="movies">
      {/* The count goes here. */}
      <ul className="films">{/* One <li> per film. */}</ul>
    </main>
  );
}
`,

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
  return (
    <main className="movies">
      <p className="count">
        {films.length} {films.length === 1 ? 'film' : 'films'}
      </p>
      <ul className="films">
        {films.map((film) => (
          <FilmCard key={film.id} film={film} />
        ))}
      </ul>
    </main>
  );
}
`,

  hints: [
    'Use `films.map((film) => …)` inside the `<ul>` and return one `<li className="film">` for each film.',
    'Put `key={film.id}` on the outermost element you return from `map`.',
    'Show the score with `film.score.toFixed(1)`, so that 8 prints as `8.0`.',
  ],

  tests: [
    // React warns about missing keys only once per page, so this test runs first.
    {
      name: 'Gives every film a key',
      run: `expect(
  logs().some((line) => line.includes('unique "key"')),
  'React warned that each list item needs a key prop',
).toBe(false);`,
    },
    {
      name: 'Lists all eight films in order',
      run: `const titles = $$('.films .film h3').map((h) => h.textContent);
expect(titles.length).toBe(8);
expect(titles[0]).toBe('Arrival');
expect(titles[7]).toBe('Paddington 2');`,
    },
    {
      name: 'Shows year, genre and score',
      run: `expect(text('.films .film p')).toBe('2016 · Sci-fi · 7.9');
expect($$('.films .film p')[6].textContent, 'Her scores 8.0').toBe('2013 · Sci-fi · 8.0');`,
    },
    {
      name: 'Shows the number of films',
      run: `expect(text('.count')).toBe('8 films');`,
    },
  ],
};
