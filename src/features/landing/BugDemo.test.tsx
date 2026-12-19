import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { BugDemo } from './BugDemo';

it('really has the bug, and really fixes it', async () => {
  render(<BugDemo />);
  const addPoints = () =>
    userEvent.click(screen.getByRole('button', { name: 'Add 3 points' }));

  await addPoints();
  expect(screen.getByRole('status')).toHaveTextContent('Failed: expected 3, got 1');

  await userEvent.click(screen.getByRole('button', { name: 'Fixed' }));
  await addPoints();
  await addPoints();
  expect(screen.getByRole('status')).toHaveTextContent('Passed: expected 6, got 6');
});
