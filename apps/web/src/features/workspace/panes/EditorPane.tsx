import { Eye, Play, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { Dialog } from '@/components/ui/Dialog';
import { modKey } from '@/lib/platform';
import type { ExerciseSession } from '../useExerciseSession';
import { loadCodeEditor } from '../editor/loadCodeEditor';
import { Pane } from './Pane';

// CodeMirror is the largest dependency, so it loads in its own chunk.
const CodeEditor = lazy(async () => ({
  default: (await loadCodeEditor()).CodeEditor,
}));

interface EditorPaneProps {
  session: ExerciseSession;
  /** Shown on small screens, where the tests live in another tab. */
  onCheck?: () => void;
}

export function EditorPane({ session, onCheck }: EditorPaneProps) {
  // Read before rendering: the compiler treats anything passed as a ref as one.
  const {
    bindEditor,
    initialCode,
    changeCode,
    exercise,
    content,
    notice,
    resetCode,
    applySolution,
    mode,
  } = session;
  const [solutionOpen, setSolutionOpen] = useState(false);
  const keyboardHintId = useId();

  return (
    <Pane
      bodyClassName="group"
      title={<span className="font-mono tracking-normal normal-case">App.jsx</span>}
      actions={
        <>
          <Button variant="ghost" size="sm" onClick={resetCode} className="px-2.5">
            <RotateCcw className="size-4" aria-hidden />
            Reset
          </Button>
          {mode === 'practice' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSolutionOpen(true);
              }}
              className="px-2.5"
            >
              <Eye className="size-4" aria-hidden />
              Solution
            </Button>
          )}
          {onCheck && (
            <Button size="sm" onClick={onCheck} className="ml-1">
              <Play className="size-4" aria-hidden />
              Check
            </Button>
          )}
        </>
      }
    >
      <Suspense
        fallback={<p className="p-4 font-mono text-sm text-faint">Loading editor…</p>}
      >
        <CodeEditor
          ref={bindEditor}
          initialCode={initialCode}
          onChange={changeCode}
          label={`Code editor for ${exercise.title}`}
          describedBy={keyboardHintId}
        />
      </Suspense>
      {/* Tab indents inside the editor, so say how to leave it. */}
      <p id={keyboardHintId} className="sr-only">
        Tab indents code. To leave the editor, press Escape, then Tab.
      </p>
      <p
        aria-hidden
        className="pointer-events-none absolute top-2 right-3 hidden rounded-md bg-raised px-2 py-1 text-xs text-muted group-focus-within:block"
      >
        Esc then Tab to leave the editor
      </p>
      <p
        role="status"
        className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center empty:hidden"
      >
        {notice && (
          <span className="rounded-lg bg-ink px-3 py-2 text-sm font-medium text-canvas shadow-lg">
            {notice}
          </span>
        )}
      </p>

      {mode === 'practice' && (
        <Dialog
          title="Solution"
          open={solutionOpen}
          onClose={() => {
            setSolutionOpen(false);
          }}
        >
          <div className="p-5">
            <p className="mb-4 text-muted">
              Try a hint first if you haven't. If you use this code, you can get yours
              back with {modKey}+Z in the editor.
            </p>
            <CodeBlock
              code={content.solution}
              label="Solution code"
              className="max-h-[50vh] rounded-lg border border-line bg-canvas"
            />
            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setSolutionOpen(false);
                }}
              >
                Keep my code
              </Button>
              <Button
                onClick={() => {
                  applySolution();
                  setSolutionOpen(false);
                }}
              >
                Use this code
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </Pane>
  );
}
