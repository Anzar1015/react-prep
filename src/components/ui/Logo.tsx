import { cn } from '@/lib/cn';

/** A code bracket followed by a passing check. */
export function Logo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-ink',
        className,
      )}
    >
      <svg viewBox="0 0 32 32" className="size-8" fill="none" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-learn" />
        <g strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 9 5.5 16l6.5 7" className="stroke-on-accent" />
          <path
            d="m14.5 17.5 4 4.5 8-12"
            className="stroke-[#f2b84b] dark:stroke-on-accent"
          />
        </g>
      </svg>
      {!compact && 'ReactPrep'}
    </span>
  );
}
