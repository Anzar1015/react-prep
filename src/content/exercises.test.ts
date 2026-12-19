/**
 * Checks every exercise the way a learner would meet it: the starter code
 * must fail at least one test, and the solution must pass them all. Runs the
 * real sandbox test runner, in jsdom.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { installConsole, watchFormSubmits } from '@/sandbox/runtime/environment';
import { installMockApi } from '@/sandbox/runtime/mockApi';
import { runTests } from '@/sandbox/runtime/runTests';
import { exercises } from './catalog';
import type { ExerciseContent } from './exerciseContent';

const modules = import.meta.glob<{ content: ExerciseContent }>('./exercises/*.ts', {
  eager: true,
});
const contentById = new Map(
  Object.entries(modules).map(([path, module]) => [
    path.replace('./exercises/', '').replace('.ts', ''),
    module.content,
  ]),
);

let formReloads: () => number;

beforeEach(() => {
  // Learner code logs on purpose (warnings, errors); keep the test output
  // clean. Per test, because `restoreMocks` undoes the spies after each one,
  // and with them the sandbox's console hook that some tests read.
  for (const level of ['log', 'info', 'warn', 'error'] as const) {
    vi.spyOn(console, level).mockImplementation(() => undefined);
  }
  installConsole();
});

beforeAll(() => {
  installMockApi();
  formReloads = watchFormSubmits({ cancel: true });
});

const failures = (results: Awaited<ReturnType<typeof runTests>>) =>
  results.filter((result) => !result.passed).map((r) => `${r.name}: ${r.message ?? ''}`);

describe.each([...contentById])('%s', (_id, content) => {
  it('has hints and tests', () => {
    expect(content.tests.length).toBeGreaterThan(0);
    expect(content.hints.length).toBeGreaterThan(0);
  });

  it('solution passes every test', { timeout: 30_000 }, async () => {
    const results = await runTests(content.solution, content.tests, formReloads);
    expect(failures(results)).toEqual([]);
  });

  it('starter fails at least one test', { timeout: 30_000 }, async () => {
    const results = await runTests(content.starter, content.tests, formReloads);
    expect(failures(results).length).toBeGreaterThan(0);
  });
});

it('every exercise in the catalog has content', () => {
  const missing = exercises.map(({ id }) => id).filter((id) => !contentById.has(id));
  expect(missing).toEqual([]);
});
