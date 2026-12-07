export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'teamloop.theme';
const LIGHT_THEME_COLOR = '#e5e5e2';
const DARK_THEME_COLOR = '#0d0d0d';

const readStoredTheme = (): ThemeMode | undefined => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') {
      return raw;
    }
  } catch {
    return undefined;
  }
  return undefined;
};

/** STY-13: Resolve initial theme from localStorage or prefers-color-scheme. */
export const getInitialTheme = (): ThemeMode => {
  const stored = readStoredTheme();
  if (stored) {
    return stored;
  }
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
};

/** STY-13: Apply .dark class, persist preference, and sync <meta name="theme-color">. */
export const applyTheme = (mode: ThemeMode): void => {
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors in private browsing contexts.
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', mode === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
  }
};
