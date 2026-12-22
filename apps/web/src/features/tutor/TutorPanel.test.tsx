import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSessionStore } from '@/features/account/session';
import { fakeApi, testUser } from '@/test/fakeApi';
import { sseResponse } from '@/features/ai/sseResponse';
import { useAiStore } from '@/features/ai/aiStore';
import { testSession } from './testSession';
import { TutorPanel } from './TutorPanel';
import { useTutorStore } from './tutorStore';

const status = { enabled: true, limit: 30, remaining: 12 };

beforeEach(() => {
  useSessionStore.setState({ status: 'signed-in', user: testUser, ai: true });
  useTutorStore.setState({ threads: {}, answering: null });
  useAiStore.setState({ quota: null });
});

const input = () =>
  screen.getByRole('textbox', { name: 'Ask the tutor about this exercise' });

describe('TutorPanel', () => {
  it('shows today’s questions left and where questions go', async () => {
    fakeApi({ 'GET /api/ai/status': () => status });
    render(<TutorPanel session={testSession()} />);
    expect(await screen.findByText('12 of 30 AI questions left today.')).toBeVisible();
    expect(screen.getByText(/sent to Google’s Gemini API \(free tier\)/)).toBeVisible();
    expect(input()).toHaveAccessibleDescription(/12 of 30 AI questions left today/);
  });

  it('streams an answer to a question and counts it', async () => {
    const { calls } = fakeApi({
      'GET /api/ai/status': () => status,
      'POST /api/ai/tutor': () =>
        sseResponse([
          { type: 'delta', text: 'Look at how ' },
          { type: 'delta', text: '`likes` changes.' },
          { type: 'done', remaining: 11 },
        ]),
    });
    render(<TutorPanel session={testSession()} />);
    await screen.findByText('12 of 30 AI questions left today.');

    await userEvent.type(input(), 'Why does it stay at 0?{Enter}');

    const conversation = await screen.findByRole('list', { name: 'Conversation' });
    expect(await within(conversation).findByText('likes')).toBeVisible();
    expect(conversation).toHaveTextContent('You: Why does it stay at 0?');
    expect(conversation).toHaveTextContent('Tutor: Look at how likes changes.');
    expect(screen.getByRole('status')).toHaveTextContent('The tutor answered.');
    expect(screen.getByText('11 of 30 AI questions left today.')).toBeVisible();
    expect(input()).toHaveValue('');

    const sent = calls.find((call) => call.path === '/api/ai/tutor')?.body;
    expect(sent).toMatchObject({
      exerciseId: 'stuck-at-zero',
      context: { title: 'Stuck at zero', hints: ['First hint.'], code: 'let likes = 0;' },
      messages: [{ role: 'learner', text: 'Why does it stay at 0?' }],
    });
  });

  it('asks a suggested question', async () => {
    const { calls } = fakeApi({
      'GET /api/ai/status': () => status,
      'POST /api/ai/tutor': () =>
        sseResponse([
          { type: 'delta', text: 'Read the error.' },
          { type: 'done', remaining: 11 },
        ]),
    });
    render(
      <TutorPanel
        session={testSession({
          preview: {
            consoleEntries: [],
            error: { kind: 'compile', message: 'Unexpected token' },
          },
        })}
      />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'What does this error mean?' }),
    );
    expect(await screen.findByText('Read the error.')).toBeVisible();
    expect(calls.find((call) => call.path === '/api/ai/tutor')?.body).toMatchObject({
      context: { error: 'compile error: Unexpected token' },
    });
  });

  it('keeps Shift+Enter for new lines', async () => {
    const { calls } = fakeApi({ 'GET /api/ai/status': () => status });
    render(<TutorPanel session={testSession()} />);
    await userEvent.type(input(), 'line one{Shift>}{Enter}{/Shift}line two');
    expect(input()).toHaveValue('line one\nline two');
    expect(calls.some((call) => call.path === '/api/ai/tutor')).toBe(false);
  });

  it('shows a failure and asks again on request', async () => {
    let attempts = 0;
    fakeApi({
      'GET /api/ai/status': () => status,
      'POST /api/ai/tutor': () =>
        ++attempts === 1
          ? Response.json(
              { error: { code: 'unavailable', message: 'The tutor is busy right now.' } },
              { status: 503 },
            )
          : sseResponse([
              { type: 'delta', text: 'Second time lucky.' },
              { type: 'done', remaining: 11 },
            ]),
    });
    render(<TutorPanel session={testSession()} />);
    await userEvent.type(input(), 'Help{Enter}');

    const conversation = await screen.findByRole('list', { name: 'Conversation' });
    expect(
      await within(conversation).findByText('The tutor is busy right now.'),
    ).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('The tutor is busy right now.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Second time lucky.')).toBeVisible();
    expect(
      within(conversation).queryByText('The tutor is busy right now.'),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText('Help')).toHaveLength(1);
  });

  it('stops an answer partway, keeping what arrived', async () => {
    const encoder = new TextEncoder();
    vi.stubGlobal(
      'fetch',
      vi.fn((path: string, init: RequestInit = {}) => {
        if (path === '/api/ai/status') return Promise.resolve(Response.json(status));
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ type: 'delta', text: 'Partial' })}\n\n`,
              ),
            );
            init.signal?.addEventListener('abort', () => {
              controller.error(new DOMException('Aborted', 'AbortError'));
            });
          },
        });
        return Promise.resolve(
          new Response(body, { headers: { 'Content-Type': 'text/event-stream' } }),
        );
      }),
    );
    render(<TutorPanel session={testSession()} />);
    await userEvent.type(input(), 'Explain{Enter}');
    expect(await screen.findByText('Partial')).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Stop' }));

    expect(await screen.findByText('Stopped.', { selector: 'p.text-xs' })).toBeVisible();
    expect(screen.getByText('Partial')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Ask' })).toBeInTheDocument();
  });

  it('stops taking questions once today’s are used', async () => {
    fakeApi({ 'GET /api/ai/status': () => ({ ...status, remaining: 0 }) });
    render(<TutorPanel session={testSession()} />);
    expect(
      await screen.findByText(
        'You’ve used all 30 of today’s AI questions. More tomorrow.',
      ),
    ).toBeVisible();
    expect(input()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Where should I start?' })).toBeDisabled();
  });

  it('clears the conversation, and forgets it on sign-out', async () => {
    fakeApi({
      'GET /api/ai/status': () => status,
      'POST /api/ai/tutor': () =>
        sseResponse([
          { type: 'delta', text: 'An answer.' },
          { type: 'done', remaining: 11 },
        ]),
    });
    render(<TutorPanel session={testSession()} />);
    await userEvent.type(input(), 'First{Enter}');
    await screen.findByText('An answer.');

    await userEvent.click(screen.getByRole('button', { name: 'Clear conversation' }));
    expect(screen.queryByText('An answer.')).not.toBeInTheDocument();

    await userEvent.type(input(), 'Second{Enter}');
    await screen.findByText('An answer.');
    useSessionStore.setState({ status: 'signed-out', user: null });
    expect(useTutorStore.getState().threads).toEqual({});
  });
});
