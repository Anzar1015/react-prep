import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { findExercise } from '@/content/catalog';
import { loadExerciseContent } from '@/content/exerciseContent';
import { useSessionStore } from '@/features/account/session';
import { useAiStore } from '@/features/ai/aiStore';
import { sseResponse } from '@/features/ai/sseResponse';
import { useInterviewHistory } from '@/features/interview/interviewStore';
import { fakeApi, testUser } from '@/test/fakeApi';
import { DebriefDialog } from './DebriefDialog';
import {
  OPENING_QUESTION,
  saveFixes,
  useDebriefActivity,
  useDebriefStore,
} from './debriefStore';

const exercise = findExercise('stuck-at-zero');
if (!exercise) throw new Error('Expected the stuck-at-zero bug');

const assessment = {
  score: 4,
  rootCause: 'clear',
  summary: 'You explained the reset clearly.',
  strengths: ['Named `let likes`'],
  improvements: ['Mention re-rendering'],
};

// Loaded up front: the dialog suspends until the bug's content arrives, and a
// first load inside a test can outlast the queries waiting for it.
beforeAll(async () => {
  await loadExerciseContent('stuck-at-zero');
});

beforeEach(() => {
  useSessionStore.setState({ status: 'signed-in', user: testUser, ai: true });
  useAiStore.setState({ quota: null });
  useDebriefActivity.setState({ pending: null, streaming: '', error: null });
  useInterviewHistory.setState({
    results: [
      {
        id: 'r1',
        startedAt: 0,
        finishedAt: 60_000,
        budget: 600_000,
        reason: 'finished',
        bugs: [{ id: 'stuck-at-zero', bestPassed: 2, total: 2, solvedAfter: 120_000 }],
      },
    ],
  });
  useDebriefStore.setState({ results: {} });
  saveFixes('r1', [
    { id: 'stuck-at-zero', code: 'const [likes] = useState(0);', solvedAfter: 120_000 },
  ]);
});

const renderDialog = () =>
  render(
    <DebriefDialog resultId="r1" exercise={exercise} open onClose={() => undefined} />,
  );

const answerBox = () => screen.getByRole('textbox', { name: /your answer/i });

describe('interview debrief', () => {
  it(
    'asks a follow-up, then gives feedback on the explanation',
    { timeout: 15_000 },
    async () => {
      const { calls } = fakeApi({
        'GET /api/ai/status': () => ({ enabled: true, limit: 30, remaining: 10 }),
        'POST /api/ai/debrief/reply': () =>
          sseResponse([
            { type: 'delta', text: 'Why did the count ' },
            { type: 'delta', text: 'reset?' },
            { type: 'done', remaining: 9 },
          ]),
        'POST /api/ai/debrief/assess': () => ({ result: assessment, remaining: 8 }),
      });
      renderDialog();

      expect(
        await screen.findByText(OPENING_QUESTION, {}, { timeout: 8000 }),
      ).toBeVisible();
      expect(screen.getByText('(1 of 3)')).toBeVisible();
      await userEvent.type(answerBox(), 'The variable was recreated each render.{Enter}');

      expect(await screen.findByText('Why did the count reset?')).toBeVisible();
      expect(screen.getByRole('status')).toHaveTextContent('follow-up question');
      const reply = calls.find((call) => call.path === '/api/ai/debrief/reply')?.body;
      expect(reply).toMatchObject({
        exerciseId: 'stuck-at-zero',
        context: { code: 'const [likes] = useState(0);', solvedAfter: 120_000 },
        messages: [
          { role: 'interviewer', text: OPENING_QUESTION },
          { role: 'candidate', text: 'The variable was recreated each render.' },
        ],
      });
      expect(reply).toHaveProperty('context.solution');

      // Finishing early leaves the unanswered follow-up out of the record.
      await userEvent.click(
        screen.getByRole('button', { name: 'Finish and get feedback' }),
      );
      const verdict = await screen.findByRole('region', { name: 'Feedback' });
      expect(within(verdict).getByText('Strong explanation')).toBeVisible();
      expect(within(verdict).getByText('You named the root cause')).toBeVisible();
      expect(
        calls.find((call) => call.path === '/api/ai/debrief/assess')?.body,
      ).toMatchObject({
        messages: [{ role: 'interviewer' }, { role: 'candidate' }],
      });
      expect(
        screen.queryByRole('textbox', { name: /your answer/i }),
      ).not.toBeInTheDocument();

      // Saved with the interview, so the results page can show it later.
      expect(
        useDebriefStore.getState().results.r1?.['stuck-at-zero']?.assessment?.score,
      ).toBe(4);
    },
  );

  it('gives feedback straight after the last answer', async () => {
    let question = 0;
    const { calls } = fakeApi({
      'GET /api/ai/status': () => ({ enabled: true, limit: 30, remaining: 10 }),
      'POST /api/ai/debrief/reply': () =>
        sseResponse([
          { type: 'delta', text: `Follow-up ${++question}?` },
          { type: 'done', remaining: 9 },
        ]),
      'POST /api/ai/debrief/assess': () => ({ result: assessment, remaining: 8 }),
    });
    renderDialog();
    await screen.findByText(OPENING_QUESTION);
    for (const text of ['First', 'Second', 'Third']) {
      await userEvent.type(answerBox(), `${text}{Enter}`);
      if (text !== 'Third')
        await screen.findByText(`Follow-up ${text === 'First' ? 1 : 2}?`);
    }
    expect(await screen.findByRole('region', { name: 'Feedback' })).toBeVisible();
    expect(calls.filter((call) => call.path === '/api/ai/debrief/reply')).toHaveLength(2);
  });

  it('keeps the answer after a failure, and tries again', async () => {
    let attempts = 0;
    fakeApi({
      'GET /api/ai/status': () => ({ enabled: true, limit: 30, remaining: 10 }),
      'POST /api/ai/debrief/reply': () =>
        ++attempts === 1
          ? Response.json(
              { error: { code: 'unavailable', message: 'The AI is busy right now.' } },
              { status: 503 },
            )
          : sseResponse([
              { type: 'delta', text: 'And edge cases?' },
              { type: 'done', remaining: 9 },
            ]),
    });
    renderDialog();
    await screen.findByText(OPENING_QUESTION);
    await userEvent.type(answerBox(), 'My answer{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The AI is busy right now.',
    );
    expect(screen.getByText('My answer')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('And edge cases?')).toBeVisible();
  });

  it('is forgotten when its interview leaves the history', () => {
    useInterviewHistory.setState({ results: [] });
    expect(useDebriefStore.getState().results).toEqual({});
  });
});
