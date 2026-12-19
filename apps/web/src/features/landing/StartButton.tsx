import { ButtonLink } from '@/components/ui/ButtonLink';
import { exercisePath } from '@/content/catalog';
import { findNextExercise, useProgressStore } from '@/features/progress/progress';

/** Sends new visitors to the first chapter and returning ones to where they stopped. */
export function StartButton() {
  const completed = useProgressStore((state) => state.completed);
  const next = findNextExercise(completed);

  if (!next) {
    return (
      <ButtonLink to="/learn" size="lg">
        Review the curriculum
      </ButtonLink>
    );
  }
  return (
    <ButtonLink to={exercisePath(next.id)} size="lg">
      {completed.length > 0 ? 'Continue learning' : 'Start chapter 1'}
    </ButtonLink>
  );
}
