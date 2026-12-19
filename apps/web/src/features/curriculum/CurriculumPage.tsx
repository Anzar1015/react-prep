import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { exercisePath, exercises } from '@/content/catalog';
import {
  countCompleted,
  findNextExercise,
  useProgressStore,
} from '@/features/progress/progress';
import { BugTrack } from './BugTrack';
import { ChapterTrack } from './ChapterTrack';
import { CurriculumFilters } from './CurriculumFilters';
import { filterCatalog, parseTrack } from './filterCatalog';
import { ProjectTrack } from './ProjectTrack';
import { PageMeta } from '@/components/layout/PageMeta';

function ProgressCard({ completed }: { completed: string[] }) {
  const done = countCompleted(exercises, completed);
  const next = findNextExercise(completed);

  return (
    <Card className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8 sm:p-6">
      <div className="flex-1">
        <p className="mb-3 flex items-baseline justify-between gap-4">
          <span className="font-semibold">
            {done} of {exercises.length} exercises done
          </span>
          <span className="text-sm text-muted tabular-nums">
            {Math.round((done / exercises.length) * 100)}%
          </span>
        </p>
        <ProgressBar value={done} max={exercises.length} label="Overall progress" />
        <p className="mt-3 text-sm text-muted">
          {next ? `Up next: ${next.title}` : 'You have solved everything. Well done!'}
        </p>
      </div>
      {next && (
        <ButtonLink to={exercisePath(next.id)}>
          {done > 0 ? 'Continue learning' : 'Start learning'}
          <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
      )}
    </Card>
  );
}

export function CurriculumPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const completed = useProgressStore((state) => state.completed);

  const track = parseTrack(searchParams.get('track'));
  const { parts, bugs, projects } = filterCatalog(track, query);
  const isEmpty = parts.length + bugs.length + projects.length === 0;

  return (
    <Container className="py-12 sm:py-16">
      <PageMeta
        title="Curriculum · ReactPrep"
        description="Every exercise in order: 19 chapters, 16 bugs to fix and 3 projects built in steps. See your progress and pick up where you left off."
        path="/learn"
      />
      <h1 className="text-4xl sm:text-5xl">Curriculum</h1>
      <p className="mt-3 mb-8 max-w-2xl text-lg text-pretty text-muted">
        Learn an idea, fix it when it breaks, then build something with it. Open any
        exercise in any order.
      </p>
      <ProgressCard completed={completed} />
      <div className="mt-8 mb-12">
        <CurriculumFilters track={track} query={query} onQueryChange={setQuery} />
      </div>
      {isEmpty ? (
        <div role="status" className="py-16 text-center">
          <p className="text-lg font-semibold">No exercises match “{query.trim()}”</p>
          <p className="mt-1 mb-6 text-muted">
            Try a hook name or a topic, or look in all tracks.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setQuery('');
            }}
          >
            Clear search
          </Button>
        </div>
      ) : (
        <div className="space-y-20">
          {parts.length > 0 && <ChapterTrack parts={parts} completed={completed} />}
          {bugs.length > 0 && <BugTrack bugs={bugs} completed={completed} />}
          {projects.length > 0 && (
            <ProjectTrack projects={projects} completed={completed} />
          )}
        </div>
      )}
    </Container>
  );
}
