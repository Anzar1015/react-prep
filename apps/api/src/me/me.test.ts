import type { LearnerSnapshot } from '@reactprep/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { Draft, Interview, Progress } from '../models/learner.ts';
import { Session } from '../models/session.ts';
import { User } from '../models/user.ts';
import { account, createTestApp } from '../test/app.ts';
import { useTestDatabase } from '../test/database.ts';

useTestDatabase();

let agent: ReturnType<typeof request.agent>;

beforeEach(async () => {
  agent = request.agent(createTestApp());
  await agent.post('/api/auth/register').send(account).expect(201);
});

const interview = (id: string, startedAt: number) => ({
  id,
  startedAt,
  finishedAt: startedAt + 60_000,
  budget: 1_800_000,
  reason: 'finished' as const,
  bugs: [{ id: 'stale-closure', bestPassed: 3, total: 3, solvedAfter: 42_000 }],
});

const empty: LearnerSnapshot = { completed: [], drafts: {}, interviews: [] };

describe('learner data', () => {
  it('needs a session', async () => {
    const res = await request(createTestApp()).get('/api/me/data').expect(401);
    expect(res.body.error.code).toBe('unauthorized');
  });

  it('starts empty', async () => {
    expect((await agent.get('/api/me/data').expect(200)).body).toEqual(empty);
  });

  it('records progress once, keeping the first date', async () => {
    await agent.put('/api/me/progress/use-state').expect(204);
    const first = await Progress.findOne().lean();
    await agent.put('/api/me/progress/use-state').expect(204);
    await agent.put('/api/me/progress/use-effect').expect(204);

    expect((await agent.get('/api/me/data')).body.completed).toEqual([
      'use-state',
      'use-effect',
    ]);
    expect(
      (await Progress.findOne({ exerciseId: 'use-state' }).lean())?.completedAt,
    ).toEqual(first?.completedAt);
  });

  it('rejects ids that are not exercise ids', async () => {
    await agent.put('/api/me/progress/..%2Fadmin').expect(400);
    await agent.put('/api/me/progress/Robert$').expect(400);
  });

  it('keeps the newest draft, whichever device sends it last', async () => {
    const save = (code: string, updatedAt: number) =>
      agent
        .put('/api/me/drafts/use-state')
        .send({ code, storage: null, updatedAt })
        .expect(204);
    await save('second', 2000);
    await save('first', 1000); // older: ignored
    await save('second again', 2000); // same time: ignored
    expect((await agent.get('/api/me/data')).body.drafts['use-state']).toEqual({
      code: 'second',
      storage: null,
      updatedAt: 2000,
    });

    await save('third', 3000);
    expect((await agent.get('/api/me/data')).body.drafts['use-state'].code).toBe('third');
  });

  it('does not let a clock set in the future win forever', async () => {
    const future = Date.now() + 86_400_000;
    await agent
      .put('/api/me/drafts/use-state')
      .send({ code: 'from the future', storage: null, updatedAt: future });
    const saved = await Draft.findOne().lean();
    expect(saved?.updatedAt.getTime()).toBeLessThanOrEqual(Date.now());
  });

  it('stores app storage whatever its keys', async () => {
    const storage = { 'todos.v1': '[1]', $where: 'x' };
    await agent
      .put('/api/me/drafts/expense-tracker-save')
      .send({ code: null, storage, updatedAt: 1 })
      .expect(204);
    const { drafts } = (await agent.get('/api/me/data')).body;
    expect(drafts['expense-tracker-save']).toEqual({ code: null, storage, updatedAt: 1 });
  });

  it('deletes drafts', async () => {
    await agent
      .put('/api/me/drafts/use-state')
      .send({ code: 'x', storage: null, updatedAt: 1 });
    await agent.delete('/api/me/drafts/use-state').expect(204);
    expect((await agent.get('/api/me/data')).body.drafts).toEqual({});
  });

  it('refuses oversized drafts', async () => {
    await agent
      .put('/api/me/drafts/use-state')
      .send({ code: 'x'.repeat(30_001), storage: null, updatedAt: 1 })
      .expect(400);
  });

  it('keeps interview results once each, newest first', async () => {
    await agent.post('/api/me/interviews').send(interview('a', 1000)).expect(204);
    await agent.post('/api/me/interviews').send(interview('b', 2000)).expect(204);
    await agent.post('/api/me/interviews').send(interview('a', 1000)).expect(204);
    const { interviews } = (await agent.get('/api/me/data')).body;
    expect(interviews.map((result: { id: string }) => result.id)).toEqual(['b', 'a']);
    expect(interviews[1]).toEqual(interview('a', 1000));
  });

  it('merges a device’s data with the account’s', async () => {
    await agent.put('/api/me/progress/use-state');
    await agent
      .put('/api/me/drafts/use-effect')
      .send({ code: 'server', storage: null, updatedAt: 5000 });
    await agent.post('/api/me/interviews').send(interview('server', 2000));

    const local: LearnerSnapshot = {
      completed: ['use-state', 'jsx-basics'],
      drafts: {
        'use-effect': { code: 'older local', storage: null, updatedAt: 1000 },
        'use-ref': { code: 'local only', storage: null, updatedAt: 0 },
      },
      interviews: [interview('local', 3000)],
    };
    const res = await agent.post('/api/me/data/merge').send(local).expect(200);
    expect(res.body.completed).toEqual(['use-state', 'jsx-basics']);
    expect(res.body.drafts['use-effect'].code).toBe('server');
    expect(res.body.drafts['use-ref'].code).toBe('local only');
    expect(res.body.interviews.map((result: { id: string }) => result.id)).toEqual([
      'local',
      'server',
    ]);
  });

  it('accepts a whole device’s drafts in one merge', async () => {
    const drafts = Object.fromEntries(
      Array.from({ length: 44 }, (_, i) => [
        `exercise-${i}`,
        { code: 'x'.repeat(20_000), storage: null, updatedAt: 1 },
      ]),
    );
    await agent
      .post('/api/me/data/merge')
      .send({ ...empty, drafts })
      .expect(200);
    expect(await Draft.countDocuments()).toBe(44);
  });

  it('keeps each learner’s data to themselves', async () => {
    await agent.put('/api/me/progress/use-state');
    const other = request.agent(createTestApp());
    await other
      .post('/api/auth/register')
      .send({ ...account, email: 'grace@example.com' });
    expect((await other.get('/api/me/data')).body).toEqual(empty);
  });
});

describe('the account', () => {
  it('updates the name', async () => {
    const res = await agent.patch('/api/me').send({ name: '  Ada L. ' }).expect(200);
    expect(res.body.user.name).toBe('Ada L.');
  });

  it('deletes everything once the email is confirmed', async () => {
    await agent.put('/api/me/progress/use-state');
    await agent
      .put('/api/me/drafts/use-state')
      .send({ code: 'x', storage: null, updatedAt: 1 });
    await agent.post('/api/me/interviews').send(interview('a', 1));

    await agent.delete('/api/me').send({ email: 'someone@else.com' }).expect(400);
    await agent.delete('/api/me').send({ email: account.email }).expect(204);

    const counts = await Promise.all(
      [User, Session, Progress, Draft, Interview].map((model) =>
        (model as typeof User).countDocuments(),
      ),
    );
    expect(counts).toEqual([0, 0, 0, 0, 0]);
    await agent.get('/api/me/data').expect(401);
  });
});
