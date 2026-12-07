import { QueryClientProvider } from '@tanstack/react-query';
import { type FeatureBundle, LazyMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { Toaster } from 'sonner';

import { queryClient } from './query-client';

export interface ProvidersProps {
  readonly children: ReactNode;
}

const loadMotionFeatures = (): Promise<FeatureBundle> => import('motion/react').then((mod) => mod.domMax);

/** MOT-1 & PERF-2: Root providers with async-loaded Motion domMax features to stay within first-load budget. */
export const Providers = ({ children }: ProvidersProps): ReactNode => (
  <QueryClientProvider client={queryClient}>
    <LazyMotion features={loadMotionFeatures} strict>
      {children}
      <Toaster
        position="bottom-center"
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              'app-toast flex w-[min(27.5rem,calc(100vw-1.5rem))] items-center gap-3 px-4 py-3 text-[0.84375rem] font-semibold',
            success: '[&_svg]:text-good',
            error: '[&_svg]:text-bad',
          },
        }}
      />
    </LazyMotion>
  </QueryClientProvider>
);
