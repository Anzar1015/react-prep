import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `When two components need the same stateful logic, you can move it into a **custom hook**. A custom hook is a function whose name starts with \`use\` and that calls other hooks:

\`\`\`jsx
function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}
\`\`\`

Custom hooks share **logic**, not state. Each component that calls the hook gets its own separate copy.

The \`use\` prefix matters: it tells React, linters and readers that the rules of hooks apply inside.

## Your task

1. Write \`useToggle(initial)\`. It returns \`[value, toggle]\`, where \`toggle()\` flips the value.
2. Use it in \`Spoiler\` in place of the \`useState\` code there.
3. Finish \`NotificationsSwitch\` with it as well. The switch starts **on**, and clicking it should flip \`aria-checked\` and the label between \`On\` and \`Off\`.`,

  starter: `// Write useToggle here.

function Spoiler({ children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="spoiler">
      <button onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'} answer</button>
      {open && <p>{children}</p>}
    </div>
  );
}

function NotificationsSwitch() {
  const enabled = true; // Make this toggle with useToggle.
  return (
    <button role="switch" aria-checked={enabled}>
      Notifications: {enabled ? 'On' : 'Off'}
    </button>
  );
}

function App() {
  return (
    <div>
      <Spoiler>A closure remembers the variables around it.</Spoiler>
      <NotificationsSwitch />
    </div>
  );
}
`,

  solution: `function useToggle(initial = false) {
  const [value, setValue] = useState(initial);
  function toggle() {
    setValue((current) => !current);
  }
  return [value, toggle];
}

function Spoiler({ children }) {
  const [open, toggleOpen] = useToggle(false);
  return (
    <div className="spoiler">
      <button onClick={toggleOpen}>{open ? 'Hide' : 'Show'} answer</button>
      {open && <p>{children}</p>}
    </div>
  );
}

function NotificationsSwitch() {
  const [enabled, toggleEnabled] = useToggle(true);
  return (
    <button role="switch" aria-checked={enabled} onClick={toggleEnabled}>
      Notifications: {enabled ? 'On' : 'Off'}
    </button>
  );
}

function App() {
  return (
    <div>
      <Spoiler>A closure remembers the variables around it.</Spoiler>
      <NotificationsSwitch />
    </div>
  );
}
`,

  hints: [
    'Inside `useToggle`, keep `useState(initial)` and also return a function that flips the value.',
    'An updater keeps `toggle` correct even if it runs twice in a row: `setValue((v) => !v)`.',
    'Then in each component: `const [enabled, toggleEnabled] = useToggle(true);`, and pass `onClick={toggleEnabled}`.',
  ],

  tests: [
    {
      name: 'useToggle is defined and returns [value, toggle]',
      run: `const useToggle = scope('useToggle');
expect(typeof useToggle, 'Declare a function called useToggle').toBe('function');
expect((source().match(/useToggle\\(/g) || []).length, 'Call useToggle in both Spoiler and NotificationsSwitch').toBeGreaterThan(2);`,
    },
    {
      name: 'The spoiler opens and closes',
      run: `const toggle = $('.spoiler button');
expect($('.spoiler p')).toBeNull();
await click(toggle);
expect(text('.spoiler p')).toBe('A closure remembers the variables around it.');
expect(text(toggle)).toBe('Hide answer');
await click(toggle);
expect($('.spoiler p')).toBeNull();`,
    },
    {
      name: 'The notifications switch flips',
      run: `const toggle = $('[role="switch"]');
expect(toggle.getAttribute('aria-checked')).toBe('true');
await click(toggle);
expect(toggle.getAttribute('aria-checked'), 'Clicking should turn it off').toBe('false');
expect(text(toggle)).toBe('Notifications: Off');
await click(toggle);
expect(text(toggle)).toBe('Notifications: On');`,
    },
    {
      name: 'Each component keeps its own state',
      run: `await click('[role="switch"]');
expect($('.spoiler p'), 'Toggling notifications must not open the spoiler').toBeNull();`,
    },
  ],
};
