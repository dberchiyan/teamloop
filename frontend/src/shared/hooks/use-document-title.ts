import { useEffect } from 'react';

/** ARCH-36: Synchronize document.title with the active route heading. */
export const useDocumentTitle = (title: string): void => {
  useEffect(() => {
    document.title = `${title} · Teamloop`;
  }, [title]);
};
