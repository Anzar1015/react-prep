import type { TutorEvent, TutorRequest } from '@reactprep/shared';
import type { AddressInfo } from 'node:net';
import { Writable } from 'node:stream';
import { pino } from 'pino';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { AiUsage } from '../models/aiUsage.ts';
import { mountApiRoutes } from '../routes.ts';
import { account, APP_URL, createTestApp, testEnv } from '../test/app.ts';
import { useTestDatabase } from '../test/database.ts';
import {
  answer,
  errorResponse,
  fakeGemini,
  sse,
  streamResponse,
  testAiConfig,
  textDelta,
  type FakeGemini,
} from '../test/fakeGemini.ts';
import type { AiConfig } from './config.ts';
import { utcDay } from './quota.ts';

useTestDatabase();

const question: TutorRequest = {
  exerciseId: 'counter',
  context: {
    title: 'Counter',
    brief: 'Count clicks.',
    hints: [],
    code: 'export default function App() { return <button>0</button>; }',
    tests: null,
    console: [],
    error: null,
  },
  messages: [{ role: 'learner', text: 'Why does it stay at 0?' }],
};

async function signedIn(ai?: AiConfig) {
  const agent = request.agent(createTestApp({}, ai));
  await agent.post('/api/auth/register').send(account).expect(201);
  return agent;
}

/** The events of a streamed answer. */
function events(text: string): TutorEvent[] {
  return text
    .split('\n\n')
    .filter(Boolean)
    .map((block) => JSON.parse(block.replace(/^data: /, '')) as TutorEvent);
}

const ask = (agent: ReturnType<typeof request.agent>, body: object = question) =>
  agent.post('/api/ai/tutor').send(body).buffer(true);

let gemini: FakeGemini;

beforeEach(() => {
  gemini = fakeGemini();
});

