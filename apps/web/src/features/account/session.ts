import type { PublicUser, SessionResponse } from '@reactprep/shared';
import { create } from 'zustand';
import { api } from '@/lib/api';

/**
 * `unavailable` means there's no API to talk to (a static deploy, or the
 * server is down): the app then works exactly as it does signed out.
 */
export type SessionStatus = 'loading' | 'signed-out' | 'signed-in' | 'unavailable';

interface SessionState {
  status: SessionStatus;
  user: PublicUser | null;
  /** Whether the server offers Google sign-in. */
  google: boolean;
  /** Whether the server has the AI tutor configured. Only signed-in learners can use it. */
  ai: boolean;
}

export const useSessionStore = create<SessionState>()(() => ({
  status: 'loading',
  user: null,
  google: false,
  ai: false,
}));

export function setSignedIn(user: PublicUser) {
  useSessionStore.setState({ status: 'signed-in', user });
}

export function setSignedOut() {
  useSessionStore.setState({ status: 'signed-out', user: null });
}

/** Asks the server who is signed in. Called once, when the app starts. */
export async function loadSession() {
  try {
    const { user, providers } = await api<SessionResponse>('GET', '/api/auth/session');
    useSessionStore.setState({
      status: user ? 'signed-in' : 'signed-out',
      user,
      google: providers.google,
      ai: providers.ai,
    });
  } catch {
    useSessionStore.setState({ status: 'unavailable', user: null });
  }
}
