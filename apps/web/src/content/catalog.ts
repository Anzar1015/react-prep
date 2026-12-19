import { bugs } from './bugs';
import { chapters } from './chapters';
import { projects } from './projects';
import type { Exercise } from './types';

/** Every exercise, in the order we suggest solving them. */
export const exercises: Exercise[] = [
  ...chapters.map(({ id, title, number, summary, topics }) => ({
    id,
    title,
    summary,
    topics,
    track: 'chapters' as const,
    position: `Chapter ${number}`,
  })),
  ...bugs.map(({ id, title, number, summary, topics, difficulty, minutes }) => ({
    id,
    title,
    summary,
    topics,
    difficulty,
    minutes,
    track: 'bugs' as const,
    position: `Bug ${number}`,
  })),
  ...projects.flatMap((project) =>
    project.steps.map(({ id, title }, index) => ({
      id,
      title: `${project.title}: ${title}`,
      summary: `${title}. ${project.summary}`,
      topics: project.topics,
      track: 'projects' as const,
      position: `${project.title} · Step ${index + 1} of ${project.steps.length}`,
    })),
  ),
];

const exercisesById = new Map(exercises.map((exercise) => [exercise.id, exercise]));

export function findExercise(id: string | undefined) {
  return id === undefined ? undefined : exercisesById.get(id);
}

/** The exercises before and after this one, in suggested order. */
export function neighbours(id: string) {
  const index = exercises.findIndex((exercise) => exercise.id === id);
  return {
    previous: index > 0 ? exercises[index - 1] : undefined,
    next: index === -1 ? undefined : exercises[index + 1],
  };
}

export const exercisePath = (id: string) => `/learn/${id}`;
