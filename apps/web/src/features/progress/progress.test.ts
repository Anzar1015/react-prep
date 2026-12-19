import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { exercises } from '@/content/catalog';
import {
  countCompleted,
  findNextExercise,
  PROGRESS_STORAGE_KEY,
  startProgressSync,
  useProgressStore,
} from './progress';

const completed = () => useProgressStore.getState().completed;

function saveFromAnotherTab(value: string) {
  localStorage.setItem(PROGRESS_STORAGE_KEY, value);
  window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY }));
}

let stop: () => void;

beforeEach(() => {
  useProgressStore.setState({ completed: [] });
  stop = startProgressSync();
});

afterEach(() => {
  stop();
});

describe('progress', () => {
  it('saves each solved exercise once', () => {
    useProgressStore.getState().markComplete('state');
    useProgressStore.getState().markComplete('state');

    expect(completed()).toEqual(['state']);
    expect(localStorage.getItem(PROGRESS_STORAGE_KEY)).toContain('"state"');
  });

  it('picks up progress from another tab', () => {
    saveFromAnotherTab('{"state":{"completed":["events"]},"version":1}');
    expect(completed()).toEqual(['events']);
  });

  it('ignores damaged saved data', () => {
    saveFromAnotherTab('{"state":{"completed":["events",4,null]},"version":1}');
    expect(completed()).toEqual(['events']);
    saveFromAnotherTab('{"state":{"completed":"oops"},"version":1}');
    expect(completed()).toEqual([]);
  });

  it('counts only exercises that exist', () => {
    expect(countCompleted(exercises, ['state', 'removed-exercise'])).toBe(1);
  });

  it('suggests the first unsolved exercise', () => {
    expect(findNextExercise([])?.id).toBe('jsx-basics');
    expect(findNextExercise(['jsx-basics', 'state'])?.id).toBe('components-and-props');
    expect(findNextExercise(exercises.map(({ id }) => id))).toBeUndefined();
  });
});
