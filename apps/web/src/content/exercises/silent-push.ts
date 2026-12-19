import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `In this to-do list, logging \`tasks\` after **Add** shows the new task sitting in the array, but it never appears on screen. Then, the next time something else re-renders, several tasks show up at once.

## Expected behaviour

- Adding a task shows it at the bottom of the list straight away.
- The input clears after adding.

Find out why React doesn't notice the new task, then fix it.`,

  starter: `function App() {
  const [tasks, setTasks] = useState(['Water the plants']);
  const [text, setText] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    if (!text.trim()) return;
    tasks.push(text.trim());
    setTasks(tasks);
    console.log(tasks);
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input aria-label="New task" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit">Add</button>
      </form>
      <ul>
        {tasks.map((task) => (
          <li key={task}>{task}</li>
        ))}
      </ul>
    </div>
  );
}
`,

  solution: `function App() {
  const [tasks, setTasks] = useState(['Water the plants']);
  const [text, setText] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    if (!text.trim()) return;
    // A new array: React compares by reference, and push keeps the old one.
    setTasks([...tasks, text.trim()]);
    setText('');
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input aria-label="New task" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit">Add</button>
      </form>
      <ul>
        {tasks.map((task) => (
          <li key={task}>{task}</li>
        ))}
      </ul>
    </div>
  );
}
`,

  hints: [
    'React decides whether to re-render by checking if the new state is a *different* object from the old one.',
    '`push` changes the existing array. Passing that same array to `setTasks` looks like no change at all.',
    "Build a new array instead, `setTasks([...tasks, text.trim()])`, and clear the input with `setText('')`.",
  ],

  tests: [
    {
      name: 'A new task appears straight away',
      run: `await type('input', 'Call the bank');
await submit();
expect($$('li').map((li) => li.textContent)).toEqual(['Water the plants', 'Call the bank']);`,
    },
    {
      name: 'The input clears after adding',
      run: `await type('input', 'Call the bank');
await submit();
expect(value('input')).toBe('');`,
    },
  ],
};
