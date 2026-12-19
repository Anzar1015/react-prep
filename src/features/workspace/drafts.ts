import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StorageSnapshot } from '@/sandbox/protocol';

interface DraftState {
  /** The learner's code per exercise. Missing means the starter code. */
  drafts: Record<string, string>;
  /** What each exercise's app saved with localStorage. */
  storage: Record<string, StorageSnapshot>;
  setDraft: (id: string, code: string | null) => void;
  setStorage: (id: string, storage: StorageSnapshot | null) => void;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const onlyStrings = (value: unknown) =>
  isRecord(value)
    ? Object.fromEntries(
        Object.entries(value).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      )
    : {};

const without = <T>(record: Record<string, T>, key: string) =>
  Object.fromEntries(Object.entries(record).filter(([id]) => id !== key));

export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      drafts: {},
      storage: {},
      setDraft: (id, code) => {
        set(({ drafts }) => ({
          drafts: code === null ? without(drafts, id) : { ...drafts, [id]: code },
        }));
      },
      setStorage: (id, snapshot) => {
        set(({ storage }) => ({
          storage:
            snapshot === null ? without(storage, id) : { ...storage, [id]: snapshot },
        }));
      },
    }),
    {
      name: 'reactprep:drafts',
      version: 1,
      partialize: ({ drafts, storage }) => ({ drafts, storage }),
      merge: (saved, current) => {
        const state = isRecord(saved) ? saved : {};
        const storage = isRecord(state.storage) ? state.storage : {};
        return {
          ...current,
          drafts: onlyStrings(state.drafts),
          storage: Object.fromEntries(
            Object.entries(storage).map(([id, items]) => [id, onlyStrings(items)]),
          ),
        };
      },
    },
  ),
);
