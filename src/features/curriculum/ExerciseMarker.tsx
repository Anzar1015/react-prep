import { Check } from 'lucide-react';
import { softTone, type Tone } from '@/components/ui/tone';
import { cn } from '@/lib/cn';

interface ExerciseMarkerProps {
  number: number;
  done: boolean;
  tone: Tone;
  className?: string;
}

/** The exercise number, replaced by a check once it is solved. */
export function ExerciseMarker({ number, done, tone, className }: ExerciseMarkerProps) {
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-lg font-display font-bold tabular-nums',
        softTone[done ? 'success' : tone],
        className,
      )}
    >
      {done ? (
        <>
          <Check className="size-4.5" aria-hidden />
          <span className="sr-only">Completed:</span>
        </>
      ) : (
        <span aria-hidden>{number}</span>
      )}
    </span>
  );
}
