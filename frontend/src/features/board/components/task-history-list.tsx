import { TASK_ACTIVITY_ACTIONS, type TaskActivityResponse } from '@teamloop/contracts';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { formatUtcDay } from '@/shared/lib/utc-day';

export interface TaskHistoryListProps {
  readonly isPending: boolean;
  readonly activities: readonly TaskActivityResponse[];
  readonly formatTimestamp: (iso: string) => string;
}

/** Immutable task activity timeline rendered inside the History tab of TaskDrawer. */
export const TaskHistoryList = ({ isPending, activities, formatTimestamp }: TaskHistoryListProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);

  const describeActivity = (item: TaskActivityResponse): string => {
    switch (item.action) {
      case TASK_ACTIVITY_ACTIONS.CREATED:
        return t('board:drawer.activity.created', {
          to: item.toValue ? t(`common:statuses.${item.toValue}` as never) : t('common:statuses.backlog'),
        });
      case TASK_ACTIVITY_ACTIONS.STATUS_CHANGED:
        return t('board:drawer.activity.status_changed', {
          from: item.fromValue ? t(`common:statuses.${item.fromValue}` as never) : '—',
          to: item.toValue ? t(`common:statuses.${item.toValue}` as never) : '—',
        });
      case TASK_ACTIVITY_ACTIONS.PRIORITY_CHANGED:
        return t('board:drawer.activity.priority_changed', {
          from: item.fromValue ? t(`common:priorities.${item.fromValue}` as never) : '—',
          to: item.toValue ? t(`common:priorities.${item.toValue}` as never) : '—',
        });
      case TASK_ACTIVITY_ACTIONS.ASSIGNEE_CHANGED:
        if (!item.fromValue && item.toValue) {
          return t('board:drawer.activity.assignee_assigned', { to: item.toValue });
        }
        if (item.fromValue && !item.toValue) {
          return t('board:drawer.activity.assignee_unassigned', { from: item.fromValue });
        }
        return t('board:drawer.activity.assignee_reassigned', {
          from: item.fromValue ?? t('board:unassigned'),
          to: item.toValue ?? t('board:unassigned'),
        });
      case TASK_ACTIVITY_ACTIONS.DUE_DATE_CHANGED:
        if (!item.fromValue && item.toValue) {
          return t('board:drawer.activity.due_date_set', { to: formatUtcDay(item.toValue) });
        }
        if (item.fromValue && !item.toValue) {
          return t('board:drawer.activity.due_date_cleared', { from: formatUtcDay(item.fromValue) });
        }
        return t('board:drawer.activity.due_date_changed', {
          from: item.fromValue ? formatUtcDay(item.fromValue) : '—',
          to: item.toValue ? formatUtcDay(item.toValue) : '—',
        });
      case TASK_ACTIVITY_ACTIONS.TITLE_CHANGED:
        return t('board:drawer.activity.title_changed', { to: item.toValue ?? '' });
      case TASK_ACTIVITY_ACTIONS.DESCRIPTION_CHANGED:
        return t('board:drawer.activity.description_changed');
      case TASK_ACTIVITY_ACTIONS.TYPE_CHANGED:
        return t('board:drawer.activity.type_changed', {
          from: item.fromValue ? t(`common:taskTypes.${item.fromValue}` as never) : '—',
          to: item.toValue ? t(`common:taskTypes.${item.toValue}` as never) : '—',
        });
      case TASK_ACTIVITY_ACTIONS.PARENT_CHANGED:
        if (!item.fromValue && item.toValue) {
          return t('board:drawer.activity.parent_linked', { to: item.toValue });
        }
        if (item.fromValue && !item.toValue) {
          return t('board:drawer.activity.parent_unlinked', { from: item.fromValue });
        }
        return t('board:drawer.activity.parent_changed', {
          from: item.fromValue ?? '—',
          to: item.toValue ?? '—',
        });
    }
  };

  if (isPending) {
    return <div className="h-16 animate-pulse rounded-[12px] bg-raised" />;
  }

  if (activities.length === 0) {
    return <p className="py-1 text-caption font-medium text-muted">{t('board:drawer.emptyHistory')}</p>;
  }

  return (
    <div className="rounded-[12px] bg-raised px-4 py-3.5 app-hairline">
      <ol className="relative space-y-3 border-l border-line pl-4">
        {activities.map((item) => {
          const actorName = item.actor?.fullName ?? t('board:drawer.unknownActor');
          return (
            <li key={item.id} className="relative">
              <span
                aria-hidden="true"
                className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-raised bg-brand"
              />
              <p className="text-body-sm font-medium text-fg">
                <strong className="font-semibold text-fg">{actorName}</strong>{' '}
                <span className="text-muted">{describeActivity(item)}</span>
              </p>
              <time dateTime={item.createdAt} className="mt-0.5 block text-micro font-medium text-muted">
                {formatTimestamp(item.createdAt)}
              </time>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
