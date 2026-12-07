import { type ReactNode, useEffect } from 'react';
import { RouterProvider } from 'react-router';

import { authKeys } from '@/features/auth';
import { setSessionLostHandler } from '@/shared/api/client';
import { PATHS } from '@/shared/lib/paths';

import { Providers } from './providers';
import { queryClient } from './query-client';
import { router } from './router';

/** NAV-3: Root application component wiring Providers, RouterProvider, and 401 session-lost redirect. */
export const App = (): ReactNode => {
  useEffect(() => {
    setSessionLostHandler(() => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me(), null);
      void router.navigate(PATHS.LOGIN, { replace: true, state: { reason: 'expired' } });
    });
    return () => {
      setSessionLostHandler(undefined);
    };
  }, []);

  return (
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  );
};
