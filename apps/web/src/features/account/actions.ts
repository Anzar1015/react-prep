import type { AuthResponse, LoginInput, RegisterInput } from '@reactprep/shared';
import { api } from '@/lib/api';
import { setSignedIn, setSignedOut } from './session';
import { clearLocalData, flushSync } from './sync';

export async function signIn(input: LoginInput) {
  const { user } = await api<AuthResponse>('POST', '/api/auth/login', input);
  setSignedIn(user);
}

export async function register(input: RegisterInput) {
  const { user } = await api<AuthResponse>('POST', '/api/auth/register', input);
  setSignedIn(user);
}

/**
 * Signs out and, once the account has everything, clears this device so the
 * next person to use it starts fresh. Resolves to whether it was cleared.
 */
export async function signOut() {
  const saved = await flushSync();
  await api('POST', '/api/auth/logout');
  setSignedOut();
  if (saved) clearLocalData();
  return saved;
}

export async function updateName(name: string) {
  const { user } = await api<AuthResponse>('PATCH', '/api/me', { name });
  setSignedIn(user);
}

export async function deleteAccount(email: string) {
  await api('DELETE', '/api/me', { email });
  setSignedOut();
  clearLocalData();
}

/** A path on this site to return to, never a link to somewhere else. */
export function safeReturnTo(value: string | null, fallback = '/learn') {
  return value?.startsWith('/') && !value.startsWith('//') && !value.includes('\\')
    ? value
    : fallback;
}

export const googleSignInUrl = (returnTo: string) =>
  `/api/auth/google?returnTo=${encodeURIComponent(returnTo)}`;
