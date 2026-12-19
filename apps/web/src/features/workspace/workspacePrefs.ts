import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WorkspacePrefs {
  /** Whether the exercise list is shown on wide screens. */
  sidebarOpen: boolean;
  toggleSidebar: () => void;
}

export const useWorkspacePrefs = create<WorkspacePrefs>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      toggleSidebar: () => {
        set(({ sidebarOpen }) => ({ sidebarOpen: !sidebarOpen }));
      },
    }),
    {
      name: 'reactprep:workspace',
      version: 1,
      partialize: ({ sidebarOpen }) => ({ sidebarOpen }),
      merge: (saved, current) => ({
        ...current,
        sidebarOpen:
          typeof saved === 'object' && saved !== null && 'sidebarOpen' in saved
            ? saved.sidebarOpen !== false
            : current.sidebarOpen,
      }),
    },
  ),
);
