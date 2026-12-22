import { cn } from '@/lib/cn';
import { useAiStore } from './aiStore';

/** Today's questions left, and where questions go. Shown under every AI feature. */
export function AiNotice({
  id,
  className,
  sent = 'Your question, code and test results are',
}: {
  id?: string;
  className?: string;
  /** What is sent, as the subject of the privacy sentence. */
  sent?: string;
}) {
  const quota = useAiStore((state) => state.quota);
  const out = quota?.remaining === 0;
  return (
    <div
      id={id}
      className={cn('space-y-1 text-xs leading-relaxed text-faint', className)}
    >
      {quota && (
        <p className={cn(out && 'text-danger')}>
          {out
            ? `You’ve used all ${quota.limit} of today’s AI questions. More tomorrow.`
            : `${quota.remaining} of ${quota.limit} AI questions left today.`}
        </p>
      )}
      <p>
        {sent} sent to Google’s Gemini API (free tier), which may use them to improve
        Google’s products. Don’t include personal information.
      </p>
    </div>
  );
}
