import type { AiConfig } from '../ai/config.ts';

const encoder = new TextEncoder();

/** One Gemini stream event, as the Interactions API sends it. */
export const sse = (event: object) => `data: ${JSON.stringify(event)}\n\n`;

export const textDelta = (text: string) =>
  sse({ event_type: 'step.delta', index: 0, delta: { type: 'text', text } });

export const completed = sse({
  event_type: 'interaction.completed',
  interaction: {
    status: 'completed',
    usage: { total_input_tokens: 900, total_output_tokens: 40, total_thought_tokens: 12 },
  },
});

/** A streamed 200 response that sends each chunk in turn. */
export function streamResponse(chunks: string[]) {
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
        controller.close();
      },
    }),
    { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
  );
}

export const answer = (...parts: string[]) =>
  streamResponse([
    sse({ event_type: 'interaction.created', interaction: { id: 'x' } }),
    ...parts.map(textDelta),
    completed,
    'data: [DONE]\n\n',
  ]);

export const errorResponse = (status: number, code: string) =>
  Response.json({ error: { code, message: 'nope' } }, { status });

export interface FakeGemini {
  fetch: typeof fetch;
  /** The JSON bodies Gemini received. */
  requests: Record<string, unknown>[];
  headers: Headers[];
  /** The abort signal of each call. */
  signals: AbortSignal[];
}

/** Stands in for Gemini, answering each call with the next response. */
export function fakeGemini(...responses: (Response | (() => Response))[]): FakeGemini {
  const requests: Record<string, unknown>[] = [];
  const headers: Headers[] = [];
  const signals: AbortSignal[] = [];
  const fetchFake = (_url: string | URL | Request, init?: RequestInit) => {
    requests.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    headers.push(new Headers(init?.headers));
    if (init?.signal) signals.push(init.signal);
    const next = responses.shift();
    if (!next) throw new Error('No more fake Gemini responses');
    return Promise.resolve(typeof next === 'function' ? next() : next);
  };
  return { fetch: fetchFake as typeof fetch, requests, headers, signals };
}

export const testAiConfig = (
  gemini: FakeGemini,
  overrides: Partial<AiConfig> = {},
): AiConfig => ({
  apiKey: 'test-key',
  model: 'gemini-helium',
  limits: { perUser: 3, global: 100 },
  perMinute: 100,
  timeoutMs: 5_000,
  maxOutputTokens: 2_048,
  fetch: gemini.fetch,
  ...overrides,
});
