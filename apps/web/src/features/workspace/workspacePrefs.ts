import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WorkspacePrefs {
  /** Whether the exercise list is shown on wide screens. */
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  /** Whether the AI tutor's panel is open on wide screens. */
  tutorOpen: boolean;
  setTutorOpen: (open: boolean) => void;
}

export const useWorkspacePrefs = create<WorkspacePrefs>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      toggleSidebar: () => {
        set(({ sidebarOpen }) => ({ sidebarOpen: !sidebarOpen }));
      },
      tutorOpen: false,
      setTutorOpen: (tutorOpen) => {
        set({ tutorOpen });
      },
    }),
    {
      name: 'reactprep:workspace',
      version: 1,
      partialize: ({ sidebarOpen, tutorOpen }) => ({ sidebarOpen, tutorOpen }),
      merge: (saved, current) => {
        const prefs = typeof saved === 'object' && saved !== null ? saved : {};
        return {
          ...current,
          sidebarOpen:
            'sidebarOpen' in prefs ? prefs.sidebarOpen !== false : current.sidebarOpen,
          tutorOpen: 'tutorOpen' in prefs ? prefs.tutorOpen === true : current.tutorOpen,
        };
      },
    },
  ),
);
