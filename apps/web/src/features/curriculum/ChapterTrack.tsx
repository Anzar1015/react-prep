import { Link } from 'react-router';
import { exercisePath } from '@/content/catalog';
import { chapters } from '@/content/chapters';
import type { ChapterPart } from '@/content/types';
import { countCompleted } from '@/features/progress/progress';
import { ExerciseMarker } from './ExerciseMarker';
import { TopicList } from './TopicList';
import { TrackHeader } from './TrackHeader';

interface ChapterTrackProps {
  parts: ChapterPart[];
  completed: string[];
}

export function ChapterTrack({ parts, completed }: ChapterTrackProps) {
  return (
    <section aria-labelledby="chapters">
      <TrackHeader
        id="chapters"
        title="Learn"
        description="Short chapters that build on each other. Start at the top if React is new to you."
        done={countCompleted(chapters, completed)}
        total={chapters.length}
        tone="learn"
      />
      <div className="space-y-10">
        {parts.map((part) => (
          <div key={part.title}>
            <h3 className="mb-3 text-lg">{part.title}</h3>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {part.chapters.map(({ id, number, title, summary, topics }) => (
                <li key={id}>
                  <Link
                    to={exercisePath(id)}
                    className="group flex gap-4 p-4 -outline-offset-2 transition-colors hover:bg-raised/50 sm:px-5"
                  >
                    <ExerciseMarker
                      number={number}
                      done={completed.includes(id)}
                      tone="learn"
                    />
                    <div className="min-w-0 flex-1 lg:flex lg:items-center lg:justify-between lg:gap-6">
                      <div>
                        <p className="font-semibold transition-colors group-hover:text-learn">
                          {title}
                        </p>
                        <p className="text-sm text-pretty text-muted">{summary}</p>
                      </div>
                      <TopicList
                        topics={topics}
                        className="mt-3 lg:mt-0 lg:justify-end"
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
