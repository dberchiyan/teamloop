import { FolderKanban, KanbanSquare, LayoutGrid, Users } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';

import { IdleSessionWarning, useCurrentUser, useLogoutMutation } from '@/features/auth';
import { useProductsQuery } from '@/features/products';
import { useMembersQuery } from '@/features/team';
import { TopProgressBar } from '@/shared/components/top-progress-bar';
import { cn } from '@/shared/lib/cn';
import { PATHS } from '@/shared/lib/paths';
import { BrandMark } from '@/shared/ui/brand-mark';
import { TooltipProvider } from '@/shared/ui/tooltip';

import { CommandPalette } from './command-palette';
import { ShellActions } from './shell-actions';
import { DesktopPillNav, MobileTabBar, type ShellNavItem } from './shell-nav';

/** Talmo Studio floating pill topbar (desktop) + floating bottom tabbar (mobile <= 760px). */
export const AppLayout = (): ReactNode => {
  const { t } = useTranslation('common');
  const location = useLocation();
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogoutMutation();
  const productsQuery = useProductsQuery();
  const membersQuery = useMembersQuery();

  const [isStuck, setIsStuck] = useState(false);
  const [isFinderOpen, setIsFinderOpen] = useState(false);

  useEffect(() => {
    const onScroll = (): void => {
      setIsStuck(window.scrollY > 4);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const productsCount = productsQuery.data?.total;
  const openTasksCount = productsQuery.data?.items.reduce(
    (sum, item) => sum + Math.max(0, item.stats.total - item.stats.done),
    0,
  );
  const membersCount = membersQuery.data?.total;

  const navItems: readonly ShellNavItem[] = [
    {
      id: 'overview',
      to: PATHS.HOME,
      label: t('nav.overview'),
      icon: LayoutGrid,
      isMatch: (p) => p === PATHS.HOME,
    },
    {
      id: 'products',
      to: PATHS.PRODUCTS,
      label: t('nav.products'),
      ...(productsCount !== undefined ? { count: productsCount } : {}),
      icon: FolderKanban,
      isMatch: (p) => p === PATHS.PRODUCTS,
    },
    {
      id: 'board',
      to: PATHS.BOARD,
      label: t('nav.board'),
      ...(openTasksCount !== undefined ? { count: openTasksCount } : {}),
      icon: KanbanSquare,
      isMatch: (p) => p === PATHS.BOARD || p.endsWith('/board'),
    },
    {
      id: 'team',
      to: PATHS.TEAM,
      label: t('nav.team'),
      ...(membersCount !== undefined ? { count: membersCount } : {}),
      icon: Users,
      isMatch: (p) => p.startsWith(PATHS.TEAM),
    },
  ];

  const handleLogout = async (): Promise<void> => {
    await logoutMutation.mutateAsync(undefined);
    void navigate(PATHS.LOGIN, { replace: true });
  };

  return (
    <TooltipProvider>
      <div className="min-h-dvh bg-paper text-fg">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-pill focus:bg-brand focus:px-4 focus:py-2 focus:text-brand-ink"
        >
          {t('skipToContent')}
        </a>

        <TopProgressBar />

        <header
          className={cn(
            'sticky top-0 z-20 bg-paper/95 backdrop-blur-sm transition-shadow duration-200',
            isStuck && 'app-topbar-stuck',
          )}
        >
          <div className="mx-auto flex min-h-[62px] max-w-page items-center justify-between gap-3.5 px-[18px] md:min-h-[80px] lg:px-7">
            <Link to={PATHS.HOME} className="flex shrink-0 items-center gap-3">
              <BrandMark />
              <div className="hidden sm:block">
                <div className="text-wordmark leading-none font-bold text-fg">{t('appName')}</div>
                <div className="mt-1 hidden text-micro font-semibold text-muted lg:block">
                  {user?.tenantName ?? t('appTagline')}
                </div>
              </div>
            </Link>

            <DesktopPillNav items={navItems} pathname={location.pathname} />

            <ShellActions
              user={user}
              onOpenFinder={() => {
                setIsFinderOpen(true);
              }}
              onLogout={() => {
                void handleLogout();
              }}
            />
          </div>
        </header>

        <main id="main-content" className="mx-auto max-w-page px-[18px] pt-2 pb-28 md:pb-14 lg:px-7">
          <Outlet />
        </main>

        <MobileTabBar items={navItems} pathname={location.pathname} />

        <CommandPalette open={isFinderOpen} onOpenChange={setIsFinderOpen} />
        <IdleSessionWarning />
      </div>
    </TooltipProvider>
  );
};
