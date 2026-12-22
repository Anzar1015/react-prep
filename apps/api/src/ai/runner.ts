import type { TutorEvent } from '@reactprep/shared';
import type { Request, Response } from 'express';
import { requireUser } from '../auth/sessions.ts';
import { HttpError } from '../http/errors.ts';
import type { AiConfig } from './config.ts';
import {
  GeminiError,
  openGeminiStream,
  type FailureReason,
  type Turn,
  type Usage,
} from './gemini.ts';
import { refundQuestion, reserveQuestion } from './quota.ts';

export const BUSY = 'The AI is busy right now. Try again in a minute.';
export const UNAVAILABLE = 'The AI isn’t available right now. Try again later.';

export const messageFor = (reason: FailureReason) =>
  reason === 'busy'
    ? BUSY
    : reason === 'rejected'
      ? 'The AI couldn’t answer that. Try asking it another way.'
      : UNAVAILABLE;

/** One question to the model, on behalf of one learner. */
export interface AiCall {
  /** Aborts when the learner leaves or the time limit passes. */
  signal: AbortSignal;
  /** Questions the learner has left today, this one counted. */
  remaining: number;
  /** Starts a streamed answer from Gemini. */
  open: (system: string, turns: Turn[]) => Promise<AsyncGenerator<string, Usage>>;
  /** Set by the work: token counts, for the logs. */
  usage: Usage;
  /** Set by the work when the answer failed after it began streaming. */
  failure?: GeminiError;
  /** Set with `failure` when the learner got nothing, so the question is given back. */
  refund?: boolean;
}

const asGeminiError = (error: unknown) =>
  error instanceof GeminiError ? error : new GeminiError('failed', 'Timed out.');

/**
 * Runs AI work for the signed-in learner with the rules every AI feature
 * shares: one answer at a time, the daily limits, questions given back when
 * the model fails, the model call cancelled when the learner leaves, and logs
 * with counts but never content.
 *
 * Failures before the work responds become JSON errors; once it streams, the
 * work reports failures in the stream and records them on the call.
 */
export function createAiRunner(config: AiConfig | undefined) {
  const answering = new Set<string>();

  return async function run(
    req: Request,
    res: Response,
    meta: { feature: string; exerciseId: string },
    work: (call: AiCall, config: AiConfig) => Promise<void>,
  ) {
    const userId = String(requireUser(req)._id);
    if (!config) throw new HttpError(503, 'unavailable', UNAVAILABLE);
    if (answering.has(userId)) {
      throw new HttpError(429, 'rate_limited', 'Wait for the current answer to finish.');
    }

    answering.add(userId);
    const started = Date.now();
    const stop = new AbortController();
    res.on('close', () => {
      if (!res.writableFinished) stop.abort();
    });
    const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(config.timeoutMs)]);
    const call: AiCall = {
      signal,
      remaining: 0,
      usage: {},
      open: (system, turns) =>
        openGeminiStream({
          apiKey: config.apiKey,
          model: config.model,
          system,
          turns,
          maxOutputTokens: config.maxOutputTokens,
          signal,
          fetch: config.fetch,
        }),
    };
    let outcome = 'answered';

    try {
      const reservation = await reserveQuestion(userId, config.limits);
      if (!reservation.ok) {
        outcome = `limit_${reservation.limit}`;
        throw reservation.limit === 'user'
          ? new HttpError(
              429,
              'rate_limited',
              `You’ve used all ${config.limits.perUser} of today’s AI questions. More tomorrow.`,
            )
          : new HttpError(503, 'unavailable', BUSY);
      }
      call.remaining = reservation.remaining;

      try {
        await work(call, config);
      } catch (error) {
        if (stop.signal.aborted) {
          outcome = 'cancelled';
          return;
        }
        call.failure = asGeminiError(error);
        call.refund = true;
      }

      if (call.failure) {
        outcome = `failed_${call.failure.reason}`;
        if (call.refund) await refundQuestion(userId, reservation.day);
        if (!res.headersSent) {
          throw new HttpError(503, 'unavailable', messageFor(call.failure.reason));
        }
      } else if (stop.signal.aborted) {
        outcome = 'cancelled';
      }
    } finally {
      answering.delete(userId);
      const { failure } = call;
      const misconfigured = failure?.reason === 'misconfigured';
      (misconfigured ? req.log.error : req.log.info).call(
        req.log,
        {
          ai: {
            feature: meta.feature,
            model: config.model,
            exerciseId: meta.exerciseId,
            outcome,
            ms: Date.now() - started,
            ...(failure && {
              status: failure.status,
              providerCode: failure.providerCode,
            }),
            ...call.usage,
          },
        },
        misconfigured
          ? 'Gemini rejected the API key or model; check GEMINI_API_KEY and AI_MODEL'
          : 'AI request',
      );
    }
  };
}

/** Sends a streamed answer to the browser as server-sent events. */
export async function streamAnswer(
  call: AiCall,
  res: Response,
  system: string,
  turns: Turn[],
) {
  const stream = await call.open(system, turns);
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store, no-transform',
    // Stops nginx-style proxies from holding the answer back until it's done.
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  const send = (event: TutorEvent) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  let answered = false;
  try {
    for (;;) {
      const next = await stream.next();
      if (next.done) {
        call.usage = next.value;
        break;
      }
      answered = true;
      send({ type: 'delta', text: next.value });
    }
    if (!answered) throw new GeminiError('rejected', 'Empty answer.');
    send({ type: 'done', remaining: call.remaining });
  } catch (error) {
    if (call.signal.aborted && res.destroyed) throw error;
    call.failure = asGeminiError(error);
    // Half an answer still used Gemini's quota; no answer at all is on us.
    call.refund = !answered;
    send({ type: 'error', message: messageFor(call.failure.reason) });
  }
  res.end();
}

/** The first JSON object in a model's answer, which may come wrapped in prose or fences. */
export function extractJson(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return undefined;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

/**
 * Asks for a JSON answer and reads it with `read`, which returns null when
 * the answer doesn't fit. A second attempt covers the occasional malformed
 * answer; it costs Gemini quota but not the learner's.
 */
export async function answerAsJson<T>(
  call: AiCall,
  system: string,
  turns: Turn[],
  read: (value: unknown) => T | null,
): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const stream = await call.open(system, turns);
    let text = '';
    for (;;) {
      const next = await stream.next();
      if (next.done) {
        call.usage = sumUsage(call.usage, next.value);
        break;
      }
      text += next.value;
    }
    const result = read(extractJson(text));
    if (result !== null) return result;
  }
  throw new GeminiError('rejected', 'The answer wasn’t in the expected shape.');
}

function sumUsage(a: Usage, b: Usage): Usage {
  const add = (x?: number, y?: number) =>
    x === undefined && y === undefined ? undefined : (x ?? 0) + (y ?? 0);
  return {
    inputTokens: add(a.inputTokens, b.inputTokens),
    outputTokens: add(a.outputTokens, b.outputTokens),
    thoughtTokens: add(a.thoughtTokens, b.thoughtTokens),
    finish: b.finish,
  };
}
