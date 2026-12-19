import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `React elements take event handlers as props written in camelCase: \`onClick\`, \`onChange\`, \`onKeyDown\`, \`onSubmit\`.

\`\`\`jsx
<button onClick={() => setOpen(true)}>Open</button>
<input onChange={(event) => setText(event.target.value)} />
\`\`\`

Pass a **function**. \`onClick={save}\` and \`onClick={() => save(id)}\` both work; \`onClick={save()}\` calls \`save\` while rendering, which is a classic bug.

Every handler receives an event object. \`event.target.value\` is what an input contains, and \`event.key\` names the key that was pressed, such as \`'Enter'\`.

To control an input, give it both \`value\` and \`onChange\`. React then keeps the box and your state in step.

## Your task

Build a shout box.

1. As the person types, the paragraph shows their text in capitals.
2. Pressing **Enter** adds the text, in capitals, to the list and empties the box. Ignore Enter when the box is empty.
3. **Clear** removes every message.`,

  starter: `function App() {
  const [text, setText] = useState('');
  const [messages, setMessages] = useState([]);

  // 1. Keep text in step with the input.
  // 2. On Enter, add the message and empty the box.
  // 3. Make Clear remove every message.

  return (
    <div>
      <input aria-label="Message" placeholder="Type and press Enter" />
      <p className="preview">{text.toUpperCase()}</p>
      <ul>
        {messages.map((message, index) => (
          <li key={index}>{message}</li>
        ))}
      </ul>
      <button>Clear</button>
    </div>
  );
}
`,

  solution: `function App() {
  const [text, setText] = useState('');
  const [messages, setMessages] = useState([]);

  function handleKeyDown(event) {
    if (event.key !== 'Enter' || !text.trim()) return;
    setMessages([...messages, text.toUpperCase()]);
    setText('');
  }

  return (
    <div>
      <input
        aria-label="Message"
        placeholder="Type and press Enter"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <p className="preview">{text.toUpperCase()}</p>
      <ul>
        {messages.map((message, index) => (
          <li key={index}>{message}</li>
        ))}
      </ul>
      <button onClick={() => setMessages([])}>Clear</button>
    </div>
  );
}
`,

  hints: [
    'Connect the input: `value={text}` and `onChange={(event) => setText(event.target.value)}`.',
    "Add `onKeyDown` to the input and check `event.key === 'Enter'` before doing anything.",
    "Add with a new array, `setMessages([...messages, text.toUpperCase()])`, then empty the box with `setText('')`.",
  ],

  tests: [
    {
      name: 'Shows what you type in capitals',
      run: `await type('input', 'hello');
expect(text('.preview'), 'The paragraph should show HELLO after typing hello').toBe('HELLO');`,
    },
    {
      name: 'Enter adds the message and empties the box',
      run: `await type('input', 'hi there');
await press('Enter', 'input');
expect($$('li').map((li) => li.textContent)).toEqual(['HI THERE']);
expect(value('input'), 'The box should be empty after Enter').toBe('');`,
    },
    {
      name: 'Ignores Enter when the box is empty',
      run: `await press('Enter', 'input');
expect($$('li').length, 'Nothing should be added from an empty box').toBe(0);`,
    },
    {
      name: 'Clear removes every message',
      run: `await type('input', 'one');
await press('Enter', 'input');
await type('input', 'two');
await press('Enter', 'input');
expect($$('li').length, 'Two messages should be listed before clearing').toBe(2);
await click(button('Clear'));
expect($$('li').length, 'Clear should remove every message').toBe(0);`,
    },
  ],
};
