import type { DebriefRequest } from '@reactprep/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { account, createTestApp } from '../test/app.ts';
import { useTestDatabase } from '../test/database.ts';
import { answer, fakeGemini, testAiConfig, type FakeGemini } from '../test/fakeGemini.ts';
import type { AiConfig } from './config.ts';
import { extractJson } from './runner.ts';
import { readAssessment, readCodeReview } from './readers.ts';

useTestDatabase();

const review = {
  summary: 'Clean and correct.',
  strengths: ['Uses an updater function.'],
  suggestions: [{ title: 'Name the handler', detail: 'Call it `handleLike`.' }],
};

const assessment = {
  score: 4,
  rootCause: 'clear',
  summary: 'You named the stale variable.',
  strengths: ['Precise'],
  improvements: ['Mention re-renders'],
};

const reviewRequest = {
  exerciseId: 'stuck-at-zero',
  context: {
    title: 'Stuck at zero',
    brief: 'Make the count go up.',
    code: 'const [likes, setLikes] = useState(0);',
    solution: 'SOLUTION-CODE',
  },
};

const debrief = (answers: number): DebriefRequest => ({
  exerciseId: 'stuck-at-zero',
  context: {
    title: 'Stuck at zero',
    brief: 'The count never changes.',
    starter: 'let likes = 0;',
    solution: 'const [likes, setLikes] = useState(0);',
    code: 'const [likes, setLikes] = useState(0);',
    solvedAfter: 180_000,
  },
  messages: Array.from({ length: answers }, (_, i) => [
    { role: 'interviewer' as const, text: `Question ${i + 1}` },
    { role: 'candidate' as const, text: `Answer ${i + 1}` },
  ]).flat(),
});

let gemini: FakeGemini;
beforeEach(() => {
  gemini = fakeGemini();
});

async function signedIn(ai: AiConfig) {
  const agent = request.agent(createTestApp({}, ai));
  await agent.post('/api/auth/register').send(account).expect(201);
  return agent;
}

describe('code review', () => {
  it('needs a session', async () => {
    await request(createTestApp({}, testAiConfig(gemini)))
      .post('/api/ai/review')
      .send(reviewRequest)
      .expect(401);
  });

  it('returns a structured review and counts the question', async () => {
    gemini = fakeGemini(answer('```json\n', JSON.stringify(review), '\n```'));
    const agent = await signedIn(testAiConfig(gemini));
    const res = await agent.post('/api/ai/review').send(reviewRequest).expect(200);
    expect(res.body).toEqual({ result: review, remaining: 2 });

    const sent = gemini.requests[0] as { system_instruction: string; input: unknown[] };
    expect(sent.system_instruction).toMatch(/only a JSON object/);
    expect(JSON.stringify(sent.input)).toContain('SOLUTION-CODE');
  });

  it('asks once more when the answer is not JSON, then gives up and refunds', async () => {
    gemini = fakeGemini(answer('Looks great!'), answer('{"summary": 3}'));
    const agent = await signedIn(testAiConfig(gemini));
    const res = await agent.post('/api/ai/review').send(reviewRequest).expect(503);
    expect(res.body.error.message).toMatch(/another way/);
    expect(gemini.requests).toHaveLength(2);
    expect((await agent.get('/api/ai/status')).body.remaining).toBe(3);
  });

  it('recovers on the second attempt', async () => {
    gemini = fakeGemini(answer('oops'), answer(JSON.stringify(review)));
    const agent = await signedIn(testAiConfig(gemini));
    expect((await agent.post('/api/ai/review').send(reviewRequest)).body.result).toEqual(
      review,
    );
  });

  it('refuses code that is empty', async () => {
    const agent = await signedIn(testAiConfig(gemini));
    await agent
      .post('/api/ai/review')
      .send({ ...reviewRequest, context: { ...reviewRequest.context, code: '' } })
      .expect(400);
  });
});

describe('interview debrief', () => {
  it('streams a follow-up question, with answers between markers', async () => {
    gemini = fakeGemini(answer('Why did ', 'the variable reset?'));
    const agent = await signedIn(testAiConfig(gemini));
    const res = await agent
      .post('/api/ai/debrief/reply')
      .send(debrief(1))
      .buffer(true)
      .expect(200);
    expect(res.text).toContain('"type":"done","remaining":2');

    const sent = gemini.requests[0] as {
      system_instruction: string;
      input: { type: string; content: { text: string }[] }[];
    };
    expect(sent.system_instruction).toMatch(/one follow-up question/);
    expect(sent.input.map((turn) => turn.type)).toEqual([
      'user_input',
      'model_output',
      'user_input',
    ]);
    expect(sent.input[0]?.content[0]?.text).toMatch(/<<<CANDIDATE FIX \w+>>>/);
    expect(sent.input[2]?.content[0]?.text).toMatch(/^<<<ANSWER \w+>>>\nAnswer 1\n/);
  });

  it('stops asking after the last answer', async () => {
    const agent = await signedIn(testAiConfig(gemini));
    const res = await agent.post('/api/ai/debrief/reply').send(debrief(3)).expect(400);
    expect(res.body.error.message).toMatch(/assessment/);
  });

  it('checks that the conversation takes turns', async () => {
    const agent = await signedIn(testAiConfig(gemini));
    const body = debrief(1);
    await agent
      .post('/api/ai/debrief/reply')
      .send({ ...body, messages: [...body.messages].reverse() })
      .expect(400);
  });

  it('assesses the explanation', async () => {
    gemini = fakeGemini(
      answer(`Here you go: ${JSON.stringify({ ...assessment, score: 4.4 })}`),
    );
    const agent = await signedIn(testAiConfig(gemini));
    const res = await agent.post('/api/ai/debrief/assess').send(debrief(2)).expect(200);
    expect(res.body).toEqual({ result: assessment, remaining: 2 });
    expect(
      (gemini.requests[0] as { system_instruction: string }).system_instruction,
    ).toMatch(/score from 1 to 5/);
  });
});

describe('reading model answers', () => {
  it('finds JSON wrapped in prose or fences', () => {
    expect(extractJson('Sure!\n```json\n{"a": {"b": 1}}\n```')).toEqual({ a: { b: 1 } });
    expect(extractJson('no json')).toBeUndefined();
    expect(extractJson('{broken')).toBeUndefined();
  });

  it('trims a review that runs long, and rejects one missing parts', () => {
    const long = readCodeReview({
      summary: 'x'.repeat(700),
      strengths: ['a', '', 'b', 'c', 'd'],
      suggestions: Array.from({ length: 6 }, () => ({
        title: 't',
        detail: 'd',
        snippet: ' ',
      })),
    });
    expect(long?.summary).toHaveLength(600);
    expect(long?.strengths).toEqual(['a', 'b', 'c']);
    expect(long?.suggestions).toHaveLength(4);
    expect(long?.suggestions[0]).toEqual({ title: 't', detail: 'd' });
    expect(readCodeReview({ summary: 'ok' })).toBeNull();
  });

  it('keeps scores between 1 and 5', () => {
    expect(readAssessment({ ...assessment, score: 9, rootCause: 'Clear' })).toMatchObject(
      {
        score: 5,
        rootCause: 'clear',
      },
    );
    expect(readAssessment({ ...assessment, rootCause: 'maybe' })).toBeNull();
  });
});
