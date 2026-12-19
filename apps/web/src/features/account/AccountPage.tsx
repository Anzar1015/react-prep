import { CloudCheck, CloudOff, LoaderCircle, LogOut } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { Container } from '@/components/layout/Container';
import { PageMessage } from '@/components/layout/PageMessage';
import { PageMeta } from '@/components/layout/PageMeta';
import { Button } from '@/components/ui/Button';
import { buttonStyles } from '@/components/ui/buttonStyles';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { TextField } from '@/components/ui/TextField';
import { exercises } from '@/content/catalog';
import { useInterviewHistory } from '@/features/interview/interviewStore';
import { countCompleted, useProgressStore } from '@/features/progress/progress';
import { useDraftStore } from '@/features/workspace/drafts';
import { deleteAccount, signOut, updateName } from './actions';
import { useSessionStore } from './session';
import { useSyncStore, type SyncStatus } from './sync';

const syncMessages: Record<
  Exclude<SyncStatus, 'off'>,
  { icon: typeof CloudCheck; text: string }
> = {
  saving: { icon: LoaderCircle, text: 'Saving your latest changes…' },
  saved: { icon: CloudCheck, text: 'Everything is saved to your account.' },
  retrying: {
    icon: CloudOff,
    text: 'Can’t reach the server right now. Your work is safe in this browser and will be saved when the connection is back.',
  },
};

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

function SyncLine() {
  const status = useSyncStore((state) => state.status);
  if (status === 'off') return null;
  const { icon: Icon, text } = syncMessages[status];
  return (
    <p role="status" className="mt-4 flex items-start gap-2 text-sm text-muted">
      <Icon
        className={`mt-0.5 size-4 shrink-0 ${status === 'saving' ? 'animate-spin' : ''} ${status === 'saved' ? 'text-success' : ''}`}
        aria-hidden
      />
      {text}
    </p>
  );
}

function ProgressSummary() {
  const completed = useProgressStore((state) => state.completed);
  const drafts = useDraftStore((state) => Object.keys(state.drafts).length);
  const interviews = useInterviewHistory((state) => state.results.length);
  const stats = [
    {
      label: 'Exercises solved',
      value: `${countCompleted(exercises, completed)} of ${exercises.length}`,
    },
    { label: 'Drafts in progress', value: drafts },
    { label: 'Interviews taken', value: interviews },
  ];
  return (
    <Card>
      <h2 className="text-lg">Your work</h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 font-display text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <SyncLine />
    </Card>
  );
}

function ProfileForm({ name }: { name: string }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('name') ?? '');
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await updateName(value);
      setMessage('Saved.');
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(event) => void onSubmit(event)}
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
    >
      <TextField
        label="Name"
        name="name"
        defaultValue={name}
        autoComplete="name"
        maxLength={60}
        error={error || undefined}
        className="flex-1"
      />
      <Button type="submit" variant="outline" disabled={busy} className="h-11">
        Save name
      </Button>
      <p role="status" className="text-sm text-success sm:sr-only">
        {message}
      </p>
    </form>
  );
}

function DeleteAccount({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const matches = typed.trim().toLowerCase() === email;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!matches) return;
    setBusy(true);
    try {
      await deleteAccount(email);
    } catch (failure) {
      setError(errorText(failure));
      setBusy(false);
    }
  };

  return (
    <Card className="border-danger/40">
      <h2 className="text-lg">Delete your account</h2>
      <p className="mt-2 text-muted">
        Removes your account and everything saved to it, for good. This browser is cleared
        too.
      </p>
      <Button
        variant="outline"
        className="mt-4 border-danger/60 text-danger hover:border-danger hover:text-danger"
        onClick={() => {
          setOpen(true);
        }}
      >
        Delete account…
      </Button>
      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
        }}
        title="Delete your account?"
        className="max-w-lg"
      >
        <form
          onSubmit={(event) => void onSubmit(event)}
          className="flex flex-col gap-4 p-5"
        >
          <p className="text-muted">
            Your progress, drafts and interview results will be deleted and can’t be
            recovered. To confirm, type <strong className="text-ink">{email}</strong>.
          </p>
          <TextField
            label="Your email"
            name="confirm-email"
            type="email"
            autoComplete="off"
            value={typed}
            onChange={(event) => {
              setTyped(event.target.value);
            }}
            error={error || undefined}
          />
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              variant="ghost"
              onClick={() => {
                setOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!matches || busy}
              className="bg-danger hover:bg-danger/90"
            >
              {busy ? 'Deleting…' : 'Delete everything'}
            </Button>
          </div>
        </form>
      </Dialog>
    </Card>
  );
}

function SignOutButton() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <Button
        variant="outline"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setError('');
          signOut().catch((failure: unknown) => {
            setError(errorText(failure));
            setBusy(false);
          });
        }}
      >
        <LogOut className="size-4" aria-hidden />
        {busy ? 'Signing out…' : 'Sign out'}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function AccountPage() {
  const status = useSessionStore((state) => state.status);
  const user = useSessionStore((state) => state.user);
  const meta = <PageMeta title="Your account · ReactPrep" noIndex />;

  if (status === 'loading') return meta;
  if (status === 'unavailable') {
    return (
      <>
        {meta}
        <PageMessage
          title="Accounts are unavailable"
          description="ReactPrep can’t reach its server right now. Your progress is still saved in this browser."
          actions={
            <Link to="/learn" className={buttonStyles({})}>
              Keep learning
            </Link>
          }
        />
      </>
    );
  }
  if (!user) return <Navigate to="/signin?returnTo=%2Faccount" replace />;

  const methods = [
    user.hasPassword && 'email and password',
    user.google && 'Google',
  ].filter(Boolean);

  return (
    <Container className="max-w-3xl py-16 sm:py-20">
      {meta}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl">Your account</h1>
          <p className="mt-2 text-muted">
            {user.email} · signs in with {methods.join(' or ')}
          </p>
        </div>
        <SignOutButton />
      </div>

      <div className="mt-10 flex flex-col gap-6">
        <ProgressSummary />
        <Card>
          <h2 className="mb-4 text-lg">Profile</h2>
          <ProfileForm name={user.name} />
        </Card>
        <DeleteAccount email={user.email} />
      </div>
    </Container>
  );
}
