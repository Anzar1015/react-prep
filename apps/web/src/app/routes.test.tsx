import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { routes } from './routes';

function renderAt(path: string) {
  render(
    <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />,
  );
}

describe('routes', () => {
  it.each([
    ['/', 'Learn React by writing it'],
    ['/learn', 'Curriculum'],
    ['/learn/jsx-basics', 'JSX Basics'],
    ['/learn/no-such-exercise', 'Exercise not found'],
    ['/interview', 'Fix three bugs before the clock runs out'],
    ['/nope', 'Page not found'],
  ])('shows the right page at %s', async (path, heading) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeVisible();
  });

  it('navigates from the home page to the curriculum', async () => {
    renderAt('/');
    await userEvent.click(
      await screen.findByRole('link', { name: /see all 19 chapters/i }),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Curriculum' }),
    ).toBeVisible();
  });
});

describe('practice workspace', () => {
  // jsdom has no media queries, so this is the mobile layout: panes in other
  // tabs are hidden, hence `hidden: true`.
  it('offers hints and the solution', { timeout: 10_000 }, async () => {
    renderAt('/learn/state');
    expect(
      await screen.findByRole(
        'button',
        { name: 'Solution', hidden: true },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /show hint 1 of/i })).toBeVisible();
  });
});
