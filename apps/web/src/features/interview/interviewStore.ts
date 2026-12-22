import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { TestResult } from '@/sandbox/protocol';
import {
  createInterview,
  recordCheck,
  summarise,
  type ActiveInterview,
  type FinishReason,
  type InterviewResult,
} from './interview';

const HISTORY_LIMIT = 10;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isNumberOrNull = (value: unknown) => value === null || typeof value === 'number';

/** Saved data can be edited by hand or come from an older version. */
function isInterviewBug(value: unknown) {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    isNumberOrNull(value.bestPassed) &&
    isNumberOrNull(value.total) &&
    isNumberOrNull(value.solvedAfter)
  );
}

function readActive(value: unknown): ActiveInterview | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.startedAt !== 'number' ||
    typeof value.deadline !== 'number' ||
    typeof value.current !== 'number' ||
    !Array.isArray(value.bugs) ||
    !value.bugs.every(isInterviewBug) ||
    !value.bugs.every(
      (bug: Record<string, unknown>) =>
        (bug.code === null || typeof bug.code === 'string') &&
        (bug.solvedCode === undefined ||
          bug.solvedCode === null ||
          typeof bug.solvedCode === 'string'),
    )
  ) {
    return null;
  }
  return value as unknown as ActiveInterview;
}

function readHistory(value: unknown): InterviewResult[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (result): result is InterviewResult =>
      isRecord(result) &&
      typeof result.id === 'string' &&
      typeof result.startedAt === 'number' &&
      typeof result.finishedAt === 'number' &&
      typeof result.budget === 'number' &&
      (result.reason === 'finished' || result.reason === 'time-up') &&
      Array.isArray(result.bugs) &&
      result.bugs.every(isInterviewBug),
  );
}

interface ActiveState {
  active: ActiveInterview | null;
  start: () => ActiveInterview;
  select: (index: number) => void;
  saveCode: (index: number, code: string | null) => void;
  recordResults: (index: number, results: TestResult[], code?: string) => void;
  /** Ends the interview and returns its result, or null if none is running. */
  finish: (reason: FinishReason) => InterviewResult | null;
}

/**
 * The interview in progress. Kept per tab, and by deadline rather than by a
 * running timer, so a reload neither pauses nor resets the clock.
 */
export const useInterviewStore = create<ActiveState>()(
  persist(
    (set, get) => {
      const updateBug = (
        index: number,
        update: (
          bug: ActiveInterview['bugs'][number],
          interview: ActiveInterview,
        ) => ActiveInterview['bugs'][number],
      ) => {
        const { active } = get();
        const bug = active?.bugs[index];
        if (!active || !bug) return;
        set({
          active: {
            ...active,
            bugs: active.bugs.map((item, i) =>
              i === index ? update(bug, active) : item,
            ),
          },
        });
      };

      return {
        active: null,
        start: () => {
          const interview = createInterview(Date.now());
          set({ active: interview });
          return interview;
        },
        select: (index) => {
          const { active } = get();
          if (active && index >= 0 && index < active.bugs.length) {
            set({ active: { ...active, current: index } });
          }
        },
        saveCode: (index, code) => {
          updateBug(index, (bug) => ({ ...bug, code }));
        },
        recordResults: (index, results, code) => {
          // Checks that finish after the deadline don't count.
          if (Date.now() > (get().active?.deadline ?? 0)) return;
          const passed = results.filter((result) => result.passed).length;
          updateBug(index, (bug, interview) =>
            recordCheck(
              bug,
              passed,
              results.length,
              Date.now() - interview.startedAt,
              code,
            ),
          );
        },
        finish: (reason) => {
          const { active } = get();
          if (!active) return null;
          const result = summarise(active, Date.now(), reason);
          useInterviewHistory.getState().add(result);
          set({ active: null });
          return result;
        },
      };
    },
    {
      name: 'reactprep:interview',
      version: 1,
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ active }) => ({ active }),
      merge: (saved, current) => ({
        ...current,
        active: isRecord(saved) ? readActive(saved.active) : null,
      }),
    },
  ),
);

interface HistoryState {
  /** Newest first. */
  results: InterviewResult[];
  add: (result: InterviewResult) => void;
}

/** Finished interviews, kept on this device. */
export const useInterviewHistory = create<HistoryState>()(
  persist(
    (set) => ({
      results: [],
      add: (result) => {
        set(({ results }) => ({
          results: [result, ...results.filter(({ id }) => id !== result.id)].slice(
            0,
            HISTORY_LIMIT,
          ),
        }));
      },
    }),
    {
      name: 'reactprep:interviews',
      version: 1,
      partialize: ({ results }) => ({ results }),
      merge: (saved, current) => ({
        ...current,
        results: isRecord(saved) ? readHistory(saved.results) : [],
      }),
    },
  ),
);
