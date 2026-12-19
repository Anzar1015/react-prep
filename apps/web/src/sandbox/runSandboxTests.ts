import {
  unwrap,
  wrap,
  type FromSandbox,
  type SandboxTest,
  type SandboxTheme,
  type TestResult,
} from './protocol';
import { SANDBOX_PERMISSIONS, SANDBOX_URL } from './sandboxUrl';

const TIMEOUT_MS = 20_000;

export class SandboxTimeoutError extends Error {}

interface RunOptions {
  code: string;
  tests: SandboxTest[];
  theme: SandboxTheme;
  signal?: AbortSignal;
}

/** Runs tests in a throwaway iframe, so nothing leaks between runs. */
export function runSandboxTests({ code, tests, theme, signal }: RunOptions) {
  return new Promise<TestResult[]>((resolve, reject) => {
    const previousFocus = document.activeElement;
    const frame = document.createElement('iframe');
    frame.title = 'Test runner';
    frame.sandbox.value = SANDBOX_PERMISSIONS;
    frame.src = SANDBOX_URL;
    frame.tabIndex = -1;
    frame.style.cssText =
      'position:fixed;left:-10000px;top:0;width:1024px;height:768px;border:0;';

    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      signal?.removeEventListener('abort', onAbort);
      frame.remove();
      // Tests may focus elements inside the frame; give focus back.
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
    const onAbort = () => {
      cleanup();
      reject(new DOMException('Test run cancelled', 'AbortError'));
    };
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow) return;
      const message = unwrap<FromSandbox>(event.data);
      if (message?.type === 'ready') {
        // Focus lets tests check focus(); the click on Check allows it.
        frame.focus();
        frame.contentWindow?.postMessage(wrap({ type: 'test', code, tests, theme }), '*');
      } else if (message?.type === 'test-results') {
        cleanup();
        resolve(message.results);
      }
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new SandboxTimeoutError('The tests stopped responding.'));
    }, TIMEOUT_MS);

    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener('abort', onAbort);
    window.addEventListener('message', onMessage);
    document.body.append(frame);
  });
}
