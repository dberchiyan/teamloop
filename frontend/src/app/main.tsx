import '@fontsource-variable/urbanist';
import '@/theme/app.css';
import './i18n';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { applyTheme, getInitialTheme } from '@/shared/lib/theme-mode';

import { App } from './app';

const PRELOAD_RELOAD_KEY = 'teamloop.preload-reload';
const PRELOAD_WINDOW_MS = 10_000;

// STY-13: Apply stored/system theme before first React paint to prevent FOUC.
applyTheme(getInitialTheme());

// ARCH-30: Recover once from stale chunk hashes after deploy.
window.addEventListener('vite:preloadError', () => {
  try {
    const lastReload = Number(window.sessionStorage.getItem(PRELOAD_RELOAD_KEY) ?? '0');
    const now = Date.now();
    if (now - lastReload > PRELOAD_WINDOW_MS) {
      window.sessionStorage.setItem(PRELOAD_RELOAD_KEY, String(now));
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found.');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
