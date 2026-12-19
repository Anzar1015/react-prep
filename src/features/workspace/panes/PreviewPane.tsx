import { LoaderCircle, RotateCw, X } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/cn';
import type { SandboxError } from '@/sandbox/protocol';
import { SANDBOX_PERMISSIONS, SANDBOX_URL } from '@/sandbox/sandboxUrl';
import type { PreviewStatus } from '@/sandbox/usePreview';
import type { ExerciseSession } from '../useExerciseSession';
import { Pane } from './Pane';

const statusLabels: Record<PreviewStatus, { label: string; dot: string }> = {
  loading: { label: 'Starting', dot: 'bg-faint' },
  updating: { label: 'Updating', dot: 'bg-project' },
  ready: { label: 'Live', dot: 'bg-success' },
  error: { label: 'Error', dot: 'bg-interview' },
};

const errorTitles: Record<SandboxError['kind'], string> = {
  compile: 'Syntax error',
  crash: 'Your app crashed',
  runtime: 'Uncaught error',
};

function ErrorCard({ error, onDismiss }: { error: SandboxError; onDismiss: () => void }) {
  return (
    <div className="absolute inset-x-3 bottom-3 max-h-[70%] overflow-y-auto rounded-lg border border-interview/40 bg-surface p-4 shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-interview">{errorTitles[error.kind]}</p>
          <pre className="mt-1.5 font-mono text-sm break-words whitespace-pre-wrap text-ink">
            {error.message}
          </pre>
          {error.kind === 'compile' && (
            <p className="mt-2 text-sm text-muted">
              The preview shows your last working version until this is fixed.
            </p>
          )}
        </div>
        <IconButton label="Dismiss error" onClick={onDismiss} className="-mt-2 -mr-2">
          <X className="size-4" aria-hidden />
        </IconButton>
      </div>
    </div>
  );
}

export function PreviewPane({ session }: { session: ExerciseSession }) {
  const { frames, registerFrame, status, error, dismissError, restart } = session.preview;
  const { label, dot } = statusLabels[status];

  return (
    <Pane
      title={
        <>
          Preview
          <span className="flex items-center gap-1.5 font-medium tracking-normal normal-case">
            <span className={cn('size-2 rounded-full', dot)} aria-hidden />
            {label}
          </span>
        </>
      }
      actions={
        <IconButton label="Restart preview" onClick={restart}>
          <RotateCw className="size-4" aria-hidden />
        </IconButton>
      }
    >
      {frames.map(({ id, visible }) => (
        <iframe
          key={id}
          ref={(element) => {
            registerFrame(id, element);
          }}
          title={visible ? 'Preview of your app' : 'Next version of the preview'}
          src={SANDBOX_URL}
          sandbox={SANDBOX_PERMISSIONS}
          aria-hidden={!visible}
          tabIndex={visible ? undefined : -1}
          className={cn('absolute inset-0 size-full border-0', !visible && 'invisible')}
        />
      ))}
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-surface text-muted">
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
          Starting preview
        </div>
      )}
      {error && <ErrorCard error={error} onDismiss={dismissError} />}
    </Pane>
  );
}
