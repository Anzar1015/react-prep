import { z } from 'zod';

import { LEARNER_LIMITS } from './limits.ts';

export const exerciseIdSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]{0,79}$/, 'Not an exercise id.');

/** What an exercise's app saved with localStorage. */
export const storageSnapshotSchema = z
  .record(z.string().max(200), z.string().max(LEARNER_LIMITS.storageValueLength))
  .refine((items) => Object.keys(items).length <= LEARNER_LIMITS.storageKeys, {
    message: `At most ${LEARNER_LIMITS.storageKeys} saved items.`,
  });

export const draftSchema = z.object({
  /** The learner's code, or null for the starter code. */
  code: z.string().max(LEARNER_LIMITS.codeLength).nullable(),
  storage: storageSnapshotSchema.nullable(),
  /** When it last changed, in ms since the epoch. The newest version wins. */
  updatedAt: z.number().int().nonnegative(),
});

const count = z.number().int().nonnegative();

export const interviewResultSchema = z.object({
  id: z.string().min(1).max(100),
  startedAt: count,
  finishedAt: count,
  budget: count,
  reason: z.enum(['finished', 'time-up']),
  bugs: z
    .array(
      z.object({
        id: exerciseIdSchema,
        bestPassed: count.nullable(),
        total: count.nullable(),
        solvedAfter: z.number().nonnegative().nullable(),
      }),
    )
    .min(1)
    .max(10),
});

/** Everything the app keeps for a learner, as the server sends it back. */
export const learnerSnapshotSchema = z.object({
  /** Solved exercises, oldest first. */
  completed: z.array(exerciseIdSchema).max(LEARNER_LIMITS.completed),
  drafts: z
    .record(exerciseIdSchema, draftSchema)
    .refine((drafts) => Object.keys(drafts).length <= LEARNER_LIMITS.drafts, {
      message: `At most ${LEARNER_LIMITS.drafts} drafts.`,
    }),
  /** Newest first. */
  interviews: z.array(interviewResultSchema).max(LEARNER_LIMITS.interviews),
});

export type StorageSnapshot = z.infer<typeof storageSnapshotSchema>;
export type Draft = z.infer<typeof draftSchema>;
export type InterviewResultRecord = z.infer<typeof interviewResultSchema>;
export type LearnerSnapshot = z.infer<typeof learnerSnapshotSchema>;
