import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `An older part of the app still uses a class component. The page renders fine, but clicking **+1** throws \`Cannot read properties of undefined\`, and the count never changes.

## Expected behaviour

- Each click on **+1** adds one to the count.
- **Reset** sets it back to 0.

Find out what \`this\` is when the method runs, then fix the class. Keep it as a class component.`,

  starter: `class Counter extends Component {
  state = { count: 0 };

  increment() {
    this.setState((state) => ({ count: state.count + 1 }));
  }

  reset() {
    this.setState({ count: 0 });
  }

  render() {
    return (
      <div>
        <p className="count">Count: {this.state.count}</p>
        <button onClick={this.increment}>+1</button>
        <button onClick={this.reset}>Reset</button>
      </div>
    );
  }
}

function App() {
  return <Counter />;
}
`,

  solution: `class Counter extends Component {
  state = { count: 0 };

  // Arrow functions as class fields capture this from the instance, so
  // they keep working when passed around as plain callbacks.
  increment = () => {
    this.setState((state) => ({ count: state.count + 1 }));
  };

  reset = () => {
    this.setState({ count: 0 });
  };

  render() {
    return (
      <div>
        <p className="count">Count: {this.state.count}</p>
        <button onClick={this.increment}>+1</button>
        <button onClick={this.reset}>Reset</button>
      </div>
    );
  }
}

function App() {
  return <Counter />;
}
`,

  hints: [
    '`onClick={this.increment}` hands React the bare function. When React calls it later, nothing connects it to the instance.',
    'Class bodies run in strict mode, so `this` inside a detached method is `undefined`, and `this.setState` throws.',
    'Write the methods as arrow-function class fields, `increment = () => { … }`, or bind them in the constructor.',
  ],

  tests: [
    {
      name: '+1 adds one each click',
      run: `await click(button('+1'));
await click(button('+1'));
expect(text('.count')).toBe('Count: 2');`,
    },
    {
      name: 'Reset goes back to 0',
      run: `await click(button('+1'));
await click(button('Reset'));
expect(text('.count')).toBe('Count: 0');`,
    },
  ],
};
