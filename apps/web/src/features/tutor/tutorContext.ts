import type { TutorContext, TutorMessage } from '@reactprep/shared';
import { TUTOR_LIMITS as L } from '@reactprep/shared/limits';
import type { ExerciseSession } from '@/features/workspace/useExerciseSession';

const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

/** What the tutor is shown of the open exercise, trimmed to what the API accepts. */
export function tutorContext(session: ExerciseSession): TutorContext {
  const { exercise, content, code, check, preview, hintsShown } = session;
  // Results for older code would point the tutor at problems already fixed.
  const results = check.status === 'done' && check.code === code ? check.results : null;
  return {
    title: clip(exercise.title, L.titleLength),
    brief: clip(content.brief, L.briefLength),
    hints: content.hints
      .slice(0, Math.min(hintsShown, L.hints))
      .map((hint) => clip(hint, L.hintLength)),
    code: clip(code, L.codeLength),
    tests:
      results?.slice(0, L.tests).map((result) => ({
        name: clip(result.name, L.testMessageLength),
        passed: result.passed,
        ...(result.message && { message: clip(result.message, L.testMessageLength) }),
      })) ?? null,
    console: preview.consoleEntries.slice(-L.consoleLines).map((entry) => ({
      level: entry.level,
      text: clip(entry.text, L.consoleLineLength),
    })),
    error: preview.error
      ? clip(`${preview.error.kind} error: ${preview.error.message}`, L.errorLength)
      : null,
  };
}

export interface ThreadMessage {
  id: string;
  role: TutorMessage['role'];
  text: string;
  /** For tutor messages: still arriving, failed (text is the error), or stopped early. */
  status?: 'streaming' | 'error' | 'stopped';
}

/**
 * The earlier conversation to send with a new question: whole exchanges only,
 * the most recent first to go, so it fits the API's limit.
 */
export function conversationFor(
  thread: ThreadMessage[],
  question: string,
): TutorMessage[] {
  const exchanges: TutorMessage[][] = [];
  thread.forEach((message, index) => {
    const reply = thread[index + 1];
    if (
      message.role === 'learner' &&
      reply?.role === 'tutor' &&
      reply.text &&
      reply.status !== 'error'
    ) {
      exchanges.push([
        { role: 'learner', text: clip(message.text, L.messageLength) },
        { role: 'tutor', text: clip(reply.text, L.messageLength) },
      ]);
    }
  });
  const room = Math.floor((L.messages - 1) / 2);
  return [
    ...exchanges.slice(-room).flat(),
    { role: 'learner', text: clip(question, L.messageLength) },
  ];
}
