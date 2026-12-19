import { tutorRequestSchema, type AiStatus, type TutorEvent } from '@reactprep/shared';
import { Router, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireUser } from '../auth/sessions.ts';
import { HttpError } from '../http/errors.ts';
import { parseInput } from '../http/validate.ts';
import type { AiConfig } from './config.ts';
import {
  GeminiError,
  openGeminiStream,
  type FailureReason,
  type Usage,
} from './gemini.ts';
import { buildTurns, TUTOR_SYSTEM_PROMPT } from './prompt.ts';
import { questionsLeft, refundQuestion, reserveQuestion } from './quota.ts';

const BUSY = 'The tutor is busy right now. Try again in a minute.';
const UNAVAILABLE = 'The tutor isn’t available right now. Try again later.';

const messageFor = (reason: FailureReason) =>
  reason === 'busy'
    ? BUSY
    : reason === 'rejected'
      ? 'The tutor couldn’t take that question. Try asking it another way.'
      : UNAVAILABLE;

function startEventStream(res: Response) {
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store, no-transform',
    // Stops nginx-style proxies from holding the answer back until it's done.
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  return (event: TutorEvent) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };
}

/** The AI tutor, for signed-in learners only. */
export function aiRouter(config: AiConfig | undefined) {
  const router = Router();
  // One answer at a time per learner, on this server.
  const answering = new Set<string>();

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

  const perMinute = rateLimit({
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
  });

  router.post('/tutor', perMinute, async (req, res) => {
    const userId = String(requireUser(req)._id);
    if (!config) throw new HttpError(503, 'unavailable', UNAVAILABLE);
    const input = parseInput(tutorRequestSchema, req.body);
    if (answering.has(userId)) {
      throw new HttpError(429, 'rate_limited', 'Wait for the tutor to finish answering.');
    }

    answering.add(userId);
    const started = Date.now();
    const stop = new AbortController();
    res.on('close', () => {
      if (!res.writableFinished) stop.abort();
    });
    let outcome = 'answered';
    let usage: Usage = {};
    let failure: GeminiError | undefined;

    try {
      const reservation = await reserveQuestion(userId, config.limits);
      if (!reservation.ok) {
        outcome = `limit_${reservation.limit}`;
        throw reservation.limit === 'user'
          ? new HttpError(
              429,
              'rate_limited',
              `You’ve asked all ${config.limits.perUser} of today’s questions. More tomorrow.`,
            )
          : new HttpError(503, 'unavailable', BUSY);
      }

      let stream: AsyncGenerator<string, Usage>;
      try {
        stream = await openGeminiStream({
          apiKey: config.apiKey,
          model: config.model,
          system: TUTOR_SYSTEM_PROMPT,
          turns: buildTurns(input),
          maxOutputTokens: config.maxOutputTokens,
          signal: AbortSignal.any([stop.signal, AbortSignal.timeout(config.timeoutMs)]),
          fetch: config.fetch,
        });
      } catch (error) {
        if (stop.signal.aborted) {
          outcome = 'cancelled';
          return;
        }
        await refundQuestion(userId, reservation.day);
        failure =
          error instanceof GeminiError ? error : new GeminiError('failed', 'timeout');
        outcome = `failed_${failure.reason}`;
        throw new HttpError(503, 'unavailable', messageFor(failure.reason));
      }

      const send = startEventStream(res);
      let answered = false;
      try {
        for (;;) {
          const next = await stream.next();
          if (next.done) {
            usage = next.value;
            break;
          }
          answered = true;
          send({ type: 'delta', text: next.value });
        }
        if (!answered) throw new GeminiError('rejected', 'Empty answer.');
        send({ type: 'done', remaining: reservation.remaining });
      } catch (error) {
        if (stop.signal.aborted) {
          outcome = 'cancelled';
          return;
        }
        failure =
          error instanceof GeminiError ? error : new GeminiError('failed', 'timeout');
        outcome = `failed_${failure.reason}`;
        // Half an answer still used Gemini's quota; no answer at all is on us.
        if (!answered) await refundQuestion(userId, reservation.day);
        send({ type: 'error', message: messageFor(failure.reason) });
      }
      res.end();
    } finally {
      answering.delete(userId);
      // What the learner asked and the tutor said never reach the logs.
      const log = failure?.reason === 'misconfigured' ? req.log.error : req.log.info;
      log.call(
        req.log,
        {
          tutor: {
            model: config.model,
            exerciseId: input.exerciseId,
            outcome,
            ms: Date.now() - started,
            ...(failure && {
              status: failure.status,
              providerCode: failure.providerCode,
            }),
            ...usage,
          },
        },
        failure?.reason === 'misconfigured'
          ? 'Gemini rejected the API key or model; check GEMINI_API_KEY and AI_MODEL'
          : 'Tutor question',
      );
    }
  });

  return router;
}
