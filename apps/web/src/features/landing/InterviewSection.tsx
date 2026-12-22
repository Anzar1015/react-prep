import { Check, Timer } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { bugs } from '@/content/bugs';

const rules = [
  'Three bugs picked at random, so no two runs are the same',
  'One clock for all three, so you choose where to spend the time',
  'No hints, no solutions and no AI tutor until it is over',
  'Then an AI interviewer asks about each fix and scores how well you explain it',
];

const sample = bugs.find(({ id }) => id === 'late-answer-wins');

/** A still picture of the interview screen. */
function InterviewPreview() {
  if (!sample) return null;
  return (
    <div
      role="img"
      aria-label={`Example interview: bug 2 of 3, ${sample.title}, with 4 minutes 32 seconds left`}
      className="rounded-xl border border-line bg-surface shadow-xl shadow-ink/5 dark:shadow-black/30"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex size-7 items-center justify-center rounded-md bg-success/12 text-success">
            <Check className="size-4" />
          </span>
          <span className="flex size-7 items-center justify-center rounded-md bg-interview text-on-accent">
            2
          </span>
          <span className="flex size-7 items-center justify-center rounded-md bg-raised text-muted">
            3
          </span>
        </div>
        <span className="flex items-center gap-2 font-mono text-lg font-semibold text-interview">
          <Timer className="size-5" />
          4:32
        </span>
      </div>
      <div className="p-5">
        <p className="font-display text-2xl font-bold tracking-tight">{sample.title}</p>
        <p className="mt-2 text-muted">{sample.summary}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="interview">Hard</Badge>
          {sample.topics.map((topic) => (
            <Badge key={topic}>{topic}</Badge>
          ))}
        </div>
      </div>
    </div>
  );
}

export function InterviewSection() {
  return (
    <section className="bg-interview/6 py-20 sm:py-24">
      <Container className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl sm:text-4xl">Then practise with the clock running</h2>
          <p className="mt-4 max-w-xl text-lg text-pretty text-muted">
            Finding a bug is easier when nobody is waiting. A mock interview adds the part
            that is hard to rehearse alone.
          </p>
          <ul className="mt-6 space-y-3">
            {rules.map((rule) => (
              <li key={rule} className="flex gap-3">
                <Check className="mt-1 size-4 shrink-0 text-interview" aria-hidden />
                {rule}
              </li>
            ))}
          </ul>
          <ButtonLink to="/interview" size="lg" variant="interview" className="mt-8">
            Start a mock interview
          </ButtonLink>
        </div>
        <InterviewPreview />
      </Container>
    </section>
  );
}
