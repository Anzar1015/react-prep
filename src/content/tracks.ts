import type { Tone } from '@/components/ui/tone';
import type { TrackId } from './types';

export const tracks: Record<TrackId, { label: string; tone: Tone }> = {
  chapters: { label: 'Learn', tone: 'learn' },
  bugs: { label: 'Fix', tone: 'interview' },
  projects: { label: 'Build', tone: 'project' },
};
