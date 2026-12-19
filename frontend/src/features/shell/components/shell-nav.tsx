import type { LucideIcon } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { cn } from '@/shared/lib/cn';
import { MOTION } from '@/shared/lib/motion';
import { Tooltip } from '@/shared/ui/tooltip';

export interface ShellNavItem {
  readonly id: 'overview' | 'products' | 'board' | 'team';
  readonly to: string;
  readonly label: string;
  readonly count?: number;
  readonly icon: LucideIcon;
  readonly isMatch: (pathname: string) => boolean;
}

export interface ShellNavProps {
  readonly items: readonly ShellNavItem[];
  readonly pathname: string;
}

/** Talmo Studio desktop floating pill navigation bar. */
export const DesktopPillNav = ({ items, pathname }: ShellNavProps): ReactNode => {
  const prefersReduced = useReducedMotion();

  return (
    <nav aria-label="Primary" className="hidden items-center gap-0.5 p-1.5 app-pill-nav md:flex">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = item.isMatch(pathname);
        return (
          <Tooltip key={item.id} content={item.label}>
            <Link
              to={item.to}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative inline-flex h-[42px] items-center gap-2 rounded-pill px-3 text-card-title transition-colors xl:pr-4 xl:pl-3',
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
                      'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-micro font-bold',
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
  );
};

/** Talmo Studio mobile floating bottom tab bar. */
export const MobileTabBar = ({ items, pathname }: ShellNavProps): ReactNode => {
  const prefersReduced = useReducedMotion();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed right-2.5 bottom-[calc(0.625rem+env(safe-area-inset-bottom))] left-2.5 z-30 grid grid-cols-4 gap-1 rounded-[22px] bg-raised p-1.5 app-hairline shadow-lg md:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = item.isMatch(pathname);
        return (
          <Link
            key={item.id}
            to={item.to}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'relative flex h-[54px] flex-col items-center justify-center gap-0.5 rounded-[16px] text-micro font-semibold transition-colors',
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
  );
};
