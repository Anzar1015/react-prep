import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { bugs } from '@/content/bugs';
import { useProgressStore } from '@/features/progress/progress';
import { CurriculumPage } from './CurriculumPage';

beforeEach(() => {
  useProgressStore.setState({ completed: [] });
});

function renderPage(path = '/learn') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <CurriculumPage />
    </MemoryRouter>,
  );
}

const trackHeadings = () =>
  screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);

describe('CurriculumPage', () => {
  it('shows all tracks, then only the chosen one', async () => {
    renderPage();
    expect(trackHeadings()).toEqual(['Learn', 'Fix', 'Build']);

    const tracks = screen.getByRole('navigation', { name: 'Tracks' });
    await userEvent.click(within(tracks).getByRole('link', { name: 'Fix' }));
    expect(trackHeadings()).toEqual(['Fix']);
  });

  it('opens on the track named in the URL and ignores unknown ones', () => {
    renderPage('/learn?track=projects');
    expect(trackHeadings()).toEqual(['Build']);
  });

  it('shows everything when the URL names an unknown track', () => {
    renderPage('/learn?track=nope');
    expect(trackHeadings()).toEqual(['Learn', 'Fix', 'Build']);
  });

  it('searches titles, summaries and topics', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('searchbox'), 'race conditions');
    expect(trackHeadings()).toEqual(['Fix']);
    expect(screen.getByRole('link', { name: /late answer wins/i })).toBeVisible();
  });

  it('recovers from a search without results', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('searchbox'), 'angular');
    expect(screen.getByRole('status')).toHaveTextContent('No exercises match “angular”');

    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(trackHeadings()).toEqual(['Learn', 'Fix', 'Build']);
  });

  it('reflects saved progress', () => {
    useProgressStore.setState({ completed: ['jsx-basics', 'stuck-at-zero'] });
    renderPage();

    expect(screen.getByText('2 of 44 exercises done')).toBeVisible();
    expect(screen.getByText(`1 of ${bugs.length} done`)).toBeVisible();
    expect(screen.getByRole('link', { name: /completed: jsx basics/i })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Continue learning' })).toHaveAttribute(
      'href',
      '/learn/components-and-props',
    );
  });
});
