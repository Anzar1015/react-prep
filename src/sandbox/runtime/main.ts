/**
 * Runs inside the sandboxed iframe (sandbox.html). Each iframe does one job:
 * either render the learner's app for the preview, or run the tests once.
 */
import { createElement, StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { unwrap, wrap, type FromSandbox, type ToSandbox } from '../protocol';
import { compile, CompileError, evaluate } from './compile';
import {
  applyTheme,
  installConsole,
  installDialogs,
  installStorage,
  onConsole,
  tick,
  watchFormSubmits,
} from './environment';
import { describeError } from './inspect';
import { createLoopGuard } from './loopGuard';
import { installMockApi } from './mockApi';
import { runTests } from './runTests';
import { sandboxStyles } from './styles';

const send = (message: FromSandbox) => {
  window.parent.postMessage(wrap(message), '*');
};

const style = document.createElement('style');
style.textContent = sandboxStyles;
document.head.append(style);
installConsole();
installDialogs();
installMockApi();

let started = false;

async function render(code: string) {
  const forward = onConsole((entry) => {
    send({ type: 'console', entry });
  });
  watchFormSubmits({ cancel: false });
  window.addEventListener('error', (event) => {
    send({
      type: 'error',
      error: { kind: 'runtime', message: describeError(event.error ?? event.message) },
    });
  });
  window.addEventListener('unhandledrejection', (event) => {
    send({
      type: 'error',
      error: { kind: 'runtime', message: describeError(event.reason) },
    });
  });

  let App;
  try {
    App = evaluate(compile(code), createLoopGuard()).App;
  } catch (error) {
    const kind = error instanceof CompileError ? 'compile' : 'crash';
    send({ type: 'error', error: { kind, message: describeError(error) } });
    forward();
    return;
  }

  let crashed = false;
  const container = document.createElement('div');
  container.id = 'root';
  document.body.append(container);
  const root = createRoot(container, {
    onUncaughtError: (error) => {
      crashed = true;
      send({ type: 'error', error: { kind: 'crash', message: describeError(error) } });
    },
  });
  flushSync(() => {
    root.render(createElement(StrictMode, null, createElement(App)));
  });
  await tick();
  if (!crashed) send({ type: 'rendered' });
}

window.addEventListener('message', (event) => {
  if (event.source !== window.parent) return;
  const message = unwrap<ToSandbox>(event.data);
  if (!message) return;

  if (message.type === 'theme') {
    applyTheme(message.theme);
    return;
  }
  if (started) return;
  started = true;
  applyTheme(message.theme);

  if (message.type === 'render') {
    installStorage(message.storage, (storage) => {
      send({ type: 'storage', storage });
    });
    void render(message.code);
  } else {
    installStorage({});
    const formReloads = watchFormSubmits({ cancel: true });
    void runTests(message.code, message.tests, formReloads).then((results) => {
      send({ type: 'test-results', results });
    });
  }
});

send({ type: 'ready' });
