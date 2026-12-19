import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `Each component's state is private. When two components need to show the same data, move that state up to their closest shared parent. This is called **lifting state up**.

The parent then passes the value down as a prop, along with a function the child calls to change it:

\`\`\`jsx
function Parent() {
  const [value, setValue] = useState('');
  return <Child value={value} onChange={setValue} />;
}
\`\`\`

Keep one source of truth, and **derive** everything else from it while rendering. You don't need a second piece of state for something you can calculate.

## Your task

The two boxes each keep their own value, so they never agree.

1. Lift the temperature into \`App\`. Remember the number typed and which box it was typed in.
2. Typing \`100\` in Celsius shows \`212\` in Fahrenheit, and typing \`50\` in Fahrenheit shows \`10\` in Celsius.
3. Round converted values to one decimal place. If a box doesn't hold a number, the other box is empty.

The formulas are \`f = c × 9 / 5 + 32\` and \`c = (f − 32) × 5 / 9\`.`,

  starter: `function TemperatureInput({ label }) {
  const [value, setValue] = useState('');

  return (
    <label>
      {label}
      <input
        aria-label={label}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </label>
  );
}

function App() {
  return (
    <div>
      <TemperatureInput label="Celsius" />
      <TemperatureInput label="Fahrenheit" />
    </div>
  );
}
`,

  solution: `const toFahrenheit = (c) => (c * 9) / 5 + 32;
const toCelsius = (f) => ((f - 32) * 5) / 9;

function convert(value, formula) {
  const number = parseFloat(value);
  if (Number.isNaN(number)) return '';
  return String(Math.round(formula(number) * 10) / 10);
}

function TemperatureInput({ label, value, onChange }) {
  return (
    <label>
      {label}
      <input
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function App() {
  const [temperature, setTemperature] = useState({ scale: 'c', value: '' });
  const { scale, value } = temperature;

  const celsius = scale === 'c' ? value : convert(value, toCelsius);
  const fahrenheit = scale === 'f' ? value : convert(value, toFahrenheit);

  return (
    <div>
      <TemperatureInput
        label="Celsius"
        value={celsius}
        onChange={(next) => setTemperature({ scale: 'c', value: next })}
      />
      <TemperatureInput
        label="Fahrenheit"
        value={fahrenheit}
        onChange={(next) => setTemperature({ scale: 'f', value: next })}
      />
    </div>
  );
}
`,

  hints: [
    'Remove `useState` from `TemperatureInput`. Give it `value` and `onChange` props instead.',
    "In `App`, keep one object: `{ scale: 'c', value: '' }`. Typing in a box replaces it with that box's scale and text.",
    'Work out the other box while rendering: `parseFloat`, check `Number.isNaN`, convert, then round with `Math.round(x * 10) / 10`.',
  ],

  tests: [
    {
      name: 'Typing Celsius updates Fahrenheit',
      run: `await type('input[aria-label="Celsius"]', '100');
expect(value('input[aria-label="Fahrenheit"]'), '100 °C is 212 °F').toBe('212');`,
    },
    {
      name: 'Typing Fahrenheit updates Celsius',
      run: `await type('input[aria-label="Fahrenheit"]', '50');
expect(value('input[aria-label="Celsius"]'), '50 °F is 10 °C').toBe('10');`,
    },
    {
      name: 'Rounds to one decimal place',
      run: `await type('input[aria-label="Fahrenheit"]', '100');
expect(value('input[aria-label="Celsius"]'), '100 °F is 37.8 °C').toBe('37.8');`,
    },
    {
      name: 'Clearing one box clears the other',
      run: `await type('input[aria-label="Celsius"]', '20');
await clear('input[aria-label="Celsius"]');
expect(value('input[aria-label="Fahrenheit"]')).toBe('');`,
    },
  ],
};
