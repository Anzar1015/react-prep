import { Sparkles, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/cn';
import { AtomOrbit } from './AtomOrbit';

const code = [
  { text: 'function LikeButton() {' },
  { text: '  let likes = 0;', bug: true },
  { text: '  return (' },
  { text: '    <button onClick={() => likes++}>' },
  { text: '      {likes} likes' },
  { text: '    </button>' },
  { text: '  );' },
  { text: '}' },
];

const question = 'Why does it stay at 0 when I click?';

/** The tutor's answer, in pieces so code can be styled while it types. */
const answer: { text: string; code?: boolean }[] = [
  { text: 'likes', code: true },
  { text: ' is a plain variable, so every render starts it again at ' },
  { text: '0', code: true },
  { text: ', and changing it never asks React to render. Which hook remembers a value ' },
  { text: 'and', code: false },
  { text: ' triggers a re-render when it changes?' },
];
const answerLength = answer.reduce((total, part) => total + part.text.length, 0);

type Phase = 'asking' | 'thinking' | 'typing' | 'done';

/** Plays the exchange once: question, a pause to think, then the answer typed out. */
function useConversation(reduceMotion: boolean) {
  const [phase, setPhase] = useState<Phase>(reduceMotion ? 'done' : 'asking');
  const [typed, setTyped] = useState(reduceMotion ? answerLength : 0);

  useEffect(() => {
    if (reduceMotion) return;
    const timers = [
      setTimeout(() => {
        setPhase('thinking');
      }, 900),
      setTimeout(() => {
        setPhase('typing');
      }, 2100),
    ];
    return () => {
      timers.forEach(clearTimeout);
    };
  }, [reduceMotion]);

  useEffect(() => {
    if (phase !== 'typing') return;
    const timer = setInterval(() => {
      setTyped((count) => Math.min(answerLength, count + 2));
    }, 28);
    return () => {
      clearInterval(timer);
    };
  }, [phase]);

  if (reduceMotion) return { phase: 'done' as Phase, typed: answerLength };
  return { phase: phase === 'typing' && typed >= answerLength ? 'done' : phase, typed };
}

function TypedAnswer({ count }: { count: number }) {
  let left = count;
  const shown: ReactNode[] = [];
  answer.forEach((part, index) => {
    if (left <= 0) return;
    const text = part.text.slice(0, left);
    left -= part.text.length;
    shown.push(
      part.code ? (
        <code
          key={index}
          className="rounded bg-raised px-1 py-0.5 font-mono text-[0.85em]"
        >
          {text}
        </code>
      ) : part.code === false ? (
        <em key={index}>{text}</em>
      ) : (
        <span key={index}>{text}</span>
      ),
    );
  });
  return shown;
}

/**
 * The hero's picture: a failing exercise and the AI tutor nudging, not solving.
 * Decorative and animated, so screen readers get the caption instead.
 */
export function TutorDemo({ className }: { className?: string }) {
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { phase, typed } = useConversation(reduceMotion);

  return (
    <figure className={cn('relative', className)}>
      <AtomOrbit className="pointer-events-none absolute -top-16 -right-20 w-72 opacity-35 sm:w-96" />
      <div
        aria-hidden
        className="relative overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-ink/10 dark:shadow-black/40"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <span className="font-mono text-xs font-semibold text-muted">App.jsx</span>
          <span className="flex items-center gap-1.5 rounded-md bg-interview/12 px-2 py-0.5 text-xs font-semibold text-interview">
            <X className="size-3.5" />0 of 2 tests pass
          </span>
        </div>
        <pre className="px-3 py-3 font-mono text-[0.75rem] leading-relaxed text-ink sm:px-4 sm:text-sm">
          {code.map((line) => (
            <div
              key={line.text}
              className={cn(
                '-mx-3 px-3 sm:-mx-4 sm:px-4',
                line.bug && 'border-l-2 border-interview bg-interview/8 pl-2.5 sm:pl-3.5',
              )}
            >
              {line.text}
            </div>
          ))}
        </pre>
        <div className="space-y-3 border-t border-line bg-canvas/60 px-4 py-4">
          <p className="ml-10 rounded-xl rounded-br-sm bg-learn/12 px-3 py-2 text-sm text-ink">
            {question}
          </p>
          <div
            className={cn(
              'mr-4 transition-opacity duration-300',
              phase === 'asking' ? 'opacity-0' : 'opacity-100',
            )}
          >
            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-learn">
              <Sparkles className="size-3.5" />
              AI tutor
            </p>
            <p className="min-h-[4.5rem] text-sm leading-relaxed text-muted">
              {phase === 'thinking' ? (
                <span className="inline-flex gap-1 py-1.5">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="size-1.5 animate-pulse rounded-full bg-learn"
                      style={{ animationDelay: `${dot * 150}ms` }}
                    />
                  ))}
                </span>
              ) : (
                <>
                  <TypedAnswer count={typed} />
                  {phase === 'typing' && (
                    <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-learn" />
                  )}
                </>
              )}
            </p>
          </div>
        </div>
      </div>
      <figcaption className="sr-only">
        An example of the AI tutor. Asked why a like counter stays at 0, it points at the
        plain variable and asks which hook would fix it, without writing the fix.
      </figcaption>
    </figure>
  );
}
