import { ChevronLeft, ChevronRight, PanelLeft, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { iconButtonStyles } from '@/components/ui/buttonStyles';
import { IconButton } from '@/components/ui/IconButton';
import { Logo } from '@/components/ui/Logo';
import { textTone } from '@/components/ui/tone';
import { exercisePath, neighbours } from '@/content/catalog';
import { tracks } from '@/content/tracks';
import type { Exercise } from '@/content/types';
import { ThemeToggle } from '@/features/theme/ThemeToggle';
import { cn } from '@/lib/cn';

function StepLink({
  exercise,
  direction,
}: {
  exercise?: Exercise;
  direction: 'previous' | 'next';
}) {
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight;
  const label = exercise
    ? `${direction === 'previous' ? 'Previous' : 'Next'}: ${exercise.title}`
    : `No ${direction} exercise`;
  if (!exercise) {
    return (
      <span aria-disabled="true" aria-label={label} className={iconButtonStyles}>
        <Icon className="size-5" aria-hidden />
      </span>
    );
  }
  return (
    <Link
      to={exercisePath(exercise.id)}
      aria-label={label}
      title={label}
      className={iconButtonStyles}
    >
      <Icon className="size-5" aria-hidden />
    </Link>
  );
}

interface WorkspaceHeaderProps {
  exercise: Exercise;
  navOpen: boolean;
  onToggleNav: () => void;
  /** The AI tutor's toggle, when it's offered here. */
  tutor?: { open: boolean; onToggle: () => void };
}

export function WorkspaceHeader({
  exercise,
  navOpen,
  onToggleNav,
  tutor,
}: WorkspaceHeaderProps) {
  const { previous, next } = neighbours(exercise.id);
  const track = tracks[exercise.track];

  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-canvas px-2 sm:gap-2">
      <IconButton
        label={navOpen ? 'Hide exercise list' : 'Show exercise list'}
        aria-expanded={navOpen}
        onClick={onToggleNav}
      >
        <PanelLeft className="size-5" aria-hidden />
      </IconButton>
      <Link to="/" aria-label="ReactPrep home" className="hidden rounded-lg sm:flex">
        <Logo compact />
      </Link>
      <div className="ml-1 min-w-0 flex-1 sm:ml-2">
        <p className={cn('text-xs font-semibold', textTone[track.tone])}>
          {track.label} · {exercise.position}
        </p>
        <h1 className="truncate text-base leading-tight sm:text-lg">{exercise.title}</h1>
      </div>
      <Link
        to="/learn"
        className="hidden rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-ink md:block"
      >
        Curriculum
      </Link>
      {tutor && (
        <button
          type="button"
          aria-pressed={tutor.open}
          onClick={tutor.onToggle}
          className={cn(
            'inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors',
            tutor.open
              ? 'bg-learn/12 text-learn'
              : 'text-muted hover:bg-raised hover:text-ink',
          )}
        >
          <Sparkles className="size-4" aria-hidden />
          Tutor
        </button>
      )}
      <StepLink exercise={previous} direction="previous" />
      <StepLink exercise={next} direction="next" />
      <ThemeToggle />
    </header>
  );
}
