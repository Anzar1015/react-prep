import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useProgressStore } from '@/features/progress/progress';
import { fakeApi, testUser } from '@/test/fakeApi';
import { AccountPage } from './AccountPage';
import { useSessionStore } from './session';

function renderAccount() {
  const router = createMemoryRouter(
    [
      { path: '/account', Component: AccountPage },
      { path: '/signin', Component: () => <h1>Sign in</h1> },
    ],
    { initialEntries: ['/account'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => {
  useSessionStore.setState({ status: 'signed-in', user: testUser });
  useProgressStore.setState({ completed: ['jsx-basics'] });
});

describe('the account page', () => {
  it('sends signed-out visitors to sign in, then back', async () => {
    useSessionStore.setState({ status: 'signed-out', user: null });
    const router = renderAccount();
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeVisible();
    expect(router.state.location.search).toBe('?returnTo=%2Faccount');
  });

  it('shows the account and its work', () => {
    renderAccount();
    expect(screen.getByRole('heading', { level: 1, name: 'Your account' })).toBeVisible();
    expect(
      screen.getByText(/ada@example.com · signs in with email and password/),
    ).toBeVisible();
    expect(screen.getByText('Exercises solved').nextElementSibling).toHaveTextContent(
      /^1 of \d+$/,
    );
  });

  it('renames the account', async () => {
    const { calls } = fakeApi({
      'PATCH /api/me': () => ({ user: { ...testUser, name: 'Ada L.' } }),
    });
    renderAccount();
    const name = screen.getByLabelText('Name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Ada L.');
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }));
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
    expect(calls[0]?.body).toEqual({ name: 'Ada L.' });
    expect(useSessionStore.getState().user?.name).toBe('Ada L.');
  });

  it('deletes the account only once the email is typed', async () => {
    const { calls } = fakeApi({ 'DELETE /api/me': () => undefined });
    renderAccount();
    await userEvent.click(screen.getByRole('button', { name: 'Delete account…' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete your account?' });
    const confirm = within(dialog).getByRole('button', { name: 'Delete everything' });
    expect(confirm).toBeDisabled();

    await userEvent.type(within(dialog).getByLabelText('Your email'), 'ADA@example.com');
    await userEvent.click(confirm);
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeVisible();
    expect(calls[0]).toMatchObject({ method: 'DELETE', body: { email: testUser.email } });
    expect(useProgressStore.getState().completed).toEqual([]);
  });
});
