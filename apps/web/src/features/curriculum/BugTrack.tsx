import { Clock, Timer } from 'lucide-react';
import { Link } from 'react-router';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { DifficultyBadge } from '@/components/ui/DifficultyBadge';
import { bugs as allBugs } from '@/content/bugs';
import { exercisePath } from '@/content/catalog';
import type { Bug } from '@/content/types';
import { countCompleted } from '@/features/progress/progress';
import { ExerciseMarker } from './ExerciseMarker';
import { TopicList } from './TopicList';
import { TrackHeader } from './TrackHeader';

function InterviewBanner() {
  return (
    <div className="mb-4 flex flex-col gap-4 rounded-xl bg-interview/10 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex gap-4">
        <Timer className="mt-1 size-6 shrink-0 text-interview" aria-hidden />
        <div>
          <h3 className="text-xl">Feeling ready? Try a mock interview</h3>
          <p className="mt-1 text-pretty text-muted">
            Three of these bugs at random, one clock, no hints.
          </p>
        </div>
      </div>
      <ButtonLink to="/interview" variant="interview">
        Start interview
      </ButtonLink>
    </div>
  );
}

interface BugTrackProps {
  bugs: Bug[];
  completed: string[];
}

export function BugTrack({ bugs, completed }: BugTrackProps) {
  return (
    <section aria-labelledby="bugs">
      <TrackHeader
        id="bugs"
        title="Fix"
        description="Each component is broken in one specific way. Find the cause, repair it and make the tests pass."
        done={countCompleted(allBugs, completed)}
        total={allBugs.length}
        tone="interview"
      />
      <InterviewBanner />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {bugs.map(({ id, number, title, summary, topics, difficulty, minutes }) => (
          <li key={id}>
            <Link
              to={exercisePath(id)}
              className="group flex h-full flex-col rounded-xl border border-line bg-surface p-5 transition-colors hover:border-interview"
            >
              <div className="flex items-center justify-between gap-3">
                <ExerciseMarker
                  number={number}
                  done={completed.includes(id)}
                  tone="interview"
                />
                <div className="flex items-center gap-2.5 text-xs text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" aria-hidden />
                    {minutes} min
                  </span>
                  <DifficultyBadge difficulty={difficulty} />
                </div>
              </div>
              <p className="mt-4 font-semibold transition-colors group-hover:text-interview">
                {title}
              </p>
              <p className="mt-1 mb-4 text-sm text-pretty text-muted">{summary}</p>
              <TopicList topics={topics} className="mt-auto" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
