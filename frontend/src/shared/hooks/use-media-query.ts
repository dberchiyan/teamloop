import { useSyncExternalStore } from 'react';

/** RESP-7: Subscribe to a CSS media query via useSyncExternalStore when behaviour differs across viewports. */
export const useMediaQuery = (query: string): boolean => {
  const subscribe = (callback: () => void): (() => void) => {
    const media = window.matchMedia(query);
    media.addEventListener('change', callback);
    return () => {
      media.removeEventListener('change', callback);
    };
  };

  const getSnapshot = (): boolean => window.matchMedia(query).matches;
  const getServerSnapshot = (): boolean => false;

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
};
