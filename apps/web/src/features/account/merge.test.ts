import type { LearnerSnapshot } from '@reactprep/shared';
import { describe, expect, it } from 'vitest';
import { forServer, mergeSnapshots } from './merge';

const result = (id: string, startedAt: number) => ({
  id,
  startedAt,
  finishedAt: startedAt + 1,
  budget: 60_000,
  reason: 'finished' as const,
  bugs: [{ id: 'stale-closure', bestPassed: 1, total: 1, solvedAfter: 1 }],
});

const snapshot = (part: Partial<LearnerSnapshot>): LearnerSnapshot => ({
  completed: [],
  drafts: {},
  interviews: [],
  ...part,
});

describe('mergeSnapshots', () => {
  it('keeps every solved exercise once', () => {
    const merged = mergeSnapshots(
      snapshot({ completed: ['a', 'b'] }),
      snapshot({ completed: ['b', 'c'] }),
    );
    expect(merged.completed).toEqual(['b', 'c', 'a']);
  });

  it('keeps the newest draft, the server’s on a tie', () => {
    const merged = mergeSnapshots(
      snapshot({
        drafts: {
          newer: { code: 'local', storage: null, updatedAt: 5 },
          older: { code: 'local', storage: null, updatedAt: 1 },
          tie: { code: 'local', storage: null, updatedAt: 3 },
          mine: { code: 'local', storage: null, updatedAt: 0 },
        },
      }),
      snapshot({
        drafts: {
          newer: { code: 'server', storage: null, updatedAt: 4 },
          older: { code: 'server', storage: null, updatedAt: 2 },
          tie: { code: 'server', storage: null, updatedAt: 3 },
        },
      }),
    );
    expect(
      Object.fromEntries(Object.entries(merged.drafts).map(([id, d]) => [id, d.code])),
    ).toEqual({
      newer: 'local',
      older: 'server',
      tie: 'server',
      mine: 'local',
    });
  });

  it('keeps the ten newest interviews, newest first, once each', () => {
    const local = Array.from({ length: 8 }, (_, i) => result(`l${i}`, i * 2));
    const server = [
      result('l7', 14),
      ...Array.from({ length: 4 }, (_, i) => result(`s${i}`, i * 2 + 1)),
    ];
    const merged = mergeSnapshots(
      snapshot({ interviews: local }),
      snapshot({ interviews: server }),
    );
    expect(merged.interviews.map(({ id }) => id)).toEqual([
      'l7',
      'l6',
      'l5',
      'l4',
      's3',
      'l3',
      's2',
      'l2',
      's1',
      'l1',
    ]);
  });
});

describe('forServer', () => {
  it('leaves out drafts the server would refuse', () => {
    const trimmed = forServer(
      snapshot({
        drafts: {
          fine: { code: 'x', storage: { a: '1' }, updatedAt: 1 },
          huge: { code: 'x'.repeat(30_001), storage: null, updatedAt: 1 },
        },
      }),
    );
    expect(Object.keys(trimmed.drafts)).toEqual(['fine']);
  });
});
