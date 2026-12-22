import { useCallback, useEffect, useRef, useState } from 'react';
import { exercisePath, neighbours } from '@/content/catalog';
import type { ExerciseContent } from '@/content/exerciseContent';
import type { Exercise } from '@/content/types';
import { useProgressStore } from '@/features/progress/progress';
import { useThemeStore } from '@/features/theme/theme';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { modKey } from '@/lib/platform';
import type { StorageSnapshot, TestResult } from '@/sandbox/protocol';
import { runSandboxTests, SandboxTimeoutError } from '@/sandbox/runSandboxTests';
import { usePreview } from '@/sandbox/usePreview';
import { useDraftStore } from './drafts';
import type { CodeEditorHandle } from './editor/CodeEditor';

const PREVIEW_DELAY_MS = 450;

export type CheckState =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'done'; results: TestResult[]; code: string }
  | { status: 'failed'; message: string };

/** Where to go once the exercise is solved. */
export interface NextStep {
  label: string;
  to?: string;
  onClick?: () => void;
}

export interface SessionOptions {
  /** Interviews hide hints and the solution. */
  mode?: 'practice' | 'interview';
  /** Where the learner's code is kept. Defaults to the practice drafts. */
  draft?: {
    initial: string | undefined;
    save: (code: string | null) => void;
  };
  /** What the learner's app saved with localStorage. Defaults to the practice drafts. */
  storage?: {
    get: () => StorageSnapshot;
    set: (snapshot: StorageSnapshot | null) => void;
  };
  /** Called after every completed check, with the code it checked. */
  onChecked?: (results: TestResult[], code: string) => void;
  /** Replaces the default "Next exercise" link in the solved banner. */
  nextStep?: NextStep;
}

function practiceDraft(id: string) {
  return {
    initial: useDraftStore.getState().drafts[id],
    save: (code: string | null) => {
      useDraftStore.getState().setDraft(id, code);
    },
  };
}

function practiceStorage(id: string) {
  return {
    get: () => useDraftStore.getState().storage[id] ?? {},
    set: (snapshot: StorageSnapshot | null) => {
      useDraftStore.getState().setStorage(id, snapshot);
    },
  };
}

function defaultNextStep(id: string): NextStep | undefined {
  const { next } = neighbours(id);
  return next ? { label: 'Next exercise', to: exercisePath(next.id) } : undefined;
}

/** Everything one open exercise needs: its code, preview, tests and hints. */
export function useExerciseSession(
  exercise: Exercise,
  content: ExerciseContent,
  options: SessionOptions = {},
) {
  const { id } = exercise;
  const mode = options.mode ?? 'practice';
  const theme = useThemeStore((state) => state.theme);
  const markComplete = useProgressStore((state) => state.markComplete);
  const isComplete = useProgressStore((state) => state.completed.includes(id));

  // Captured once: the options object is new on every render of the caller.
  const [draft] = useState(() => options.draft ?? practiceDraft(id));
  const [storage] = useState(() => options.storage ?? practiceStorage(id));
  const onCheckedRef = useRef(options.onChecked);
  useEffect(() => {
    onCheckedRef.current = options.onChecked;
  });

  const [initialCode] = useState(() => draft.initial ?? content.starter);
  const [code, setCode] = useState(initialCode);
  const editor = useRef<CodeEditorHandle | null>(null);
  // A callback ref keeps the ref itself out of the returned object.
  const bindEditor = useCallback((handle: CodeEditorHandle | null) => {
    editor.current = handle;
  }, []);

  const changeCode = useCallback(
    (next: string) => {
      setCode(next);
      draft.save(next === content.starter ? null : next);
    },
    [draft, content.starter],
  );

  const preview = usePreview({
    code: useDebouncedValue(code, PREVIEW_DELAY_MS),
    theme,
    getStorage: storage.get,
    onStorageChange: storage.set,
  });

  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      setNotice(null);
    }, 5000);
    return () => {
      clearTimeout(timer);
    };
  }, [notice]);

  const replaceCode = (next: string, message: string) => {
    editor.current?.replaceCode(next);
    setNotice(`${message} Press ${modKey}+Z in the editor to undo.`);
  };

  const [hintsShown, setHintsShown] = useState(0);

  const [check, setCheck] = useState<CheckState>({ status: 'idle' });
  const latestCode = useRef(code);
  const running = useRef<AbortController | null>(null);
  useEffect(() => {
    latestCode.current = code;
  }, [code]);
  useEffect(() => () => running.current?.abort(), []);

  const runChecks = useCallback(async () => {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    const checkedCode = latestCode.current;
    setCheck({ status: 'running' });
    try {
      const results = await runSandboxTests({
        code: checkedCode,
        tests: content.tests,
        theme,
        signal: controller.signal,
      });
      setCheck({ status: 'done', results, code: checkedCode });
      if (results.every((result) => result.passed)) markComplete(id);
      onCheckedRef.current?.(results, checkedCode);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setCheck({
        status: 'failed',
        message:
          error instanceof SandboxTimeoutError
            ? 'The tests stopped responding. Your code may have a loop that never ends.'
            : 'The tests could not run. Reload the page and try again.',
      });
    }
  }, [content.tests, theme, id, markComplete]);

  return {
    exercise,
    content,
    mode,
    initialCode,
    code,
    changeCode,
    bindEditor,
    preview,
    notice,
    isComplete,
    nextStep: options.nextStep ?? (mode === 'practice' ? defaultNextStep(id) : undefined),
    resetCode: () => {
      replaceCode(content.starter, 'Code reset.');
      storage.set(null);
    },
    applySolution: () => {
      replaceCode(content.solution, 'Solution added.');
    },
    hintsShown,
    showNextHint: () => {
      setHintsShown((shown) => Math.min(shown + 1, content.hints.length));
    },
    check,
    runChecks,
  };
}

export type ExerciseSession = ReturnType<typeof useExerciseSession>;
