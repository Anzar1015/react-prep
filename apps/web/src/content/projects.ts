import type { Project } from './types';

export const projects: Project[] = [
  {
    id: 'expense-tracker',
    title: 'Expense Tracker',
    summary: 'Record what you spend, see the total and keep it after a reload.',
    topics: ['useState', 'Derived data', 'useEffect'],
    steps: [
      { id: 'expense-tracker-add', title: 'Add expenses from a form' },
      { id: 'expense-tracker-total', title: 'Delete entries and show the total' },
      { id: 'expense-tracker-save', title: 'Save the list in the browser' },
    ],
  },
  {
    id: 'movie-browser',
    title: 'Movie Browser',
    summary: 'Turn a list of films into something you can search, sort and page through.',
    topics: ['Lists and keys', 'Controlled inputs', 'Derived data'],
    steps: [
      { id: 'movie-browser-list', title: 'Render the film list' },
      { id: 'movie-browser-search', title: 'Search by title and filter by genre' },
      { id: 'movie-browser-pages', title: 'Sort the results and split them into pages' },
    ],
  },
  {
    id: 'checkout',
    title: 'Checkout',
    summary: 'Grow one long form into a guided checkout that catches mistakes.',
    topics: ['Forms', 'useReducer', 'Validation'],
    steps: [
      { id: 'checkout-form', title: 'Build the form with one state object' },
      { id: 'checkout-steps', title: 'Split it into delivery, payment and review' },
      { id: 'checkout-validation', title: 'Validate each step before moving on' },
    ],
  },
];
