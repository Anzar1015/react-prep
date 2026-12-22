import type { InterviewAssessment } from '@reactprep/shared';
import { COACH_LIMITS as L } from '@reactprep/shared/limits';
import { Check, LoaderCircle, MessagesSquare, RotateCcw, Send } from 'lucide-react';
import {
  Suspense,
  use,
  useEffect,
  useId,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { Button } from '@/components/ui/Button';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { Dialog } from '@/components/ui/Dialog';
import { renderInlineMarkdown } from '@/components/ui/InlineMarkdown';
import { inputStyles } from '@/components/ui/TextField';
import { loadExerciseContent } from '@/content/exerciseContent';
import type { Exercise } from '@/content/types';
import { AiNotice } from '@/features/ai/AiNotice';
import { ensureQuota, useOutOfQuestions } from '@/features/ai/aiStore';
import { cn } from '@/lib/cn';
import {
  answer,
  assess,
  begin,
  restart,
  retry,
  stopDebrief,
  useDebriefActivity,
  useDebriefStore,
  type DebriefCase,
} from './debriefStore';

const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

const scoreWords = ['', 'Not yet there', 'Weak', 'Fair', 'Strong', 'Excellent'] as const;

const rootCauseWords: Record<InterviewAssessment['rootCause'], string> = {
  clear: 'You named the root cause',
  partial: 'You came close to the root cause',
  missing: 'The root cause wasn’t named',
};

function Assessment({ assessment }: { assessment: InterviewAssessment }) {
  const { score, rootCause, summary, strengths, improvements } = assessment;
  return (
    <section
      aria-labelledby="debrief-verdict"
      className="rounded-xl border border-line p-5"
    >
      <h3 id="debrief-verdict" className="sr-only">
        Feedback
      </h3>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-4xl font-bold">
          {score}
          <span className="text-xl text-faint">/5</span>
        </span>
        <span className="font-semibold">{scoreWords[score]} explanation</span>
      </p>
      <p
        className={cn(
          'mt-1 text-sm font-medium',
          rootCause === 'clear'
            ? 'text-success'
            : rootCause === 'partial'
              ? 'text-project'
              : 'text-danger',
        )}
      >
        {rootCauseWords[rootCause]}
      </p>
      <p className="mt-4 leading-relaxed text-ink">{renderInlineMarkdown(summary)}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {[
          { title: 'Went well', items: strengths },
          { title: 'To work on', items: improvements },
        ].map(
          ({ title, items }) =>
            items.length > 0 && (
              <div key={title}>
                <h4 className="text-sm font-semibold">{title}</h4>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted marker:text-faint">
                  {items.map((item) => (
                    <li key={item}>{renderInlineMarkdown(item)}</li>
                  ))}
                </ul>
              </div>
            ),
        )}
      </div>
    </section>
  );
}

function Conversation({
  resultId,
  exercise,
  debriefCase,
}: {
  resultId: string;
  exercise: Exercise;
  debriefCase: DebriefCase;
}) {
  const bugId = exercise.id;
  const debrief = useDebriefStore((state) => state.results[resultId]?.[bugId]);
  const { pending, streaming, error } = useDebriefActivity();
  const outOfQuestions = useOutOfQuestions();
  const [draft, setDraft] = useState('');
  const inputId = useId();
  const noticeId = useId();

  useEffect(() => {
    begin(resultId, bugId);
    ensureQuota();
    useDebriefActivity.setState({ error: null });
    return stopDebrief;
  }, [resultId, bugId]);

  if (!debrief) return null;
  const { messages, assessment } = debrief;
  const answered = messages.filter((message) => message.role === 'candidate').length;
  const yourTurn = !assessment && !pending && messages.at(-1)?.role === 'interviewer';

  const send = () => {
    if (!draft.trim() || !yourTurn || outOfQuestions) return;
    const text = draft;
    setDraft('');
    void answer(resultId, bugId, text, debriefCase);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-muted">
        As at the end of a real interview: explain your fix, answer up to{' '}
        {L.debriefAnswers - 1} follow-up questions, then get feedback on how clearly you
        explained it.
      </p>
      <details className="rounded-lg border border-line">
        <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold">
          Your fix
        </summary>
        <CodeBlock
          code={debrief.code}
          label="Your fix"
          className="border-t border-line text-ink"
        />
      </details>

      <ol aria-label="Debrief" className="flex flex-col gap-4">
        {messages.map((message, index) =>
          message.role === 'interviewer' ? (
            <li key={index} className="mr-6 text-sm leading-relaxed">
              <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-interview">
                <MessagesSquare className="size-3.5" aria-hidden />
                Interviewer
              </p>
              <p className="text-ink">{renderInlineMarkdown(message.text)}</p>
            </li>
          ) : (
            <li
              key={index}
              className="ml-8 self-end rounded-xl rounded-br-sm bg-interview/10 px-3.5 py-2.5 text-sm whitespace-pre-wrap text-ink"
            >
              <span className="sr-only">You: </span>
              {message.text}
            </li>
          ),
        )}
        {pending === 'reply' && (
          <li className="mr-6 text-sm leading-relaxed">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-interview">
              <MessagesSquare className="size-3.5" aria-hidden />
              Interviewer
            </p>
            {streaming ? (
              <p className="text-ink">{streaming}</p>
            ) : (
              <p className="flex items-center gap-2 text-muted">
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
                Thinking…
              </p>
            )}
          </li>
        )}
      </ol>

      <p
        role="status"
        className={cn(
          pending === 'assess' ? 'flex items-center gap-2 text-sm text-muted' : 'sr-only',
        )}
      >
        {pending === 'assess' && (
          <>
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            Weighing up your answers…
          </>
        )}
        {!pending && assessment && `Feedback ready: ${assessment.score} out of 5.`}
        {!pending &&
          !assessment &&
          yourTurn &&
          answered > 0 &&
          'The interviewer asked a follow-up question.'}
      </p>

      {error && (
        <div role="alert" className="rounded-lg border border-danger/40 px-4 py-3">
          <p className="text-sm text-danger">{error}</p>
          {messages.at(-1)?.role === 'candidate' && !assessment && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-1 -ml-2"
              onClick={() => {
                void retry(resultId, bugId, debriefCase);
              }}
            >
              <RotateCcw className="size-4" aria-hidden />
              Try again
            </Button>
          )}
        </div>
      )}

      {assessment && (
        <>
          <Assessment assessment={assessment} />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              restart(resultId, bugId);
            }}
          >
            <RotateCcw className="size-4" aria-hidden />
            Discuss it again
          </Button>
        </>
      )}

      {yourTurn && (
        <form onSubmit={submit} className="space-y-3">
          <label htmlFor={inputId} className="text-sm font-semibold">
            Your answer{' '}
            <span className="font-normal text-faint">
              ({answered + 1} of {L.debriefAnswers})
            </span>
          </label>
          <textarea
            id={inputId}
            rows={4}
            value={draft}
            maxLength={L.messageLength}
            disabled={outOfQuestions}
            aria-describedby={noticeId}
            onChange={(event) => {
              setDraft(event.target.value);
            }}
            onKeyDown={onKeyDown}
            className={cn(inputStyles, 'h-auto resize-y py-2.5')}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              variant="interview"
              size="sm"
              disabled={!draft.trim() || outOfQuestions}
            >
              <Send className="size-4" aria-hidden />
              Send answer
            </Button>
            {answered > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={outOfQuestions}
                onClick={() => {
                  void assess(resultId, bugId, debriefCase);
                }}
              >
                <Check className="size-4" aria-hidden />
                Finish and get feedback
              </Button>
            )}
          </div>
        </form>
      )}

      <AiNotice
        id={noticeId}
        sent="Your answers, your fix and the bug are"
        className="border-t border-line pt-4"
      />
    </div>
  );
}

