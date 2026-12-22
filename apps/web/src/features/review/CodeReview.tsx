import { Check, LoaderCircle, RotateCcw, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { Dialog } from '@/components/ui/Dialog';
import { renderInlineMarkdown } from '@/components/ui/InlineMarkdown';
import { AiNotice } from '@/features/ai/AiNotice';
import { ensureQuota } from '@/features/ai/aiStore';
import type { ExerciseSession } from '@/features/workspace/useExerciseSession';
import {
  requestReview,
  reviewRequest,
  useReviewStore,
  type ReviewEntry,
} from './reviewStore';

function ReviewBody({
  entry,
  onRetry,
}: {
  entry: ReviewEntry | undefined;
  onRetry: () => void;
}) {
  if (!entry || entry.status === 'loading') {
    return (
      <p role="status" className="flex items-center gap-2 py-8 text-muted">
        <LoaderCircle className="size-5 animate-spin" aria-hidden />
        Reviewing your code…
      </p>
    );
  }
  if (entry.status === 'error') {
    return (
      <div role="alert" className="py-6">
        <p className="text-danger">{entry.message}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
          <RotateCcw className="size-4" aria-hidden />
          Try again
        </Button>
      </div>
    );
  }

  const { summary, strengths, suggestions } = entry.review;
  return (
    <div className="space-y-6">
      <p className="text-lg leading-relaxed text-ink">{renderInlineMarkdown(summary)}</p>
      {strengths.length > 0 && (
        <section aria-labelledby="review-strengths">
          <h3 id="review-strengths" className="text-base">
            What works
          </h3>
          <ul className="mt-2 space-y-2">
            {strengths.map((strength) => (
              <li
                key={strength}
                className="flex gap-2 text-sm leading-relaxed text-muted"
              >
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                <span>{renderInlineMarkdown(strength)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="review-suggestions">
        <h3 id="review-suggestions" className="text-base">
          Worth considering
        </h3>
        {suggestions.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Nothing to change. Nicely done.</p>
        ) : (
          <ol className="mt-2 space-y-4">
            {suggestions.map((suggestion, index) => (
              <li key={suggestion.title} className="rounded-lg border border-line p-4">
                <p className="font-semibold">
                  <span className="mr-2 text-faint">{index + 1}.</span>
                  {suggestion.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {renderInlineMarkdown(suggestion.detail)}
                </p>
                {suggestion.snippet && (
                  <CodeBlock
                    code={suggestion.snippet}
                    label={`Example for: ${suggestion.title}`}
                    className="mt-3 rounded-lg border border-line bg-canvas text-ink"
                  />
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

/** "Review my code", offered once a practice exercise passes every test. */
export function CodeReview({ session }: { session: ExerciseSession }) {
  const [open, setOpen] = useState(false);
  const entry = useReviewStore((state) => state.reviews[session.exercise.id]);
  // A review of older code would talk about lines that have changed.
  const current = entry?.code === reviewRequest(session).context.code ? entry : undefined;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setOpen(true);
          ensureQuota();
          void requestReview(reviewRequest(session));
        }}
      >
        <Sparkles className="size-4" aria-hidden />
        Review my code
      </Button>
      <Dialog
        title="Code review"
        open={open}
        onClose={() => {
          setOpen(false);
        }}
      >
        <div className="p-5">
          <ReviewBody
            entry={current}
            onRetry={() => {
              void requestReview(reviewRequest(session), { retry: true });
            }}
          />
          <AiNotice
            sent="Your code and the exercise are"
            className="mt-6 border-t border-line pt-4"
          />
        </div>
      </Dialog>
    </>
  );
}
