import { type MemberResponse, USER_ROLE_VALUES, type UserRole } from '@teamloop/contracts';
import { Search, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/shared/components/empty-state';
import { cn } from '@/shared/lib/cn';
import { Input } from '@/shared/ui/input';

import { MemberCard } from './member-card';

export interface TeamPeopleSectionProps {
  readonly members: readonly MemberResponse[];
  readonly search: string;
  readonly roleFilter: UserRole | 'all';
  readonly canManage: boolean;
  readonly currentUserId?: string;
  readonly onSearchChange: (value: string) => void;
  readonly onRoleFilterChange: (value: UserRole | 'all') => void;
  readonly onEdit: (member: MemberResponse) => void;
  readonly onDelete: (member: MemberResponse) => void;
}

/** Searchable, role-filterable People roster grid on TeamPage. */
export const TeamPeopleSection = ({
  members,
  search,
  roleFilter,
  canManage,
  currentUserId,
  onSearchChange,
  onRoleFilterChange,
  onEdit,
  onDelete,
}: TeamPeopleSectionProps): ReactNode => {
  const { t } = useTranslation(['team', 'common']);

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
            strokeWidth={1.7}
            aria-hidden="true"
          />
          <Input
            id="team-search"
            name="teamSearch"
            aria-label={t('team:searchPlaceholder')}
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
            }}
            placeholder={t('team:searchPlaceholder')}
            className="h-10 pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...USER_ROLE_VALUES] as const).map((role) => {
            const isActive = roleFilter === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => {
                  onRoleFilterChange(role);
                }}
                className={cn(
                  'h-9 cursor-pointer rounded-pill px-3.5 text-body-sm font-semibold transition-colors',
                  isActive ? 'bg-brand text-brand-ink' : 'bg-raised text-muted app-hairline hover:text-fg',
                )}
              >
                {role === 'all' ? t('team:allRoles') : t(`common:roles.${role}`)}
              </button>
            );
          })}
        </div>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />}
          title={t('team:emptyPeopleTitle')}
          description={t('team:emptyPeopleDescription')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {members.map((member, idx) => (
            <MemberCard
              key={member.id}
              member={member}
              canManage={canManage}
              isCurrentUser={currentUserId === member.id}
              index={idx}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};
