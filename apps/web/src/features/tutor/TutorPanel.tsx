import { TUTOR_LIMITS } from '@reactprep/shared/limits';
import {
  Eraser,
  LoaderCircle,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { inputStyles } from '@/components/ui/TextField';
import { Markdown } from '@/components/ui/Markdown';
import { Pane } from '@/features/workspace/panes/Pane';
import type { ExerciseSession } from '@/features/workspace/useExerciseSession';
import { cn } from '@/lib/cn';
import { tutorContext, type ThreadMessage } from './tutorContext';
import {
  ask,
  clearThread,
  loadQuota,
  retryLast,
  stopAnswer,
  useTutorStore,
} from './tutorStore';

const NO_MESSAGES: ThreadMessage[] = [];
/** How close to the bottom counts as "reading the latest", in pixels. */
const PINNED_SLACK = 48;

function suggestionsFor(session: ExerciseSession) {
  const { check, code, preview } = session;
  const failing =
    check.status === 'done' &&
    check.code === code &&
    check.results.some((r) => !r.passed);
  return [
    preview.error ? 'What does this error mean?' : null,
    failing ? 'Why are my tests failing?' : null,
    'Where should I start?',
    'Explain the idea behind this exercise.',
  ].filter((suggestion): suggestion is string => suggestion !== null);
}

function Message({ message, onRetry }: { message: ThreadMessage; onRetry?: () => void }) {
  if (message.role === 'learner') {
    return (
      <li className="ml-8 self-end rounded-xl rounded-br-sm bg-learn/10 px-3.5 py-2.5 text-sm whitespace-pre-wrap text-ink">
        <span className="sr-only">You: </span>
        {message.text}
      </li>
    );
  }
  return (
    <li className="mr-4 text-sm">
      <span className="sr-only">Tutor: </span>
      {message.status === 'error' ? (
        <div className="rounded-xl border border-danger/40 px-3.5 py-2.5">
          <p className="text-danger">{message.text}</p>
          {onRetry && (
            <Button variant="ghost" size="sm" className="mt-1 -ml-2" onClick={onRetry}>
              <RotateCcw className="size-4" aria-hidden />
              Try again
            </Button>
          )}
        </div>
      ) : message.text ? (
        <>
          <Markdown source={message.text} />
          {message.status === 'stopped' && (
            <p className="mt-2 text-xs text-faint">Stopped.</p>
          )}
        </>
      ) : message.status === 'stopped' ? (
        <p className="text-xs text-faint">Stopped before answering.</p>
      ) : (
        <p className="flex items-center gap-2 text-muted">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          Thinking…
        </p>
      )}
    </li>
  );
}

/**
 * A chat with the AI tutor about the open exercise. It sees the lesson, the
 * code and the latest results, and is told to nudge rather than solve.
 */
export function TutorPanel({
  session,
  onClose,
  headerHidden,
}: {
  session: ExerciseSession;
  onClose?: () => void;
  headerHidden?: boolean;
}) {
  const exerciseId = session.exercise.id;
  const thread = useTutorStore((state) => state.threads[exerciseId]) ?? NO_MESSAGES;
  const answering = useTutorStore((state) => state.answering !== null);
  const quota = useTutorStore((state) => state.quota);
  const [draft, setDraft] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const inputId = useId();
  const noticeId = useId();
  const outOfQuestions = quota?.remaining === 0;

  useEffect(() => {
    if (!useTutorStore.getState().quota) void loadQuota();
  }, []);

  // Follow the answer as it arrives, unless the learner has scrolled up to read.
  const latest = thread.at(-1);
  useEffect(() => {
    const list = listRef.current;
    if (list && pinned.current) list.scrollTop = list.scrollHeight;
  }, [thread.length, latest?.text]);

  const announceResult = () => {
    const reply = useTutorStore.getState().threads[exerciseId]?.at(-1);
    setAnnouncement(
      reply?.status === 'error'
        ? reply.text
        : reply?.status === 'stopped'
          ? 'Stopped.'
          : 'The tutor answered.',
    );
  };

  const send = (question: string) => {
    if (!question.trim() || answering || outOfQuestions) return;
    pinned.current = true;
    setDraft('');
    setAnnouncement('');
    void ask(exerciseId, question, tutorContext(session)).then(announceResult);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send(draft);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send(draft);
    }
  };

  const retry = () => {
    pinned.current = true;
    setAnnouncement('');
    void retryLast(exerciseId, tutorContext(session))?.then(announceResult);
  };

  return (
    <Pane
      title={
        <>
          <Sparkles className="size-3.5 text-learn" aria-hidden />
          Tutor
        </>
      }
      headerHidden={headerHidden}
      actions={
        <>
          <IconButton
            label="Clear conversation"
            className="size-8"
            disabled={thread.length === 0}
            onClick={() => {
              clearThread(exerciseId);
            }}
          >
            <Eraser className="size-4" aria-hidden />
          </IconButton>
          {onClose && (
            <IconButton label="Close tutor" className="size-8" onClick={onClose}>
              <X className="size-4" aria-hidden />
            </IconButton>
          )}
        </>
      }
      bodyClassName="flex flex-col"
    >
      <div
        ref={listRef}
        onScroll={(event) => {
          const list = event.currentTarget;
          pinned.current =
            list.scrollHeight - list.scrollTop - list.clientHeight < PINNED_SLACK;
        }}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-4"
      >
        {thread.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-muted">
              Stuck, or curious why something works? Ask about this exercise. The tutor
              sees the lesson, your code and your latest test results, and helps you find
              the answer rather than handing it over.
            </p>
            <ul aria-label="Suggested questions" className="flex flex-wrap gap-2">
              {suggestionsFor(session).map((suggestion) => (
                <li key={suggestion}>
                  <button
                    type="button"
                    disabled={answering || outOfQuestions}
                    onClick={() => {
                      send(suggestion);
                    }}
                    className="rounded-full border border-line-strong px-3 py-1.5 text-left text-sm text-ink transition-colors hover:border-learn hover:text-learn disabled:opacity-50"
                  >
                    {suggestion}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ol aria-label="Conversation" className="flex flex-col gap-4">
            {thread.map((message, index) => (
              <Message
                key={message.id}
                message={message}
                onRetry={index === thread.length - 1 && !answering ? retry : undefined}
              />
            ))}
          </ol>
        )}
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      <form onSubmit={submit} className="shrink-0 border-t border-line p-3">
        <label htmlFor={inputId} className="sr-only">
          Ask the tutor about this exercise
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id={inputId}
            rows={2}
            value={draft}
            maxLength={TUTOR_LIMITS.messageLength}
            disabled={outOfQuestions}
            aria-describedby={noticeId}
            placeholder={
              outOfQuestions ? 'No questions left today' : 'Ask about this exercise…'
            }
            onChange={(event) => {
              setDraft(event.target.value);
            }}
            onKeyDown={onKeyDown}
            className={cn(
              inputStyles,
              'h-auto max-h-40 min-h-11 flex-1 resize-none py-2',
            )}
          />
          {answering ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11"
              onClick={stopAnswer}
            >
              <Square className="size-3.5 fill-current" aria-hidden />
              Stop
            </Button>
          ) : (
            <Button
              type="submit"
              size="sm"
              className="h-11"
              disabled={!draft.trim() || outOfQuestions}
            >
              <SendHorizontal className="size-4" aria-hidden />
              Ask
            </Button>
          )}
        </div>
        <div id={noticeId} className="mt-2 space-y-1 text-xs leading-relaxed text-faint">
          {quota && (
            <p className={cn(outOfQuestions && 'text-danger')}>
              {outOfQuestions
                ? `You’ve used all ${quota.limit} of today’s questions. More tomorrow.`
                : `${quota.remaining} of ${quota.limit} questions left today.`}
            </p>
          )}
          <p>
            Your question, code and test results are sent to Google’s Gemini API (free
            tier), which may use them to improve Google’s products. Don’t include personal
            information.
          </p>
        </div>
      </form>
    </Pane>
  );
}
