import { describe, expect, it } from 'vitest';
import { readSse } from './sse.ts';

const encoder = new TextEncoder();

function body(chunks: (string | Uint8Array)[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(typeof chunk === 'string' ? encoder.encode(chunk) : chunk);
      }
      controller.close();
    },
  });
}

async function collect(chunks: (string | Uint8Array)[]) {
  const messages = [];
  for await (const message of readSse(body(chunks))) messages.push(message);
  return messages;
}

describe('readSse', () => {
  it('reads messages split anywhere across chunks', async () => {
    expect(await collect(['data: {"a"', ':1}\n', '\ndata: two\n\n'])).toEqual([
      { data: '{"a":1}' },
      { data: 'two' },
    ]);
  });

  it('handles CRLF, event names, comments and multi-line data', async () => {
    expect(
      await collect([
        ': keep-alive\r\n\r\nevent: step.delta\r\ndata: a\r\ndata: b\r\n\r\n',
      ]),
    ).toEqual([{ event: 'step.delta', data: 'a\nb' }]);
  });

  it('keeps a character whose bytes are split between chunks', async () => {
    const bytes = encoder.encode('data: café\n\n');
    expect(await collect([bytes.slice(0, 10), bytes.slice(10)])).toEqual([
      { data: 'café' },
    ]);
  });

  it('reads a last message without the closing blank line', async () => {
    expect(await collect(['data: end'])).toEqual([{ data: 'end' }]);
  });
});
