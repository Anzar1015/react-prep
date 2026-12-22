import type { AiResult, CodeReview, CodeReviewRequest } from '@reactprep/shared';
import { COACH_LIMITS as L } from '@reactprep/shared/limits';
import { create } from 'zustand';
import { useSessionStore } from '@/features/account/session';
import { loadQuota, setRemaining } from '@/features/ai/aiStore';
import type { ExerciseSession } from '@/features/workspace/useExerciseSession';
import { api, ApiError } from '@/lib/api';

export type ReviewEntry =
  | { code: string; status: 'loading' }
  | { code: string; status: 'done'; review: CodeReview }
  | { code: string; status: 'error'; message: string };

interface ReviewState {
  /** The latest review per exercise, for the code it reviewed. In memory only. */
  reviews: Record<string, ReviewEntry>;
}

export const useReviewStore = create<ReviewState>()(() => ({ reviews: {} }));

const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

export function reviewRequest(session: ExerciseSession): CodeReviewRequest {
  const { exercise, content, code } = session;
  return {
    exerciseId: exercise.id,
    context: {
      title: clip(exercise.title, L.titleLength),
      brief: clip(content.brief, L.briefLength),
      code: clip(code, L.codeLength),
      solution: clip(content.solution, L.codeLength),
    },
  };
}

function setEntry(exerciseId: string, entry: ReviewEntry) {
  useReviewStore.setState(({ reviews }) => ({
    reviews: { ...reviews, [exerciseId]: entry },
  }));
}

/**
 * Reviews the code unless this exact code already has a review (or one on
 * the way), so reopening the dialog doesn't spend another question.
 */
export async function requestReview(body: CodeReviewRequest, { retry = false } = {}) {
  const { exerciseId, context } = body;
  const existing = useReviewStore.getState().reviews[exerciseId];
  if (existing?.code === context.code && (existing.status !== 'error' || !retry)) return;

  setEntry(exerciseId, { code: context.code, status: 'loading' });
  try {
    const { result, remaining } = await api<AiResult<CodeReview>>(
      'POST',
      '/api/ai/review',
      body,
    );
    setEntry(exerciseId, { code: context.code, status: 'done', review: result });
    setRemaining(remaining);
  } catch (error) {
    setEntry(exerciseId, {
      code: context.code,
      status: 'error',
      message: error instanceof ApiError ? error.message : 'Something went wrong.',
    });
    void loadQuota();
  }
}

useSessionStore.subscribe((session, previous) => {
  if (previous.status === 'signed-in' && session.status !== 'signed-in') {
    useReviewStore.setState({ reviews: {} });
  }
});
