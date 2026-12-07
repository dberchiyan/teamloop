import { type MemberResponse, type TeamResponse, USER_ROLE_VALUES, type UserRole } from '@teamloop/contracts';
import { Plus, Search, UserPlus, Users } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { useAccess, useCurrentUser } from '@/features/auth';
import { isApiError } from '@/shared/api/api-error';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { MagneticButton } from '@/shared/components/magnetic-button';
import { PageHeader } from '@/shared/components/page-header';
import { RowSkeleton } from '@/shared/components/row-skeleton';
import { useDocumentTitle } from '@/shared/hooks/use-document-title';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { TabsBar } from '@/shared/ui/tabs-bar';

import { MemberCard } from '../components/member-card';
import { MemberFormDialog } from '../components/member-form-dialog';
import { TeamCard } from '../components/team-card';
import { TeamFormDialog } from '../components/team-form-dialog';
import {
  useDeleteMemberMutation,
  useDeleteTeamMutation,
  useMembersQuery,
  useTeamsQuery,
} from '../hooks/use-team-queries';

type TeamTab = 'teams' | 'people';

/** Talmo Studio Team page with Teams and People tabs, role filters, and inline roster management. */
export const TeamPage = (): ReactNode => {
  const { t } = useTranslation(['team', 'common']);
  useDocumentTitle(t('team:title'));
  const { canAccess } = useAccess();
  const { data: currentUser } = useCurrentUser();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab: TeamTab = searchParams.get('tab') === 'people' ? 'people' : 'teams';
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [search, setSearch] = useState('');

  const [teamDialog, setTeamDialog] = useState<{ open: boolean; team?: TeamResponse; key: number }>({
    open: false,
    key: 0,
  });
  const [memberDialog, setMemberDialog] = useState<{ open: boolean; member?: MemberResponse; key: number }>({
    open: false,
    key: 0,
  });
  const [deletingTeam, setDeletingTeam] = useState<TeamResponse | null>(null);
  const [deletingMember, setDeletingMember] = useState<MemberResponse | null>(null);

  const teamsQuery = useTeamsQuery();
  const membersQuery = useMembersQuery();
  const deleteTeamMutation = useDeleteTeamMutation();
  const deleteMemberMutation = useDeleteMemberMutation();

  const canManageTeams = canAccess('teams.manage');
  const canManageMembers = canAccess('members.manage');

  const teams = teamsQuery.data?.items ?? [];
  const allMembers = membersQuery.data?.items ?? [];
  const filteredMembers = allMembers.filter((member) => {
    if (roleFilter !== 'all' && member.role !== roleFilter) {
      return false;
    }
    if (search.trim().length > 0) {
      const q = search.trim().toLowerCase();
      return member.fullName.toLowerCase().includes(q) || member.email.toLowerCase().includes(q);
    }
    return true;
  });

  const setTab = (tab: TeamTab): void => {
    setSearchParams(tab === 'people' ? { tab: 'people' } : {}, { replace: true });
  };

  const handleConfirmDeleteTeam = async (): Promise<void> => {
    if (!deletingTeam) {
      return;
    }
    try {
      await deleteTeamMutation.mutateAsync(deletingTeam.id);
      toast.success(t('team:team.deletedToast'));
      setDeletingTeam(null);
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  const handleConfirmDeleteMember = async (): Promise<void> => {
    if (!deletingMember) {
      return;
    }
    try {
      await deleteMemberMutation.mutateAsync(deletingMember.id);
      toast.success(t('team:member.deletedToast', { name: deletingMember.fullName }));
      setDeletingMember(null);
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  return (
    <div>
      <PageHeader
        title={t('team:title')}
        subtitle={t('team:subtitle', { members: allMembers.length, teams: teams.length })}
        actions={
          <>
            {canManageMembers ? (
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setMemberDialog((prev) => ({ open: true, key: prev.key + 1 }));
                }}
              >
                <UserPlus className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                {t('common:actions.newMember')}
              </Button>
            ) : null}
            {canManageTeams ? (
              <MagneticButton
                variant="primary"
                size="md"
                onClick={() => {
                  setTeamDialog((prev) => ({ open: true, key: prev.key + 1 }));
                }}
              >
                <Plus className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                {t('common:actions.newTeam')}
              </MagneticButton>
            ) : null}
          </>
        }
      />

      <TabsBar
        layoutId="team-subtabs"
        ariaLabel={t('team:title')}
        value={activeTab}
        onChange={setTab}
        items={[
          { value: 'teams', label: t('team:tabs.teams'), count: teams.length },
          { value: 'people', label: t('team:tabs.people'), count: allMembers.length },
        ]}
      />

      {teamsQuery.isPending || membersQuery.isPending ? (
        <RowSkeleton rows={4} />
      ) : teamsQuery.isError || membersQuery.isError ? (
        <ErrorState
          onRetry={() => {
            void teamsQuery.refetch();
            void membersQuery.refetch();
          }}
        />
      ) : activeTab === 'teams' ? (
        teams.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />}
            title={t('team:emptyTeamsTitle')}
            description={t('team:emptyTeamsDescription')}
            action={
              canManageTeams ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setTeamDialog((prev) => ({ open: true, key: prev.key + 1 }));
                  }}
                >
                  <Plus className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                  {t('common:actions.newTeam')}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {teams.map((team, idx) => (
              <TeamCard
                key={team.id}
                team={team}
                allMembers={allMembers}
                canManage={canManageTeams}
                index={idx}
                onEdit={(item) => {
                  setTeamDialog((prev) => ({ open: true, team: item, key: prev.key + 1 }));
                }}
                onDelete={(item) => {
                  setDeletingTeam(item);
                }}
              />
            ))}
          </div>
        )
      ) : (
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
                  setSearch(e.target.value);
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
                      setRoleFilter(role);
                    }}
                    className={cn(
                      'h-9 cursor-pointer rounded-pill px-3.5 text-[0.8125rem] font-semibold transition-colors',
                      isActive ? 'bg-brand text-brand-ink' : 'bg-raised text-muted app-hairline hover:text-fg',
                    )}
                  >
                    {role === 'all' ? t('team:allRoles') : t(`common:roles.${role}`)}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredMembers.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />}
              title={t('team:emptyPeopleTitle')}
              description={t('team:emptyPeopleDescription')}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredMembers.map((member, idx) => (
                <MemberCard
                  key={member.id}
                  member={member}
                  canManage={canManageMembers}
                  isCurrentUser={currentUser?.id === member.id}
                  index={idx}
                  onEdit={(item) => {
                    setMemberDialog((prev) => ({ open: true, member: item, key: prev.key + 1 }));
                  }}
                  onDelete={(item) => {
                    setDeletingMember(item);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <TeamFormDialog
        key={`team-${teamDialog.team?.id ?? 'new'}-${teamDialog.key}`}
        open={teamDialog.open}
        onOpenChange={(open) => {
          setTeamDialog((prev) => ({ ...prev, open }));
        }}
        {...(teamDialog.team ? { team: teamDialog.team } : {})}
        members={allMembers}
      />

      <MemberFormDialog
        key={`member-${memberDialog.member?.id ?? 'new'}-${memberDialog.key}`}
        open={memberDialog.open}
        onOpenChange={(open) => {
          setMemberDialog((prev) => ({ ...prev, open }));
        }}
        {...(memberDialog.member ? { member: memberDialog.member } : {})}
      />

      <ConfirmDialog
        open={deletingTeam !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingTeam(null);
          }
        }}
        title={t('team:team.deleteTitle', { name: deletingTeam?.name ?? '' })}
        description={t('team:team.deleteDescription')}
        confirmLabel={t('common:actions.delete')}
        isPending={deleteTeamMutation.isPending}
        onConfirm={() => {
          void handleConfirmDeleteTeam();
        }}
      />

      <ConfirmDialog
        open={deletingMember !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingMember(null);
          }
        }}
        title={t('team:member.deleteTitle', { name: deletingMember?.fullName ?? '' })}
        description={t('team:member.deleteDescription')}
        confirmLabel={t('common:actions.delete')}
        isPending={deleteMemberMutation.isPending}
        onConfirm={() => {
          void handleConfirmDeleteMember();
        }}
      />
    </div>
  );
};
