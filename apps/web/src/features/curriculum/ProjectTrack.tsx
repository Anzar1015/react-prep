import { Link } from 'react-router';
import { Card } from '@/components/ui/Card';
import { exercisePath } from '@/content/catalog';
import { projects as allProjects } from '@/content/projects';
import type { Project } from '@/content/types';
import { countCompleted } from '@/features/progress/progress';
import { ExerciseMarker } from './ExerciseMarker';
import { TopicList } from './TopicList';
import { TrackHeader } from './TrackHeader';

const allSteps = allProjects.flatMap((project) => project.steps);

interface ProjectTrackProps {
  projects: Project[];
  completed: string[];
}

export function ProjectTrack({ projects, completed }: ProjectTrackProps) {
  return (
    <section aria-labelledby="projects">
      <TrackHeader
        id="projects"
        title="Build"
        description="Small apps in three steps. Each step continues from the one before it."
        done={countCompleted(allSteps, completed)}
        total={allSteps.length}
        tone="project"
      />
      <div className="grid gap-4 lg:grid-cols-3">
        {projects.map(({ id, title, summary, topics, steps }) => (
          <Card key={id} className="flex flex-col p-0">
            <div className="p-5">
              <h3 className="text-xl">{title}</h3>
              <p className="mt-1.5 mb-4 text-sm text-pretty text-muted">{summary}</p>
              <TopicList topics={topics} />
            </div>
            <ol className="mt-auto divide-y divide-line border-t border-line">
              {steps.map((step, index) => (
                <li key={step.id}>
                  <Link
                    to={exercisePath(step.id)}
                    className="flex items-center gap-3 px-5 py-3 text-sm font-medium -outline-offset-2 transition-colors hover:text-project"
                  >
                    <ExerciseMarker
                      number={index + 1}
                      done={completed.includes(step.id)}
                      tone="project"
                      className="size-7 rounded-md text-sm"
                    />
                    {step.title}
                  </Link>
                </li>
              ))}
            </ol>
          </Card>
        ))}
      </div>
    </section>
  );
}
