import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { RouteError } from './RouteError';

function renderFailing(error: Error) {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const Throws = () => {
    throw error;
  };
  const router = createMemoryRouter([
    { path: '/', Component: Throws, ErrorBoundary: RouteError },
  ]);
  render(<RouterProvider router={router} />);
}

describe('RouteError', () => {
  it('explains a crash and offers a way home', async () => {
    renderFailing(new Error('Boom'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeVisible();
  });

  it('blames the connection when code failed to download', async () => {
    renderFailing(new TypeError('Failed to fetch dynamically imported module: /a.js'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'This page failed to load' }),
    ).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Go to the home page' })).toBeNull();
  });
});
