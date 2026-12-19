import type { Draft, LearnerSnapshot, PublicUser } from '@reactprep/shared';
import { create } from 'zustand';
import { useInterviewHistory } from '@/features/interview/interviewStore';
import { useProgressStore } from '@/features/progress/progress';
import { useDraftStore } from '@/features/workspace/drafts';
import { api, ApiError } from '@/lib/api';
import { fitsServer, forServer, mergeSnapshots } from './merge';
import { setSignedOut, useSessionStore } from './session';

/**
 * - `off`: signed out; everything stays on this device.
 * - `saving`: changes are on their way to the account.
 * - `saved`: the account has everything.
 * - `retrying`: the server can't be reached; changes are safe here and go up later.
 */
export type SyncStatus = 'off' | 'saving' | 'saved' | 'retrying';

export const useSyncStore = create<{ status: SyncStatus }>()(() => ({ status: 'off' }));

/** Typing pauses this long before a draft is sent. */
export const DRAFT_DELAY_MS = 1500;
const RETRY_DELAYS_MS = [5_000, 15_000, 60_000, 300_000];
/** Browsers refuse keepalive requests with bigger bodies. */
const KEEPALIVE_LIMIT = 60_000;

/** This device's saved work, in the shape the server uses. */
export function localSnapshot(): LearnerSnapshot {
  const { drafts, storage } = useDraftStore.getState();
  const ids = new Set([...Object.keys(drafts), ...Object.keys(storage)]);
  return {
    completed: useProgressStore.getState().completed,
    drafts: Object.fromEntries([...ids].map((id) => [id, localDraft(id)])),
    interviews: useInterviewHistory.getState().results,
  };
}

function localDraft(id: string): Draft {
  const { drafts, storage, updatedAt } = useDraftStore.getState();
  return {
    code: drafts[id] ?? null,
    storage: storage[id] ?? null,
    updatedAt: updatedAt[id] ?? 0,
  };
}

function writeLocal(snapshot: LearnerSnapshot) {
  const drafts: Record<string, string> = {};
  const storage: Record<string, Record<string, string>> = {};
  const updatedAt: Record<string, number> = {};
  for (const [id, draft] of Object.entries(snapshot.drafts)) {
    if (draft.code !== null) drafts[id] = draft.code;
    if (draft.storage !== null) storage[id] = draft.storage;
    updatedAt[id] = draft.updatedAt;
  }
  useProgressStore.setState({ completed: snapshot.completed });
  useDraftStore.setState({ drafts, storage, updatedAt });
  useInterviewHistory.setState({ results: snapshot.interviews });
}

/** Empties this device's saved work, such as after signing out. */
export function clearLocalData() {
  writeLocal({ completed: [], drafts: {}, interviews: [] });
}

interface Connection {
  /** Sends what's waiting. Resolves to whether the account now has everything. */
  flush: () => Promise<boolean>;
  stop: () => void;
}

/**
 * Keeps one signed-in learner's account in step with this device: merges
 * both copies first, then sends each change as it happens. If the server
 * can't be reached, it merges again later, which catches up on everything.
 */
