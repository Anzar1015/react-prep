import type { SandboxTest } from '@/sandbox/protocol';

export interface ExerciseContent {
  /** Markdown: paragraphs, ## and ### headings, lists, `code`, **bold**, links and fenced code. */
  brief: string;
  starter: string;
  solution: string;
  hints: string[];
  tests: SandboxTest[];
}

const modules = import.meta.glob<{ content: ExerciseContent }>('./exercises/*.ts');

/**
 * A promise that records its outcome the way React's `use` reads it, so a
 * component reading content that has already arrived renders straight away
 * instead of suspending for a moment.
 */
type TrackedPromise<T> = Promise<T> & {
  status?: 'fulfilled' | 'rejected';
  value?: T;
  reason?: unknown;
};

const cache = new Map<string, Promise<ExerciseContent | null>>();

function track<T>(promise: Promise<T>): Promise<T> {
  const tracked = promise as TrackedPromise<T>;
  tracked.then(
    (value) => {
      tracked.status = 'fulfilled';
      tracked.value = value;
    },
    (reason: unknown) => {
      tracked.status = 'rejected';
      tracked.reason = reason;
    },
  );
  return tracked;
}

/**
 * Loads one exercise's content on demand, once. Resolves to null for an id
 * without content. Routes call it before rendering, to start the download early.
 */
export function loadExerciseContent(id: string) {
  let promise = cache.get(id);
  if (!promise) {
    const load = modules[`./exercises/${id}.ts`];
    promise = track(
      load ? load().then((module) => module.content) : Promise.resolve(null),
    );
    cache.set(id, promise);
  }
  return promise;
}
