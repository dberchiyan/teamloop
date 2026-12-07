import type { MemberResponse } from '@teamloop/contracts';
import { Pencil, Trash2 } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { RolePill } from '@/shared/components/status-badge';
import { MOTION } from '@/shared/lib/motion';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Pill } from '@/shared/ui/pill';

export interface MemberCardProps {
  readonly member: MemberResponse;
  readonly canManage: boolean;
  readonly isCurrentUser: boolean;
  readonly index: number;
  readonly onEdit: (member: MemberResponse) => void;
  readonly onDelete: (member: MemberResponse) => void;
}

const MAX_CAPACITY_BAR = 8;

/** Talmo Studio .mcard member card with 48px avatar, role pill, 3 recessed mini-stats, and capacity meter. */
export const MemberCard = ({
  member,
  canManage,
  isCurrentUser,
  index,
  onEdit,
  onDelete,
}: MemberCardProps): ReactNode => {
  const { t } = useTranslation(['team', 'common']);
  const prefersReduced = useReducedMotion();
  const openTasks = Math.max(0, member.assignedTaskCount - member.completedTaskCount);
  const loadRatio = Math.min(1, openTasks / MAX_CAPACITY_BAR);
  const isHighLoad = openTasks >= 6;

  return (
    <m.article
      initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: MOTION.DURATION_CARD, delay: index * MOTION.STAGGER_CARD, ease: MOTION.EASE_OUT_EXPO }}
      className="flex flex-col justify-between p-5 app-card"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <Avatar name={member.fullName} role={member.role} size="lg" isOnline={member.isActive} />
            <div className="min-w-0">
              <h2 className="text-h4 truncate text-fg">{member.fullName}</h2>
              <p className="text-caption truncate text-muted">{member.email}</p>
            </div>
          </div>
          {canManage ? (
            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                variant="ghost"
                size="iconSm"
                aria-label={`${t('team:member.editTitle')} ${member.fullName}`}
                onClick={() => {
                  onEdit(member);
                }}
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
              </Button>
              {!isCurrentUser ? (
                <Button
                  variant="ghost"
                  size="iconSm"
                  aria-label={`${t('common:actions.delete')} ${member.fullName}`}
                  onClick={() => {
                    onDelete(member);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-bad" strokeWidth={1.7} aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <RolePill role={member.role} />
          {!member.isActive ? <Pill tone="bad">{t('team:member.inactive')}</Pill> : null}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-[14px] bg-surface-2 px-3 py-2.5 text-center app-hairline">
            <div className="text-metric-sm text-fg">{member.assignedTaskCount}</div>
            <div className="text-label mt-0.5 text-muted">{t('team:member.assigned')}</div>
          </div>
          <div className="rounded-[14px] bg-surface-2 px-3 py-2.5 text-center app-hairline">
            <div className="text-metric-sm text-fg">{member.completedTaskCount}</div>
            <div className="text-label mt-0.5 text-muted">{t('team:member.completed')}</div>
          </div>
          <div className="rounded-[14px] bg-surface-2 px-3 py-2.5 text-center app-hairline">
            <div className="text-metric-sm text-fg">{member.teamIds.length}</div>
            <div className="text-label mt-0.5 text-muted">{t('team:member.teams')}</div>
          </div>
        </div>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-well">
        <m.div
          initial={prefersReduced ? false : { scaleX: 0 }}
          animate={{ scaleX: loadRatio }}
          transition={{ duration: 0.8, delay: 0.15 + index * MOTION.STAGGER_ROW, ease: MOTION.EASE_OUT_EXPO }}
          className={
            isHighLoad ? 'h-full origin-left rounded-full bg-warn' : 'h-full origin-left rounded-full bg-brand'
          }
        />
      </div>
    </m.article>
  );
};
