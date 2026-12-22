import { Check, LoaderCircle, Timer } from 'lucide-react';
import { Suspense, use, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { PageMessage } from '@/components/layout/PageMessage';
import { PageMeta } from '@/components/layout/PageMeta';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Dialog } from '@/components/ui/Dialog';
import { Logo } from '@/components/ui/Logo';
import { findExercise } from '@/content/catalog';
import { loadExerciseContent, type ExerciseContent } from '@/content/exerciseContent';
import type { Exercise } from '@/content/types';
import { saveFixes } from '@/features/debrief/debriefStore';
import { ThemeToggle } from '@/features/theme/ThemeToggle';
import { DesktopWorkspace } from '@/features/workspace/layouts/DesktopWorkspace';
import { MobileWorkspace } from '@/features/workspace/layouts/MobileWorkspace';
import { useCheckShortcut } from '@/features/workspace/useCheckShortcut';
import { useExerciseSession } from '@/features/workspace/useExerciseSession';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/cn';
import type { StorageSnapshot } from '@/sandbox/protocol';
import {
  formatClock,
  MINUTE,
  nextUnsolved,
  solvedCount,
  timeWarning,
  type ActiveInterview,
  type FinishReason,
} from './interview';
import { useInterviewStore } from './interviewStore';
import { INTERVIEW_PATH, resultPath } from './paths';

const difficultyWord = { easy: 'easy', medium: 'medium', hard: 'hard' } as const;

/** Ticks on its own, so the workspace doesn't re-render every second. */
function Clock({ deadline, onTimeUp }: { deadline: number; onTimeUp: () => void }) {
  const now = useNow(250);
  const remaining = deadline - now;
  const timeUp = remaining <= 0;
  const urgent = remaining <= MINUTE;
  const soon = remaining <= 5 * MINUTE;

  useEffect(() => {
    if (timeUp) onTimeUp();
  }, [timeUp, onTimeUp]);

  return (
    <>
      <PageMeta
        title={`${formatClock(remaining)} · Mock interview · ReactPrep`}
        noIndex
      />
      <p
        role="timer"
        aria-label={`Time left: ${formatClock(remaining)}`}
        className={cn(
          'flex items-center gap-1 rounded-lg px-1.5 py-1 font-mono text-base font-semibold tabular-nums sm:gap-1.5 sm:px-2 sm:text-lg',
          urgent ? 'bg-interview/12 text-interview' : soon ? 'text-project' : 'text-ink',
        )}
      >
        <Timer className="size-5" aria-hidden />
        {formatClock(remaining)}
      </p>
      {/* The timer itself stays quiet; these warnings are spoken once each. */}
      <p aria-live="assertive" className="sr-only">
        {timeWarning(remaining)}
      </p>
    </>
  );
}

function TimeLeft({ deadline }: { deadline: number }) {
  const now = useNow();
  return formatClock(deadline - now);
}

