import type { Chapter, ChapterPart } from './types';

const parts: { title: string; chapters: Omit<Chapter, 'number'>[] }[] = [
  {
    title: 'Foundations',
    chapters: [
      {
        id: 'jsx-basics',
        title: 'JSX Basics',
        summary: 'Describe what the page should look like with markup inside JavaScript.',
        topics: ['JSX', 'Expressions', 'className'],
      },
      {
        id: 'components-and-props',
        title: 'Components and Props',
        summary: 'Split a page into reusable pieces and pass data into each one.',
        topics: ['Components', 'Props', 'Destructuring'],
      },
      {
        id: 'state',
        title: 'State',
        summary: 'Give a component a memory, so the page changes when the data does.',
        topics: ['useState', 'Re-rendering', 'Updater functions'],
      },
      {
        id: 'events',
        title: 'Handling Events',
        summary: 'Respond to clicks, typing and key presses.',
        topics: ['onClick', 'onChange', 'Event object'],
      },
      {
        id: 'conditional-rendering',
        title: 'Conditional Rendering',
        summary: 'Show different things depending on props and state.',
        topics: ['Ternaries', 'Early return', '&&'],
      },
      {
        id: 'lists-and-keys',
        title: 'Lists and Keys',
        summary: 'Turn arrays into elements and tell React which item is which.',
        topics: ['map', 'key', 'filter'],
      },
      {
        id: 'forms',
        title: 'Forms',
        summary: 'Keep inputs in state, then read and submit their values.',
        topics: ['Controlled inputs', 'onSubmit', 'Select'],
      },
    ],
  },
  {
    title: 'Beyond a single component',
    chapters: [
      {
        id: 'lifting-state',
        title: 'Lifting State Up',
        summary: 'Move shared state to a parent so two components stay in step.',
        topics: ['Shared state', 'Callback props', 'Derived data'],
      },
      {
        id: 'composition',
        title: 'Composition',
        summary: 'Build flexible layouts by passing elements as children.',
        topics: ['children', 'Slots', 'Wrappers'],
      },
      {
        id: 'effects',
        title: 'Effects',
        summary: 'Connect a component to things outside React, and clean up afterwards.',
        topics: ['useEffect', 'Dependencies', 'Cleanup'],
      },
      {
        id: 'loading-data',
        title: 'Loading Data',
        summary: 'Fetch data and handle the loading, error and success states.',
        topics: ['fetch', 'Loading states', 'Errors'],
      },
      {
        id: 'refs',
        title: 'Refs',
        summary: 'Reach a DOM element, or remember a value without re-rendering.',
        topics: ['useRef', 'Focus', 'Mutable values'],
      },
    ],
  },
  {
    title: 'Organising state and logic',
    chapters: [
      {
        id: 'context',
        title: 'Context',
        summary: 'Make data available to a whole tree without passing it through props.',
        topics: ['createContext', 'useContext', 'Providers'],
      },
      {
        id: 'reducers',
        title: 'Reducers',
        summary: 'Gather complicated state changes into one function.',
        topics: ['useReducer', 'Actions', 'dispatch'],
      },
      {
        id: 'custom-hooks',
        title: 'Custom Hooks',
        summary: 'Move stateful logic into a function that any component can use.',
        topics: ['Reuse', 'Naming', 'Rules of hooks'],
      },
    ],
  },
  {
    title: 'Production React',
    chapters: [
      {
        id: 'memoization',
        title: 'Memoization',
        summary: 'Skip work that has not changed, and know when it is worth doing.',
        topics: ['memo', 'useMemo', 'useCallback'],
      },
      {
        id: 'error-boundaries',
        title: 'Error Boundaries',
        summary: 'Contain a crash so one broken widget does not take down the page.',
        topics: ['Class components', 'Fallback UI', 'Recovery'],
      },
      {
        id: 'transitions',
        title: 'Transitions',
        summary: 'Keep typing smooth while a slow update renders in the background.',
        topics: ['useTransition', 'useDeferredValue', 'Suspense'],
      },
      {
        id: 'form-actions',
        title: 'Form Actions',
        summary: 'Handle pending, error and optimistic states with React 19 actions.',
        topics: ['useActionState', 'useOptimistic', 'useFormStatus'],
      },
    ],
  },
];

let number = 0;

export const chapterParts: ChapterPart[] = parts.map(({ title, chapters }) => ({
  title,
  chapters: chapters.map((chapter) => ({ ...chapter, number: ++number })),
}));

export const chapters: Chapter[] = chapterParts.flatMap((part) => part.chapters);
