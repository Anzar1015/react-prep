import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `JSX lets you describe the page with markup, right inside JavaScript. Before the browser runs it, every tag becomes an ordinary function call:

\`\`\`jsx
<h1 className="title">Hi</h1>
// becomes
React.createElement('h1', { className: 'title' }, 'Hi')
\`\`\`

Three rules cover most of what you need:

- Put any JavaScript **expression** inside curly braces: \`{user.name}\`, \`{items.length}\`, \`{price * 2}\`.
- Write \`className\` instead of \`class\`, because \`class\` is a reserved word in JavaScript.
- A component returns **one** root element. Wrap siblings in a \`<div>\`, or in a fragment \`<>…</>\`.

## Your task

The variables at the top describe a person. Turn them into a profile card:

1. Show \`name\` in an \`<h1>\`.
2. Show \`role\` in a \`<p>\` with the class \`role\`.
3. Show how many skills there are, such as \`3 skills\`, using \`skills.length\`.
4. Wrap all three in a single \`<article>\`.`,

  starter: `const name = 'Ada Lovelace';
const role = 'Mathematician';
const skills = ['Algorithms', 'Analysis', 'Writing'];

function App() {
  // Replace this paragraph with the profile card.
  return <p>Profile goes here</p>;
}
`,

  solution: `const name = 'Ada Lovelace';
const role = 'Mathematician';
const skills = ['Algorithms', 'Analysis', 'Writing'];

function App() {
  return (
    <article>
      <h1>{name}</h1>
      <p className="role">{role}</p>
      <p>{skills.length} skills</p>
    </article>
  );
}
`,

  hints: [
    'Curly braces put a value into JSX: `<h1>{name}</h1>`.',
    'The class attribute is spelled `className` in JSX: `<p className="role">`.',
    'Arrays have a `length` property, so `{skills.length} skills` shows "3 skills".',
  ],

  tests: [
    {
      name: 'Shows the name in an <h1>',
      run: `expect(text('h1'), 'The <h1> should contain the name, Ada Lovelace').toBe('Ada Lovelace');`,
    },
    {
      name: 'Shows the role in a <p> with the class "role"',
      run: `expect(text('p.role'), 'The <p className="role"> should contain the role').toBe('Mathematician');`,
    },
    {
      name: 'Shows the number of skills',
      run: `expect(byText('3 skills', 'p').tagName, 'Add a <p> that reads "3 skills"').toBe('P');`,
    },
    {
      name: 'Wraps everything in one <article>',
      run: `expect(container.children.length, 'Return a single root element').toBe(1);
expect(container.firstElementChild.tagName, 'The root element should be an <article>').toBe('ARTICLE');
expect($$('article h1, article p').length, 'Put the heading and paragraphs inside the <article>').toBe(3);`,
    },
  ],
};
