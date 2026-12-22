import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSessionStore } from '@/features/account/session';
import { useAiStore } from '@/features/ai/aiStore';
import { testSession } from '@/features/tutor/testSession';
import { ChecksPane } from '@/features/workspace/panes/ChecksPane';
import { fakeApi, testUser } from '@/test/fakeApi';
import { CodeReview } from './CodeReview';
import { useReviewStore } from './reviewStore';

const review = {
  summary: 'Correct and **tidy**.',
  strengths: ['Uses `useState` for the count.'],
  suggestions: [
    {
      title: 'Use an updater',
      detail: 'Prefer `setLikes(n => n + 1)`.',
      snippet: 'setLikes((n) => n + 1);',
    },
  ],
};

const session = (overrides: Record<string, unknown> = {}) =>
  testSession({
    content: {
      brief: 'Make the like button count.',
      hints: [],
      solution: 'THE SOLUTION',
      tests: [{ name: 'counts', run: '' }],
    },
    code: 'const [likes, setLikes] = useState(0);',
    check: {
      status: 'done',
      results: [{ name: 'counts', passed: true }],
      code: 'const [likes, setLikes] = useState(0);',
    },
    ...overrides,
  });

beforeEach(() => {
  useSessionStore.setState({ status: 'signed-in', user: testUser, ai: true });
  useReviewStore.setState({ reviews: {} });
  useAiStore.setState({ quota: null });
});

describe('code review', () => {
  it('is offered in practice once the current code passes, to signed-in learners', () => {
    fakeApi();
    const { unmount } = render(<ChecksPane session={session()} />);
    expect(screen.getByRole('button', { name: 'Review my code' })).toBeVisible();
    unmount();

    render(<ChecksPane session={session({ mode: 'interview' })} />);
    expect(
      screen.queryByRole('button', { name: 'Review my code' }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ['signed out', { status: 'signed-out', user: null, ai: true }],
    ['without AI on the server', { status: 'signed-in', user: testUser, ai: false }],
  ] as const)('is hidden %s', (_, state) => {
    useSessionStore.setState(state);
    render(<ChecksPane session={session()} />);
    expect(
      screen.queryByRole('button', { name: 'Review my code' }),
    ).not.toBeInTheDocument();
  });

  it('shows the review, and reopening does not ask again', async () => {
    const { calls } = fakeApi({
      'GET /api/ai/status': () => ({ enabled: true, limit: 30, remaining: 10 }),
      'POST /api/ai/review': () => ({ result: review, remaining: 9 }),
    });
    render(<CodeReview session={session()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Review my code' }));

    const dialog = await screen.findByRole('dialog', { name: 'Code review' });
    expect(await within(dialog).findByText('Use an updater')).toBeVisible();
    expect(within(dialog).getByText('tidy')).toBeVisible();
    expect(
      within(dialog).getByRole('region', { name: 'Example for: Use an updater' }),
    ).toBeVisible();
    expect(within(dialog).getByText('9 of 30 AI questions left today.')).toBeVisible();
    expect(calls.find((call) => call.path === '/api/ai/review')?.body).toEqual({
      exerciseId: 'stuck-at-zero',
      context: {
        title: 'Stuck at zero',
        brief: 'Make the like button count.',
        code: 'const [likes, setLikes] = useState(0);',
        solution: 'THE SOLUTION',
      },
    });

    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await userEvent.click(screen.getByRole('button', { name: 'Review my code' }));
    expect(calls.filter((call) => call.path === '/api/ai/review')).toHaveLength(1);
  });

  it('reports a failure and tries again on request', async () => {
    let attempts = 0;
    fakeApi({
      'GET /api/ai/status': () => ({ enabled: true, limit: 30, remaining: 10 }),
      'POST /api/ai/review': () =>
        ++attempts === 1
          ? Response.json(
              { error: { code: 'unavailable', message: 'The AI is busy right now.' } },
              { status: 503 },
            )
          : { result: review, remaining: 9 },
    });
    render(<CodeReview session={session()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Review my code' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The AI is busy right now.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Use an updater')).toBeVisible();
  });
});
