import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `In this photo gallery, the → key moves to the next slide. The first time you open it, one key press skips **two** slides. Close it and open it again, and one press skips three, then four.

## Expected behaviour

- Each press of → moves exactly one slide forward, however many times the gallery has been opened.
- A closed gallery no longer reacts to the keyboard.

Find out why the presses multiply, then fix it.`,

  starter: `function Gallery() {
  const [slide, setSlide] = useState(1);

  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'ArrowRight') setSlide((s) => s + 1);
    }
    window.addEventListener('keydown', handleKey);
  }, []);

  return <p className="slide">Slide {slide}</p>;
}

function App() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(!open)}>{open ? 'Close gallery' : 'Open gallery'}</button>
      {open && <Gallery />}
    </div>
  );
}
`,

  solution: `function Gallery() {
  const [slide, setSlide] = useState(1);

  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'ArrowRight') setSlide((s) => s + 1);
    }
    window.addEventListener('keydown', handleKey);
    // Undo what the effect did when the gallery goes away.
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return <p className="slide">Slide {slide}</p>;
}

function App() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(!open)}>{open ? 'Close gallery' : 'Open gallery'}</button>
      {open && <Gallery />}
    </div>
  );
}
`,

  hints: [
    'Closing the gallery unmounts it, but the listener stays on `window`.',
    'Strict Mode mounts, unmounts and remounts the component once in development, so even the first opening leaves two listeners behind.',
    "Return a cleanup from the effect that calls `window.removeEventListener('keydown', handleKey)`.",
  ],

  tests: [
    {
      name: 'One key press moves one slide',
      run: `await click(button('Open gallery'));
await press('ArrowRight');
expect(text('.slide')).toBe('Slide 2');`,
    },
    {
      name: 'Still one slide after reopening',
      run: `await click(button('Open gallery'));
await click(button('Close gallery'));
await click(button('Open gallery'));
await press('ArrowRight');
await press('ArrowRight');
expect(text('.slide')).toBe('Slide 3');`,
    },
  ],
};
