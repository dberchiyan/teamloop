import type { AuthUser } from '@teamloop/contracts';
import { LogOut, Moon, Search, Sun } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { RolePill } from '@/shared/components/status-badge';
import { useThemeMode } from '@/shared/hooks/use-theme-mode';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

export interface ShellActionsProps {
  readonly user: AuthUser | null | undefined;
  readonly onOpenFinder: () => void;
  readonly onLogout: () => void;
}

/** Shell topbar right-side controls: search trigger and account menu with theme switch. */
export const ShellActions = ({ user, onOpenFinder, onLogout }: ShellActionsProps): ReactNode => {
  const { t } = useTranslation('common');
  const { mode, toggle } = useThemeMode();

  const handleSelectTheme = (target: 'light' | 'dark', event: MouseEvent<HTMLButtonElement>): void => {
    if (mode === target) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    toggle({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        onClick={onOpenFinder}
        aria-label={t('actions.search')}
        className="inline-flex h-11 w-11 cursor-pointer items-center justify-center gap-2.5 rounded-pill bg-raised text-muted app-hairline shadow-card transition-colors hover:bg-surface-2 hover:text-fg xl:w-auto xl:px-4"
      >
        <Search className="h-[18px] w-[18px] shrink-0" strokeWidth={1.7} aria-hidden="true" />
        <span className="hidden text-card-title xl:inline">{t('actions.search')}</span>
        <span className="app-kbd hidden xl:inline-flex">⌘K</span>
      </button>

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
              <div className="text-body font-bold text-fg">{user.fullName}</div>
              <div className="text-caption font-medium text-muted">{user.email}</div>
              <div className="mt-2">
                <RolePill role={user.role} />
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="px-2.5 py-1.5">
              <div className="mb-1.5 text-label text-muted">{t('theme.label')}</div>
              <div
                role="radiogroup"
                aria-label={t('actions.toggleTheme')}
                className="grid grid-cols-2 gap-1 rounded-pill bg-surface-2 p-1 app-hairline"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'light'}
                  onClick={(event) => {
                    handleSelectTheme('light', event);
                  }}
                  className={cn(
                    'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-pill px-2.5 text-caption font-semibold transition-colors',
                    mode === 'light' ? 'bg-raised text-fg shadow-card' : 'text-muted hover:text-fg',
                  )}
                >
                  <Sun className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                  {t('theme.light')}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'dark'}
                  onClick={(event) => {
                    handleSelectTheme('dark', event);
                  }}
                  className={cn(
                    'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-pill px-2.5 text-caption font-semibold transition-colors',
                    mode === 'dark' ? 'bg-raised text-fg shadow-card' : 'text-muted hover:text-fg',
                  )}
                >
                  <Moon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                  {t('theme.dark')}
                </button>
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onLogout} className="text-bad data-[highlighted]:bg-bad-soft">
              <LogOut className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
              {t('actions.signOut')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
};
