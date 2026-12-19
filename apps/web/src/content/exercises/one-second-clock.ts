import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `A stopwatch counts in tenths of a second. Press **Start** and it shows \`0.1 s\`, then stays stuck there forever, even though the timer keeps firing.

## Expected behaviour

- After **Start**, the time keeps going up: \`0.1 s\`, \`0.2 s\`, \`0.3 s\`, …
- **Stop** freezes it at the current time.

Find out why every tick produces the same number, then fix it.`,

  starter: `function App() {
  const [tenths, setTenths] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setTenths(tenths + 1);
    }, 100);
    return () => clearInterval(id);
  }, [running]);

  return (
    <div>
      <p className="time">{(tenths / 10).toFixed(1)} s</p>
      <button onClick={() => setRunning(!running)}>{running ? 'Stop' : 'Start'}</button>
    </div>
  );
}
`,

  solution: `function App() {
  const [tenths, setTenths] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      // The updater gets the latest value. The interval's own copy of
      // tenths was frozen when the effect ran.
      setTenths((t) => t + 1);
    }, 100);
    return () => clearInterval(id);
  }, [running]);

  return (
    <div>
      <p className="time">{(tenths / 10).toFixed(1)} s</p>
      <button onClick={() => setRunning(!running)}>{running ? 'Stop' : 'Start'}</button>
    </div>
  );
}
`,

  hints: [
    "The interval's callback is created once, when the effect runs. Which value of `tenths` does it see?",
    'It closed over the `tenths` from that render, which was 0. So every tick asks for `0 + 1`.',
    'Use an updater, `setTenths((t) => t + 1)`, which always receives the current value.',
  ],

  tests: [
    {
      name: 'The time keeps going up',
      run: `await click(button('Start'));
await wait(450);
expect(parseFloat(text('.time')), 'After about half a second').toBeGreaterThan(0.2);`,
    },
    {
      name: 'Stop freezes the time',
      run: `await click(button('Start'));
await wait(350);
await click(button('Stop'));
const stopped = text('.time');
await wait(250);
expect(text('.time')).toBe(stopped);
expect(parseFloat(stopped)).toBeGreaterThan(0.1);`,
    },
  ],
};
