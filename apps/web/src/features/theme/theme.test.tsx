import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startThemeSync, THEME_STORAGE_KEY, useThemeStore } from './theme';
import { ThemeToggle } from './ThemeToggle';

let stop: () => void;

beforeEach(() => {
  useThemeStore.setState({ theme: 'dark' });
  stop = startThemeSync();
});

afterEach(() => {
  stop();
});

function changeInAnotherTab(value: string) {
  localStorage.setItem(THEME_STORAGE_KEY, value);
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY }));
  });
}

describe('theme', () => {
  it('applies and saves the theme when toggled', async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  });

  it('follows a change made in another tab', () => {
    changeInAnotherTab('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('uses the system theme when the saved value is invalid', () => {
    changeInAnotherTab('light');
    changeInAnotherTab('purple');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
