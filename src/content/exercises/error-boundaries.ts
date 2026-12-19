import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `If a component throws while rendering, React removes the whole tree, and the page goes blank. An **error boundary** catches errors in the components below it and shows a fallback in their place.

Error boundaries are the one thing still written as class components:

\`\`\`jsx
class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error }; // the next render shows the fallback
  }

  componentDidCatch(error, info) {
    // A good place to report the error to a logging service.
  }

  render() {
    if (this.state.error) return <p>Something broke.</p>;
    return this.props.children;
  }
}
\`\`\`

Boundaries catch errors from **rendering** and lifecycle code. Errors thrown inside event handlers or async callbacks aren't caught; handle those with \`try\`/\`catch\` or state.

## Your task

\`BuggyCounter\` throws once it reaches 3. Finish \`ErrorBoundary\` so that:

1. When a child throws, it shows \`<div role="alert">\` with the text \`Something went wrong.\` and a **Try again** button.
2. **Try again** clears the error and shows the children again.
3. The heading outside the boundary stays visible the whole time.`,

  starter: `class ErrorBoundary extends Component {
  // Catch errors from the children and show a fallback.
  render() {
    return this.props.children;
  }
}

function BuggyCounter() {
  const [count, setCount] = useState(0);
  if (count === 3) {
    throw new Error('The counter broke at 3!');
  }
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}

function App() {
  return (
    <main>
      <h1>Dashboard</h1>
      <ErrorBoundary>
        <BuggyCounter />
      </ErrorBoundary>
    </main>
  );
}
`,

  solution: `class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.log('Caught by the boundary:', error.message);
  }

  reset = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <div role="alert">
          <p>Something went wrong.</p>
          <button onClick={this.reset}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function BuggyCounter() {
  const [count, setCount] = useState(0);
  if (count === 3) {
    throw new Error('The counter broke at 3!');
  }
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}

function App() {
  return (
    <main>
      <h1>Dashboard</h1>
      <ErrorBoundary>
        <BuggyCounter />
      </ErrorBoundary>
    </main>
  );
}
`,

  hints: [
    'Give the class `state = { error: null };` and a `static getDerivedStateFromError(error)` that returns `{ error }`.',
    'In `render`, return the fallback whenever `this.state.error` is set.',
    'Write **Try again** as an arrow-function class field, `reset = () => this.setState({ error: null })`, so that `this` stays bound. React then mounts a fresh `BuggyCounter`, which starts at 0.',
  ],

  tests: [
    {
      name: 'Counts normally before it breaks',
      run: `await click('button');
expect(text('button')).toBe('Count: 1');`,
    },
    {
      name: 'Shows the fallback when the counter throws',
      run: `for (let i = 0; i < 3; i++) await click(button('Count: ' + i));
expect(text('[role="alert"] p')).toBe('Something went wrong.');
expect(text('h1'), 'The rest of the page should survive').toBe('Dashboard');`,
    },
    {
      name: 'Try again brings the counter back',
      run: `for (let i = 0; i < 3; i++) await click(button('Count: ' + i));
await click(button('Try again'));
expect($('[role="alert"]')).toBeNull();
expect(text('button')).toBe('Count: 0');`,
    },
  ],
};
