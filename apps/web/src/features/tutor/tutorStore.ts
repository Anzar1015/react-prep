import { create } from 'zustand';
import { useSessionStore } from '@/features/account/session';
import { ApiError } from '@/lib/api';
import { loadQuota, setRemaining } from '@/features/ai/aiStore';
import { streamAnswer } from '@/features/ai/stream';
import { conversationFor, type ThreadMessage } from './tutorContext';
import type { TutorContext } from '@reactprep/shared';

interface TutorState {
  /** Conversations by exercise. Kept in memory only, and cleared on sign-out. */
  threads: Record<string, ThreadMessage[]>;
  /** The exercise whose question is being answered, if any. */
  answering: string | null;
}

const initialState: TutorState = { threads: {}, answering: null };

export const useTutorStore = create<TutorState>()(() => initialState);

let inFlight: AbortController | null = null;
let nextId = 0;
const newId = () => `m${++nextId}`;

function updateMessage(
  exerciseId: string,
  id: string,
  change: (message: ThreadMessage) => ThreadMessage,
) {
  useTutorStore.setState(({ threads }) => ({
    threads: {
      ...threads,
      [exerciseId]: (threads[exerciseId] ?? []).map((message) =>
        message.id === id ? change(message) : message,
      ),
    },
  }));
}

/** Sends a question about the open exercise and streams the answer into its thread. */
export async function ask(exerciseId: string, question: string, context: TutorContext) {
  const text = question.trim();
  if (!text || useTutorStore.getState().answering) return;

  const thread = useTutorStore.getState().threads[exerciseId] ?? [];
  const messages = conversationFor(thread, text);
  const replyId = newId();
  useTutorStore.setState(({ threads }) => ({
    answering: exerciseId,
    threads: {
      ...threads,
      [exerciseId]: [
        ...thread,
        { id: newId(), role: 'learner', text },
        { id: replyId, role: 'tutor', text: '', status: 'streaming' },
      ],
    },
  }));

  const controller = new AbortController();
  inFlight = controller;
  try {
    const { remaining } = await streamAnswer(
      '/api/ai/tutor',
      { exerciseId, context, messages },
      {
        signal: controller.signal,
        onText: (piece) => {
          updateMessage(exerciseId, replyId, (message) => ({
            ...message,
            text: message.text + piece,
          }));
        },
      },
    );
    updateMessage(exerciseId, replyId, ({ status: _, ...message }) => message);
    setRemaining(remaining);
  } catch (error) {
    if (controller.signal.aborted) {
      updateMessage(exerciseId, replyId, (message) => ({
        ...message,
        status: 'stopped',
      }));
    } else {
      updateMessage(exerciseId, replyId, (message) => ({
        ...message,
        status: 'error',
        text: error instanceof ApiError ? error.message : 'Something went wrong.',
      }));
      void loadQuota();
    }
  } finally {
    if (inFlight === controller) inFlight = null;
    useTutorStore.setState({ answering: null });
  }
}

/** Stops the answer that is arriving, keeping what came so far. */
export function stopAnswer() {
  inFlight?.abort();
}

export function clearThread(exerciseId: string) {
  if (useTutorStore.getState().answering === exerciseId) stopAnswer();
  useTutorStore.setState(({ threads }) => ({
    threads: Object.fromEntries(
      Object.entries(threads).filter(([id]) => id !== exerciseId),
    ),
  }));
}

// Another learner may sign in on this browser next.
useSessionStore.subscribe((session, previous) => {
  if (previous.status === 'signed-in' && session.status !== 'signed-in') {
    stopAnswer();
    useTutorStore.setState(initialState, true);
  }
});

/** Asks the last question again, after its answer failed. */
export function retryLast(exerciseId: string, context: TutorContext) {
  const thread = useTutorStore.getState().threads[exerciseId] ?? [];
  const reply = thread.at(-1);
  const question = thread.at(-2);
  if (reply?.status !== 'error' || question?.role !== 'learner') return;
  useTutorStore.setState(({ threads }) => ({
    threads: { ...threads, [exerciseId]: thread.slice(0, -2) },
  }));
  return ask(exerciseId, question.text, context);
}
