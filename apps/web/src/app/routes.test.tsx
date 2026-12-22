import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { useSessionStore } from '@/features/account/session';
import { fakeApi, testUser } from '@/test/fakeApi';
import { routes } from './routes';

function renderAt(path: string) {
  render(
    <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />,
  );
}

describe('routes', () => {
  it.each([
    ['/', 'Learn React by writing it, with an AI coach'],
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

describe('AI tutor in the workspace', () => {
  afterEach(() => {
    useSessionStore.setState({ status: 'loading', user: null, ai: false });
  });

  async function openExercise() {
    fakeApi({
      'GET /api/ai/status': () => ({ enabled: true, limit: 30, remaining: 30 }),
    });
    renderAt('/learn/state');
    await screen.findByRole(
      'button',
      { name: 'Solution', hidden: true },
      { timeout: 5000 },
    );
  }

  it('is offered to signed-in learners', { timeout: 10_000 }, async () => {
    useSessionStore.setState({ status: 'signed-in', user: testUser, ai: true });
    await openExercise();
    await userEvent.click(screen.getByRole('tab', { name: 'Tutor' }));
    expect(
      screen.getByRole('textbox', { name: 'Ask the tutor about this exercise' }),
    ).toBeVisible();
  });

  it.each([
    ['signed-out learners', 'signed-out', true],
    ['everyone when the server has no AI', 'signed-in', false],
  ] as const)('is hidden from %s', { timeout: 10_000 }, async (_, status, ai) => {
    useSessionStore.setState({
      status,
      user: status === 'signed-in' ? testUser : null,
      ai,
    });
    await openExercise();
    expect(screen.queryByRole('tab', { name: 'Tutor' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: /ask the tutor/i, hidden: true }),
    ).not.toBeInTheDocument();
  });
});
