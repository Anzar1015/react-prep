import { describe, expect, it } from 'vitest';
import { exercises, findExercise } from './catalog';

describe('catalog', () => {
  it('gives every exercise a unique, URL-safe id', () => {
    const ids = exercises.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('finds exercises by id', () => {
    expect(findExercise('jsx-basics')?.title).toBe('JSX Basics');
    expect(findExercise('expense-tracker-add')?.track).toBe('projects');
    expect(findExercise('nope')).toBeUndefined();
    expect(findExercise(undefined)).toBeUndefined();
  });
});
