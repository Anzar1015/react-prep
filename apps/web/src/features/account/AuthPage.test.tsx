import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, testUser } from '@/test/fakeApi';
import { SignInPage, SignUpPage } from './AuthPage';
import { useSessionStore } from './session';

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/signin', Component: SignInPage },
      { path: '/signup', Component: SignUpPage },
      { path: '/learn/*', Component: () => <h1>Curriculum</h1> },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => {
  useSessionStore.setState({ status: 'signed-out', user: null, google: false });
});

describe('signing up', () => {
  it('checks the form before sending it', async () => {
    const { calls } = fakeApi();
    renderAt('/signup');
    await userEvent.type(screen.getByLabelText('Email'), 'nope');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Enter a valid email address.',
    );
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'Use at least 8 characters.',
    );
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(calls).toEqual([]);
  });

  it('creates the account and goes where the learner was headed', async () => {
    const { calls } = fakeApi({ 'POST /api/auth/register': () => ({ user: testUser }) });
    const router = renderAt('/signup?returnTo=%2Flearn%2Fuse-state');
    await userEvent.type(screen.getByLabelText('Name (optional)'), 'Ada');
    await userEvent.type(screen.getByLabelText('Email'), 'Ada@Example.com ');
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Curriculum' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/learn/use-state');
    expect(calls[0]?.body).toEqual({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'correct horse',
    });
    expect(useSessionStore.getState().user).toEqual(testUser);
  });

  it('shows the server’s answer', async () => {
    fakeApi({
      'POST /api/auth/register': () =>
        Response.json(
          {
            error: {
              code: 'conflict',
              message: 'An account with this email already exists. Sign in instead.',
            },
          },
          { status: 409 },
        ),
    });
    renderAt('/signup');
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/);
    expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled();
  });
});

describe('signing in', () => {
  it('signs in and keeps the destination when switching forms', async () => {
    fakeApi({ 'POST /api/auth/login': () => ({ user: testUser }) });
    renderAt('/signin?returnTo=%2Flearn%2Fuse-ref');
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/signup?returnTo=%2Flearn%2Fuse-ref',
    );
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Curriculum' })).toBeVisible();
  });

  it('shows or reveals the password on request', async () => {
    renderAt('/signin');
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
  });

  it('offers Google when the server does, and returns afterwards', () => {
    useSessionStore.setState({ google: true });
    renderAt('/signin?returnTo=%2Finterview');
    expect(screen.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute(
      'href',
      '/api/auth/google?returnTo=%2Finterview',
    );
  });

  it('hides Google when the server does not offer it', () => {
    renderAt('/signin');
    expect(screen.queryByRole('link', { name: /google/i })).not.toBeInTheDocument();
  });

  it('explains why Google sign-in failed', () => {
    renderAt('/signin?error=account_exists');
    expect(screen.getByRole('alert')).toHaveTextContent(/Sign in with your password/);
  });

  it('never returns to another site', () => {
    useSessionStore.setState({ google: true });
    renderAt('/signin?returnTo=%2F%2Fevil.example');
    expect(screen.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute(
      'href',
      '/api/auth/google?returnTo=%2Flearn',
    );
  });

  it('skips the form for someone already signed in', async () => {
    useSessionStore.setState({ status: 'signed-in', user: testUser });
    renderAt('/signin');
    expect(await screen.findByRole('heading', { name: 'Curriculum' })).toBeVisible();
  });

  it('says so when there is no server to sign in to', () => {
    useSessionStore.setState({ status: 'unavailable' });
    renderAt('/signin');
    expect(
      screen.getByRole('heading', { name: 'Accounts are unavailable' }),
    ).toBeVisible();
  });
});
