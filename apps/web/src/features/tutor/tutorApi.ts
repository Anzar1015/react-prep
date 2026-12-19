import type { AiStatus, TutorEvent, TutorRequest } from '@reactprep/shared';
import { api, ApiError, OFFLINE_MESSAGE, responseError } from '@/lib/api';

const CUT_OFF = 'The answer was cut off. Try asking again.';

export const fetchAiStatus = () => api<AiStatus>('GET', '/api/ai/status');

function parseEvent(block: string): TutorEvent | null {
  const data = block
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart())
    .join('\n');
  if (!data) return null;
  try {
    return JSON.parse(data) as TutorEvent;
  } catch {
    return null;
  }
}

/**
 * Asks the tutor, passing each piece of the answer to `onText` as it arrives.
 * Resolves with the questions left today once the answer is complete; rejects
 * with an ApiError, or with the abort reason when `signal` stops it.
 */
export async function askTutor(
  body: TutorRequest,
  { signal, onText }: { signal: AbortSignal; onText: (text: string) => void },
): Promise<{ remaining: number }> {
  let response: Response;
  try {
    response = await fetch('/api/ai/tutor', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ApiError(0, 'unavailable', OFFLINE_MESSAGE);
  }
  if (
    !response.ok ||
    !response.body ||
    !response.headers.get('content-type')?.includes('text/event-stream')
  ) {
    throw await responseError(response);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      let chunk: ReadableStreamReadResult<Uint8Array>;
      try {
        chunk = await reader.read();
      } catch (error) {
        if (signal.aborted) throw error;
        throw new ApiError(0, 'unavailable', CUT_OFF);
      }
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true }).replace(/\r\n?/g, '\n');
      let end: number;
      while ((end = buffer.indexOf('\n\n')) !== -1) {
        const event = parseEvent(buffer.slice(0, end));
        buffer = buffer.slice(end + 2);
        if (event?.type === 'delta') onText(event.text);
        else if (event?.type === 'done') return { remaining: event.remaining };
        else if (event?.type === 'error')
          throw new ApiError(503, 'unavailable', event.message);
      }
    }
  } finally {
    void reader.cancel().catch(() => undefined);
  }
  throw new ApiError(0, 'unavailable', CUT_OFF);
}