describe('AI tutor', () => {
  it('is only for signed-in learners', async () => {
    const app = createTestApp({}, testAiConfig(gemini));
    expect((await request(app).get('/api/ai/status').expect(401)).body.error.code).toBe(
      'unauthorized',
    );
    await request(app).post('/api/ai/tutor').send(question).expect(401);
  });

  it('is announced in the session only when configured', async () => {
    const on = await request(createTestApp({}, testAiConfig(gemini))).get(
      '/api/auth/session',
    );
    const off = await request(createTestApp()).get('/api/auth/session');
    expect(on.body.providers.ai).toBe(true);
    expect(off.body.providers.ai).toBe(false);
  });

  it('reports itself off, and refuses questions, without a key', async () => {
    const agent = await signedIn();
    expect((await agent.get('/api/ai/status').expect(200)).body).toEqual({
      enabled: false,
      limit: 0,
      remaining: 0,
    });
    expect((await ask(agent).expect(503)).body.error.code).toBe('unavailable');
  });

  it('streams an answer and counts the question', async () => {
    gemini = fakeGemini(answer('Look at ', '`setCount`.'));
    const agent = await signedIn(testAiConfig(gemini));
    expect((await agent.get('/api/ai/status')).body).toEqual({
      enabled: true,
      limit: 3,
      remaining: 3,
    });

    const res = await ask(agent).expect(200);
    expect(res.headers['content-type']).toMatch(/^text\/event-stream/);
    expect(res.headers['cache-control']).toContain('no-store');
    expect(res.headers['x-accel-buffering']).toBe('no');
    expect(events(res.text)).toEqual([
      { type: 'delta', text: 'Look at ' },
      { type: 'delta', text: '`setCount`.' },
      { type: 'done', remaining: 2 },
    ]);
    expect((await agent.get('/api/ai/status')).body.remaining).toBe(2);

    // The tutor saw the exercise and the code, with its guardrails.
    const sent = gemini.requests[0] as { system_instruction: string; input: unknown[] };
    expect(sent.system_instruction).toMatch(/Never write the solution/);
    expect(JSON.stringify(sent.input)).toContain('return <button>0</button>');
  });

  it('validates the question', async () => {
    const agent = await signedIn(testAiConfig(gemini));
    const res = await ask(agent, {
      ...question,
      messages: [{ role: 'tutor', text: 'Hello' }],
    }).expect(400);
    expect(res.body.error.code).toBe('validation_failed');
    const blank = await ask(agent, {
      ...question,
      messages: [{ role: 'learner', text: ' ' }],
    });
    expect(blank.status).toBe(400);
    expect(gemini.requests).toHaveLength(0);
  });

  it('stops at the daily limit', async () => {
    gemini = fakeGemini(answer('a'), answer('b'), answer('c'));
    const agent = await signedIn(testAiConfig(gemini));
    for (const remaining of [2, 1, 0]) {
      expect(events((await ask(agent).expect(200)).text).at(-1)).toEqual({
        type: 'done',
        remaining,
      });
    }
    const res = await ask(agent).expect(429);
    expect(res.body.error.message).toMatch(/all 3 of today’s AI questions/);
    expect(gemini.requests).toHaveLength(3);
  });

  it('shares a server-wide daily limit between learners', async () => {
    gemini = fakeGemini(answer('a'));
    const config = testAiConfig(gemini, { limits: { perUser: 5, global: 1 } });
    const app = createTestApp({}, config);
    const first = request.agent(app);
    await first.post('/api/auth/register').send(account).expect(201);
    const second = request.agent(app);
    await second
      .post('/api/auth/register')
      .send({ ...account, email: 'grace@example.com' })
      .expect(201);

    await ask(first).expect(200);
    expect((await ask(second).expect(503)).body.error.message).toMatch(/busy/);
    // The refused learner keeps their own questions.
    expect((await second.get('/api/ai/status')).body.remaining).toBe(5);
  });

  it('gives the question back when Gemini is busy', async () => {
    gemini = fakeGemini(errorResponse(429, 'quota_exceeded'));
    const agent = await signedIn(testAiConfig(gemini));
    const res = await ask(agent).expect(503);
    expect(res.body.error).toMatchObject({ code: 'unavailable', message: /busy/ });
    expect((await agent.get('/api/ai/status')).body.remaining).toBe(3);
    expect(
      await AiUsage.findOne({ key: 'global', day: utcDay(new Date()) }).lean(),
    ).toMatchObject({
      count: 0,
    });
  });

  it('reports an error partway through, and keeps the question counted', async () => {
    gemini = fakeGemini(
      streamResponse([
        textDelta('Start by'),
        sse({ event_type: 'error', error: { code: 'api_error', message: 'boom' } }),
      ]),
    );
    const agent = await signedIn(testAiConfig(gemini));
    expect(events((await ask(agent).expect(200)).text)).toEqual([
      { type: 'delta', text: 'Start by' },
      { type: 'error', message: 'The AI isn’t available right now. Try again later.' },
    ]);
    expect((await agent.get('/api/ai/status')).body.remaining).toBe(2);
  });

  it('treats an empty answer as a failure, and refunds it', async () => {
    gemini = fakeGemini(streamResponse([sse({ event_type: 'interaction.completed' })]));
    const agent = await signedIn(testAiConfig(gemini));
    expect(events((await ask(agent).expect(200)).text)).toEqual([
      { type: 'error', message: expect.stringMatching(/another way/) as string },
    ]);
    expect((await agent.get('/api/ai/status')).body.remaining).toBe(3);
  });

  it('answers one question at a time per learner', async () => {
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const slow = () =>
      new Response(
        new ReadableStream<Uint8Array>({
          async start(controller) {
            await held;
            controller.enqueue(new TextEncoder().encode(textDelta('done')));
            controller.close();
          },
        }),
      );
    gemini = fakeGemini(slow);
    const agent = await signedIn(testAiConfig(gemini));
    const first = ask(agent).then((res) => res);
    // Wait until the first question has reached Gemini.
    await expect.poll(() => gemini.requests.length).toBe(1);
    expect((await ask(agent).expect(429)).body.error.message).toMatch(
      /current answer to finish/,
    );
    release();
    expect((await first).status).toBe(200);
  });

  it('stops asking Gemini when the learner leaves', async () => {
    // Sends one piece, then holds the stream open.
    gemini = fakeGemini(
      () =>
        new Response(
          new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(new TextEncoder().encode(textDelta('Thinking…')));
            },
          }),
        ),
    );
    const app = createTestApp({}, testAiConfig(gemini));
    const server = app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const base = `http://127.0.0.1:${port}`;
      const registered = await fetch(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: APP_URL },
        body: JSON.stringify(account),
      });
      const cookie = registered.headers.get('set-cookie')?.split(';')[0] ?? '';

      const leave = new AbortController();
      const res = await fetch(`${base}/api/ai/tutor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: APP_URL, cookie },
        body: JSON.stringify(question),
        signal: leave.signal,
      });
      const reader = res.body?.getReader();
      await reader?.read();
      leave.abort();

      await expect.poll(() => gemini.signals[0]?.aborted).toBe(true);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });

  it('limits questions per minute', async () => {
    gemini = fakeGemini(answer('a'), answer('b'));
    const agent = await signedIn(
      testAiConfig(gemini, { perMinute: 1, limits: { perUser: 9, global: 9 } }),
    );
    await ask(agent).expect(200);
    expect((await ask(agent).expect(429)).body.error.code).toBe('rate_limited');
  });

  it('never logs the question, the code or the answer', async () => {
    const lines: string[] = [];
    const logger = pino(
      { level: 'info' },
      new Writable({
        write(chunk: Buffer, _encoding, done) {
          lines.push(chunk.toString());
          done();
        },
      }),
    );
    gemini = fakeGemini(answer('SECRET-ANSWER'));
    const app = createApp({
      env: testEnv,
      logger,
      checkDatabase: () => Promise.resolve(true),
      mountRoutes: (api) => {
        mountApiRoutes(
          api,
          { publicAppUrl: APP_URL, secureCookies: false },
          testAiConfig(gemini),
        );
      },
    });
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(account).expect(201);
    await ask(agent, {
      ...question,
      context: { ...question.context, code: 'SECRET-CODE' },
      messages: [{ role: 'learner', text: 'SECRET-QUESTION' }],
    }).expect(200);

    const log = lines.join('');
    expect(log).toContain('"outcome":"answered"');
    expect(log).toContain('"outputTokens":40');
    expect(log).not.toMatch(/SECRET|test-key/);
  });
});