function Loader({ resultId, exercise }: { resultId: string; exercise: Exercise }) {
  const content = use(loadExerciseContent(exercise.id));
  const debrief = useDebriefStore((state) => state.results[resultId]?.[exercise.id]);
  if (!content || !debrief) {
    return (
      <p className="text-muted">
        This fix can’t be discussed: its bug couldn’t be loaded.
      </p>
    );
  }
  const debriefCase: DebriefCase = {
    exerciseId: exercise.id,
    title: clip(exercise.title, L.titleLength),
    brief: clip(content.brief, L.briefLength),
    starter: clip(content.starter, L.codeLength),
    solution: clip(content.solution, L.codeLength),
    code: clip(debrief.code, L.codeLength),
    solvedAfter: debrief.solvedAfter,
  };
  return (
    <Conversation resultId={resultId} exercise={exercise} debriefCase={debriefCase} />
  );
}

/** A conversation with the AI interviewer about how one bug was fixed. */
export function DebriefDialog({
  resultId,
  exercise,
  open,
  onClose,
}: {
  resultId: string;
  exercise: Exercise;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog title={`Debrief: ${exercise.title}`} open={open} onClose={onClose}>
      <div className="p-5">
        <Suspense
          fallback={
            <p role="status" className="flex items-center gap-2 text-muted">
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              Loading
            </p>
          }
        >
          <Loader resultId={resultId} exercise={exercise} />
        </Suspense>
      </div>
    </Dialog>
  );
}
