import { inspect } from './inspect';

class AssertionError extends Error {}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  return (
    keysA.length === keysB.length &&
    keysA.every((key) =>
      deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    )
  );
}

const show = (value: unknown) => inspect(value, 1);

/**
 * A small subset of Jest's expect. The optional message replaces the default
 * one, so tests can explain a failure in plain words.
 */
export function expect(actual: unknown, message?: string) {
  const build = (negated: boolean) => {
    const check = (passed: boolean, description: string) => {
      if (passed === negated) {
        throw new AssertionError(
          message ?? `Expected ${show(actual)} ${negated ? 'not ' : ''}${description}`,
        );
      }
    };
    return {
      toBe: (expected: unknown) => {
        check(Object.is(actual, expected), `to be ${show(expected)}`);
      },
      toEqual: (expected: unknown) => {
        check(deepEqual(actual, expected), `to equal ${show(expected)}`);
      },
      toContain: (item: unknown) => {
        const passed =
          (typeof actual === 'string' &&
            typeof item === 'string' &&
            actual.includes(item)) ||
          (Array.isArray(actual) && actual.includes(item));
        check(passed, `to contain ${show(item)}`);
      },
      toMatch: (pattern: RegExp | string) => {
        const passed =
          typeof actual === 'string' &&
          (typeof pattern === 'string' ? actual.includes(pattern) : pattern.test(actual));
        check(passed, `to match ${String(pattern)}`);
      },
      toHaveLength: (length: number) => {
        const actualLength = (actual as { length?: unknown } | null)?.length;
        check(actualLength === length, `to have length ${length}`);
      },
      toBeTruthy: () => {
        check(Boolean(actual), 'to be truthy');
      },
      toBeFalsy: () => {
        check(!actual, 'to be falsy');
      },
      toBeNull: () => {
        check(actual === null, 'to be null');
      },
      toBeGreaterThan: (n: number) => {
        check(typeof actual === 'number' && actual > n, `to be greater than ${n}`);
      },
      toBeLessThan: (n: number) => {
        check(typeof actual === 'number' && actual < n, `to be less than ${n}`);
      },
    };
  };
  return { ...build(false), not: build(true) };
}
