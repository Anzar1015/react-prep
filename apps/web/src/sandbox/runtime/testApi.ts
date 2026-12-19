import { expect } from './expect';
import { tick } from './environment';
import { mockApi } from './mockApi';

type Target = string | Element;

interface TestApiOptions {
  container: HTMLElement;
  /** Throws if the app crashed since the last check. */
  assertNoCrash: () => void;
  remount: () => Promise<void>;
  logs: () => string[];
  formReloads: () => number;
  scope: (name: string) => unknown;
  source: () => string;
}

function setNativeValue(element: Element, value: string) {
  const prototype = Object.getPrototypeOf(element) as object;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
  if (!setter) throw new Error(`<${element.tagName.toLowerCase()}> has no value to set.`);
  // React tracks the value itself, so the prototype's setter must be used.
  setter.call(element, value);
}

/**
 * Helpers available inside every test. Tests are written as the body of an
 * async function, for example:
 *
 *   await click(button('Add'));
 *   expect(text('.count'), 'The count should go up by one').toBe('1');
 */
export function createTestApi(options: TestApiOptions) {
  const { container, assertNoCrash } = options;

  const $ = (selector: string) => container.querySelector(selector);
  const $$ = (selector: string) => [...container.querySelectorAll(selector)];

  const find = (target: Target) => {
    if (typeof target !== 'string') return target;
    const element = $(target);
    if (!element) throw new Error(`Could not find an element matching "${target}".`);
    return element;
  };

  /** The deepest element whose text is exactly `value`, ignoring spacing. */
  const byText = (value: string, selector = '*') => {
    const matches = $$(selector).filter((el) => el.textContent.trim() === value);
    const element = matches.find(
      (el) => !matches.some((other) => el.contains(other) && other !== el),
    );
    if (!element) throw new Error(`Could not find an element with the text "${value}".`);
    return element;
  };

  const settle = async () => {
    await tick();
    assertNoCrash();
  };

  return {
    container,
    $,
    $$,
    byText,
    button: (label: string) => byText(label, 'button'),
    text: (target: Target) => find(target).textContent.trim(),
    value: (target: Target) => (find(target) as HTMLInputElement).value,
    click: async (target: Target) => {
      (find(target) as HTMLElement).click();
      await settle();
    },
    /** Types one character at a time, as a person would. */
    type: async (target: Target, text: string) => {
      const element = find(target) as HTMLInputElement;
      element.focus();
      for (const character of text) {
        setNativeValue(element, element.value + character);
        element.dispatchEvent(new Event('input', { bubbles: true }));
      }
      await settle();
    },
    clear: async (target: Target) => {
      const element = find(target);
      setNativeValue(element, '');
      element.dispatchEvent(new Event('input', { bubbles: true }));
      await settle();
    },
    select: async (target: Target, option: string) => {
      const element = find(target);
      setNativeValue(element, option);
      element.dispatchEvent(new Event('change', { bubbles: true }));
      await settle();
    },
    /** Sends a keydown to the target, or to whatever has focus. */
    press: async (key: string, target?: Target) => {
      const element = target ? find(target) : (document.activeElement ?? document.body);
      element.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      await settle();
    },
    submit: async (target: Target = 'form') => {
      (find(target) as HTMLFormElement).requestSubmit();
      await settle();
    },
    wait: async (ms: number) => {
      await new Promise((resolve) => setTimeout(resolve, ms));
      assertNoCrash();
    },
    waitFor: async (assertion: () => unknown, timeout = 1500) => {
      const deadline = performance.now() + timeout;
      for (;;) {
        try {
          return await assertion();
        } catch (error) {
          if (performance.now() > deadline) throw error;
          await new Promise((resolve) => setTimeout(resolve, 25));
        }
      }
    },
    remount: options.remount,
    /** A top-level function or value from the learner's code, by name. */
    scope: options.scope,
    /** The learner's code exactly as typed. */
    source: options.source,
    requests: mockApi.requests,
    failRequests: mockApi.failRequests,
    restoreRequests: mockApi.restoreRequests,
    logs: options.logs,
    formReloads: options.formReloads,
    expect,
  };
}

export type TestApi = ReturnType<typeof createTestApi>;