function connect(): Connection {
  let stopped = false;
  let applying = false;
  let failed = false;
  let retries = 0;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  const waiting = new Map<string, ReturnType<typeof setTimeout>>();
  const inFlight = new Set<Promise<void>>();

  const updateStatus = () => {
    if (stopped) return;
    const status: SyncStatus = failed
      ? 'retrying'
      : waiting.size > 0 || inFlight.size > 0
        ? 'saving'
        : 'saved';
    if (useSyncStore.getState().status !== status) useSyncStore.setState({ status });
  };

  const scheduleRetry = () => {
    clearTimeout(retryTimer);
    const delay = RETRY_DELAYS_MS[Math.min(retries, RETRY_DELAYS_MS.length - 1)];
    retries += 1;
    retryTimer = setTimeout(() => void merge(), delay);
  };

  const run = (task: () => Promise<void>) => {
    if (stopped) return Promise.resolve();
    const promise = task()
      .catch((error: unknown) => {
        if (stopped) return;
        if (error instanceof ApiError && error.status === 401) {
          // The session ended elsewhere. The work stays on this device.
          setSignedOut();
        } else if (error instanceof ApiError && !error.retryable) {
          // The server will never take this change; retrying won't help.
          console.warn('ReactPrep: a change was not saved to your account.', error);
        } else {
          failed = true;
          scheduleRetry();
        }
      })
      .finally(() => {
        inFlight.delete(promise);
        updateStatus();
      });
    inFlight.add(promise);
    updateStatus();
    return promise;
  };

  const merge = () =>
    run(async () => {
      const server = await api<LearnerSnapshot>(
        'POST',
        '/api/me/data/merge',
        forServer(localSnapshot()),
      );
      if (stopped) return;
      // Anything changed here while the request was out is kept too.
      applying = true;
      try {
        writeLocal(mergeSnapshots(localSnapshot(), server));
      } finally {
        applying = false;
      }
      failed = false;
      retries = 0;
    });

  const sendDraft = (id: string, keepalive = false) => {
    const draft = localDraft(id);
    const path = `/api/me/drafts/${encodeURIComponent(id)}`;
    if (draft.code === null && draft.storage === null) {
      return run(() => api('DELETE', path, undefined, { keepalive }));
    }
    if (!fitsServer(draft)) return Promise.resolve();
    const body = { ...draft, updatedAt: draft.updatedAt || Date.now() };
    return run(() =>
      api('PUT', path, body, {
        keepalive: keepalive && JSON.stringify(body).length < KEEPALIVE_LIMIT,
      }),
    );
  };

  const queueDraft = (id: string) => {
    clearTimeout(waiting.get(id));
    waiting.set(
      id,
      setTimeout(() => {
        waiting.delete(id);
        void sendDraft(id);
      }, DRAFT_DELAY_MS),
    );
    updateStatus();
  };

  const sendWaiting = (keepalive = false) =>
    [...waiting.keys()].map((id) => {
      clearTimeout(waiting.get(id));
      waiting.delete(id);
      return sendDraft(id, keepalive);
    });

  const unsubscribers = [
    useProgressStore.subscribe((state, previous) => {
      if (applying) return;
      for (const id of state.completed) {
        if (!previous.completed.includes(id)) {
          void run(() => api('PUT', `/api/me/progress/${encodeURIComponent(id)}`));
        }
      }
    }),
    useDraftStore.subscribe((state, previous) => {
      if (applying) return;
      const ids = new Set([
        ...Object.keys(state.drafts),
        ...Object.keys(previous.drafts),
        ...Object.keys(state.storage),
        ...Object.keys(previous.storage),
      ]);
      for (const id of ids) {
        if (
          state.drafts[id] !== previous.drafts[id] ||
          state.storage[id] !== previous.storage[id]
        ) {
          queueDraft(id);
        }
      }
    }),
    useInterviewHistory.subscribe((state, previous) => {
      if (applying) return;
      for (const result of state.results) {
        if (!previous.results.some(({ id }) => id === result.id)) {
          void run(() => api('POST', '/api/me/interviews', result));
        }
      }
    }),
  ];

  const retryNow = () => {
    if (failed && navigator.onLine) void merge();
  };
  const onVisibility = () => {
    if (document.visibilityState === 'visible') retryNow();
  };
  // The tab may be closing: send what's waiting with requests that outlive it.
  const onPageHide = () => {
    sendWaiting(true);
  };
  window.addEventListener('online', retryNow);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', onPageHide);

  void merge();

  return {
    async flush() {
      sendWaiting();
      await Promise.allSettled([...inFlight]);
      return !failed;
    },
    stop() {
      stopped = true;
      clearTimeout(retryTimer);
      waiting.forEach((timer) => {
        clearTimeout(timer);
      });
      unsubscribers.forEach((unsubscribe) => {
        unsubscribe();
      });
      window.removeEventListener('online', retryNow);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    },
  };
}

let connection: Connection | null = null;

/** Sends any waiting changes. True when the account has everything. */
export function flushSync() {
  return connection?.flush() ?? Promise.resolve(true);
}

/** Syncs whenever someone is signed in, and stops when they sign out. */
export function startAccountSync() {
  let userId: string | null = null;
  const follow = ({ user }: { user: PublicUser | null }) => {
    const id = user?.id ?? null;
    if (id === userId) return;
    userId = id;
    connection?.stop();
    connection = id ? connect() : null;
    if (!id) useSyncStore.setState({ status: 'off' });
  };
  follow(useSessionStore.getState());
  const unsubscribe = useSessionStore.subscribe(follow);
  return () => {
    unsubscribe();
    connection?.stop();
    connection = null;
  };
}
