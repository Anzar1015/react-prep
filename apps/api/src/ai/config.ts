import type { Env } from '../config/env.ts';
import type { DailyLimits } from './quota.ts';

export interface AiConfig {
  apiKey: string;
  model: string;
  limits: DailyLimits;
  /** Questions per learner per minute, on top of the daily limit. */
  perMinute: number;
  /** Longest an answer may take, start to finish. */
  timeoutMs: number;
  /** Thinking counts towards it, so leave room beyond the ~150 words asked for. */
  maxOutputTokens: number;
  /** Replaced in tests, to stand in for Gemini. */
  fetch?: typeof fetch;
}

/** The AI tutor's settings, or undefined when no key is configured. */
export function aiConfigFromEnv(
  env: Pick<
    Env,
    'GEMINI_API_KEY' | 'AI_MODEL' | 'AI_DAILY_LIMIT_PER_USER' | 'AI_DAILY_LIMIT_GLOBAL'
  >,
): AiConfig | undefined {
  if (!env.GEMINI_API_KEY) return undefined;
  return {
    apiKey: env.GEMINI_API_KEY,
    model: env.AI_MODEL,
    limits: { perUser: env.AI_DAILY_LIMIT_PER_USER, global: env.AI_DAILY_LIMIT_GLOBAL },
    perMinute: 6,
    timeoutMs: 60_000,
    maxOutputTokens: 2_048,
  };
}
