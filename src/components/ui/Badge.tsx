import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { softTone, type Tone } from './tone';

type BadgeProps = ComponentProps<'span'> & { tone?: Tone };

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold',
        softTone[tone],
        className,
      )}
      {...props}
    />
  );
}
