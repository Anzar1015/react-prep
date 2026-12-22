import {
  ArrowRight,
  Check,
  Circle,
  LoaderCircle,
  PartyPopper,
  Play,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Tabs } from '@/components/ui/Tabs';
import { useAiAvailable } from '@/features/ai/aiStore';
import { CodeReview } from '@/features/review/CodeReview';
import { cn } from '@/lib/cn';
import { modKey } from '@/lib/platform';
import { tabIds } from '@/lib/tabs';
import type { ConsoleEntry } from '@/sandbox/protocol';
import type { ExerciseSession } from '../useExerciseSession';
import { Pane } from './Pane';

type ChecksTab = 'tests' | 'console';

function TestList({ session }: { session: ExerciseSession }) {
  const { check, content, code, mode, nextStep } = session;
  const results = check.status === 'done' ? check.results : null;
  const passed = results?.filter((result) => result.passed).length ?? 0;
  const allPassed = results !== null && passed === results.length;
  const offerReview =
    useAiAvailable() &&
    mode === 'practice' &&
    check.status === 'done' &&
    check.code === code;

  return (
    <div className="p-4">
      <p role="status" className="mb-3 text-sm text-muted">
        {check.status === 'running' && 'Running the tests…'}
        {check.status === 'idle' && `Press Check or ${modKey}+Enter to run the tests.`}
        {check.status === 'failed' && (
          <span className="text-interview">{check.message}</span>
        )}
        {results &&
          (allPassed
            ? `All ${results.length} tests passed.`
            : `${passed} of ${results.length} tests passed.`)}
      </p>

      {allPassed && (
        <div className="mb-4 flex flex-col gap-3 rounded-lg bg-success/12 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 font-semibold text-success">
            <PartyPopper className="size-5 shrink-0" aria-hidden />
            {mode === 'interview'
              ? 'Fixed. Every test passes.'
              : 'Solved. Saved to your progress.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {offerReview && <CodeReview session={session} />}
            {nextStep?.to ? (
              <ButtonLink to={nextStep.to} size="sm">
                {nextStep.label}
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
            ) : (
              nextStep?.onClick && (
                <Button size="sm" onClick={nextStep.onClick}>
                  {nextStep.label}
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              )
            )}
          </div>
        </div>
      )}

      {check.status === 'done' && check.code !== code && (
        <p className="mb-3 text-sm text-faint">
          You have changed the code since this check.
        </p>
      )}

      <ul className="space-y-1">
        {content.tests.map((test, index) => {
          const result = results?.[index];
          return (
            <li key={test.name} className="flex gap-3 rounded-lg px-2 py-2">
              <span className="mt-0.5">
                {check.status === 'running' ? (
                  <LoaderCircle
                    className="size-4.5 animate-spin text-faint"
                    aria-hidden
                  />
                ) : !result ? (
                  <Circle className="size-4.5 text-faint" aria-hidden />
                ) : result.passed ? (
                  <Check className="size-4.5 text-success" aria-hidden />
                ) : (
                  <X className="size-4.5 text-interview" aria-hidden />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {result && (
                    <span className="sr-only">
                      {result.passed ? 'Passed: ' : 'Failed: '}
                    </span>
                  )}
                  {test.name}
                </p>
                {result?.message && (
                  <p className="mt-1 text-sm break-words text-interview">
                    {result.message}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const levelStyles: Record<ConsoleEntry['level'], string> = {
  log: 'text-ink',
  info: 'text-learn',
  warn: 'bg-project/8 text-project',
  error: 'bg-interview/8 text-interview',
};

function ConsoleList({ session }: { session: ExerciseSession }) {
  const { consoleEntries, clearConsole } = session.preview;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2 text-xs text-faint">
        <span>
          Strict Mode runs components twice in development, so some logs repeat.
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={clearConsole}
          className="h-7 px-2 text-xs"
        >
          Clear
        </Button>
      </div>
      {consoleEntries.length === 0 ? (
        <p className="p-4 text-sm text-muted">
          Nothing logged yet. Output from console.log in your code appears here.
        </p>
      ) : (
        <ol className="min-h-0 flex-1 divide-y divide-line overflow-y-auto font-mono text-[13px]">
          {consoleEntries.map((entry, index) => (
            <li
              key={index}
              className={cn(
                'px-4 py-1.5 break-words whitespace-pre-wrap',
                levelStyles[entry.level],
              )}
            >
              {entry.text}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function ChecksPane({ session }: { session: ExerciseSession }) {
  const [tab, setTab] = useState<ChecksTab>('tests');
  const { check, preview, content } = session;
  const results = check.status === 'done' ? check.results : null;
  const passed = results?.filter((result) => result.passed).length;
  const logCount = preview.consoleEntries.length;

  return (
    <Pane
      label="Tests and console"
      header={
        <Tabs
          idPrefix="checks"
          label="Results"
          value={tab}
          onChange={setTab}
          className="h-11 gap-4"
          tabClassName="h-full border-b-2 border-transparent pt-0.5 uppercase tracking-wider text-xs aria-selected:border-learn"
          items={[
            {
              id: 'tests',
              label: `Tests${passed === undefined ? '' : ` ${passed}/${content.tests.length}`}`,
            },
            { id: 'console', label: `Console${logCount ? ` ${logCount}` : ''}` },
          ]}
        />
      }
      actions={
        <Button
          size="sm"
          onClick={() => {
            setTab('tests');
            void session.runChecks();
          }}
          disabled={check.status === 'running'}
          title={`Run the tests (${modKey}+Enter)`}
        >
          <Play className="size-4" aria-hidden />
          Check
        </Button>
      }
      bodyClassName="overflow-y-auto"
    >
      {(['tests', 'console'] as const).map((id) => {
        const ids = tabIds('checks', id);
        return (
          <div
            key={id}
            id={ids.panel}
            role="tabpanel"
            aria-labelledby={ids.tab}
            hidden={tab !== id}
            className="h-full"
          >
            {id === 'tests' ? (
              <TestList session={session} />
            ) : (
              <ConsoleList session={session} />
            )}
          </div>
        );
      })}
    </Pane>
  );
}
