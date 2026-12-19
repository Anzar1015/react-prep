import { bugs } from '@/content/bugs';
import { chapterParts } from '@/content/chapters';
import { projects } from '@/content/projects';
import type { TrackId } from '@/content/types';

export type TrackFilter = TrackId | 'all';

const trackIds: readonly string[] = ['chapters', 'bugs', 'projects'] satisfies TrackId[];

export const trackPath = (track: TrackFilter) =>
  track === 'all' ? '/learn' : `/learn?track=${track}`;

/** Reads the track from the URL; anything unknown shows everything. */
export function parseTrack(value: string | null): TrackFilter {
  return value !== null && trackIds.includes(value) ? (value as TrackId) : 'all';
}

/** Returns the parts of the catalog in this track that contain every search word. */
export function filterCatalog(track: TrackFilter, query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (...texts: string[]) => {
    const haystack = texts.join(' ').toLowerCase();
    return words.every((word) => haystack.includes(word));
  };
  const includes = (id: TrackId) => track === 'all' || track === id;

  return {
    parts: includes('chapters')
      ? chapterParts
          .map((part) => ({
            ...part,
            chapters: part.chapters.filter(({ title, summary, topics }) =>
              matches(title, summary, ...topics),
            ),
          }))
          .filter((part) => part.chapters.length > 0)
      : [],
    bugs: includes('bugs')
      ? bugs.filter(({ title, summary, topics, difficulty }) =>
          matches(title, summary, difficulty, ...topics),
        )
      : [],
    projects: includes('projects')
      ? projects.filter(({ title, summary, topics, steps }) =>
          matches(title, summary, ...topics, ...steps.map((step) => step.title)),
        )
      : [],
  };
}
