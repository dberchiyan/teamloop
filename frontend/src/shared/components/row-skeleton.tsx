import type { ReactNode } from 'react';

import { cn } from '../lib/cn';

export interface RowSkeletonProps {
  readonly rows?: number;
  readonly className?: string;
}

/** ARCH-35: Subtle warm-stone skeleton placeholder while queries load. */
export const RowSkeleton = ({ rows = 3, className }: RowSkeletonProps): ReactNode => (
  <div aria-busy="true" aria-live="polite" className={cn('space-y-3', className)}>
    {Array.from({ length: rows }, (_, idx) => (
      <div key={idx} className="h-16 animate-pulse rounded-lg bg-surface-2 app-hairline" />
    ))}
  </div>
);
