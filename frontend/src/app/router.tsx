import { type ReactNode, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';

import { RequireAuth } from '@/features/auth';
import { RouteErrorBoundary } from '@/shared/components/route-error-boundary';
import { RowSkeleton } from '@/shared/components/row-skeleton';
import { lazyWithPreload } from '@/shared/lib/lazy-with-preload';
import { PATHS } from '@/shared/lib/paths';

const AppLayout = lazyWithPreload(() => import('@/features/shell').then((m) => ({ default: m.AppLayout })));
const LoginPage = lazyWithPreload(() =>
  import('@/features/auth/pages/login-page').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazyWithPreload(() =>
  import('@/features/auth/pages/register-page').then((m) => ({ default: m.RegisterPage })),
);
const OverviewPage = lazyWithPreload(() => import('@/features/overview').then((m) => ({ default: m.OverviewPage })));
const ProductsPage = lazyWithPreload(() => import('@/features/products').then((m) => ({ default: m.ProductsPage })));
const BoardPage = lazyWithPreload(() => import('@/features/board').then((m) => ({ default: m.BoardPage })));
const TeamPage = lazyWithPreload(() => import('@/features/team').then((m) => ({ default: m.TeamPage })));
const NotFoundPage = lazyWithPreload(() => import('@/features/shell').then((m) => ({ default: m.NotFoundPage })));

const route = (node: ReactNode): ReactNode => (
  <RouteErrorBoundary>
    <Suspense fallback={<RowSkeleton rows={4} />}>{node}</Suspense>
  </RouteErrorBoundary>
);

/** NAV-1 & ARCH-34: Application router with lazy-loaded pages and route-level ErrorBoundary + Suspense. */
export const router = createBrowserRouter([
  {
    path: PATHS.LOGIN,
    element: route(<LoginPage />),
  },
  {
    path: PATHS.REGISTER,
    element: route(<RegisterPage />),
  },
  {
    element: <RequireAuth>{route(<AppLayout />)}</RequireAuth>,
    children: [
      {
        path: PATHS.HOME,
        element: route(<OverviewPage />),
      },
      {
        path: PATHS.PRODUCTS,
        element: route(<ProductsPage />),
      },
      {
        path: PATHS.BOARD,
        element: route(<BoardPage />),
      },
      {
        path: PATHS.PRODUCT_BOARD,
        element: route(<BoardPage />),
      },
      {
        path: PATHS.TEAM,
        element: route(<TeamPage />),
      },
      {
        path: '/team',
        element: <Navigate to={PATHS.TEAM} replace />,
      },
      {
        path: '*',
        element: route(<NotFoundPage />),
      },
    ],
  },
]);
