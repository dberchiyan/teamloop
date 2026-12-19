import {
  type MemberSummary,
  TASK_PRIORITY_VALUES,
  TASK_STATUS_VALUES,
  type TaskPriority,
  type TaskStatus,
} from '@teamloop/contracts';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { StatusDot } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Label } from '@/shared/ui/label';

export interface TaskDrawerPickersProps {
  readonly members: readonly MemberSummary[];
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly assigneeId: string | null;
  readonly onSelectStatus: (status: TaskStatus) => void;
  readonly onSelectPriority: (priority: TaskPriority) => void;
  readonly onSelectAssignee: (assigneeId: string | null) => void;
}

/** Pill selectors for task stage, priority, and assignee inside TaskDrawer. */
export const TaskDrawerPickers = ({
  members,
  status,
  priority,
  assigneeId,
  onSelectStatus,
  onSelectPriority,
  onSelectAssignee,
}: TaskDrawerPickersProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);

  return (
    <>
      <div>
        <Label>{t('board:drawer.whereItIs')}</Label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {TASK_STATUS_VALUES.map((st) => {
            const isSelected = status === st;
            return (
              <button
                key={st}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  onSelectStatus(st);
                }}
                className={cn(
                  'inline-flex h-9 cursor-pointer items-center gap-2 rounded-pill px-3 text-body-sm font-semibold transition-colors',
                  isSelected ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-fg app-hairline hover:bg-well',
                )}
              >
                {!isSelected ? <StatusDot status={st} /> : null}
                {t(`common:statuses.${st}`)}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <Label>{t('board:drawer.priority')}</Label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {TASK_PRIORITY_VALUES.map((item) => {
            const isSelected = priority === item;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  onSelectPriority(item);
                }}
                className={cn(
                  'inline-flex h-9 cursor-pointer items-center rounded-pill px-3 text-body-sm font-semibold transition-colors',
                  isSelected ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-fg app-hairline hover:bg-well',
                )}
              >
                {t(`common:priorities.${item}`)}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <Label>{t('board:drawer.owner')}</Label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-pressed={assigneeId === null}
            onClick={() => {
              onSelectAssignee(null);
            }}
            className={cn(
              'inline-flex h-9 cursor-pointer items-center rounded-pill px-3 text-body-sm font-semibold transition-colors',
              assigneeId === null ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-muted app-hairline hover:text-fg',
            )}
          >
            {t('board:unassigned')}
          </button>
          {members.map((member) => {
            const isSelected = assigneeId === member.id;
            return (
              <button
                key={member.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  onSelectAssignee(member.id);
                }}
                className={cn(
                  'inline-flex h-9 cursor-pointer items-center gap-2 rounded-pill pr-3 pl-1.5 text-body-sm font-semibold transition-colors',
                  isSelected ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-fg app-hairline hover:bg-well',
                )}
              >
                <Avatar name={member.fullName} role={member.role} size="sm" />
                <span>{member.fullName}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
