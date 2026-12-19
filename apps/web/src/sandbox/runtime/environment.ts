import type { ConsoleEntry, ConsoleLevel, StorageSnapshot } from '../protocol';
import { formatConsoleArgs } from './inspect';

type ConsoleListener = (entry: ConsoleEntry) => void;
const consoleListeners = new Set<ConsoleListener>();

/** Copies console output to listeners as well as the browser console. */
export function installConsole() {
  for (const level of ['log', 'info', 'warn', 'error'] as ConsoleLevel[]) {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      original(...args);
      const entry = { level, text: formatConsoleArgs(args) };
      consoleListeners.forEach((listener) => {
        listener(entry);
      });
    };
  }
}

export function onConsole(listener: ConsoleListener) {
  consoleListeners.add(listener);
  return () => {
    consoleListeners.delete(listener);
  };
}

function createStorage(
  initial: StorageSnapshot,
  onChange?: (snapshot: StorageSnapshot) => void,
): Storage {
  const items = new Map(Object.entries(initial));
  const changed = () => onChange?.(Object.fromEntries(items));
  return {
    get length() {
      return items.size;
    },
    key: (index) => [...items.keys()][index] ?? null,
    getItem: (key) => items.get(String(key)) ?? null,
    setItem: (key, value) => {
      items.set(String(key), String(value));
      changed();
    },
    removeItem: (key) => {
      items.delete(String(key));
      changed();
    },
    clear: () => {
      items.clear();
      changed();
    },
  };
}

/**
 * A sandboxed iframe has no storage of its own, so learner code would crash on
 * `localStorage`. This stand-in reports changes to the app, which keeps them.
 */
export function installStorage(
  initial: StorageSnapshot,
  onChange?: (snapshot: StorageSnapshot) => void,
) {
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: createStorage(initial, onChange),
  });
  Object.defineProperty(window, 'sessionStorage', {
    configurable: true,
    value: createStorage({}),
  });
}

/** Dialogs are blocked in the sandbox; show their text in the console instead. */
export function installDialogs() {
  window.alert = (message?: unknown) => {
    console.info(`alert: ${String(message ?? '')}`);
  };
  window.confirm = (message?: string) => {
    console.info(`confirm: ${message ?? ''} (answered OK)`);
    return true;
  };
  window.prompt = (message?: string, defaultValue?: string) => {
    console.info(`prompt: ${message ?? ''} (answered "${defaultValue ?? ''}")`);
    return defaultValue ?? '';
  };
}

/**
 * Reports forms that submit without preventDefault(), which reloads the page.
 * In tests the reload is cancelled so the run can continue.
 */
export function watchFormSubmits({ cancel }: { cancel: boolean }) {
  let reloads = 0;
  window.addEventListener('submit', (event) => {
    if (event.defaultPrevented) return;
    reloads++;
    if (cancel) event.preventDefault();
    console.warn(
      'The form submitted and reloaded the page, which resets all state. Call event.preventDefault() in your onSubmit handler.',
    );
  });
  return () => reloads;
}

export function applyTheme(theme: string) {
  document.documentElement.dataset.theme = theme;
}

/** Waits for pending React work and effects to finish. */
export const tick = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
