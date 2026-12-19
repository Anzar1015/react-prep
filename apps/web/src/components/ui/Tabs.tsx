import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { tabIds } from '@/lib/tabs';

interface TabsProps<T extends string> {
  items: { id: T; label: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
  /** Must match the prefix given to tabIds() for the panels. */
  idPrefix: string;
  label: string;
  className?: string;
  tabClassName?: string;
}

/** Tab list with arrow-key navigation, following the WAI-ARIA tabs pattern. */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  idPrefix,
  label,
  className,
  tabClassName,
}: TabsProps<T>) {
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = items.findIndex((item) => item.id === value);
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: items.length - 1,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = items[(target + items.length) % items.length];
    if (!next) return;
    onChange(next.id);
    document.getElementById(tabIds(idPrefix, next.id).tab)?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className={cn('flex', className)}>
      {items.map((item) => {
        const selected = item.id === value;
        const ids = tabIds(idPrefix, item.id);
        return (
          <button
            key={item.id}
            id={ids.tab}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={ids.panel}
            tabIndex={selected ? 0 : -1}
            onKeyDown={onKeyDown}
            onClick={() => {
              onChange(item.id);
            }}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors',
              selected ? 'text-ink' : 'text-muted hover:text-ink',
              tabClassName,
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
