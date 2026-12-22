import { describe, expect, it } from 'vitest';
import { bugs } from '@/content/bugs';
import {
  budgetRange,
  createInterview,
  formatClock,
  formatDuration,
  MINUTE,
  nextUnsolved,
  pickInterviewBugs,
  recordCheck,
  summarise,
  timeWarning,
} from './interview';

/** A repeatable stand-in for Math.random. */
const sequence = (...values: number[]) => {
  let index = 0;
  return () => values[index++ % values.length] ?? 0;
};

describe('pickInterviewBugs', () => {
  it('picks one easy, one medium and one hard bug', () => {
    for (const value of [0, 0.5, 0.999]) {
      const picked = pickInterviewBugs(bugs, () => value);
      expect(picked.map((bug) => bug.difficulty)).toEqual(['easy', 'medium', 'hard']);
    }
  });

  it('can reach the first and last bug of each difficulty', () => {
    const hard = bugs.filter((bug) => bug.difficulty === 'hard');
    expect(pickInterviewBugs(bugs, () => 0)[2]).toBe(hard[0]);
    expect(pickInterviewBugs(bugs, () => 0.999)[2]).toBe(hard.at(-1));
  });
});

describe('createInterview', () => {
  it('sets the deadline to the sum of the bug budgets', () => {
    const interview = createInterview(1000, sequence(0, 0, 0, 0.5));
    const minutes = pickInterviewBugs(bugs, () => 0).reduce((t, b) => t + b.minutes, 0);
    expect(interview.deadline - interview.startedAt).toBe(minutes * MINUTE);
    expect(
      interview.bugs.every((bug) => bug.code === null && bug.solvedAfter === null),
    ).toBe(true);
  });

  it('stays within the advertised range', () => {
    const { min, max } = budgetRange();
    for (const value of [0, 0.3, 0.7, 0.999]) {
      const interview = createInterview(0, () => value);
      const minutes = (interview.deadline - interview.startedAt) / MINUTE;
      expect(minutes).toBeGreaterThanOrEqual(min);
      expect(minutes).toBeLessThanOrEqual(max);
    }
  });
});

describe('recordCheck', () => {
  const bug = { id: 'x', code: null, bestPassed: null, total: null, solvedAfter: null };

  it('marks a bug solved the first time every test passes', () => {
    const partly = recordCheck(bug, 1, 2, 5000);
    expect(partly).toMatchObject({ bestPassed: 1, total: 2, solvedAfter: null });
    const solved = recordCheck(partly, 2, 2, 9000);
    expect(solved.solvedAfter).toBe(9000);
  });

  it('keeps the code that first passed, for the debrief', () => {
    const solved = recordCheck(bug, 2, 2, 4000, 'fixed code');
    expect(solved.solvedCode).toBe('fixed code');
    expect(recordCheck(solved, 2, 2, 6000, 'later edit').solvedCode).toBe('fixed code');
    expect(recordCheck(bug, 1, 2, 4000, 'not yet').solvedCode).toBeNull();
  });

  it('keeps a solved bug solved and its best score', () => {
    const solved = recordCheck(bug, 2, 2, 4000);
    const broken = recordCheck(solved, 0, 2, 8000);
    expect(broken).toMatchObject({ bestPassed: 2, solvedAfter: 4000 });
  });
});

describe('summarise', () => {
  it('caps the finish time at the deadline and drops the code', () => {
    const created = createInterview(0, () => 0);
    const interview = {
      ...created,
      bugs: created.bugs.map((bug) => ({ ...bug, code: 'secret' })),
    };
    const result = summarise(interview, interview.deadline + 50_000, 'time-up');
    expect(result.finishedAt).toBe(interview.deadline);
    expect(result.budget).toBe(interview.deadline);
    expect(result.bugs[0]).not.toHaveProperty('code');
  });
});

describe('nextUnsolved', () => {
  const make = (solved: boolean[]) =>
    solved.map((done, index) => ({
      id: String(index),
      code: null,
      bestPassed: null,
      total: null,
      solvedAfter: done ? 1 : null,
    }));

  it('moves forward and wraps around', () => {
    expect(nextUnsolved(make([false, true, false]), 0)).toBe(2);
    expect(nextUnsolved(make([false, true, true]), 2)).toBe(0);
  });

  it('returns -1 when everything is solved', () => {
    expect(nextUnsolved(make([true, true, true]), 1)).toBe(-1);
  });
});

describe('formatting', () => {
  it('formats a countdown, rounding up', () => {
    expect(formatClock(754_000)).toBe('12:34');
    expect(formatClock(59_001)).toBe('1:00');
    expect(formatClock(400)).toBe('0:01');
    expect(formatClock(-5)).toBe('0:00');
  });

  it('formats a duration in words', () => {
    expect(formatDuration(754_000)).toBe('12 min 34 s');
    expect(formatDuration(120_000)).toBe('2 min');
    expect(formatDuration(42_000)).toBe('42 s');
  });

  it('warns at five minutes, one minute and time up', () => {
    expect(timeWarning(6 * MINUTE)).toBe('');
    expect(timeWarning(5 * MINUTE)).toBe('Five minutes left.');
    expect(timeWarning(30_000)).toBe('One minute left.');
    expect(timeWarning(0)).toBe('Time is up.');
  });
});
