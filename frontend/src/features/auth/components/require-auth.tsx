import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

import { PATHS } from '@/shared/lib/paths';

import { type AccessPart } from '../access';
import { useAccess, useCurrentUser } from '../hooks/use-auth-queries';

export interface RequireAuthProps {
  readonly children: ReactNode;
}

/** NAV-2 & NAV-3: Redirect unauthenticated visitors to /login preserving intended path. */
export const RequireAuth = ({ children }: RequireAuthProps): ReactNode => {
  const { data: user, isPending } = useCurrentUser();
  const location = useLocation();

  if (isPending) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-line-2 border-t-fg" aria-label="Loading" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={PATHS.LOGIN} replace state={{ from: location.pathname + location.search }} />;
  }

  return <>{children}</>;
};

export interface RequireAccessProps {
  readonly part: AccessPart;
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
}

/** ARCH-37: Conditionally render UI based on ACCESS registry. */
export const RequireAccess = ({ part, children, fallback = null }: RequireAccessProps): ReactNode => {
  const { canAccess } = useAccess();
  if (!canAccess(part)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
};
