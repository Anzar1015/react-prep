import { cn } from '@/lib/cn';
import { solidTone, type Tone } from './tone';

interface ProgressBarProps {
  value: number;
  max: number;
  /** Says what is being measured, for screen readers. */
  label: string;
  tone?: Tone;
  className?: string;
}

export function ProgressBar({
  value,
  max,
  label,
  tone = 'learn',
  className,
}: ProgressBarProps) {
  const clamped = Math.min(Math.max(value, 0), max);
  const percent = max > 0 ? (clamped / max) * 100 : 0;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
      className={cn('h-2 overflow-hidden rounded-full bg-raised', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-500',
          solidTone[tone],
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
