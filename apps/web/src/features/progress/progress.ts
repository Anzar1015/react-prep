import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { exercises } from '@/content/catalog';

export const PROGRESS_STORAGE_KEY = 'reactprep:progress';

interface ProgressState {
  /** Ids of solved exercises. */
  completed: string[];
  markComplete: (id: string) => void;
}

/** Saved data can be edited by hand or come from an older version. */
function readCompleted(saved: unknown): string[] {
  if (typeof saved !== 'object' || saved === null || !('completed' in saved)) return [];
  const { completed } = saved;
  if (!Array.isArray(completed)) return [];
  return completed.filter((id): id is string => typeof id === 'string');
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      completed: [],
      markComplete: (id) => {
        set(({ completed }) =>
          completed.includes(id) ? {} : { completed: [...completed, id] },
        );
      },
    }),
    {
      name: PROGRESS_STORAGE_KEY,
      version: 1,
      partialize: ({ completed }) => ({ completed }),
      merge: (saved, current) => ({ ...current, completed: readCompleted(saved) }),
    },
  ),
);

/** Loads progress made in another tab, so one tab never overwrites the other. */
export function startProgressSync() {
  const onStorage = (event: StorageEvent) => {
    if (event.key === PROGRESS_STORAGE_KEY) void useProgressStore.persist.rehydrate();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('storage', onStorage);
  };
}

export function countCompleted(items: { id: string }[], completed: string[]) {
  return items.filter(({ id }) => completed.includes(id)).length;
}

/** The first unsolved exercise in catalog order, or undefined when all are solved. */
export function findNextExercise(completed: string[]) {
  return exercises.find(({ id }) => !completed.includes(id));
}
