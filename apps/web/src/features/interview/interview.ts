import { bugs } from '@/content/bugs';
import type { Bug, Difficulty } from '@/content/types';

export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];
export const MINUTE = 60_000;

/** One bug inside an interview, as the learner left it. */
export interface InterviewBug {
  id: string;
  /** The learner's code, or null while it is still the starter. */
  code: string | null;
  /** Most tests passed in any check, or null before the first check. */
  bestPassed: number | null;
  total: number | null;
  /** When every test first passed, in ms since the interview started. */
  solvedAfter: number | null;
  /** The code that first passed every test, for the debrief afterwards. */
  solvedCode?: string | null;
}

export interface ActiveInterview {
  id: string;
  startedAt: number;
  deadline: number;
  bugs: InterviewBug[];
  /** Index of the bug on screen. */
  current: number;
}

export type FinishReason = 'finished' | 'time-up';

export interface InterviewResult {
  id: string;
  startedAt: number;
  finishedAt: number;
  budget: number;
  reason: FinishReason;
  bugs: Omit<InterviewBug, 'code' | 'solvedCode'>[];
}

type Random = () => number;

const pick = <T>(items: T[], random: Random): T => {
  const item = items[Math.floor(random() * items.length)];
  if (item === undefined) throw new Error('Cannot pick from an empty list.');
  return item;
};

/** One random bug of each difficulty, easiest first. */
export function pickInterviewBugs(
  pool: Bug[] = bugs,
  random: Random = Math.random,
): Bug[] {
  return DIFFICULTIES.map((difficulty) =>
    pick(
      pool.filter((bug) => bug.difficulty === difficulty),
      random,
    ),
  );
}

/** The shortest and longest an interview can be, in minutes. */
export function budgetRange(pool: Bug[] = bugs) {
  const minutes = DIFFICULTIES.map((difficulty) =>
    pool.filter((bug) => bug.difficulty === difficulty).map((bug) => bug.minutes),
  );
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  return {
    min: sum(minutes.map((values) => Math.min(...values))),
    max: sum(minutes.map((values) => Math.max(...values))),
  };
}

export function createInterview(
  now: number,
  random: Random = Math.random,
  pool: Bug[] = bugs,
): ActiveInterview {
  const picked = pickInterviewBugs(pool, random);
  const budget = picked.reduce((total, bug) => total + bug.minutes, 0) * MINUTE;
  return {
    id: `${now.toString(36)}${Math.floor(random() * 1e6).toString(36)}`,
    startedAt: now,
    deadline: now + budget,
    current: 0,
    bugs: picked.map((bug) => ({
      id: bug.id,
      code: null,
      bestPassed: null,
      total: null,
      solvedAfter: null,
    })),
  };
}

/** Records one check. A bug stays solved once it has been. */
export function recordCheck(
  bug: InterviewBug,
  passed: number,
  total: number,
  elapsed: number,
  code?: string,
): InterviewBug {
  const solvesNow = bug.solvedAfter === null && passed === total;
  return {
    ...bug,
    bestPassed: Math.max(bug.bestPassed ?? 0, passed),
    total,
    solvedAfter: bug.solvedAfter ?? (passed === total ? elapsed : null),
    solvedCode: solvesNow ? (code ?? null) : (bug.solvedCode ?? null),
  };
}

export function summarise(
  interview: ActiveInterview,
  finishedAt: number,
  reason: FinishReason,
): InterviewResult {
  return {
    id: interview.id,
    startedAt: interview.startedAt,
    finishedAt: Math.min(finishedAt, interview.deadline),
    budget: interview.deadline - interview.startedAt,
    reason,
    // Everything but the code, which can be large and isn't shown afterwards.
    bugs: interview.bugs.map(({ id, bestPassed, total, solvedAfter }) => ({
      id,
      bestPassed,
      total,
      solvedAfter,
    })),
  };
}

export const solvedCount = (items: { solvedAfter: number | null }[]) =>
  items.filter((bug) => bug.solvedAfter !== null).length;

/** The next unsolved bug after `from`, wrapping around, or -1 when all are solved. */
export function nextUnsolved(items: InterviewBug[], from: number) {
  for (let step = 1; step <= items.length; step++) {
    const index = (from + step) % items.length;
    if (items[index]?.solvedAfter === null) return index;
  }
  return -1;
}

/** 754_000 → "12:34". Rounds up, so a clock never shows 0:00 with time left. */
export function formatClock(ms: number) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/** 754_000 → "12 min 34 s", for reading rather than for a ticking clock. */
export function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds} s`;
  return seconds === 0 ? `${minutes} min` : `${minutes} min ${seconds} s`;
}

/** A spoken warning when the clock crosses five minutes and one minute. */
export function timeWarning(remaining: number) {
  if (remaining <= 0) return 'Time is up.';
  if (remaining <= MINUTE) return 'One minute left.';
  if (remaining <= 5 * MINUTE) return 'Five minutes left.';
  return '';
}
