export interface SseMessage {
  /** The `event:` field, if the server sent one. */
  event?: string;
  data: string;
}

const MESSAGE_END = /\r?\n\r?\n/;

/** Splits a server-sent-events body into messages, however its bytes arrive. */
export async function* readSse(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<SseMessage> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      // `stream` keeps a character split across two chunks in one piece.
      buffer += decoder.decode(value, { stream: true });
      let end: RegExpExecArray | null;
      while ((end = MESSAGE_END.exec(buffer))) {
        const message = parseMessage(buffer.slice(0, end.index));
        buffer = buffer.slice(end.index + end[0].length);
        if (message) yield message;
      }
    }
    const last = parseMessage(buffer);
    if (last) yield last;
  } finally {
    // Stops the download if the reader gave up early.
    await reader.cancel().catch(() => undefined);
  }
}

function parseMessage(block: string): SseMessage | null {
  let event: string | undefined;
  const data: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon === 0) continue; // A comment, such as a keep-alive.
    const field = colon === -1 ? line : line.slice(0, colon);
    const value = colon === -1 ? '' : line.slice(colon + 1).replace(/^ /, '');
    if (field === 'data') data.push(value);
    else if (field === 'event') event = value;
  }
  return data.length > 0 ? { event, data: data.join('\n') } : null;
}
