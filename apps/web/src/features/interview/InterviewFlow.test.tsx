import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { routes } from '@/app/routes';
import { findExercise } from '@/content/catalog';
import { useSessionStore } from '@/features/account/session';
import { testUser } from '@/test/fakeApi';
import { saveFixes } from '@/features/debrief/debriefStore';
import { createInterview } from './interview';
import { useInterviewHistory, useInterviewStore } from './interviewStore';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

afterEach(() => {
  useInterviewStore.setState({ active: null });
  useInterviewHistory.setState({ results: [] });
  sessionStorage.clear();
});

describe('mock interview', () => {
  it('starts an interview with one bug of each difficulty', async () => {
    const router = renderAt('/interview');
    await userEvent.click(
      await screen.findByRole('button', { name: /start the interview/i }),
    );

    expect(await screen.findByRole('timer', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/interview/session');
    const active = useInterviewStore.getState().active;
    expect(active?.bugs.map(({ id }) => findExercise(id)?.difficulty)).toEqual([
      'easy',
      'medium',
      'hard',
    ]);
    const tabs = screen.getByRole('navigation', { name: 'Interview bugs' });
    expect(within(tabs).getAllByRole('button')).toHaveLength(3);
  });

  // jsdom has no media queries, so this is the mobile layout: panes in other
  // tabs are hidden, hence `hidden: true`.
  it('hides hints, the solution and the tutor', { timeout: 10_000 }, async () => {
    useSessionStore.setState({ status: 'signed-in', user: testUser, ai: true });
    useInterviewStore.setState({ active: createInterview(Date.now(), () => 0) });
    renderAt('/interview/session');
    expect(
      await screen.findByRole(
        'button',
        { name: /reset/i, hidden: true },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /solution/i, hidden: true }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: /hints/i, hidden: true }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Tutor' })).not.toBeInTheDocument();
    useSessionStore.setState({ status: 'loading', user: null, ai: false });
  });

  it('offers to resume an interview in progress', async () => {
    useInterviewStore.setState({ active: createInterview(Date.now(), () => 0) });
    renderAt('/interview');
    expect(
      await screen.findByRole('heading', { name: 'You have an interview in progress' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: /resume/i })).toHaveAttribute(
      'href',
      '/interview/session',
    );
  });

  it('finishes when time runs out and shows the results', async () => {
    const interview = createInterview(Date.now() - 60 * 60_000, () => 0);
    useInterviewStore.setState({ active: interview });
    const router = renderAt('/interview/session');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No bugs fixed this time' }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe(`/interview/results/${interview.id}`);
    expect(screen.getByText('Time ran out')).toBeVisible();
    expect(useInterviewStore.getState().active).toBeNull();
    expect(useInterviewHistory.getState().results).toHaveLength(1);
  });

  it('lists a solved bug in the results and in the history', async () => {
    const interview = createInterview(1_000_000, () => 0);
    const [first, ...rest] = interview.bugs;
    if (!first) throw new Error('Expected three bugs');
    useInterviewHistory.setState({
      results: [
        {
          id: interview.id,
          startedAt: interview.startedAt,
          finishedAt: interview.startedAt + 5 * 60_000,
          budget: interview.deadline - interview.startedAt,
          reason: 'finished',
          bugs: [
            { id: first.id, bestPassed: 2, total: 2, solvedAfter: 90_000 },
            ...rest.map(({ id }) => ({
              id,
              bestPassed: null,
              total: null,
              solvedAfter: null,
            })),
          ],
        },
      ],
    });

    renderAt(`/interview/results/${interview.id}`);
    expect(
      await screen.findByRole('heading', { level: 1, name: '1 of 3 bugs fixed' }),
    ).toBeVisible();
    expect(screen.getByText('Fixed 1 min 30 s into the interview')).toBeVisible();
    expect(screen.getAllByText('Not fixed. The tests were never run')).toHaveLength(2);
    expect(screen.getByText('5 min')).toBeVisible();
  });

  it('offers signed-in learners a debrief of each saved fix', async () => {
    const interview = createInterview(1_000_000, () => 0);
    const [first, ...rest] = interview.bugs;
    if (!first) throw new Error('Expected three bugs');
    useInterviewHistory.setState({
      results: [
        {
          id: interview.id,
          startedAt: interview.startedAt,
          finishedAt: interview.startedAt + 5 * 60_000,
          budget: interview.deadline - interview.startedAt,
          reason: 'finished',
          bugs: [
            { id: first.id, bestPassed: 2, total: 2, solvedAfter: 90_000 },
            ...rest.map(({ id }) => ({
              id,
              bestPassed: null,
              total: null,
              solvedAfter: null,
            })),
          ],
        },
      ],
    });
    saveFixes(interview.id, [{ id: first.id, code: 'fixed', solvedAfter: 90_000 }]);

    renderAt(`/interview/results/${interview.id}`);
    await screen.findByRole('heading', { level: 1, name: '1 of 3 bugs fixed' });
    expect(
      screen.queryByRole('button', { name: 'Discuss your fix' }),
    ).not.toBeInTheDocument();

    useSessionStore.setState({ status: 'signed-in', user: testUser, ai: true });
    expect(
      await screen.findAllByRole('button', { name: 'Discuss your fix' }),
    ).toHaveLength(1);
    useSessionStore.setState({ status: 'loading', user: null, ai: false });
  });

  it('says so when a result is missing', async () => {
    renderAt('/interview/results/nope');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Result not found' }),
    ).toBeVisible();
  });
});
