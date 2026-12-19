import { createElement, StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import type { SandboxTest, TestResult } from '../protocol';
import { compile, evaluate } from './compile';
import { installStorage, onConsole, tick } from './environment';
import { describeError } from './inspect';
import { createLoopGuard } from './loopGuard';
import { mockApi } from './mockApi';
import { createTestApi, type TestApi } from './testApi';

const TEST_TIMEOUT_MS = 4000;

type TestFunction = (api: TestApi) => Promise<void>;
const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (
  ...args: string[]
) => TestFunction;

function withTimeout<T>(promise: Promise<T>, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`The test took longer than ${ms / 1000} seconds.`));
      }, ms);
    }),
  ]).finally(() => {
    clearTimeout(timer);
  });
}

interface TestRun {
  /** The learner's code as typed. */
  source: string;
  compiled: string;
  formReloads: () => number;
}

async function runTest(test: SandboxTest, run: TestRun): Promise<TestResult> {
  installStorage({}); // Each test starts with empty storage
  mockApi.reset(); // and a quiet network.
  const reloadsBefore = run.formReloads();
  const container = document.createElement('div');
  document.body.append(container);
  const logs: string[] = [];
  const stopLogging = onConsole(({ text }) => logs.push(text));
  let crash: unknown = null;
  let handlerError: unknown = null;
  // React reports errors thrown in event handlers and timers to the window
  // rather than to the code that fired the event. Catch them here so the test
  // fails with the real cause instead of a puzzling assertion later.
  const onWindowError = (event: ErrorEvent) => {
    event.preventDefault();
    handlerError ??= event.error ?? new Error(event.message);
  };
  window.addEventListener('error', onWindowError);
  let root: Root | null = null;
  let lookup: (name: string) => unknown = () => undefined;

  const mount = () => {
    const module = evaluate(run.compiled, createLoopGuard());
    lookup = module.lookup;
    const current = createRoot(container, {
      onUncaughtError: (error) => {
        crash ??= error;
      },
    });
    root = current;
    flushSync(() => {
      current.render(createElement(StrictMode, null, createElement(module.App)));
    });
  };
  const assertNoCrash = () => {
    if (crash !== null) throw new Error(`Your app crashed: ${describeError(crash)}`);
    if (handlerError !== null) {
      throw new Error(`Your code threw an error: ${describeError(handlerError)}`);
    }
  };

  try {
    mount();
    await tick();
    assertNoCrash();
    const api = createTestApi({
      container,
      assertNoCrash,
      logs: () => [...logs],
      formReloads: () => run.formReloads() - reloadsBefore,
      scope: (name) => lookup(name),
      source: () => run.source,
      remount: async () => {
        root?.unmount();
        mount();
        await tick();
        assertNoCrash();
      },
    });
    const body = `const { ${Object.keys(api).join(', ')} } = api;\n${test.run}`;
    await withTimeout(new AsyncFunction('api', body)(api), TEST_TIMEOUT_MS);
    assertNoCrash();
    return { name: test.name, passed: true };
  } catch (error) {
    return { name: test.name, passed: false, message: describeError(error) };
  } finally {
    stopLogging();
    window.removeEventListener('error', onWindowError);
    mockApi.restoreRequests();
    (root as Root | null)?.unmount();
    container.remove();
  }
}

/** Runs each test against a freshly mounted copy of the learner's app. */
export async function runTests(
  code: string,
  tests: SandboxTest[],
  formReloads: () => number,
): Promise<TestResult[]> {
  let compiled: string;
  try {
    compiled = compile(code);
  } catch (error) {
    const message = `Your code has a syntax error: ${describeError(error)}`;
    return tests.map(({ name }) => ({ name, passed: false, message }));
  }
  const results: TestResult[] = [];
  for (const test of tests) {
    results.push(await runTest(test, { source: code, compiled, formReloads }));
  }
  return results;
}
