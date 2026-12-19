import { Clock, Lightbulb } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Markdown } from '@/components/ui/Markdown';
import { tracks } from '@/content/tracks';
import { DifficultyBadge } from '@/components/ui/DifficultyBadge';
import { renderInlineMarkdown } from '@/components/ui/InlineMarkdown';
import type { ExerciseSession } from '../useExerciseSession';
import { Pane } from './Pane';

export function LessonPane({
  session,
  headerHidden,
}: {
  session: ExerciseSession;
  headerHidden?: boolean;
}) {
  const { exercise, content, hintsShown, showNextHint, mode } = session;
  const track = tracks[exercise.track];
  const allShown = hintsShown >= content.hints.length;

  return (
    <Pane title="Lesson" headerHidden={headerHidden} bodyClassName="overflow-y-auto">
      <div className="mx-auto max-w-2xl px-5 py-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Badge tone={track.tone}>{exercise.position}</Badge>
          {exercise.difficulty && <DifficultyBadge difficulty={exercise.difficulty} />}
          {exercise.minutes && (
            <Badge>
              <Clock className="size-3.5" aria-hidden />
              {exercise.minutes} min
            </Badge>
          )}
          {exercise.topics.map((topic) => (
            <Badge key={topic} className="font-medium">
              {topic}
            </Badge>
          ))}
        </div>

        <Markdown source={content.brief} />

        {mode === 'practice' && content.hints.length > 0 && (
          <section aria-label="Hints" className="mt-8 rounded-xl bg-project/8 p-4">
            <h2 className="flex items-center gap-2 text-base">
              <Lightbulb className="size-4 text-project" aria-hidden />
              Stuck? Take a hint
            </h2>
            <ol aria-live="polite" className="mt-3 space-y-2 empty:hidden">
              {content.hints.slice(0, hintsShown).map((hint, index) => (
                <li key={hint} className="flex gap-3 text-sm leading-relaxed text-muted">
                  <span className="font-semibold text-ink">{index + 1}.</span>
                  <span>{renderInlineMarkdown(hint)}</span>
                </li>
              ))}
            </ol>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              disabled={allShown}
              onClick={showNextHint}
            >
              {allShown
                ? 'No more hints'
                : `Show hint ${hintsShown + 1} of ${content.hints.length}`}
            </Button>
          </section>
        )}
      </div>
    </Pane>
  );
}
