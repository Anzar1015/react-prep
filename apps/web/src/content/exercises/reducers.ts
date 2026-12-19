import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `When a piece of state changes in many ways, the update logic ends up scattered across event handlers. A **reducer** gathers it into one function:

\`\`\`jsx
function reducer(state, action) {
  switch (action.type) {
    case 'incremented':
      return { ...state, count: state.count + 1 };
    default:
      return state;
  }
}

const [state, dispatch] = useReducer(reducer, { count: 0 });
dispatch({ type: 'incremented' });
\`\`\`

Event handlers now only describe **what happened**. The reducer decides how state changes as a result.

A reducer must be **pure**: build and return new objects and arrays, and never change the ones it was given. React may call it twice in development to help you spot mistakes.

## Your task

The to-do list is wired up, but \`tasksReducer\` ignores every action. Handle three of them:

- \`{ type: 'added', id, text }\` adds \`{ id, text, done: false }\` to the end.
- \`{ type: 'toggled', id }\` flips that task's \`done\`.
- \`{ type: 'deleted', id }\` removes that task.`,

  starter: `function tasksReducer(tasks, action) {
  switch (action.type) {
    // Handle 'added', 'toggled' and 'deleted' here.
    default:
      return tasks;
  }
}

const initialTasks = [
  { id: 1, text: 'Read the reducers chapter', done: true },
  { id: 2, text: 'Write a reducer', done: false },
];

let nextId = 3;

function App() {
  const [tasks, dispatch] = useReducer(tasksReducer, initialTasks);
  const [text, setText] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    if (!text.trim()) return;
    dispatch({ type: 'added', id: nextId++, text: text.trim() });
    setText('');
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input
          aria-label="New task"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit">Add</button>
      </form>
      <ul>
        {tasks.map((task) => (
          <li key={task.id}>
            <label>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => dispatch({ type: 'toggled', id: task.id })}
              />
              {task.text}
            </label>
            <button onClick={() => dispatch({ type: 'deleted', id: task.id })}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      <p className="remaining">{tasks.filter((task) => !task.done).length} left</p>
    </div>
  );
}
`,

  solution: `function tasksReducer(tasks, action) {
  switch (action.type) {
    case 'added':
      return [...tasks, { id: action.id, text: action.text, done: false }];
    case 'toggled':
      return tasks.map((task) =>
        task.id === action.id ? { ...task, done: !task.done } : task,
      );
    case 'deleted':
      return tasks.filter((task) => task.id !== action.id);
    default:
      return tasks;
  }
}

const initialTasks = [
  { id: 1, text: 'Read the reducers chapter', done: true },
  { id: 2, text: 'Write a reducer', done: false },
];

let nextId = 3;

function App() {
  const [tasks, dispatch] = useReducer(tasksReducer, initialTasks);
  const [text, setText] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    if (!text.trim()) return;
    dispatch({ type: 'added', id: nextId++, text: text.trim() });
    setText('');
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input
          aria-label="New task"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit">Add</button>
      </form>
      <ul>
        {tasks.map((task) => (
          <li key={task.id}>
            <label>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => dispatch({ type: 'toggled', id: task.id })}
              />
              {task.text}
            </label>
            <button onClick={() => dispatch({ type: 'deleted', id: task.id })}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      <p className="remaining">{tasks.filter((task) => !task.done).length} left</p>
    </div>
  );
}
`,

  hints: [
    '`added`: return a new array, `[...tasks, { id: action.id, text: action.text, done: false }]`.',
    '`toggled`: `map` over the tasks and return a copy of the matching one, `{ ...task, done: !task.done }`.',
    '`deleted`: `filter` out the task whose id matches `action.id`.',
  ],

  tests: [
    {
      name: 'Adding puts the new task at the end',
      run: `await type('input[aria-label="New task"]', 'Ship it');
await submit();
const items = $$('li');
expect(items.length).toBe(3);
expect(items[2].textContent).toContain('Ship it');
expect(text('.remaining')).toBe('2 left');`,
    },
    {
      name: 'Ticking a task marks it done',
      run: `await click($$('li')[1].querySelector('input'));
expect(text('.remaining'), 'Both tasks are done now').toBe('0 left');`,
    },
    {
      name: 'Deleting removes only that task',
      run: `await click($$('li')[0].querySelector('button'));
expect($$('li').map((li) => li.querySelector('label').textContent)).toEqual(['Write a reducer']);`,
    },
    {
      name: 'The reducer never changes the array it is given',
      run: `const reducer = scope('tasksReducer');
const tasks = [{ id: 1, text: 'A', done: false }];
const frozen = JSON.stringify(tasks);
reducer(tasks, { type: 'toggled', id: 1 });
reducer(tasks, { type: 'added', id: 2, text: 'B' });
reducer(tasks, { type: 'deleted', id: 1 });
expect(JSON.stringify(tasks), 'Return new arrays and objects instead of changing the old ones').toBe(frozen);
expect(reducer(tasks, { type: 'toggled', id: 1 })[0].done).toBe(true);`,
    },
  ],
};
