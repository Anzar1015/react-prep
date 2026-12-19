import type { Difficulty } from '@/content/types';
import { Badge } from './Badge';
import type { Tone } from './tone';

const difficulties: Record<Difficulty, { label: string; tone: Tone }> = {
  easy: { label: 'Easy', tone: 'success' },
  medium: { label: 'Medium', tone: 'project' },
  hard: { label: 'Hard', tone: 'interview' },
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const { label, tone } = difficulties[difficulty];
  return <Badge tone={tone}>{label}</Badge>;
}
