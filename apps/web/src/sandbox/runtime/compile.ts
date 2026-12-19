import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { transform } from 'sucrase';
import { addLoopGuards, LOOP_GUARD } from './loopGuard';

export class CompileError extends Error {}

/** Turns learner JSX (or TSX) into plain JavaScript with loop guards added. */
export function compile(source: string): string {
  try {
    const { code } = transform(source, {
      transforms: ['jsx', 'typescript', 'imports'],
      jsxRuntime: 'classic',
      production: true,
      filePath: 'App.tsx',
    });
    return addLoopGuards(code);
  } catch (error) {
    const message = (error instanceof Error ? error.message : String(error)).replace(
      /^Error transforming App\.tsx: /,
      '',
    );
    const position = /\s*\((\d+):(\d+)\)$/.exec(message);
    throw new CompileError(
      position ? `Line ${position[1]}: ${message.slice(0, position.index)}` : message,
    );
  }
}

/** Available without an import, as most tutorials assume. */
const scope = {
  React,
  Component: React.Component,
  Fragment: React.Fragment,
  StrictMode: React.StrictMode,
  Suspense: React.Suspense,
  createContext: React.createContext,
  forwardRef: React.forwardRef,
  lazy: React.lazy,
  memo: React.memo,
  startTransition: React.startTransition,
  use: React.use,
  useActionState: React.useActionState,
  useCallback: React.useCallback,
  useContext: React.useContext,
  useDeferredValue: React.useDeferredValue,
  useEffect: React.useEffect,
  useId: React.useId,
  useLayoutEffect: React.useLayoutEffect,
  useMemo: React.useMemo,
  useOptimistic: React.useOptimistic,
  useReducer: React.useReducer,
  useRef: React.useRef,
  useState: React.useState,
  useTransition: React.useTransition,
  useFormStatus: ReactDOM.useFormStatus,
  createPortal: ReactDOM.createPortal,
};

const modules: Record<string, unknown> = {
  react: React,
  'react-dom': ReactDOM,
};

function requireModule(name: string) {
  if (name in modules) return modules[name];
  throw new Error(`Only "react" and "react-dom" can be imported here, not "${name}".`);
}

function isComponent(value: unknown): value is React.ComponentType {
  return (
    typeof value === 'function' ||
    (typeof value === 'object' && value !== null && '$$typeof' in value)
  );
}

export interface EvaluatedModule {
  App: React.ComponentType;
  /** Reads a top-level name from the learner's code, so tests can call their functions. */
  lookup: (name: string) => unknown;
}

interface InnerResult {
  App: unknown;
  lookup: (name: string) => unknown;
}

const identifier = /^[A-Za-z_$][\w$]*$/;

/**
 * Runs compiled code and returns its App component. The code runs in an inner
 * function, so a learner's own `const useState = …` shadows ours instead of
 * clashing with it.
 */
export function evaluate(compiled: string, loopGuard: () => boolean): EvaluatedModule {
  const names = Object.keys(scope);
  // The direct eval in lookup can see the learner's top-level declarations.
  const body = [
    'return function (require, module, exports) {',
    compiled,
    'return {',
    "  App: typeof App === 'undefined' ? undefined : App,",
    '  lookup: function (name) { try { return eval(name); } catch (error) { return undefined; } },',
    '};',
    '};',
  ].join('\n');
  const outer = new Function(LOOP_GUARD, ...names, body) as (
    ...args: unknown[]
  ) => (...args: unknown[]) => InnerResult;

  const module = { exports: {} as Record<string, unknown> };
  const inner = outer(loopGuard, ...Object.values(scope))(
    requireModule,
    module,
    module.exports,
  );
  const app = module.exports.default ?? module.exports.App ?? inner.App;

  if (!isComponent(app)) {
    throw new Error(
      'Could not find your App component. Define one with function App() { … }.',
    );
  }
  return {
    App: app,
    lookup: (name) =>
      identifier.test(name) ? (module.exports[name] ?? inner.lookup(name)) : undefined,
  };
}
