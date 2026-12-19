import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `A **ref** is a box that keeps a value between renders without causing one when it changes. \`useRef(initial)\` returns \`{ current: initial }\`, and the same object comes back on every render.

Refs have two common jobs.

**Reaching a DOM element.** Pass the ref to JSX and React puts the element in \`current\`:

\`\`\`jsx
const inputRef = useRef(null);
<input ref={inputRef} />
// later, in an event handler:
inputRef.current.focus();
\`\`\`

**Remembering something that isn't shown**, such as a timer id. A plain \`let\` variable is created afresh on every render, so its value is lost. State would work, but every change would re-render for nothing.

Read and write refs in event handlers and effects, not while rendering.

## Your task

1. **Focus search** moves the keyboard focus into the search box.
2. **Start** makes the counter go up every 100 ms. It's already written, but **Stop** doesn't work. Fix it.
3. Pressing **Start** twice shouldn't start a second timer.`,

  starter: `function App() {
  const [ticks, setTicks] = useState(0);
  let intervalId = null;

  function start() {
    intervalId = setInterval(() => setTicks((t) => t + 1), 100);
  }

  function stop() {
    clearInterval(intervalId);
  }

  function focusSearch() {
    // Move the focus to the search box.
  }

  return (
    <div>
      <input aria-label="Search" placeholder="Search" />
      <button onClick={focusSearch}>Focus search</button>
      <p className="ticks">{ticks}</p>
      <button onClick={start}>Start</button>
      <button onClick={stop}>Stop</button>
    </div>
  );
}
`,

  solution: `function App() {
  const [ticks, setTicks] = useState(0);
  const intervalRef = useRef(null);
  const searchRef = useRef(null);

  function start() {
    if (intervalRef.current !== null) return;
    intervalRef.current = setInterval(() => setTicks((t) => t + 1), 100);
  }

  function stop() {
    clearInterval(intervalRef.current);
    intervalRef.current = null;
  }

  // Don't leave the timer running if the component goes away.
  useEffect(() => stop, []);

  function focusSearch() {
    searchRef.current.focus();
  }

  return (
    <div>
      <input ref={searchRef} aria-label="Search" placeholder="Search" />
      <button onClick={focusSearch}>Focus search</button>
      <p className="ticks">{ticks}</p>
      <button onClick={start}>Start</button>
      <button onClick={stop}>Stop</button>
    </div>
  );
}
`,

  hints: [
    'Why does Stop fail? Each tick re-renders `App`, and that render creates a fresh `intervalId` set to `null`.',
    'Keep the id in `const intervalRef = useRef(null);` and use `intervalRef.current` in both functions.',
    'For focus, attach `ref={searchRef}` to the input and call `searchRef.current.focus()`. Check `intervalRef.current !== null` before starting another timer.',
  ],

  tests: [
    {
      name: 'Focus search moves focus to the search box',
      run: `await click(button('Focus search'));
expect(document.activeElement === $('input'), 'The search box should have focus').toBe(true);`,
    },
    {
      name: 'Start makes the counter go up',
      run: `await click(button('Start'));
await wait(350);
expect(Number(text('.ticks'))).toBeGreaterThan(1);`,
    },
    {
      name: 'Stop really stops it',
      run: `await click(button('Start'));
await wait(250);
await click(button('Stop'));
const stopped = text('.ticks');
await wait(300);
expect(text('.ticks'), 'The counter should not move after Stop').toBe(stopped);`,
    },
    {
      name: 'Pressing Start twice runs one timer',
      run: `await click(button('Start'));
await click(button('Start'));
await wait(320);
await click(button('Stop'));
expect(Number(text('.ticks')), 'Two timers would count about twice as fast').toBeLessThan(5);`,
    },
  ],
};
