import { create } from 'zustand';

export type Theme = 'light' | 'dark';

/** Also read by the inline script in index.html. Keep both in step. */
export const THEME_STORAGE_KEY = 'reactprep:theme';

const THEME_COLOR: Record<Theme, string> = { light: '#f2f5fa', dark: '#0d1220' };

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

/** The visitor's explicit choice, or null when they follow the system setting. */
function readSavedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(saved) ? saved : null;
  } catch {
    return null; // Storage can be blocked by privacy settings.
  }
}

function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // The choice still applies until the page is closed.
  }
}

const lightQuery = () => window.matchMedia('(prefers-color-scheme: light)');

function systemTheme(): Theme {
  return lightQuery().matches ? 'light' : 'dark';
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLOR[theme]);
}

interface ThemeState {
  theme: Theme;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>()((set, get) => ({
  theme: readSavedTheme() ?? systemTheme(),
  toggleTheme: () => {
    const theme = get().theme === 'dark' ? 'light' : 'dark';
    saveTheme(theme);
    set({ theme });
  },
}));

/**
 * Applies the theme to the page and keeps it current when the system setting
 * or another tab changes it. Call once at startup; returns a cleanup function.
 */
export function startThemeSync() {
  const refresh = () => {
    useThemeStore.setState({ theme: readSavedTheme() ?? systemTheme() });
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) refresh();
  };
  const onSystemChange = () => {
    if (!readSavedTheme()) refresh();
  };

  applyTheme(useThemeStore.getState().theme);
  const unsubscribe = useThemeStore.subscribe(({ theme }) => {
    applyTheme(theme);
  });
  const query = lightQuery();
  query.addEventListener('change', onSystemChange);
  window.addEventListener('storage', onStorage);

  return () => {
    unsubscribe();
    query.removeEventListener('change', onSystemChange);
    window.removeEventListener('storage', onStorage);
  };
}
