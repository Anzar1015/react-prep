import { ProgressBar } from '@/components/ui/ProgressBar';
import type { Tone } from '@/components/ui/tone';

interface TrackHeaderProps {
  id: string;
  title: string;
  description: string;
  done: number;
  total: number;
  tone: Tone;
}

export function TrackHeader({
  id,
  title,
  description,
  done,
  total,
  tone,
}: TrackHeaderProps) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 id={id} className="text-3xl">
          {title}
        </h2>
        <p className="mt-2 max-w-xl text-pretty text-muted">{description}</p>
      </div>
      <div className="w-full shrink-0 sm:w-44">
        <p className="mb-2 text-sm text-muted sm:text-right">
          {done} of {total} done
        </p>
        <ProgressBar value={done} max={total} tone={tone} label={`${title} progress`} />
      </div>
    </div>
  );
}
