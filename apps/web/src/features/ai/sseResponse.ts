import type { TutorEvent } from '@reactprep/shared';

/** A streamed tutor answer, sent in pieces as the server would. */
export function sseResponse(events: TutorEvent[], { hold = false } = {}) {
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const event of events) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        }
        if (!hold) controller.close();
      },
    }),
    { headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } },
  );
}
