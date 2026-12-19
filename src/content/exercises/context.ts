import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Passing a prop through five components that don't use it, just to reach a sixth, is called **prop drilling**. Context lets a parent make a value available to its whole subtree instead.

\`\`\`jsx
const UserContext = createContext(null);

function App() {
  const [user, setUser] = useState(null);
  return (
    <UserContext value={{ user, setUser }}>
      <Page />
    </UserContext>
  );
}

function Avatar() {
  const { user } = useContext(UserContext); // any depth below the provider
}
\`\`\`

From React 19 you can render the context itself as the provider. Older code writes \`<UserContext.Provider value={…}>\`, which still works.

A component with no provider above it gets the **default value** given to \`createContext\`.

## Your task

\`ThemeButton\` and \`Panel\` already read \`ThemeContext\`, but nothing provides it, so they only ever see the default and the button does nothing.

In \`App\`, keep the theme in state, starting at \`'light'\`, and provide \`{ theme, toggleTheme }\`. \`toggleTheme\` switches between \`'light'\` and \`'dark'\`.`,

  starter: `const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });

function ThemeButton() {
  const { theme, toggleTheme } = useContext(ThemeContext);
  return <button onClick={toggleTheme}>Switch theme (now {theme})</button>;
}

function Toolbar() {
  return (
    <nav className="toolbar">
      <ThemeButton />
    </nav>
  );
}

function Panel() {
  const { theme } = useContext(ThemeContext);
  return (
    <section className={'panel ' + theme}>
      <p>This panel follows the theme.</p>
    </section>
  );
}

function App() {
  // Provide the theme, and a way to change it, to everything below.
  return (
    <div>
      <Toolbar />
      <Panel />
    </div>
  );
}
`,

  solution: `const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });

function ThemeButton() {
  const { theme, toggleTheme } = useContext(ThemeContext);
  return <button onClick={toggleTheme}>Switch theme (now {theme})</button>;
}

function Toolbar() {
  return (
    <nav className="toolbar">
      <ThemeButton />
    </nav>
  );
}

function Panel() {
  const { theme } = useContext(ThemeContext);
  return (
    <section className={'panel ' + theme}>
      <p>This panel follows the theme.</p>
    </section>
  );
}

function App() {
  const [theme, setTheme] = useState('light');

  function toggleTheme() {
    setTheme((current) => (current === 'light' ? 'dark' : 'light'));
  }

  return (
    <ThemeContext value={{ theme, toggleTheme }}>
      <div>
        <Toolbar />
        <Panel />
      </div>
    </ThemeContext>
  );
}
`,

  hints: [
    "Add `const [theme, setTheme] = useState('light');` to `App`.",
    "Write `toggleTheme` to flip the value: `setTheme((t) => (t === 'light' ? 'dark' : 'light'))`.",
    'Wrap what `App` returns in `<ThemeContext value={{ theme, toggleTheme }}>…</ThemeContext>`.',
  ],

  tests: [
    {
      name: 'Starts in the light theme',
      run: `expect($('.panel').className).toBe('panel light');
expect(text('button')).toBe('Switch theme (now light)');`,
    },
    {
      name: 'The button switches the panel to dark',
      run: `await click('button');
expect($('.panel').className, 'The panel should pick up the new theme').toBe('panel dark');
expect(text('button')).toBe('Switch theme (now dark)');`,
    },
    {
      name: 'Switching twice goes back to light',
      run: `await click('button');
await click('button');
expect($('.panel').className).toBe('panel light');`,
    },
  ],
};
