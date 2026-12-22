import { z } from 'zod';

import { exerciseIdSchema } from './learner.ts';
import { COACH_LIMITS as L } from './limits.ts';

const text = (max: number) => z.string().max(max);
const line = z.string().trim().min(1);

/** POST /api/ai/review: a review of code that passes every test. */
export const codeReviewRequestSchema = z.object({
  exerciseId: exerciseIdSchema,
  context: z.object({
    title: text(L.titleLength),
    brief: text(L.briefLength),
    code: text(L.codeLength).min(1),
    /** The reference solution, for comparison. The learner has already solved it. */
    solution: text(L.codeLength),
  }),
});

export const codeReviewSchema = z.object({
  summary: line.max(600),
  strengths: z.array(line.max(300)).max(3),
  suggestions: z
    .array(
      z.object({
        title: line.max(120),
        detail: line.max(600),
        /** A short illustration, never the whole component. */
        snippet: z.string().max(600).optional(),
      }),
    )
    .max(4),
});

export const interviewerMessageSchema = z.object({
  role: z.enum(['interviewer', 'candidate']),
  text: z.string().trim().min(1, 'Write an answer first.').max(L.messageLength),
});

/** The interview debrief: the bug, how it shipped, and how the candidate fixed it. */
export const debriefRequestSchema = z.object({
  exerciseId: exerciseIdSchema,
  context: z.object({
    title: text(L.titleLength),
    brief: text(L.briefLength),
    starter: text(L.codeLength),
    solution: text(L.codeLength),
    code: text(L.codeLength).min(1),
    /** How long into the interview the bug was fixed, in ms. */
    solvedAfter: z.number().int().nonnegative(),
  }),
  messages: z
    .array(interviewerMessageSchema)
    .min(2)
    .max(L.debriefAnswers * 2)
    .refine(
      (messages) =>
        messages.every(
          (message, index) =>
            message.role === (index % 2 === 0 ? 'interviewer' : 'candidate'),
        ),
      { message: 'The interviewer and the candidate take turns, interviewer first.' },
    )
    .refine((messages) => messages.at(-1)?.role === 'candidate', {
      message: 'The last message must be the candidate’s answer.',
    }),
});

export const interviewAssessmentSchema = z.object({
  /** How well the candidate explained the fix, 1 (not at all) to 5 (excellent). */
  score: z.number().int().min(1).max(5),
  /** Whether they named the actual cause of the bug. */
  rootCause: z.enum(['clear', 'partial', 'missing']),
  summary: line.max(600),
  strengths: z.array(line.max(300)).max(3),
  improvements: z.array(line.max(300)).max(3),
});

/** Every AI answer that isn't streamed carries how many questions are left today. */
export const withRemaining = <T extends z.ZodType>(schema: T) =>
  z.object({ result: schema, remaining: z.number().int().nonnegative() });

export type CodeReviewRequest = z.infer<typeof codeReviewRequestSchema>;
export type CodeReview = z.infer<typeof codeReviewSchema>;
export type InterviewerMessage = z.infer<typeof interviewerMessageSchema>;
export type DebriefRequest = z.infer<typeof debriefRequestSchema>;
export type InterviewAssessment = z.infer<typeof interviewAssessmentSchema>;
export interface AiResult<T> {
  result: T;
  remaining: number;
}
