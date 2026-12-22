import {
  codeReviewRequestSchema,
  COACH_LIMITS,
  debriefRequestSchema,
  tutorRequestSchema,
  type AiResult,
  type AiStatus,
  type CodeReview,
  type InterviewAssessment,
} from '@reactprep/shared';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireUser } from '../auth/sessions.ts';
import { HttpError } from '../http/errors.ts';
import { parseInput } from '../http/validate.ts';
import {
  debriefTurns,
  DEBRIEF_ASSESSMENT_PROMPT,
  DEBRIEF_FOLLOW_UP_PROMPT,
  REVIEW_SYSTEM_PROMPT,
  reviewTurns,
} from './coachPrompts.ts';
import type { AiConfig } from './config.ts';
import { buildTurns, TUTOR_SYSTEM_PROMPT } from './prompt.ts';
import { questionsLeft } from './quota.ts';
import { readAssessment, readCodeReview } from './readers.ts';
import { answerAsJson, createAiRunner, streamAnswer } from './runner.ts';

/** The AI features, for signed-in learners only. They share one daily limit. */
export function aiRouter(config: AiConfig | undefined) {
  const router = Router();
  const run = createAiRunner(config);

  router.use((req, res, next) => {
    requireUser(req);
    res.set('Cache-Control', 'no-store');
    next();
  });

  router.get('/status', async (req, res) => {
    const userId = String(requireUser(req)._id);
    const body: AiStatus = config
      ? {
          enabled: true,
          limit: config.limits.perUser,
          remaining: await questionsLeft(userId, config.limits),
        }
      : { enabled: false, limit: 0, remaining: 0 };
    res.json(body);
  });

  router.use(
    rateLimit({
      windowMs: 60_000,
      limit: config?.perMinute ?? 6,
      keyGenerator: (req) => String(requireUser(req)._id),
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (_req, _res, next) => {
        next(
          new HttpError(429, 'rate_limited', 'That’s a lot of questions. Wait a minute.'),
        );
      },
    }),
  );

  /** Hints about the open exercise, streamed. */
  router.post('/tutor', async (req, res) => {
    const input = parseInput(tutorRequestSchema, req.body);
    await run(req, res, { feature: 'tutor', exerciseId: input.exerciseId }, (call) =>
      streamAnswer(call, res, TUTOR_SYSTEM_PROMPT, buildTurns(input)),
    );
  });

  /** A review of code that passes every test. */
  router.post('/review', async (req, res) => {
    const input = parseInput(codeReviewRequestSchema, req.body);
    await run(
      req,
      res,
      { feature: 'review', exerciseId: input.exerciseId },
      async (call) => {
        const result = await answerAsJson(
          call,
          REVIEW_SYSTEM_PROMPT,
          reviewTurns(input.context),
          readCodeReview,
        );
        const body: AiResult<CodeReview> = { result, remaining: call.remaining };
        res.json(body);
      },
    );
  });

  /** The interviewer's next question about the candidate's fix, streamed. */
  router.post('/debrief/reply', async (req, res) => {
    const input = parseInput(debriefRequestSchema, req.body);
    if (input.messages.length >= COACH_LIMITS.debriefAnswers * 2) {
      throw new HttpError(
        400,
        'bad_request',
        'That was the last answer. Ask for the assessment instead.',
      );
    }
    await run(req, res, { feature: 'debrief', exerciseId: input.exerciseId }, (call) =>
      streamAnswer(call, res, DEBRIEF_FOLLOW_UP_PROMPT, debriefTurns(input)),
    );
  });

  /** The interviewer's verdict on how well the candidate explained the fix. */
  router.post('/debrief/assess', async (req, res) => {
    const input = parseInput(debriefRequestSchema, req.body);
    await run(
      req,
      res,
      { feature: 'assessment', exerciseId: input.exerciseId },
      async (call) => {
        const result = await answerAsJson(
          call,
          DEBRIEF_ASSESSMENT_PROMPT,
          debriefTurns(input),
          readAssessment,
        );
        const body: AiResult<InterviewAssessment> = { result, remaining: call.remaining };
        res.json(body);
      },
    );
  });

  return router;
}
