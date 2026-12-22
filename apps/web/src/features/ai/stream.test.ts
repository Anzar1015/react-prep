import { describe, expect, it, vi } from 'vitest';
import { fakeApi } from '@/test/fakeApi';
import { testSession } from '@/features/tutor/testSession';
import { tutorContext } from '@/features/tutor/tutorContext';
import { sseResponse } from './sseResponse';
import { streamAnswer } from './stream';

const body = () => ({
  exerciseId: 'stuck-at-zero',
  context: tutorContext(testSession()),
  messages: [{ role: 'learner' as const, text: 'Why?' }],
});

describe('streamAnswer', () => {
  it('streams the answer and resolves with the questions left', async () => {
    const { calls } = fakeApi({
      'POST /api/ai/tutor': () =>
        sseResponse([
          { type: 'delta', text: 'Look at ' },
          { type: 'delta', text: 'state.' },
          { type: 'done', remaining: 7 },
        ]),
    });
    const pieces: string[] = [];
    await expect(
      streamAnswer('/api/ai/tutor', body(), {
        signal: new AbortController().signal,
        onText: (text) => pieces.push(text),
      }),
    ).resolves.toEqual({ remaining: 7 });
    expect(pieces).toEqual(['Look at ', 'state.']);
    expect(calls[0]?.body).toEqual(body());
  });

  it('rejects with the server’s message before the answer starts', async () => {
    fakeApi({
      'POST /api/ai/tutor': () =>
        Response.json(
          { error: { code: 'rate_limited', message: 'You’ve asked all 30.' } },
          { status: 429 },
        ),
    });
    await expect(
      streamAnswer('/api/ai/tutor', body(), {
        signal: new AbortController().signal,
        onText: vi.fn(),
      }),
    ).rejects.toMatchObject({ status: 429, message: 'You’ve asked all 30.' });
  });

  it('rejects with an error sent partway through', async () => {
    fakeApi({
      'POST /api/ai/tutor': () =>
        sseResponse([
          { type: 'delta', text: 'Start' },
          { type: 'error', message: 'The tutor is busy.' },
        ]),
    });
    const onText = vi.fn();
    await expect(
      streamAnswer('/api/ai/tutor', body(), {
        signal: new AbortController().signal,
        onText,
      }),
    ).rejects.toMatchObject({ message: 'The tutor is busy.' });
    expect(onText).toHaveBeenCalledWith('Start');
  });

  it('says so when the answer is cut off', async () => {
    fakeApi({
      'POST /api/ai/tutor': () => sseResponse([{ type: 'delta', text: 'Half' }]),
    });
    await expect(
      streamAnswer('/api/ai/tutor', body(), {
        signal: new AbortController().signal,
        onText: vi.fn(),
      }),
    ).rejects.toMatchObject({ message: /cut off/ });
  });
});
