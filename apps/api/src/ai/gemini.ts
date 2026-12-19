import { readSse } from './sse.ts';

/** Gemini's Interactions API, streamed as server-sent events. */
export const GEMINI_INTERACTIONS_URL =
  'https://generativelanguage.googleapis.com/v1beta/interactions?alt=sse';
const API_REVISION = '2026-05-20';

export interface Turn {
  role: 'user' | 'model';
  text: string;
}

export interface GeminiRequest {
  apiKey: string;
  model: string;
  system: string;
  turns: Turn[];
  maxOutputTokens: number;
  signal: AbortSignal;
  fetch?: typeof fetch;
}

export interface Usage {
  inputTokens?: number;
  outputTokens?: number;
  thoughtTokens?: number;
  /** How the interaction ended, as Gemini reports it, such as `completed`. */
  finish?: string;
}

/**
 * - busy: rate limited or out of quota; try again later
 * - rejected: Gemini refused the request itself
 * - misconfigured: the key or model is wrong; an operator must fix it
 * - failed: anything else on Gemini's side, or the network
 */
export type FailureReason = 'busy' | 'rejected' | 'misconfigured' | 'failed';

export class GeminiError extends Error {
  readonly reason: FailureReason;
  /** Gemini's own status and error code, for the logs. */
  readonly status?: number;
  readonly providerCode?: string;

  constructor(
    reason: FailureReason,
    message: string,
    details: { status?: number; providerCode?: string } = {},
  ) {
    super(message);
    this.name = 'GeminiError';
    this.reason = reason;
    this.status = details.status;
    this.providerCode = details.providerCode;
  }
}

function reasonFor(status: number): FailureReason {
  if (status === 429) return 'busy';
  if (status === 401 || status === 403 || status === 404) return 'misconfigured';
  if (status === 400 || status === 413) return 'rejected';
  return 'failed';
}

function errorCode(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null || !('error' in body)) return undefined;
  const { error } = body as { error: unknown };
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
  return String((error as { code: unknown }).code);
}

/** Older models take a token budget for thinking instead of a level. */
const takesThinkingLevel = (model: string) => !/^gemini-(1|2)\./.test(model);

/**
 * Starts a streamed, stateless interaction. Resolves once Gemini has accepted
 * it, so failures to start can still be reported as ordinary errors, and
 * returns the text as it arrives. The generator's return value is the usage.
 */
export async function openGeminiStream({
  apiKey,
  model,
  system,
  turns,
  maxOutputTokens,
  signal,
  fetch: fetchImpl = fetch,
}: GeminiRequest): Promise<AsyncGenerator<string, Usage>> {
  let response: Response;
  try {
    response = await fetchImpl(GEMINI_INTERACTIONS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
        'Api-Revision': API_REVISION,
      },
      body: JSON.stringify({
        model,
        system_instruction: system,
        input: turns.map((turn) => ({
          type: turn.role === 'user' ? 'user_input' : 'model_output',
          content: [{ type: 'text', text: turn.text }],
        })),
        generation_config: {
          max_output_tokens: maxOutputTokens,
          // The tutor answers short questions; deep thinking only adds delay.
          ...(takesThinkingLevel(model) && { thinking_level: 'low' }),
        },
        stream: true,
        // Nothing is kept on Google's side between questions.
        store: false,
      }),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new GeminiError('failed', 'Could not reach Gemini.');
  }

  if (!response.ok || !response.body) {
    const body: unknown = await response.json().catch(() => null);
    throw new GeminiError(reasonFor(response.status), 'Gemini refused the request.', {
      status: response.status,
      providerCode: errorCode(body),
    });
  }
  return readText(response.body);
}

interface StreamEvent {
  event_type?: string;
  delta?: { type?: string; text?: string };
  error?: { code?: unknown; message?: string };
  interaction?: {
    status?: string;
    usage?: {
      total_input_tokens?: number;
      total_output_tokens?: number;
      total_thought_tokens?: number;
    };
  };
}

async function* readText(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<string, Usage> {
  const usage: Usage = {};
  for await (const message of readSse(body)) {
    if (message.data === '[DONE]') break;
    let event: StreamEvent;
    try {
      event = JSON.parse(message.data) as StreamEvent;
    } catch {
      continue;
    }
    const type = event.event_type ?? message.event;

    if (type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
      yield event.delta.text;
    } else if (type === 'error') {
      const code = event.error?.code === undefined ? undefined : String(event.error.code);
      throw new GeminiError(
        code && /rate_limit|quota|too_many/.test(code) ? 'busy' : 'failed',
        'Gemini stopped with an error.',
        { providerCode: code },
      );
    } else if (type === 'interaction.completed') {
      const totals = event.interaction?.usage;
      usage.finish = event.interaction?.status;
      usage.inputTokens = totals?.total_input_tokens;
      usage.outputTokens = totals?.total_output_tokens;
      usage.thoughtTokens = totals?.total_thought_tokens;
    }
  }
  return usage;
}
