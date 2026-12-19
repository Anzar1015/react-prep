import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Drawing the sales chart is slow, so someone wrapped it in \`memo\`. Yet typing in the unrelated **Notes** box still redraws it on every key press. Each redraw logs \`Chart drawn\`, which you can watch in the Console tab.

## Expected behaviour

- Typing in **Notes** doesn't redraw the chart.
- Clicking a bar still shows \`Selected: Mar\` for the bar you picked.

Find out what keeps making \`memo\` think the props changed, then fix it in \`App\`. Keep \`Chart\` as it is.`,

  starter: `const sales = [
  { month: 'Jan', value: 12 },
  { month: 'Feb', value: 18 },
  { month: 'Mar', value: 9 },
];

const Chart = memo(function Chart({ data, options, onSelect }) {
  console.log('Chart drawn');
  return (
    <div className="chart">
      {data.map((point) => (
        <button
          key={point.month}
          style={{ height: point.value * 4, background: options.color }}
          onClick={() => onSelect(point.month)}
        >
          {point.month}
        </button>
      ))}
    </div>
  );
});

function App() {
  const [notes, setNotes] = useState('');
  const [selected, setSelected] = useState(null);

  return (
    <div>
      <Chart
        data={sales}
        options={{ color: 'steelblue' }}
        onSelect={(month) => setSelected(month)}
      />
      <p className="selected">Selected: {selected ?? 'none'}</p>
      <textarea aria-label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
    </div>
  );
}
`,

  solution: `const sales = [
  { month: 'Jan', value: 12 },
  { month: 'Feb', value: 18 },
  { month: 'Mar', value: 9 },
];

// Created once, so every render passes the very same object.
const chartOptions = { color: 'steelblue' };

const Chart = memo(function Chart({ data, options, onSelect }) {
  console.log('Chart drawn');
  return (
    <div className="chart">
      {data.map((point) => (
        <button
          key={point.month}
          style={{ height: point.value * 4, background: options.color }}
          onClick={() => onSelect(point.month)}
        >
          {point.month}
        </button>
      ))}
    </div>
  );
});

function App() {
  const [notes, setNotes] = useState('');
  const [selected, setSelected] = useState(null);

  // The same function between renders, so memo sees no change.
  const handleSelect = useCallback((month) => setSelected(month), []);

  return (
    <div>
      <Chart data={sales} options={chartOptions} onSelect={handleSelect} />
      <p className="selected">Selected: {selected ?? 'none'}</p>
      <textarea aria-label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
    </div>
  );
}
`,

  hints: [
    '`memo` compares each prop with `Object.is`. A new object or function never equals the old one, even when it looks identical.',
    '`options={{ … }}` and `onSelect={(month) => …}` create a new object and a new function on every render of `App`.',
    'Move the options object outside the component, and wrap the handler in `useCallback(…, [])`.',
  ],

  tests: [
    {
      name: 'Typing notes does not redraw the chart',
      run: `const draws = () => logs().filter((line) => line === 'Chart drawn').length;
const before = draws();
await type('textarea', 'Q1 looks good');
expect(draws() - before, 'The chart redrew while typing in Notes').toBe(0);`,
    },
    {
      name: 'Clicking a bar still selects it',
      run: `await click(button('Mar'));
expect(text('.selected')).toBe('Selected: Mar');`,
    },
  ],
};
