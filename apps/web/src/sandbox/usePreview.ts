import { useCallback, useEffect, useRef, useState } from 'react';
import {
  unwrap,
  wrap,
  type ConsoleEntry,
  type FromSandbox,
  type SandboxError,
  type SandboxTheme,
  type StorageSnapshot,
} from './protocol';

const RESPONSE_TIMEOUT_MS = 8000;
const MAX_CONSOLE_ENTRIES = 200;

interface Frame {
  id: number;
  code: string;
}

export type PreviewStatus = 'loading' | 'updating' | 'ready' | 'error';

interface PreviewOptions {
  code: string;
  theme: SandboxTheme;
  /** Read when a frame starts or reloads, so saved data survives both. */
  getStorage: () => StorageSnapshot;
  onStorageChange: (storage: StorageSnapshot) => void;
}

/**
 * Keeps a live preview of `code`. Each change loads in a fresh, hidden iframe
 * that replaces the visible one once it has rendered. The old version stays
 * on screen meanwhile, and nothing from it (timers, listeners) can leak into
 * the new one. If the new code doesn't compile, the old preview stays.
 */
export function usePreview({ code, theme, getStorage, onStorageChange }: PreviewOptions) {
  const [pending, setPending] = useState<Frame>({ id: 1, code });
  const [active, setActive] = useState<Frame | null>(null);
  const [failedId, setFailedId] = useState<number | null>(null);
  const [error, setError] = useState<SandboxError | null>(null);
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);

  // A new run starts whenever the code changes. Adjusting state while
  // rendering avoids a wasted render with the old frame.
  if (pending.code !== code) setPending({ id: pending.id + 1, code });

  const frames = useRef(new Map<number, HTMLIFrameElement>());
  const latest = useRef({ theme, getStorage, onStorageChange, pending, active });
  useEffect(() => {
    latest.current = { theme, getStorage, onStorageChange, pending, active };
  });

  const registerFrame = useCallback((id: number, element: HTMLIFrameElement | null) => {
    if (element) frames.current.set(id, element);
    else frames.current.delete(id);
  }, []);

  useEffect(() => {
    const frameFor = (source: MessageEventSource | null) => {
      for (const [id, element] of frames.current) {
        if (element.contentWindow === source) return { id, element };
      }
      return null;
    };

    const onMessage = (event: MessageEvent) => {
      const frame = frameFor(event.source);
      const message = frame && unwrap<FromSandbox>(event.data);
      if (!frame || !message) return;
      const { pending, active, theme, getStorage, onStorageChange } = latest.current;
      const isPending = frame.id === pending.id;
      const isActive = frame.id === active?.id;
      if (!isPending && !isActive) return;

      switch (message.type) {
        case 'ready': {
          // Also sent again after a form submit reloads the frame.
          const source = isPending ? pending : active;
          frame.element.contentWindow?.postMessage(
            wrap({
              type: 'render',
              code: source?.code ?? '',
              theme,
              storage: getStorage(),
            }),
            '*',
          );
          if (isActive) setConsoleEntries([]);
          break;
        }
        case 'rendered':
          if (isPending) {
            setActive(pending);
            setError(null);
          }
          break;
        case 'error':
          if (isPending && message.error.kind === 'compile') {
            setFailedId(pending.id);
          } else if (isPending) {
            setActive(pending);
          }
          setError(message.error);
          break;
        case 'console':
          setConsoleEntries((entries) =>
            [...entries, message.entry].slice(-MAX_CONSOLE_ENTRIES),
          );
          break;
        case 'storage':
          onStorageChange(message.storage);
          break;
        case 'test-results':
          break;
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
    };
  }, []);

  // A new run's console starts empty.
  const [consoleRunId, setConsoleRunId] = useState(pending.id);
  if (consoleRunId !== pending.id) {
    setConsoleRunId(pending.id);
    setConsoleEntries([]);
  }

  const isPendingLive = pending.id !== active?.id && pending.id !== failedId;

  // Give up on a frame that never answers.
  useEffect(() => {
    if (!isPendingLive) return;
    const timer = setTimeout(() => {
      setFailedId(pending.id);
      setError({
        kind: 'runtime',
        message: 'The preview stopped responding. Check your code for a very slow loop.',
      });
    }, RESPONSE_TIMEOUT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isPendingLive, pending.id]);

  useEffect(() => {
    for (const element of frames.current.values()) {
      element.contentWindow?.postMessage(wrap({ type: 'theme', theme }), '*');
    }
  }, [theme]);

  const restart = useCallback(() => {
    setPending((current) => ({ id: current.id + 1, code: current.code }));
  }, []);

  const visibleFrames = [active, isPendingLive ? pending : null].filter(
    (frame): frame is Frame => frame !== null,
  );
  const status: PreviewStatus = error
    ? 'error'
    : !active
      ? 'loading'
      : isPendingLive
        ? 'updating'
        : 'ready';

  return {
    frames: visibleFrames.map((frame) => ({
      id: frame.id,
      visible: frame.id === active?.id,
    })),
    registerFrame,
    status,
    error,
    dismissError: () => {
      setError(null);
    },
    consoleEntries,
    clearConsole: () => {
      setConsoleEntries([]);
    },
    restart,
  };
}
