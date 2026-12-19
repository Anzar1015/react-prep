import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { IconButton } from './IconButton';

type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string;
  /** Shown under the field, and read out with it. */
  hint?: string;
  error?: string;
};

export const inputStyles =
  'h-11 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-base placeholder:text-faint aria-invalid:border-danger sm:text-sm';

/** A labelled input whose hint and error are tied to it for screen readers. */
export function TextField({
  label,
  hint,
  error,
  className,
  type,
  ...props
}: TextFieldProps) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';
  // An error replaces the hint: it says what's wrong, and usually how to fix it.
  const note = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note}
          className={cn(inputStyles, isPassword && 'pr-12')}
          {...props}
        />
        {isPassword && (
          <IconButton
            label={revealed ? 'Hide password' : 'Show password'}
            aria-pressed={revealed}
            className="absolute top-0.5 right-0.5"
            onClick={() => {
              setRevealed((shown) => !shown);
            }}
          >
            {revealed ? (
              <EyeOff className="size-4" aria-hidden />
            ) : (
              <Eye className="size-4" aria-hidden />
            )}
          </IconButton>
        )}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
