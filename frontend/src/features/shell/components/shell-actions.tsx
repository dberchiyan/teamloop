import type { AuthUser } from '@teamloop/contracts';
import { FolderKanban, KanbanSquare, LogOut, Plus, Search, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { useAccess } from '@/features/auth';
import { MagneticButton } from '@/shared/components/magnetic-button';
import { RolePill } from '@/shared/components/status-badge';
import { PATHS } from '@/shared/lib/paths';
import { Avatar } from '@/shared/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { ThemeToggle } from '@/shared/ui/theme-toggle';

export interface ShellActionsProps {
  readonly user: AuthUser | null | undefined;
  readonly onOpenFinder: () => void;
  readonly onLogout: () => void;
}

/** Shell topbar right-side controls: search trigger, theme switch, account menu, and quick create. */
export const ShellActions = ({ user, onOpenFinder, onLogout }: ShellActionsProps): ReactNode => {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const { canAccess } = useAccess();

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
              <div className="text-body font-bold text-fg">{user.fullName}</div>
              <div className="text-caption font-medium text-muted">{user.email}</div>
              <div className="mt-2">
                <RolePill role={user.role} />
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onLogout} className="text-bad data-[highlighted]:bg-bad-soft">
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
  );
};
