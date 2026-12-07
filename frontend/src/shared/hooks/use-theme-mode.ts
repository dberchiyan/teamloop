import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

import { MOTION } from '../lib/motion';
import { applyTheme, getInitialTheme, type ThemeMode } from '../lib/theme-mode';

/** STY-13 & MOT-4: Manage light/dark mode with Talmo's circular ViewTransition clip-path reveal. */
export const useThemeMode = (): {
  readonly mode: ThemeMode;
  readonly toggle: (origin?: { readonly x: number; readonly y: number }) => void;
} => {
  const [mode, setMode] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    applyTheme(mode);
  }, [mode]);

  const toggle = useCallback(
    (origin?: { readonly x: number; readonly y: number }) => {
      const next: ThemeMode = mode === 'dark' ? 'light' : 'dark';
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced || typeof document.startViewTransition !== 'function') {
        setMode(next);
        applyTheme(next);
        return;
      }

      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? 0;
      const maxRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

      const transition = document.startViewTransition(() => {
        flushSync(() => {
          setMode(next);
        });
        applyTheme(next);
      });

      void transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`],
          },
          {
            duration: MOTION.DURATION_THEME_MS,
            easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      });
    },
    [mode],
  );

  return { mode, toggle };
};
