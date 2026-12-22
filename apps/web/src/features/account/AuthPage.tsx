// First, so it runs before the shared schemas are created.
import '@/lib/zodConfig';
import {
  loginInputSchema,
  PASSWORD_MIN_LENGTH,
  registerInputSchema,
  type SignInErrorCode,
} from '@reactprep/shared';
import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Container } from '@/components/layout/Container';
import { PageMessage } from '@/components/layout/PageMessage';
import { PageMeta } from '@/components/layout/PageMeta';
import { Button } from '@/components/ui/Button';
import { buttonStyles } from '@/components/ui/buttonStyles';
import { TextField } from '@/components/ui/TextField';
import { ApiError } from '@/lib/api';
import { GoogleIcon } from './GoogleIcon';
import { googleSignInUrl, register, safeReturnTo, signIn } from './actions';
import { useSessionStore } from './session';

type Mode = 'signin' | 'signup';
type Field = 'name' | 'email' | 'password';
type FieldErrors = Partial<Record<Field, string>>;

const googleErrors: Record<SignInErrorCode, string> = {
  google_unavailable: 'Google sign-in isn’t set up on this server yet.',
  google_cancelled: 'Google sign-in was cancelled. You can try again, or use your email.',
  google_failed: 'Google sign-in didn’t work. Please try again.',
  account_exists:
    'This email already has a ReactPrep account with a password. Sign in with your password instead.',
};

const copy = {
  signin: {
    title: 'Sign in',
    intro: 'Pick up where you left off, on any device.',
    submit: 'Sign in',
    busy: 'Signing in…',
    switchText: 'New to ReactPrep?',
    switchLink: 'Create an account',
  },
  signup: {
    title: 'Create your account',
    intro:
      'Save your progress, drafts and interview results to your account. What you’ve already done on this device comes with you.',
    submit: 'Create account',
    busy: 'Creating your account…',
    switchText: 'Already have an account?',
    switchLink: 'Sign in',
  },
};

function fieldErrorsFrom(issues: { path: string; message: string }[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const { path, message } of issues) {
    const field = path.split('.')[0] as Field;
    errors[field] ??= message;
  }
  return errors;
}

function AuthForm({ mode, returnTo }: { mode: Mode; returnTo: string }) {
  const navigate = useNavigate();
  const google = useSessionStore((state) => state.google);
  const [searchParams] = useSearchParams();
  const errorCode = searchParams.get('error') as SignInErrorCode | null;
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState(
    errorCode && errorCode in googleErrors ? googleErrors[errorCode] : '',
  );
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const text = copy[mode];
  const query = returnTo === '/learn' ? '' : `?returnTo=${encodeURIComponent(returnTo)}`;

  const showErrors = (next: FieldErrors) => {
    setErrors(next);
    const first = (['name', 'email', 'password'] as const).find((field) => next[field]);
    if (first)
      formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const schema = mode === 'signup' ? registerInputSchema : loginInputSchema;
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      showErrors(
        fieldErrorsFrom(
          parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        ),
      );
      return;
    }

    setBusy(true);
    setFormError('');
    showErrors({});
    try {
      if (mode === 'signup') await register(parsed.data);
      else await signIn(parsed.data);
      await navigate(returnTo, { replace: true });
    } catch (error) {
      setBusy(false);
      if (error instanceof ApiError && error.issues.length > 0) {
        showErrors(fieldErrorsFrom(error.issues));
      } else {
        setFormError(error instanceof Error ? error.message : 'Something went wrong.');
      }
    }
  };

  return (
    <>
      {formError && (
        <p
          role="alert"
          className="mt-6 rounded-lg border border-danger/40 bg-danger/8 px-4 py-3 text-sm"
        >
          {formError}
        </p>
      )}

      {google && (
        <>
          <a
            href={googleSignInUrl(returnTo)}
            className={buttonStyles({ variant: 'outline', size: 'lg' }, 'mt-8 w-full')}
          >
            <GoogleIcon className="size-5" />
            Continue with Google
          </a>
          <p className="my-6 flex items-center gap-3 text-sm text-faint before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
            or with your email
          </p>
        </>
      )}

      <form
        ref={formRef}
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className={google ? 'flex flex-col gap-5' : 'mt-8 flex flex-col gap-5'}
      >
        {mode === 'signup' && (
          <TextField
            label="Name (optional)"
            name="name"
            autoComplete="name"
            maxLength={60}
            error={errors.name}
          />
        )}
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          spellCheck={false}
          error={errors.email}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          hint={
            mode === 'signup' ? `At least ${PASSWORD_MIN_LENGTH} characters.` : undefined
          }
          error={errors.password}
        />
        <Button type="submit" size="lg" disabled={busy} className="mt-1 w-full">
          {busy ? text.busy : text.submit}
        </Button>
      </form>

      <p className="mt-8 text-center text-muted">
        {text.switchText}{' '}
        <Link
          to={`${mode === 'signin' ? '/signup' : '/signin'}${query}`}
          className="font-semibold text-learn underline-offset-4 hover:underline"
        >
          {text.switchLink}
        </Link>
      </p>
    </>
  );
}

function AuthPage({ mode }: { mode: Mode }) {
  const status = useSessionStore((state) => state.status);
  const [searchParams] = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get('returnTo'));
  const text = copy[mode];
  const meta = <PageMeta title={`${text.title} · ReactPrep`} noIndex />;

  if (status === 'signed-in') return <Navigate to={returnTo} replace />;
  if (status === 'unavailable') {
    return (
      <>
        {meta}
        <PageMessage
          title="Accounts are unavailable"
          description="ReactPrep can’t reach its server right now. Everything still works, and your progress is saved in this browser."
          actions={
            <Link to="/learn" className={buttonStyles({})}>
              Keep learning
            </Link>
          }
        />
      </>
    );
  }

  return (
    <Container className="max-w-md py-16 sm:py-20">
      {meta}
      <h1 className="text-4xl">{text.title}</h1>
      <p className="mt-3 text-pretty text-muted">{text.intro}</p>
      {status === 'loading' ? null : (
        <AuthForm key={mode} mode={mode} returnTo={returnTo} />
      )}
    </Container>
  );
}

export function SignInPage() {
  return <AuthPage mode="signin" />;
}

export function SignUpPage() {
  return <AuthPage mode="signup" />;
}