function BugTabs({ interview }: { interview: ActiveInterview }) {
  const select = useInterviewStore((state) => state.select);
  return (
    <nav aria-label="Interview bugs">
      <ol className="flex gap-1 sm:gap-1.5">
        {interview.bugs.map((bug, index) => {
          const exercise = findExercise(bug.id);
          const solved = bug.solvedAfter !== null;
          const current = index === interview.current;
          const label = `Bug ${index + 1}, ${exercise?.difficulty ? difficultyWord[exercise.difficulty] : ''}${solved ? ', fixed' : ''}`;
          return (
            <li key={bug.id}>
              <button
                type="button"
                aria-label={label}
                title={label}
                aria-current={current ? 'step' : undefined}
                onClick={() => {
                  select(index);
                }}
                className={cn(
                  'flex size-8 items-center justify-center rounded-lg text-sm font-semibold transition-colors sm:size-9',
                  current
                    ? 'bg-interview text-on-accent'
                    : solved
                      ? 'bg-success/12 text-success hover:bg-success/20'
                      : 'bg-raised text-muted hover:text-ink',
                )}
              >
                {solved && !current ? (
                  <Check className="size-4" aria-hidden />
                ) : (
                  index + 1
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function InterviewWorkspace({
  exercise,
  content,
  index,
  interview,
  onFinish,
}: {
  exercise: Exercise;
  content: ExerciseContent;
  index: number;
  interview: ActiveInterview;
  onFinish: () => void;
}) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const saveCode = useInterviewStore((state) => state.saveCode);
  const recordResults = useInterviewStore((state) => state.recordResults);
  const select = useInterviewStore((state) => state.select);
  // Interview apps start with empty storage, and keep it only while open.
  const memory = useRef<StorageSnapshot>({});

  const next = nextUnsolved(interview.bugs, index);
  const session = useExerciseSession(exercise, content, {
    mode: 'interview',
    draft: {
      initial: interview.bugs[index]?.code ?? undefined,
      save: (code) => {
        saveCode(index, code);
      },
    },
    storage: {
      get: () => memory.current,
      set: (snapshot) => {
        memory.current = snapshot ?? {};
      },
    },
    onChecked: (results, code) => {
      recordResults(index, results, code);
    },
    nextStep:
      next === -1
        ? { label: 'Finish interview', onClick: onFinish }
        : {
            label: 'Next bug',
            onClick: () => {
              select(next);
            },
          },
  });
  useCheckShortcut(session.runChecks);

  return isDesktop ? (
    <DesktopWorkspace session={session} />
  ) : (
    <MobileWorkspace session={session} />
  );
}

function BugLoader(props: {
  exercise: Exercise;
  index: number;
  interview: ActiveInterview;
  onFinish: () => void;
}) {
  const content = use(loadExerciseContent(props.exercise.id));
  if (!content) {
    return (
      <PageMessage
        title="This bug couldn't be loaded"
        description="Move on to another bug, or end the interview."
      />
    );
  }
  return <InterviewWorkspace {...props} content={content} />;
}

function Loading() {
  return (
    <div
      role="status"
      className="flex h-full items-center justify-center gap-2 text-muted"
    >
      <LoaderCircle className="size-5 animate-spin" aria-hidden />
      Loading bug
    </div>
  );
}

function RunningInterview({ interview }: { interview: ActiveInterview }) {
  const navigate = useNavigate();
  const finish = useInterviewStore((state) => state.finish);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const end = useCallback(
    (reason: FinishReason) => {
      const bugs = useInterviewStore.getState().active?.bugs ?? [];
      const result = finish(reason);
      // The fixing code stays on this device for the debrief.
      if (result) {
        saveFixes(
          result.id,
          bugs.flatMap((bug) =>
            bug.solvedAfter !== null && bug.solvedCode
              ? [{ id: bug.id, code: bug.solvedCode, solvedAfter: bug.solvedAfter }]
              : [],
          ),
        );
      }
      void navigate(result ? resultPath(result.id) : INTERVIEW_PATH, { replace: true });
    },
    [finish, navigate],
  );

  const onTimeUp = useCallback(() => {
    end('time-up');
  }, [end]);

  const index = interview.current;
  const bug = interview.bugs[index];
  const exercise = bug ? findExercise(bug.id) : undefined;
  const fixed = solvedCount(interview.bugs);

  return (
    <div className="flex h-dvh flex-col bg-canvas">
      <header className="flex h-14 shrink-0 items-center gap-1.5 border-b border-line bg-canvas px-2 sm:gap-3 sm:px-3">
        <Link to="/" aria-label="ReactPrep home" className="hidden rounded-lg md:flex">
          <Logo compact />
        </Link>
        {/* On phones the title is for screen readers only; the lesson has the details. */}
        <div className="sr-only min-w-0 flex-1 sm:not-sr-only">
          <p className="text-xs font-semibold text-interview">
            Mock interview · Bug {index + 1} of {interview.bugs.length}
          </p>
          <h1 className="truncate text-base leading-tight sm:text-lg">
            {exercise?.title ?? 'Unknown bug'}
          </h1>
        </div>
        <BugTabs interview={interview} />
        <div className="flex-1 sm:hidden" />
        <Clock deadline={interview.deadline} onTimeUp={onTimeUp} />
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setConfirmOpen(true);
          }}
        >
          <span>
            End<span className="hidden sm:inline"> interview</span>
          </span>
        </Button>
        <ThemeToggle />
      </header>
      <main className="min-h-0 flex-1">
        {exercise && bug ? (
          <Suspense fallback={<Loading />}>
            {/* A new key per bug gives each its own editor, preview and tests. */}
            <BugLoader
              key={bug.id}
              exercise={exercise}
              index={index}
              interview={interview}
              onFinish={() => {
                end('finished');
              }}
            />
          </Suspense>
        ) : (
          <PageMessage
            title="This bug couldn't be found"
            description="Move on to another bug, or end the interview."
          />
        )}
      </main>

      <Dialog
        title="End the interview?"
        open={confirmOpen}
        onClose={() => {
          setConfirmOpen(false);
        }}
      >
        <div className="p-5">
          <p className="text-muted">
            You have fixed {fixed} of {interview.bugs.length} bugs, with{' '}
            <TimeLeft deadline={interview.deadline} /> left. Bugs you haven’t fixed count
            as unsolved.
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setConfirmOpen(false);
              }}
            >
              Keep going
            </Button>
            <Button
              variant="interview"
              onClick={() => {
                setConfirmOpen(false);
                end('finished');
              }}
            >
              End interview
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

export function InterviewSessionPage() {
  const active = useInterviewStore((state) => state.active);
  if (!active) {
    return (
      <main>
        <PageMeta title="Mock interview · ReactPrep" noIndex />
        <PageMessage
          title="No interview in progress"
          description="Start one when you have about twenty minutes to spare."
          actions={<ButtonLink to={INTERVIEW_PATH}>Go to mock interview</ButtonLink>}
        />
      </main>
    );
  }
  return <RunningInterview interview={active} />;
}
