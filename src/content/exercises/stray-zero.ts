import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `The inbox lists unread messages, and **Mark all as read** empties it. Once it's empty, a single **0** appears where the list was.

## Expected behaviour

- With messages, the inbox shows the count and the list.
- With no messages, the inbox area is completely empty: no \`0\`, nothing at all.

Find out where the \`0\` comes from, then fix it.`,

  starter: `function App() {
  const [messages, setMessages] = useState([
    'Your order has shipped',
    'Meeting moved to 3 pm',
  ]);

  return (
    <div>
      <button onClick={() => setMessages([])}>Mark all as read</button>
      <div className="inbox">
        {messages.length && (
          <div>
            <p>You have {messages.length} unread</p>
            <ul>
              {messages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
`,

  solution: `function App() {
  const [messages, setMessages] = useState([
    'Your order has shipped',
    'Meeting moved to 3 pm',
  ]);

  return (
    <div>
      <button onClick={() => setMessages([])}>Mark all as read</button>
      <div className="inbox">
        {/* A boolean: false renders nothing, but the number 0 renders "0". */}
        {messages.length > 0 && (
          <div>
            <p>You have {messages.length} unread</p>
            <ul>
              {messages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
`,

  hints: [
    "`a && b` doesn't always give back `true` or `false`. When `a` is falsy, it gives back `a` itself.",
    'React renders nothing for `false`, `null` and `undefined`, but it renders the number `0` as the text "0".',
    'Make the condition a real boolean: `messages.length > 0 && …`.',
  ],

  tests: [
    {
      name: 'Shows the unread messages',
      run: `expect(text('.inbox p')).toBe('You have 2 unread');
expect($$('.inbox li').length).toBe(2);`,
    },
    {
      name: 'An empty inbox shows nothing at all',
      run: `await click(button('Mark all as read'));
expect($('.inbox').textContent, 'The inbox should be empty, without a stray 0').toBe('');`,
    },
  ],
};
