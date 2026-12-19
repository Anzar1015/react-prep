import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'interview' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-learn text-on-accent hover:bg-learn/90',
  interview: 'bg-interview text-on-accent hover:bg-interview/90',
  outline: 'border border-line-strong text-ink hover:border-learn hover:text-learn',
  ghost: 'text-muted hover:bg-raised hover:text-ink',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm',
  md: 'h-10 px-4.5 text-sm',
  lg: 'h-12 px-6 text-base',
};

/** Shared by Button and ButtonLink so actions and links look the same. */
export function buttonStyles(
  { variant = 'primary', size = 'md' }: ButtonStyleProps,
  className?: string,
) {
  return cn(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap',
    'transition duration-150 active:translate-y-px',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  );
}

/** Square, icon-only button. Shared by IconButton and icon links. */
export const iconButtonStyles =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-ink aria-disabled:pointer-events-none aria-disabled:opacity-40';
