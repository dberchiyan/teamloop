import { useIsFetching } from '@tanstack/react-query';
import type { ReactNode } from 'react';

/** MOT-4: Pure CSS 150ms-delayed top progress bar during background fetches. */
export const TopProgressBar = (): ReactNode => {
  const fetching = useIsFetching();
  if (fetching === 0) {
    return null;
  }
  return <div aria-hidden="true" className="app-top-progress app-top-progress-active" />;
};
