import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { bugs } from '@/content/bugs';
import { exercisePath } from '@/content/catalog';
import { chapters } from '@/content/chapters';
import { projects } from '@/content/projects';
import type { Tone } from '@/components/ui/tone';
import { ExerciseMarker } from '@/features/curriculum/ExerciseMarker';
import { useProgressStore } from '@/features/progress/progress';
import { cn } from '@/lib/cn';

interface NavItem {
  id: string;
  number: number;
  title: string;
}

const groups: { title: string; tone: Tone; items: NavItem[] }[] = [
  { title: 'Learn', tone: 'learn', items: chapters },
  { title: 'Fix', tone: 'interview', items: bugs },
  ...projects.map((project) => ({
    title: `Build: ${project.title}`,
    tone: 'project' as const,
    items: project.steps.map((step, index) => ({ ...step, number: index + 1 })),
  })),
];

interface ExerciseNavProps {
  currentId: string;
  onNavigate?: () => void;
}

export function ExerciseNav({ currentId, onNavigate }: ExerciseNavProps) {
  const completed = useProgressStore((state) => state.completed);
  const current = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    current.current?.scrollIntoView?.({ block: 'center' });
  }, []);

  return (
    <nav aria-label="Exercises" className="space-y-6 p-3 pb-6">
      {groups.map(({ title, tone, items }) => (
        <div key={title}>
          <h2 className="px-2 pb-1.5 font-sans text-xs font-semibold tracking-wider text-faint uppercase">
            {title}
          </h2>
          <ul className="space-y-0.5">
            {items.map(({ id, number, title: itemTitle }) => {
              const isCurrent = id === currentId;
              return (
                <li key={id}>
                  <Link
                    ref={isCurrent ? current : undefined}
                    to={exercisePath(id)}
                    onClick={onNavigate}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors',
                      isCurrent
                        ? 'bg-raised font-semibold text-ink'
                        : 'text-muted hover:bg-raised/60 hover:text-ink',
                    )}
                  >
                    <ExerciseMarker
                      number={number}
                      done={completed.includes(id)}
                      tone={tone}
                      className="size-6 rounded-md text-xs"
                    />
                    <span className="truncate">{itemTitle}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
