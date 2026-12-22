import { ArrowRight, Check, MessagesSquare, Minus, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Container } from '@/components/layout/Container';
import { PageMessage } from '@/components/layout/PageMessage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { DifficultyBadge } from '@/components/ui/DifficultyBadge';
import { exercisePath, findExercise } from '@/content/catalog';
import { useAiAvailable } from '@/features/ai/aiStore';
import { DebriefDialog } from '@/features/debrief/DebriefDialog';
import { useDebriefStore } from '@/features/debrief/debriefStore';
import { cn } from '@/lib/cn';
import { formatDuration, solvedCount, type InterviewResult } from './interview';
import { useInterviewHistory, useInterviewStore } from './interviewStore';
import { INTERVIEW_PATH, INTERVIEW_SESSION_PATH } from './paths';
import { PageMeta } from '@/components/layout/PageMeta';

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'long',
  timeStyle: 'short',
});

function headline(solved: number, total: number) {
  if (solved === total) return 'Every bug fixed';
  if (solved === 0) return 'No bugs fixed this time';
  return `${solved} of ${total} bugs fixed`;
}

function Stat({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <Card>
      <dt className="text-sm font-medium text-muted">{label}</dt>
      <dd className="mt-1 font-display text-3xl font-bold tracking-tight">{value}</dd>
      {detail && <dd className="mt-1 text-sm text-faint">{detail}</dd>}
    </Card>
  );
}

function BugRow({
  bug,
  number,
  resultId,
}: {
  bug: InterviewResult['bugs'][number];
  number: number;
  resultId: string;
}) {
  const exercise = findExercise(bug.id);
  const debrief = useDebriefStore((state) => state.results[resultId]?.[bug.id]);
  const canDiscuss = useAiAvailable() && debrief !== undefined && exercise !== undefined;
  const [discussing, setDiscussing] = useState(false);
  const score = debrief?.assessment?.score;
  const solved = bug.solvedAfter !== null;
  const tried = bug.total !== null;
  const Icon = solved ? Check : tried ? X : Minus;

  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-lg',
          solved ? 'bg-success/12 text-success' : 'bg-raised text-faint',
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-faint">Bug {number}</span>
          <span className="font-semibold">{exercise?.title ?? bug.id}</span>
          {exercise?.difficulty && <DifficultyBadge difficulty={exercise.difficulty} />}
        </p>
        <p className="mt-1 text-sm text-muted">
          {solved
            ? `Fixed ${formatDuration(bug.solvedAfter ?? 0)} into the interview`
            : tried
              ? `Not fixed. Best check: ${bug.bestPassed ?? 0} of ${bug.total ?? 0} tests passed`
              : 'Not fixed. The tests were never run'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {canDiscuss && (
          <Button
            variant={score === undefined ? 'interview' : 'outline'}
            size="sm"
            onClick={() => {
              setDiscussing(true);
            }}
          >
            <MessagesSquare className="size-4" aria-hidden />
            {score === undefined ? 'Discuss your fix' : `Explanation ${score}/5`}
          </Button>
        )}
        {exercise && (
          <ButtonLink to={exercisePath(exercise.id)} variant="outline" size="sm">
            {solved ? 'Practise again' : 'Practise it'}
          </ButtonLink>
        )}
      </div>
      {canDiscuss && (
        <DebriefDialog
          resultId={resultId}
          exercise={exercise}
          open={discussing}
          onClose={() => {
            setDiscussing(false);
          }}
        />
      )}
    </li>
  );
}

export function InterviewResultsPage() {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const result = useInterviewHistory((state) =>
    state.results.find(({ id }) => id === resultId),
  );
  const hasActive = useInterviewStore((state) => state.active !== null);
  const start = useInterviewStore((state) => state.start);

  if (!result) {
    return (
      <main>
        <PageMeta title="Result not found · ReactPrep" noIndex />
        <PageMessage
          title="Result not found"
          description="Results are kept on the device where the interview ran, and only the latest ten are kept."
          actions={<ButtonLink to={INTERVIEW_PATH}>Go to mock interview</ButtonLink>}
        />
      </main>
    );
  }

  const solved = solvedCount(result.bugs);
  const used = result.finishedAt - result.startedAt;

  return (
    <Container className="max-w-4xl py-16 sm:py-20">
      <PageMeta title="Interview results · ReactPrep" noIndex />
      <p className="font-semibold text-interview">Interview results</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">
        {headline(solved, result.bugs.length)}
      </h1>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-muted">
        {dateFormat.format(result.startedAt)}
        <Badge tone={result.reason === 'time-up' ? 'interview' : 'neutral'}>
          {result.reason === 'time-up' ? 'Time ran out' : 'Ended early'}
        </Badge>
      </p>

      <dl className="mt-10 grid gap-4 sm:grid-cols-2">
        <Stat label="Bugs fixed" value={`${solved} / ${result.bugs.length}`} />
        <Stat
          label="Time used"
          value={formatDuration(used)}
          detail={`of ${formatDuration(result.budget)} available`}
        />
      </dl>

      <section aria-labelledby="bug-breakdown" className="mt-12">
        <h2 id="bug-breakdown" className="text-2xl">
          Bug by bug
        </h2>
        <ol className="mt-5 divide-y divide-line rounded-xl border border-line bg-surface">
          {result.bugs.map((bug, index) => (
            <BugRow key={bug.id} bug={bug} number={index + 1} resultId={result.id} />
          ))}
        </ol>
        <p className="mt-3 text-sm text-faint">
          Practice keeps its own copy of the code, so your interview attempts don’t
          replace your practice drafts.
        </p>
      </section>

      <div className="mt-12 flex flex-wrap gap-3">
        {hasActive ? (
          <ButtonLink to={INTERVIEW_SESSION_PATH} variant="interview" size="lg">
            Resume your current interview
            <ArrowRight className="size-5" aria-hidden />
          </ButtonLink>
        ) : (
          <Button
            variant="interview"
            size="lg"
            onClick={() => {
              start();
              void navigate(INTERVIEW_SESSION_PATH);
            }}
          >
            Start another interview
            <ArrowRight className="size-5" aria-hidden />
          </Button>
        )}
        <ButtonLink to="/learn" variant="outline" size="lg">
          Back to the curriculum
        </ButtonLink>
      </div>
    </Container>
  );
}
