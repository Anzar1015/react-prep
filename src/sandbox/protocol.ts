/** Messages between the app and the sandboxed iframe that runs learner code. */

export type SandboxTheme = 'light' | 'dark';

export interface SandboxTest {
  name: string;
  /** Body of an async function. See src/sandbox/runtime/testApi.ts for what it can use. */
  run: string;
}

export interface TestResult {
  name: string;
  passed: boolean;
  message?: string;
}

/** The learner's localStorage, kept by the app so it survives reloads. */
export type StorageSnapshot = Record<string, string>;

export type ConsoleLevel = 'log' | 'info' | 'warn' | 'error';

export interface ConsoleEntry {
  level: ConsoleLevel;
  text: string;
}

export interface SandboxError {
  /** compile: syntax error. crash: React unmounted the app. runtime: uncaught elsewhere. */
  kind: 'compile' | 'crash' | 'runtime';
  message: string;
}

export type ToSandbox =
  | { type: 'render'; code: string; theme: SandboxTheme; storage: StorageSnapshot }
  | { type: 'test'; code: string; theme: SandboxTheme; tests: SandboxTest[] }
  | { type: 'theme'; theme: SandboxTheme };

export type FromSandbox =
  | { type: 'ready' }
  | { type: 'rendered' }
  | { type: 'error'; error: SandboxError }
  | { type: 'console'; entry: ConsoleEntry }
  | { type: 'storage'; storage: StorageSnapshot }
  | { type: 'test-results'; results: TestResult[] };

/** Tags our messages so ones from browser extensions are ignored. */
const SOURCE = 'reactprep-sandbox';

interface Envelope<T> {
  source: typeof SOURCE;
  message: T;
}

export function wrap<T extends ToSandbox | FromSandbox>(message: T): Envelope<T> {
  return { source: SOURCE, message };
}

export function unwrap<T>(data: unknown): T | null {
  if (typeof data !== 'object' || data === null) return null;
  if (!('source' in data) || data.source !== SOURCE || !('message' in data)) return null;
  const { message } = data as Envelope<T>;
  return typeof message === 'object' && message !== null && 'type' in message
    ? message
    : null;
}
