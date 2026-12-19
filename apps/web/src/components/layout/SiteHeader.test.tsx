import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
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
