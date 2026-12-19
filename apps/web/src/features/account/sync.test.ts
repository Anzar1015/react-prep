import type { LearnerSnapshot } from '@reactprep/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useInterviewHistory } from '@/features/interview/interviewStore';
import { useProgressStore } from '@/features/progress/progress';
import { useDraftStore } from '@/features/workspace/drafts';
import { fakeApi, testUser } from '@/test/fakeApi';
import { signOut } from './actions';
import { setSignedIn, useSessionStore } from './session';
import { DRAFT_DELAY_MS, startAccountSync, useSyncStore } from './sync';

const empty: LearnerSnapshot = { completed: [], drafts: {}, interviews: [] };
let stop: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  useSessionStore.setState({ status: 'signed-out', user: null });
  useProgressStore.setState({ completed: [] });
  useDraftStore.setState({ drafts: {}, storage: {}, updatedAt: {} });
  useInterviewHistory.setState({ results: [] });
  stop = startAccountSync();
});

afterEach(() => {
  stop();
  vi.useRealTimers();
});

/** Lets pending requests and their follow-ups finish. */
const settle = () => vi.advanceTimersByTimeAsync(0);

describe('account sync', () => {
  it('does nothing while signed out', async () => {
    const { calls } = fakeApi();
    useProgressStore.getState().markComplete('jsx-basics');
    await settle();
    expect(calls).toEqual([]);
    expect(useSyncStore.getState().status).toBe('off');
  });

  it('merges this device with the account on sign-in', async () => {
    const { calls } = fakeApi({
      'POST /api/me/data/merge': () => ({
        completed: ['use-state', 'jsx-basics'],
        drafts: { 'use-ref': { code: 'from my laptop', storage: null, updatedAt: 9 } },
        interviews: [],
      }),
    });
    useProgressStore.setState({ completed: ['jsx-basics'] });
    useDraftStore.setState({
      drafts: { 'use-state': 'mine' },
      updatedAt: { 'use-state': 5 },
    });

    setSignedIn(testUser);
    await settle();

    expect(calls[0]?.body).toEqual({
      completed: ['jsx-basics'],
      drafts: { 'use-state': { code: 'mine', storage: null, updatedAt: 5 } },
      interviews: [],
    });
    expect(useProgressStore.getState().completed).toEqual(['use-state', 'jsx-basics']);
    expect(useDraftStore.getState().drafts).toEqual({
      'use-ref': 'from my laptop',
      'use-state': 'mine',
    });
    expect(useSyncStore.getState().status).toBe('saved');
    // Writing the merged data locally doesn't send it all back again.
    expect(calls).toHaveLength(1);
  });

  it('sends progress at once, and drafts when typing pauses', async () => {
    const { calls } = fakeApi({ 'POST /api/me/data/merge': () => empty });
    setSignedIn(testUser);
    await settle();
    calls.length = 0;

    useProgressStore.getState().markComplete('jsx-basics');
    await settle();
    expect(calls).toEqual([
      { method: 'PUT', path: '/api/me/progress/jsx-basics', body: undefined },
    ]);
    calls.length = 0;

    useDraftStore.getState().setDraft('use-state', 'const a');
    useDraftStore.getState().setDraft('use-state', 'const a = 1');
    expect(useSyncStore.getState().status).toBe('saving');
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      method: 'PUT',
      path: '/api/me/drafts/use-state',
      body: { code: 'const a = 1', storage: null },
    });
    expect(useSyncStore.getState().status).toBe('saved');

    useDraftStore.getState().setDraft('use-state', null);
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS);
    expect(calls[1]).toMatchObject({
      method: 'DELETE',
      path: '/api/me/drafts/use-state',
    });
  });

  it('catches up after the server comes back', async () => {
    let online = false;
    const { calls } = fakeApi({
      'POST /api/me/data/merge': () => {
        if (!online) throw new TypeError('Failed to fetch');
        return { ...empty, completed: ['jsx-basics'] };
      },
    });
    useProgressStore.setState({ completed: ['jsx-basics'] });
    setSignedIn(testUser);
    await settle();
    expect(useSyncStore.getState().status).toBe('retrying');

    online = true;
    await vi.advanceTimersByTimeAsync(5_000);
    expect(calls.filter(({ path }) => path === '/api/me/data/merge')).toHaveLength(2);
    expect(useSyncStore.getState().status).toBe('saved');
  });

  it('signs out when the session has ended, keeping the work here', async () => {
    fakeApi({
      'POST /api/me/data/merge': () =>
        Response.json(
          { error: { code: 'unauthorized', message: 'Sign in to continue.' } },
          { status: 401 },
        ),
    });
    useProgressStore.setState({ completed: ['jsx-basics'] });
    setSignedIn(testUser);
    await settle();
    expect(useSessionStore.getState().status).toBe('signed-out');
    expect(useProgressStore.getState().completed).toEqual(['jsx-basics']);
  });

  it('sends waiting drafts before signing out, then clears this device', async () => {
    const { calls } = fakeApi({
      'POST /api/me/data/merge': () => empty,
      'POST /api/auth/logout': () => undefined,
    });
    setSignedIn(testUser);
    await settle();
    useDraftStore.getState().setDraft('use-state', 'unsaved');

    const cleared = signOut();
    await settle();
    expect(await cleared).toBe(true);
    expect(calls.map(({ method, path }) => `${method} ${path}`)).toEqual([
      'POST /api/me/data/merge',
      'PUT /api/me/drafts/use-state',
      'POST /api/auth/logout',
    ]);
    expect(useDraftStore.getState().drafts).toEqual({});
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS);
    // Clearing the device is not sent as deletions.
    expect(calls).toHaveLength(3);
  });

  it('keeps this device’s work when it could not all be saved', async () => {
    fakeApi({
      'POST /api/me/data/merge': () => {
        throw new TypeError('Failed to fetch');
      },
      'POST /api/auth/logout': () => undefined,
    });
    useProgressStore.setState({ completed: ['jsx-basics'] });
    setSignedIn(testUser);
    await settle();

    expect(await signOut()).toBe(false);
    expect(useProgressStore.getState().completed).toEqual(['jsx-basics']);
  });
});
