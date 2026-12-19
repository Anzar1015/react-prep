import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Whatever you put between a component's opening and closing tags arrives as a prop called \`children\`. That lets one component provide the frame while the caller decides what goes inside:

\`\`\`jsx
function Card({ children }) {
  return <div className="card">{children}</div>;
}

<Card>
  <p>Anything can go here.</p>
</Card>
\`\`\`

Any prop can hold JSX, not only \`children\`. A layout with several areas can take one prop per area, often called **slots**: \`<Page header={<Nav />} sidebar={<Filters />}>…</Page>\`.

Composition usually beats adding more and more props for every variation.

## Your task

\`App\` already uses a \`Panel\` component. Write it so that it renders:

\`\`\`jsx
<section className="panel">
  <header>
    <h2>{title}</h2>
    {/* actions, only when given */}
  </header>
  <div className="panel-body">{/* children */}</div>
</section>
\`\`\`

Put the \`actions\` in a \`<div className="actions">\`, and leave that div out entirely when a panel has no actions.`,

  starter: `function Panel({ title, actions, children }) {
  // Render the panel here.
  return null;
}

function App() {
  return (
    <div>
      <Panel title="Profile" actions={<button>Edit</button>}>
        <p>Ada Lovelace, Mathematician</p>
      </Panel>
      <Panel title="Activity">
        <ul>
          <li>Published a note</li>
          <li>Joined a study group</li>
        </ul>
      </Panel>
    </div>
  );
}
`,

  solution: `function Panel({ title, actions, children }) {
  return (
    <section className="panel">
      <header>
        <h2>{title}</h2>
        {actions && <div className="actions">{actions}</div>}
      </header>
      <div className="panel-body">{children}</div>
    </section>
  );
}

function App() {
  return (
    <div>
      <Panel title="Profile" actions={<button>Edit</button>}>
        <p>Ada Lovelace, Mathematician</p>
      </Panel>
      <Panel title="Activity">
        <ul>
          <li>Published a note</li>
          <li>Joined a study group</li>
        </ul>
      </Panel>
    </div>
  );
}
`,

  hints: [
    'Return the `<section className="panel">` markup from the task, using `{title}` in the heading.',
    'Put `{children}` inside `<div className="panel-body">`.',
    'Show the actions only when they exist: `{actions && <div className="actions">{actions}</div>}`.',
  ],

  tests: [
    {
      name: 'Renders a panel for each use',
      run: `expect($$('section.panel h2').map((h) => h.textContent)).toEqual(['Profile', 'Activity']);`,
    },
    {
      name: 'Puts the children in the panel body',
      run: `const bodies = $$('section.panel .panel-body');
expect(bodies.length, 'Each panel needs a <div className="panel-body">').toBe(2);
expect(bodies[0].textContent).toBe('Ada Lovelace, Mathematician');
expect(bodies[1].querySelectorAll('li').length).toBe(2);`,
    },
    {
      name: 'Shows actions only when they are given',
      run: `const panels = $$('section.panel');
expect(panels[0].querySelector('.actions button')?.textContent, 'The Profile panel should show its Edit button').toBe('Edit');
expect(panels[1].querySelector('.actions'), 'Leave out the actions div when there are no actions').toBeNull();`,
    },
  ],
};
