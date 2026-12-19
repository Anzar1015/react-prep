import type { ExerciseSession } from '@/features/workspace/useExerciseSession';

/** Just enough of an open exercise for the tutor. */
export function testSession(overrides: Record<string, unknown> = {}): ExerciseSession {
  return {
    exercise: { id: 'stuck-at-zero', title: 'Stuck at zero' },
    content: {
      brief: 'Make the like button count.',
      hints: ['First hint.', 'Second hint.'],
    },
    mode: 'practice',
    code: 'let likes = 0;',
    hintsShown: 1,
    check: { status: 'idle' },
    preview: { consoleEntries: [], error: null },
    ...overrides,
  } as unknown as ExerciseSession;
}
