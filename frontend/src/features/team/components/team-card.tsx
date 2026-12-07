import type { MemberResponse, TeamResponse } from '@teamloop/contracts';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { isApiError } from '@/shared/api/api-error';
import { RolePill } from '@/shared/components/status-badge';
import { MOTION } from '@/shared/lib/motion';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Pill } from '@/shared/ui/pill';
import { Select } from '@/shared/ui/select';

import { useAddTeamMemberMutation, useRemoveTeamMemberMutation } from '../hooks/use-team-queries';

export interface TeamCardProps {
  readonly team: TeamResponse;
  readonly allMembers: readonly MemberResponse[];
  readonly canManage: boolean;
  readonly index: number;
  readonly onEdit: (team: TeamResponse) => void;
  readonly onDelete: (team: TeamResponse) => void;
}

/** Talmo Studio team card with inline member roster and quick add/remove controls. */
export const TeamCard = ({ team, allMembers, canManage, index, onEdit, onDelete }: TeamCardProps): ReactNode => {
  const { t } = useTranslation(['team', 'common']);
  const prefersReduced = useReducedMotion();
  const addMember = useAddTeamMemberMutation();
  const removeMember = useRemoveTeamMemberMutation();
  const [selectedToAdd, setSelectedToAdd] = useState('');

  const memberIds = new Set(team.members.map((item) => item.id));
  const available = allMembers.filter((item) => item.isActive && !memberIds.has(item.id));

  const handleAdd = async (memberId: string): Promise<void> => {
    setSelectedToAdd('');
    try {
      await addMember.mutateAsync({ teamId: team.id, memberId });
      toast.success(t('team:team.memberAddedToast'));
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  const handleRemove = async (memberId: string): Promise<void> => {
    try {
      await removeMember.mutateAsync({ teamId: team.id, memberId });
      toast.success(t('team:team.memberRemovedToast'));
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  return (
    <m.article
      initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: MOTION.DURATION_CARD, delay: index * MOTION.STAGGER_CARD, ease: MOTION.EASE_OUT_EXPO }}
      className="flex flex-col justify-between p-5 app-card"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-h3 text-fg">{team.name}</h2>
              <Pill tone="neutral">{t('team:team.products', { count: team.productCount })}</Pill>
            </div>
            {team.description ? <p className="text-body-sm mt-1.5 text-muted">{team.description}</p> : null}
          </div>
          {canManage ? (
            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="iconSm"
                aria-label={`${t('team:team.editTitle')} ${team.name}`}
                onClick={() => {
                  onEdit(team);
                }}
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="iconSm"
                aria-label={`${t('common:actions.delete')} ${team.name}`}
                onClick={() => {
                  onDelete(team);
                }}
              >
                <Trash2 className="h-3.5 w-3.5 text-bad" strokeWidth={1.7} aria-hidden="true" />
              </Button>
            </div>
          ) : null}
        </div>

        <ul className="mt-4 space-y-2">
          {team.members.map((member) => (
            <li
              key={member.id}
              className="flex items-center justify-between gap-3 rounded-[14px] bg-surface-2 px-3 py-2 app-hairline"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar name={member.fullName} role={member.role} size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-[0.84375rem] font-semibold text-fg">{member.fullName}</div>
                  <div className="truncate text-[0.75rem] font-medium text-muted">{member.email}</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <RolePill role={member.role} isCompact />
                {canManage ? (
                  <button
                    type="button"
                    aria-label={t('team:team.removeMember', { name: member.fullName, team: team.name })}
                    onClick={() => {
                      void handleRemove(member.id);
                    }}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-3 hover:text-bad"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {canManage && available.length > 0 ? (
        <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
          <Plus className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.7} aria-hidden="true" />
          <Select
            size="sm"
            value={selectedToAdd}
            onValueChange={(id) => {
              void handleAdd(id);
            }}
            placeholder={t('team:team.addMember')}
            ariaLabel={`${t('team:team.addMember')} — ${team.name}`}
            options={available.map((m) => ({
              value: m.id,
              label: `${m.fullName} (${t(`common:rolesShort.${m.role}`)})`,
            }))}
          />
        </div>
      ) : null}
    </m.article>
  );
};
