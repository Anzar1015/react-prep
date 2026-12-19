import { cn } from '@/lib/cn';
import { highlight, type TokenKind } from '@/lib/highlight';

const colors: Record<TokenKind, string | undefined> = {
  comment: 'text-faint italic',
  string: 'text-success',
  keyword: 'text-interview',
  number: 'text-project',
  tag: 'text-learn',
  function: 'text-learn',
  plain: undefined,
};

interface CodeBlockProps {
  code: string;
  /** Names the block for screen readers. */
  label?: string;
  className?: string;
}

export function CodeBlock({ code, label = 'Code example', className }: CodeBlockProps) {
  return (
    <pre
      role="region"
      aria-label={label}
      // Long lines scroll sideways, so keyboard users must be able to focus it.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className={cn(
        'overflow-x-auto p-4 font-mono text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-learn',
        className,
      )}
    >
      <code>
        {highlight(code).map(({ kind, text }, index) => (
          <span key={index} className={colors[kind]}>
            {text}
          </span>
        ))}
      </code>
    </pre>
  );
}
