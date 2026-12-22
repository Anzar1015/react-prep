import type { AiStatus } from '@reactprep/shared';
import { create } from 'zustand';
import { useSessionStore } from '@/features/account/session';
import { api } from '@/lib/api';

interface AiState {
  /** Today's AI questions, shared by the tutor, code review and interview debrief. */
  quota: { limit: number; remaining: number } | null;
}

export const useAiStore = create<AiState>()(() => ({ quota: null }));

export async function loadQuota() {
  try {
    const status = await api<AiStatus>('GET', '/api/ai/status');
    useAiStore.setState({ quota: { limit: status.limit, remaining: status.remaining } });
  } catch {
    // The count is a nicety; questions still work, and report their own limits.
  }
}

export const useOutOfQuestions = () =>
  useAiStore((state) => state.quota?.remaining === 0);

/** Loads the count once, for the first AI feature that shows it. */
export function ensureQuota() {
  if (!useAiStore.getState().quota) void loadQuota();
}

export function setRemaining(remaining: number) {
  useAiStore.setState(({ quota }) => ({ quota: quota && { ...quota, remaining } }));
}

/** Whether to offer AI features: signed in, on a server that has them configured. */
export const useAiAvailable = () =>
  useSessionStore((state) => state.status === 'signed-in' && state.ai);

// The next learner on this browser has their own count.
useSessionStore.subscribe((session, previous) => {
  if (previous.status === 'signed-in' && session.status !== 'signed-in') {
    useAiStore.setState({ quota: null });
  }
});
