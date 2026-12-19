import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TestResult } from '@/sandbox/protocol';
import { useInterviewHistory, useInterviewStore } from './interviewStore';

const results = (passed: number, total: number): TestResult[] =>
  Array.from({ length: total }, (_, index) => ({
    name: `Test ${index}`,
    passed: index < passed,
  }));

afterEach(() => {
  vi.useRealTimers();
  useInterviewStore.setState({ active: null });
  useInterviewHistory.setState({ results: [] });
  sessionStorage.clear();
  localStorage.clear();
});

describe('interview store', () => {
  it('records checks and finishes into the history', () => {
    const { start, recordResults, finish } = useInterviewStore.getState();
    start();
    recordResults(0, results(1, 3));
    recordResults(0, results(3, 3));
    const result = finish('finished');

    expect(result?.bugs[0]).toMatchObject({ bestPassed: 3, total: 3 });
    expect(result?.bugs[0]?.solvedAfter).not.toBeNull();
    expect(useInterviewStore.getState().active).toBeNull();
    expect(useInterviewHistory.getState().results[0]?.id).toBe(result?.id);
    expect(finish('finished'), 'Finishing twice does nothing').toBeNull();
  });

  it('ignores checks that finish after the deadline', () => {
    vi.useFakeTimers();
    const interview = useInterviewStore.getState().start();
    vi.setSystemTime(interview.deadline + 1000);
    useInterviewStore.getState().recordResults(0, results(2, 2));
    expect(useInterviewStore.getState().active?.bugs[0]?.solvedAfter).toBeNull();
  });

  it('keeps the ten most recent results', () => {
    for (let i = 0; i < 12; i++) {
      useInterviewStore.getState().start();
      useInterviewStore.getState().finish('finished');
    }
    expect(useInterviewHistory.getState().results).toHaveLength(10);
  });

  it('drops saved data that does not have the right shape', async () => {
    sessionStorage.setItem(
      'reactprep:interview',
      JSON.stringify({ state: { active: { id: 1, bugs: 'nope' } }, version: 1 }),
    );
    localStorage.setItem(
      'reactprep:interviews',
      JSON.stringify({
        state: { results: [{ id: 'ok-shape?', bugs: [] }, 'junk'] },
        version: 1,
      }),
    );
    await useInterviewStore.persist.rehydrate();
    await useInterviewHistory.persist.rehydrate();
    expect(useInterviewStore.getState().active).toBeNull();
    expect(useInterviewHistory.getState().results).toEqual([]);
  });
});
