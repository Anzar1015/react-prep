import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

type PaneProps = {
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Hides the header visually but keeps it for screen readers. */
  headerHidden?: boolean;
} & (
  | { title: ReactNode; label?: never; header?: never }
  /** A custom header, such as tabs, with a label for screen readers. */
  | { title?: never; label: string; header: ReactNode }
);

/** A titled panel of the workspace with an optional toolbar. */
export function Pane({
  title,
  label,
  header,
  actions,
  children,
  className,
  bodyClassName,
  headerHidden = false,
}: PaneProps) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={header ? undefined : titleId}
      aria-label={label}
      className={cn('flex h-full min-h-0 flex-col bg-surface', className)}
    >
      <div
        className={cn(
          'flex h-11 shrink-0 items-center justify-between gap-2 border-b border-line pr-1.5 pl-4',
          headerHidden && 'sr-only',
        )}
      >
        {header ?? (
          <h2
            id={titleId}
            className="flex min-w-0 items-center gap-2 font-sans text-xs font-semibold tracking-wider text-muted uppercase"
          >
            {title}
          </h2>
        )}
        {actions && <div className="flex items-center gap-1">{actions}</div>}
      </div>
      <div className={cn('relative min-h-0 flex-1', bodyClassName)}>{children}</div>
    </section>
  );
}
