import { FolderKanban, KanbanSquare, LayoutGrid, LogOut, Plus, Search, Users } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';

import { useAccess, useCurrentUser, useLogoutMutation } from '@/features/auth';
import { useProductsQuery } from '@/features/products';
import { useMembersQuery } from '@/features/team';
import { MagneticButton } from '@/shared/components/magnetic-button';
import { RolePill } from '@/shared/components/status-badge';
import { TopProgressBar } from '@/shared/components/top-progress-bar';
import { cn } from '@/shared/lib/cn';
import { MOTION } from '@/shared/lib/motion';
import { PATHS } from '@/shared/lib/paths';
import { Avatar } from '@/shared/ui/avatar';
import { BrandMark } from '@/shared/ui/brand-mark';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { ThemeToggle } from '@/shared/ui/theme-toggle';
import { Tooltip, TooltipProvider } from '@/shared/ui/tooltip';

import { CommandPalette } from './command-palette';

interface NavEntry {
  readonly id: 'overview' | 'products' | 'board' | 'team';
  readonly to: string;
  readonly label: string;
  readonly count?: number;
  readonly icon: typeof LayoutGrid;
  readonly isMatch: (pathname: string) => boolean;
}

/** Talmo Studio floating pill topbar (desktop) + floating bottom tabbar (mobile <= 760px). */
export const AppLayout = (): ReactNode => {
  const { t } = useTranslation('common');
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { data: user } = useCurrentUser();
  const { canAccess } = useAccess();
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

  const navItems: readonly NavEntry[] = [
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
                <div className="text-[1.3125rem] leading-none font-bold tracking-[-0.02em] text-fg">{t('appName')}</div>
                <div className="mt-1 hidden text-[0.6875rem] font-semibold text-muted lg:block">
                  {user?.tenantName ?? t('appTagline')}
                </div>
              </div>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-0.5 p-1.5 app-pill-nav md:flex">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.isMatch(location.pathname);
                return (
                  <Tooltip key={item.id} content={item.label}>
                    <Link
                      to={item.to}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'relative inline-flex h-[42px] items-center gap-2 rounded-pill px-3 text-[0.84375rem] font-semibold transition-colors xl:pr-4 xl:pl-3',
                        isActive ? 'text-brand-ink' : 'text-muted hover:text-fg',
                      )}
                    >
                      {isActive ? (
                        <m.span
                          layoutId="topnav-active-pill"
                          transition={prefersReduced ? { duration: 0 } : MOTION.EASE_SPRING_PILL}
                          className="absolute inset-0 rounded-pill bg-brand"
                        />
                      ) : null}
                      <span className="relative z-10 flex items-center gap-2">
                        <Icon className="h-[19px] w-[19px] shrink-0" strokeWidth={1.7} aria-hidden="true" />
                        <span className="hidden xl:inline">{item.label}</span>
                        {item.count !== undefined ? (
                          <span
                            className={cn(
                              'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[0.6875rem] font-bold',
                              isActive ? 'bg-brand-ink text-brand' : 'bg-well text-fg',
                            )}
                          >
                            {item.count}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </Tooltip>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsFinderOpen(true);
                }}
                aria-label={t('actions.search')}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center gap-2.5 rounded-pill bg-raised text-muted app-hairline shadow-card transition-colors hover:bg-surface-2 hover:text-fg xl:w-auto xl:px-4"
              >
                <Search className="h-[18px] w-[18px] shrink-0" strokeWidth={1.7} aria-hidden="true" />
                <span className="hidden text-[0.84375rem] font-semibold xl:inline">{t('actions.search')}</span>
                <span className="app-kbd hidden xl:inline-flex">⌘K</span>
              </button>

              <ThemeToggle />

              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label={t('actions.openMenu')}
                      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-raised ring-2 ring-raised shadow-card transition-transform active:scale-95"
                    >
                      <Avatar name={user.fullName} role={user.role} size="nav" isOnline />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuLabel>
                      <div className="text-[0.875rem] font-bold text-fg">{user.fullName}</div>
                      <div className="text-[0.75rem] font-medium text-muted">{user.email}</div>
                      <div className="mt-2">
                        <RolePill role={user.role} />
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() => {
                        void handleLogout();
                      }}
                      className="text-bad data-[highlighted]:bg-bad-soft"
                    >
                      <LogOut className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                      {t('actions.signOut')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <div>
                    <MagneticButton variant="primary" size="md" className="hidden sm:inline-flex">
                      <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      {t('actions.new')}
                    </MagneticButton>
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem
                    onSelect={() => {
                      void navigate(PATHS.BOARD);
                    }}
                  >
                    <KanbanSquare className="h-4 w-4 text-muted" strokeWidth={1.7} aria-hidden="true" />
                    {t('actions.newTask')}
                  </DropdownMenuItem>
                  {canAccess('products.manage') ? (
                    <DropdownMenuItem
                      onSelect={() => {
                        void navigate(PATHS.PRODUCTS);
                      }}
                    >
                      <FolderKanban className="h-4 w-4 text-muted" strokeWidth={1.7} aria-hidden="true" />
                      {t('actions.newProduct')}
                    </DropdownMenuItem>
                  ) : null}
                  {canAccess('teams.manage') ? (
                    <DropdownMenuItem
                      onSelect={() => {
                        void navigate(PATHS.TEAM);
                      }}
                    >
                      <Users className="h-4 w-4 text-muted" strokeWidth={1.7} aria-hidden="true" />
                      {t('actions.newTeam')}
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto max-w-page px-[18px] pt-2 pb-28 md:pb-14 lg:px-7">
          <Outlet />
        </main>

        <nav
          aria-label="Mobile navigation"
          className="fixed right-2.5 bottom-[calc(0.625rem+env(safe-area-inset-bottom))] left-2.5 z-30 grid grid-cols-4 gap-1 rounded-[22px] bg-raised p-1.5 app-hairline shadow-lg md:hidden"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.isMatch(location.pathname);
            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex h-[54px] flex-col items-center justify-center gap-0.5 rounded-[16px] text-[0.6875rem] font-semibold transition-colors',
                  isActive ? 'text-brand-ink' : 'text-muted',
                )}
              >
                {isActive ? (
                  <m.span
                    layoutId="tabbar-active-pill"
                    transition={prefersReduced ? { duration: 0 } : MOTION.EASE_SPRING_PILL}
                    className="absolute inset-0 rounded-[16px] bg-brand"
                  />
                ) : null}
                <Icon className="relative z-10 h-[19px] w-[19px]" strokeWidth={1.7} aria-hidden="true" />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <CommandPalette open={isFinderOpen} onOpenChange={setIsFinderOpen} />
      </div>
    </TooltipProvider>
  );
};
