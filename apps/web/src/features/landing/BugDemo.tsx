import { Check, Circle, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { cn } from '@/lib/cn';

type Version = 'broken' | 'fixed';

const code: Record<Version, string> = {
  broken: `function Scoreboard() {
  const [score, setScore] = useState(0);

  function addThree() {
    setScore(score + 1);
    setScore(score + 1);
    setScore(score + 1);
  }

  return <button onClick={addThree}>{score}</button>;
}`,
  fixed: `function Scoreboard() {
  const [score, setScore] = useState(0);

  function addThree() {
    setScore((s) => s + 1);
    setScore((s) => s + 1);
    setScore((s) => s + 1);
  }

  return <button onClick={addThree}>{score}</button>;
}`,
};

const explanation: Record<Version, string> = {
  broken:
    'All three calls read the same score from this render, so each one asks for the same number.',
  fixed:
    'Each updater receives the latest value, so the three additions build on each other.',
};

/** Runs the sample for real: the broken version has the actual bug. */
function Scoreboard({ version }: { version: Version }) {
  const [score, setScore] = useState(0);
  const [clicks, setClicks] = useState(0);

  function addThree() {
    setClicks((c) => c + 1);
    if (version === 'broken') {
      setScore(score + 1);
      setScore(score + 1);
      setScore(score + 1);
    } else {
      setScore((s) => s + 1);
      setScore((s) => s + 1);
      setScore((s) => s + 1);
    }
  }

  const expected = clicks * 3;
  const passing = score === expected;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <p className="font-display text-6xl font-bold tabular-nums">{score}</p>
        <Button onClick={addThree}>Add 3 points</Button>
      </div>
      <div role="status" className="border-t border-line p-4 text-sm">
        {clicks === 0 ? (
          <p className="flex items-center gap-2 text-muted">
            <Circle className="size-4 shrink-0" aria-hidden />
            Click the button to test it
          </p>
        ) : (
          <>
            <p
              className={cn(
                'flex items-center gap-2 font-semibold',
                passing ? 'text-success' : 'text-interview',
              )}
            >
              {passing ? (
                <Check className="size-4 shrink-0" aria-hidden />
              ) : (
                <X className="size-4 shrink-0" aria-hidden />
              )}
              {passing ? 'Passed' : 'Failed'}: expected {expected}, got {score}
            </p>
            <p className="mt-1.5 text-muted">{explanation[version]}</p>
          </>
        )}
      </div>
    </div>
  );
}

export function BugDemo() {
  const [version, setVersion] = useState<Version>('broken');

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div
        role="group"
        aria-label="Code version"
        className="flex gap-1 border-b border-line p-2"
      >
        {(['broken', 'fixed'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={version === option}
            onClick={() => {
              setVersion(option);
            }}
            className={cn(
              'rounded-md px-3.5 py-2 text-sm font-semibold transition-colors',
              version === option ? 'bg-raised text-ink' : 'text-muted hover:text-ink',
            )}
          >
            {option === 'broken' ? 'With the bug' : 'Fixed'}
          </button>
        ))}
      </div>
      <div className="grid md:grid-cols-[1.6fr_1fr]">
        <CodeBlock
          code={code[version]}
          label={version === 'broken' ? 'Code with the bug' : 'Fixed code'}
          className="p-5"
        />
        <div className="min-h-72 border-t border-line md:border-t-0 md:border-l">
          <Scoreboard key={version} version={version} />
        </div>
      </div>
    </div>
  );
}
