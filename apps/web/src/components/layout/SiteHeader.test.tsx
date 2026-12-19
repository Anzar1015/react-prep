import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it } from 'vitest';
import { useSessionStore } from '@/features/account/session';
import { testUser } from '@/test/fakeApi';
import { SiteHeader } from './SiteHeader';

it('opens the mobile menu and closes it with Escape or a link', async () => {
  render(
    <MemoryRouter>
      <SiteHeader />
    </MemoryRouter>,
  );
  const menu = () => screen.queryByRole('navigation', { name: 'Mobile' });
  expect(menu()).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  expect(menu()).toBeVisible();

  await userEvent.keyboard('{Escape}');
  expect(menu()).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Open menu' })).toHaveFocus();

  await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  await userEvent.click(
    within(screen.getByRole('navigation', { name: 'Mobile' })).getByRole('link', {
      name: 'Curriculum',
    }),
  );
  expect(menu()).not.toBeInTheDocument();
});

afterEach(() => {
  useSessionStore.setState({ status: 'loading', user: null });
});

it('offers to sign in, or links to the account', () => {
  useSessionStore.setState({ status: 'signed-out', user: null });
  const { unmount } = render(
    <MemoryRouter initialEntries={['/learn']}>
      <SiteHeader />
    </MemoryRouter>,
  );
  expect(
    screen.getAllByRole('link', { name: 'Sign in', hidden: true })[0],
  ).toHaveAttribute('href', '/signin?returnTo=%2Flearn');
  unmount();

  useSessionStore.setState({ status: 'signed-in', user: testUser });
  render(
    <MemoryRouter>
      <SiteHeader />
    </MemoryRouter>,
  );
  expect(
    screen.getByRole('link', { name: 'Your account (Ada Lovelace)' }),
  ).toHaveTextContent('AL');
});

it('shows no account controls when there is no server', () => {
  useSessionStore.setState({ status: 'unavailable', user: null });
  render(
    <MemoryRouter>
      <SiteHeader />
    </MemoryRouter>,
  );
  expect(
    screen.queryByRole('link', { name: /sign in|your account/i, hidden: true }),
  ).toBeNull();
});
