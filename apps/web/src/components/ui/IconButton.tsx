import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { iconButtonStyles } from './buttonStyles';

type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label' | 'title'> & {
  /** Read by screen readers and shown as a tooltip. */
  label: string;
};

export function IconButton({ label, className, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(iconButtonStyles, className)}
      {...props}
    />
  );
}
