import { z } from 'zod';

import { exerciseIdSchema } from './learner.ts';
import { TUTOR_LIMITS as L } from './limits.ts';

const text = (max: number) => z.string().max(max);

export const tutorMessageSchema = z.object({
  role: z.enum(['learner', 'tutor']),
  text: z.string().trim().min(1, 'Write a question first.').max(L.messageLength),
});

/** What the tutor sees of the exercise: the lesson, the learner's code and how it's doing. */
export const tutorContextSchema = z.object({
  title: text(L.titleLength),
  brief: text(L.briefLength),
  /** The hints the learner has already opened, and no others. */
  hints: z.array(text(L.hintLength)).max(L.hints),
  code: text(L.codeLength),
  /** The last check run, if there was one since the code last changed. */
  tests: z
    .array(
      z.object({
        name: text(L.testMessageLength),
        passed: z.boolean(),
        message: text(L.testMessageLength).optional(),
      }),
    )
    .max(L.tests)
    .nullable(),
  console: z
    .array(
      z.object({
        level: z.enum(['log', 'info', 'warn', 'error']),
        text: text(L.consoleLineLength),
      }),
    )
    .max(L.consoleLines),
  /** A compile or runtime error from the preview. */
  error: text(L.errorLength).nullable(),
});

/** POST /api/ai/tutor */
export const tutorRequestSchema = z.object({
  exerciseId: exerciseIdSchema,
  context: tutorContextSchema,
  messages: z
    .array(tutorMessageSchema)
    .min(1)
    .max(L.messages)
    .refine((messages) => messages.at(-1)?.role === 'learner', {
      message: 'The last message must be the learner’s question.',
    }),
});

/** GET /api/ai/status, for the signed-in learner. */
export const aiStatusSchema = z.object({
  /** Whether this server has an AI model configured at all. */
  enabled: z.boolean(),
  /** Questions per day, and how many are left today (UTC). */
  limit: z.number().int().nonnegative(),
  remaining: z.number().int().nonnegative(),
});

/**
 * The tutor answers as server-sent events, one JSON object per `data:` line.
 * Errors before the answer starts come back as ordinary JSON error responses.
 */
export const tutorEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('delta'), text: z.string() }),
  z.object({ type: z.literal('done'), remaining: z.number().int().nonnegative() }),
  z.object({ type: z.literal('error'), message: z.string() }),
]);

export type TutorMessage = z.infer<typeof tutorMessageSchema>;
export type TutorContext = z.infer<typeof tutorContextSchema>;
export type TutorRequest = z.infer<typeof tutorRequestSchema>;
export type AiStatus = z.infer<typeof aiStatusSchema>;
export type TutorEvent = z.infer<typeof tutorEventSchema>;
