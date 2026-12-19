import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Rendering should only describe the page. Work that reaches outside React, such as timers, subscriptions or the document title, belongs in an **effect**, which runs after React has updated the page:

\`\`\`jsx
useEffect(() => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id); // cleanup
}, [running]);
\`\`\`

The **dependency array** says when to run it again: after every render that changed one of those values. \`[]\` means only after the first render.

The function you return is the **cleanup**. React calls it before running the effect again and when the component goes away. Anything an effect starts, its cleanup should stop.

In development, Strict Mode runs each effect, its cleanup and the effect again when a component first appears. If your cleanup is right, you won't notice.

## Your task

1. Keep \`document.title\` set to \`Clicked 3 times\`, matching the count.
2. While **Live** is ticked, add 1 to \`ticks\` every 100 ms.
3. Unticking **Live** stops the ticking.`,

  starter: `function App() {
  const [count, setCount] = useState(0);
  const [live, setLive] = useState(false);
  const [ticks, setTicks] = useState(0);

  // 1. Keep document.title in step with count.
  // 2. While live is on, add 1 to ticks every 100 ms.

  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Clicked {count} times</button>
      <label>
        <input
          type="checkbox"
          checked={live}
          onChange={(event) => setLive(event.target.checked)}
        />
        Live
      </label>
      <p className="ticks">{ticks}</p>
    </div>
  );
}
`,

  solution: `function App() {
  const [count, setCount] = useState(0);
  const [live, setLive] = useState(false);
  const [ticks, setTicks] = useState(0);

  useEffect(() => {
    document.title = 'Clicked ' + count + ' times';
  }, [count]);

  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setTicks((t) => t + 1), 100);
    return () => clearInterval(id);
  }, [live]);

  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Clicked {count} times</button>
      <label>
        <input
          type="checkbox"
          checked={live}
          onChange={(event) => setLive(event.target.checked)}
        />
        Live
      </label>
      <p className="ticks">{ticks}</p>
    </div>
  );
}
`,

  hints: [
    'The title effect only needs one line, and `[count]` as its dependencies.',
    'In the second effect, return early when `live` is false. Otherwise start `setInterval` and return a cleanup that calls `clearInterval`.',
    'Inside the interval use an updater, `setTicks((t) => t + 1)`. A plain `ticks + 1` would always read the value from when the effect started.',
  ],

  tests: [
    {
      name: 'Keeps the page title up to date',
      run: `const counter = $('button');
await click(counter);
await click(counter);
expect(document.title, 'After two clicks the title should be "Clicked 2 times"').toBe('Clicked 2 times');`,
    },
    {
      name: 'Ticks while Live is on',
      run: `await click('input[type="checkbox"]');
await wait(450);
expect(Number(text('.ticks')), 'About 4 ticks should happen in 450 ms').toBeGreaterThan(2);`,
    },
    {
      name: 'Stops ticking when Live is off',
      run: `await click('input[type="checkbox"]');
await wait(250);
await click('input[type="checkbox"]');
const stopped = text('.ticks');
await wait(300);
expect(text('.ticks'), 'The number should stay the same once Live is off').toBe(stopped);
expect(Number(stopped), 'It should have ticked while Live was on').toBeGreaterThan(0);`,
    },
  ],
};
