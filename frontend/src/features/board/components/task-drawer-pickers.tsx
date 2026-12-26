import {
  type MemberSummary,
  TASK_PRIORITY_VALUES,
  TASK_STATUS_VALUES,
  TASK_TYPES,
  type TaskPriority,
  type TaskResponse,
  type TaskStatus,
  type TaskType,
} from '@teamloop/contracts';
import { ArrowUpRight, BookOpen, CheckSquare, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { StatusDot } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { DatePicker } from '@/shared/ui/date-picker';
import { Label } from '@/shared/ui/label';
import { Select } from '@/shared/ui/select';

const UNASSIGNED_VALUE = '__unassigned__';
const NO_STORY_VALUE = '__no_story__';

const priorityDotClass: Record<TaskPriority, string> = {
  low: 'bg-muted/50',
  medium: 'bg-info',
  high: 'bg-warn',
  urgent: 'bg-bad',
};

export interface TaskDrawerPickersProps {
  readonly layout?: 'grid' | 'sidebar';
  readonly members: readonly MemberSummary[];
  readonly stories: readonly TaskResponse[];
  readonly type: TaskType;
  readonly parentId: string | null;
  readonly isTypeLockedToStory: boolean;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly assigneeId: string | null;
  readonly dueOn: string;
  readonly onSelectType: (type: TaskType) => void;
  readonly onSelectParentId: (parentId: string | null) => void;
  readonly onOpenParentStory?: (story: TaskResponse) => void;
  readonly onSelectStatus: (status: TaskStatus) => void;
  readonly onSelectPriority: (priority: TaskPriority) => void;
  readonly onSelectAssignee: (assigneeId: string | null) => void;
  readonly onSelectDueOn: (dueOn: string | null) => void;
}

/** Compact Talmo pickers: Type (Task/Story) + optional Parent Story, followed by 2x2 Stage/Priority/Owner/Due grid. */
export const TaskDrawerPickers = ({
  layout = 'grid',
  members,
  stories,
  type,
  parentId,
  isTypeLockedToStory,
  status,
  priority,
  assigneeId,
  dueOn,
  onSelectType,
  onSelectParentId,
  onOpenParentStory,
  onSelectStatus,
  onSelectPriority,
  onSelectAssignee,
  onSelectDueOn,
}: TaskDrawerPickersProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);

  const statusOptions = TASK_STATUS_VALUES.map((st) => ({
    value: st,
    label: t(`common:statuses.${st}`),
    icon: <StatusDot status={st} />,
  }));

  const priorityOptions = TASK_PRIORITY_VALUES.map((item) => ({
    value: item,
    label: t(`common:priorities.${item}`),
    icon: <span aria-hidden="true" className={cn('inline-block h-2 w-2 rounded-full', priorityDotClass[item])} />,
  }));

  const assigneeOptions = [
    {
      value: UNASSIGNED_VALUE,
      label: t('board:unassigned'),
      icon: (
        <span
          aria-hidden="true"
          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-surface-2 text-muted app-hairline"
        >
          <UserRound className="h-3 w-3" strokeWidth={1.8} />
        </span>
      ),
    },
    ...members.map((member) => ({
      value: member.id,
      label: member.fullName,
      icon: <Avatar name={member.fullName} role={member.role} size="xs" />,
    })),
  ];

  const storyOptions = [
    {
      value: NO_STORY_VALUE,
      label: t('board:drawer.noParentStory'),
      icon: <BookOpen className="h-3.5 w-3.5 text-muted" strokeWidth={1.8} aria-hidden="true" />,
    },
    ...stories.map((story) => ({
      value: story.id,
      label: `${story.key} · ${story.title}`,
      icon: <BookOpen className="h-3.5 w-3.5 text-info" strokeWidth={1.8} aria-hidden="true" />,
    })),
  ];

  const showParentPicker = type === TASK_TYPES.TASK && stories.length > 0;
  const selectedParentStory = parentId ? stories.find((story) => story.id === parentId) : undefined;
  const isSidebar = layout === 'sidebar';

  return (
    <div className={cn(isSidebar ? 'space-y-4' : 'space-y-3.5')}>
      <div className={cn('grid grid-cols-1 gap-3.5', !isSidebar && showParentPicker && 'sm:grid-cols-2')}>
        <div>
          <Label>{t('board:drawer.itemType')}</Label>
          <div
            role="radiogroup"
            aria-label={t('board:drawer.itemType')}
            className="mt-1.5 grid h-10 grid-cols-2 gap-1 rounded-[12px] bg-raised/70 p-1 app-hairline-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={type === TASK_TYPES.TASK}
              disabled={isTypeLockedToStory}
              onClick={() => {
                onSelectType(TASK_TYPES.TASK);
              }}
              className={cn(
                'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[9px] text-body-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                type === TASK_TYPES.TASK ? 'bg-raised text-fg shadow-task' : 'text-muted hover:text-fg',
              )}
            >
              <CheckSquare className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
              {t('common:taskTypes.task')}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={type === TASK_TYPES.STORY}
              onClick={() => {
                onSelectType(TASK_TYPES.STORY);
              }}
              className={cn(
                'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[9px] text-body-sm font-semibold transition-colors',
                type === TASK_TYPES.STORY ? 'bg-raised text-info shadow-task' : 'text-muted hover:text-fg',
              )}
            >
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
              {t('common:taskTypes.story')}
            </button>
          </div>
          {isTypeLockedToStory ? (
            <p className="mt-1.5 text-micro font-medium leading-snug text-muted">{t('board:drawer.storyLockedHint')}</p>
          ) : null}
        </div>

        {showParentPicker ? (
          <div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="task-parent-story">{t('board:drawer.parentStory')}</Label>
              {selectedParentStory && onOpenParentStory ? (
                <button
                  type="button"
                  onClick={() => {
                    onOpenParentStory(selectedParentStory);
                  }}
                  className="inline-flex cursor-pointer items-center gap-0.5 text-micro font-bold text-info transition-opacity hover:opacity-80"
                >
                  {t('board:drawer.openParentStory', { key: selectedParentStory.key })}
                  <ArrowUpRight className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <div className="mt-1.5">
              <Select
                id="task-parent-story"
                ariaLabel={t('board:drawer.parentStory')}
                value={parentId ?? NO_STORY_VALUE}
                onValueChange={(next) => {
                  onSelectParentId(next === NO_STORY_VALUE ? null : next);
                }}
                options={storyOptions}
              />
            </div>
          </div>
        ) : null}
      </div>

      <div className={cn('grid grid-cols-1 gap-3.5', isSidebar ? 'border-t border-line pt-4' : 'sm:grid-cols-2')}>
        <div>
          <Label htmlFor="task-stage">{t('board:drawer.whereItIs')}</Label>
          <div className="mt-1.5">
            <Select
              id="task-stage"
              ariaLabel={t('board:drawer.whereItIs')}
              value={status}
              onValueChange={(next) => {
                onSelectStatus(next as TaskStatus);
              }}
              options={statusOptions}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="task-priority">{t('board:drawer.priority')}</Label>
          <div className="mt-1.5">
            <Select
              id="task-priority"
              ariaLabel={t('board:drawer.priority')}
              value={priority}
              onValueChange={(next) => {
                onSelectPriority(next as TaskPriority);
              }}
              options={priorityOptions}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="task-owner">{t('board:drawer.owner')}</Label>
          <div className="mt-1.5">
            <Select
              id="task-owner"
              ariaLabel={t('board:drawer.owner')}
              value={assigneeId ?? UNASSIGNED_VALUE}
              onValueChange={(next) => {
                onSelectAssignee(next === UNASSIGNED_VALUE ? null : next);
              }}
              options={assigneeOptions}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="task-due">{t('board:drawer.dueDate')}</Label>
          <div className="mt-1.5">
            <DatePicker
              id="task-due"
              ariaLabel={t('board:drawer.dueDate')}
              value={dueOn}
              onChange={onSelectDueOn}
              placeholder={t('board:drawer.dueDatePlaceholder')}
              todayLabel={t('board:drawer.calendarToday')}
              clearLabel={t('board:drawer.calendarClear')}
              prevMonthLabel={t('board:drawer.calendarPrevMonth')}
              nextMonthLabel={t('board:drawer.calendarNextMonth')}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
