import { describe, expect, it } from 'vitest';
import {
  answer,
  completed,
  errorResponse,
  fakeGemini,
  sse,
  streamResponse,
  textDelta,
} from '../test/fakeGemini.ts';
import { GEMINI_INTERACTIONS_URL, GeminiError, openGeminiStream } from './gemini.ts';

const request = (fetch: typeof globalThis.fetch, model = 'gemini-helium') => ({
  apiKey: 'secret',
  model,
  system: 'Be helpful.',
  turns: [
    { role: 'user' as const, text: 'Hi' },
    { role: 'model' as const, text: 'Hello!' },
    { role: 'user' as const, text: 'Why?' },
  ],
  maxOutputTokens: 512,
  signal: new AbortController().signal,
  fetch,
});

async function drain(stream: AsyncGenerator<string, unknown>) {
  let text = '';
  for (;;) {
    const next = await stream.next();
    if (next.done) return { text, usage: next.value };
    text += next.value;
  }
}

describe('openGeminiStream', () => {
  it('sends a stateless, streamed interaction', async () => {
    const gemini = fakeGemini(answer('ok'));
    let url = '';
    const fetchSpy: typeof fetch = (input, init) => {
      url = String(input);
      return gemini.fetch(input, init);
    };
    await drain(await openGeminiStream(request(fetchSpy)));

    expect(url).toBe(GEMINI_INTERACTIONS_URL);
    expect(gemini.headers[0]?.get('x-goog-api-key')).toBe('secret');
    expect(gemini.headers[0]?.get('Api-Revision')).toBeTruthy();
    expect(gemini.requests[0]).toEqual({
      model: 'gemini-helium',
      system_instruction: 'Be helpful.',
      input: [
        { type: 'user_input', content: [{ type: 'text', text: 'Hi' }] },
        { type: 'model_output', content: [{ type: 'text', text: 'Hello!' }] },
        { type: 'user_input', content: [{ type: 'text', text: 'Why?' }] },
      ],
      generation_config: { max_output_tokens: 512, thinking_level: 'low' },
      stream: true,
      store: false,
    });
  });

  it('leaves out the thinking level for older models', async () => {
    const gemini = fakeGemini(answer('ok'));
    await drain(await openGeminiStream(request(gemini.fetch, 'gemini-2.5-flash-lite')));
    expect(gemini.requests[0]?.generation_config).toEqual({ max_output_tokens: 512 });
  });

  it('yields only answer text, then the usage', async () => {
    const gemini = fakeGemini(
      streamResponse([
        sse({ event_type: 'step.start', step: { type: 'thought' } }),
        sse({
          event_type: 'step.delta',
          delta: { type: 'thought_summary', text: 'hmm' },
        }),
        textDelta('Look at '),
        'data: not json\n\n',
        textDelta('`count`.'),
        completed,
      ]),
    );
    expect(await drain(await openGeminiStream(request(gemini.fetch)))).toEqual({
      text: 'Look at `count`.',
      usage: {
        finish: 'completed',
        inputTokens: 900,
        outputTokens: 40,
        thoughtTokens: 12,
      },
    });
  });

  it.each([
    [429, 'quota_exceeded', 'busy'],
    [401, 'authentication', 'misconfigured'],
    [404, 'model_not_found', 'misconfigured'],
    [400, 'invalid_request', 'rejected'],
    [503, 'service_unavailable', 'failed'],
  ])('reports a %i (%s) as %s', async (status, code, reason) => {
    const gemini = fakeGemini(errorResponse(status, code));
    const error = await openGeminiStream(request(gemini.fetch)).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GeminiError);
    expect(error).toMatchObject({ reason, status, providerCode: code });
  });

  it('reports an unreachable network as failed', async () => {
    const offline: typeof fetch = () => Promise.reject(new TypeError('fetch failed'));
    await expect(openGeminiStream(request(offline))).rejects.toMatchObject({
      reason: 'failed',
    });
  });

  it('throws when the stream reports an error', async () => {
    const gemini = fakeGemini(
      streamResponse([
        textDelta('Partly'),
        sse({
          event_type: 'error',
          error: { code: 'rate_limit_exceeded', message: 'slow' },
        }),
      ]),
    );
    const stream = await openGeminiStream(request(gemini.fetch));
    expect(await stream.next()).toEqual({ done: false, value: 'Partly' });
    await expect(stream.next()).rejects.toMatchObject({ reason: 'busy' });
  });
});
