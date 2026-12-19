import { ArrowRight, Check, History, Timer } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { useNow } from '@/hooks/useNow';
import { budgetRange, formatClock, formatDuration, solvedCount } from './interview';
import { useInterviewHistory, useInterviewStore } from './interviewStore';
import { INTERVIEW_SESSION_PATH, resultPath } from './paths';
import { PageMeta } from '@/components/layout/PageMeta';
import { useSessionStore } from '@/features/account/session';

const range = budgetRange();

const rules = [
  {
    title: 'Three bugs, one of each level',
    text: 'An easy, a medium and a hard bug, picked at random from the Fix the Bug track.',
  },
  {
    title: `One clock of ${range.min}–${range.max} minutes`,
    text: 'The time is the sum of the three bugs’ budgets. Move between them freely and spend it where you like.',
  },
  {
    title: 'No hints, no solutions',
    text: 'Run the tests as often as you like. A bug counts as fixed the first time every test passes.',
  },
  {
    title: 'A results page at the end',
    text: 'See what you fixed and when. Finish early, or let the clock run out.',
  },
];

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function ActiveInterviewCard() {
  const active = useInterviewStore((state) => state.active);
  const now = useNow();
  if (!active) return null;
  const remaining = active.deadline - now;

  return (
    <Card className="flex flex-col gap-4 border-interview/40 bg-interview/6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-lg">You have an interview in progress</h2>
        <p className="mt-1 text-muted">
          {solvedCount(active.bugs)} of {active.bugs.length} bugs fixed ·{' '}
          {remaining > 0 ? `${formatClock(remaining)} left` : 'time is up'}
        </p>
      </div>
      <ButtonLink to={INTERVIEW_SESSION_PATH} variant="interview">
        {remaining > 0 ? 'Resume' : 'See results'}
        <ArrowRight className="size-4" aria-hidden />
      </ButtonLink>
    </Card>
  );
}

function PastResults() {
  const results = useInterviewHistory((state) => state.results);
  const signedIn = useSessionStore((state) => state.status === 'signed-in');
  if (results.length === 0) return null;

  return (
    <section aria-labelledby="past-results" className="mt-16">
      <h2 id="past-results" className="flex items-center gap-2 text-2xl">
        <History className="size-6 text-faint" aria-hidden />
        Your past interviews
      </h2>
      <p className="mt-1 text-muted">
        {signedIn ? 'Saved to your account.' : 'Kept on this device.'} The latest ten are
        listed.
      </p>
      <ul className="mt-6 divide-y divide-line rounded-xl border border-line bg-surface">
        {results.map((result) => (
          <li key={result.id}>
            <Link
              to={resultPath(result.id)}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-4 hover:bg-raised"
            >
              <span className="font-medium">{dateFormat.format(result.startedAt)}</span>
              <span className="text-muted">
                {solvedCount(result.bugs)} of {result.bugs.length} fixed ·{' '}
                {formatDuration(result.finishedAt - result.startedAt)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function InterviewPage() {
  const navigate = useNavigate();
  const hasActive = useInterviewStore((state) => state.active !== null);
  const start = useInterviewStore((state) => state.start);

  return (
    <Container className="max-w-4xl py-16 sm:py-20">
      <PageMeta
        title="Mock interview · ReactPrep"
        description="A timed mock interview: fix an easy, a medium and a hard React bug against one clock, with no hints or solutions."
        path="/interview"
      />
      <p className="flex items-center gap-2 font-semibold text-interview">
        <Timer className="size-5" aria-hidden />
        Mock interview
      </p>
      <h1 className="mt-3 text-4xl text-balance sm:text-5xl">
        Fix three bugs before the clock runs out
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-pretty text-muted">
        The same workspace as practice, minus the safety net. It’s the closest thing to a
        live debugging round you can rehearse alone.
      </p>

      <div className="mt-10">
        {hasActive ? (
          <ActiveInterviewCard />
        ) : (
          <Button
            size="lg"
            variant="interview"
            onClick={() => {
              start();
              void navigate(INTERVIEW_SESSION_PATH);
            }}
          >
            Start the interview
            <ArrowRight className="size-5" aria-hidden />
          </Button>
        )}
      </div>

      <section aria-labelledby="rules" className="mt-14">
        <h2 id="rules" className="text-2xl">
          How it works
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {rules.map((rule) => (
            <li key={rule.title}>
              <Card className="h-full">
                <h3 className="flex items-center gap-2 text-base">
                  <Check className="size-4 shrink-0 text-interview" aria-hidden />
                  {rule.title}
                </h3>
                <p className="mt-2 text-muted">{rule.text}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <PastResults />
    </Container>
  );
}
