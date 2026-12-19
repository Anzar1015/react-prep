import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StorageSnapshot } from '@/sandbox/protocol';

interface DraftState {
  /** The learner's code per exercise. Missing means the starter code. */
  drafts: Record<string, string>;
  /** What each exercise's app saved with localStorage. */
  storage: Record<string, StorageSnapshot>;
  /** When each exercise's draft or storage last changed, in ms. Syncing keeps the newest. */
  updatedAt: Record<string, number>;
  setDraft: (id: string, code: string | null) => void;
  setStorage: (id: string, storage: StorageSnapshot | null) => void;
}

export const DRAFTS_STORAGE_KEY = 'reactprep:drafts';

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

const touch = (updatedAt: Record<string, number>, id: string) => ({
  ...updatedAt,
  [id]: Date.now(),
});

export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      drafts: {},
      storage: {},
      updatedAt: {},
      setDraft: (id, code) => {
        set(({ drafts, updatedAt }) => ({
          drafts: code === null ? without(drafts, id) : { ...drafts, [id]: code },
          updatedAt: touch(updatedAt, id),
        }));
      },
      setStorage: (id, snapshot) => {
        set(({ storage, updatedAt }) => ({
          storage:
            snapshot === null ? without(storage, id) : { ...storage, [id]: snapshot },
          updatedAt: touch(updatedAt, id),
        }));
      },
    }),
    {
      name: DRAFTS_STORAGE_KEY,
      // Version 1 had no timestamps: its drafts count as older than any synced one.
      version: 2,
      migrate: (saved) => saved,
      partialize: ({ drafts, storage, updatedAt }) => ({ drafts, storage, updatedAt }),
      merge: (saved, current) => {
        const state = isRecord(saved) ? saved : {};
        const storage = isRecord(state.storage) ? state.storage : {};
        const updatedAt = isRecord(state.updatedAt) ? state.updatedAt : {};
        return {
          ...current,
          drafts: onlyStrings(state.drafts),
          storage: Object.fromEntries(
            Object.entries(storage).map(([id, items]) => [id, onlyStrings(items)]),
          ),
          updatedAt: Object.fromEntries(
            Object.entries(updatedAt).filter(
              (entry): entry is [string, number] => typeof entry[1] === 'number',
            ),
          ),
        };
      },
    },
  ),
);
