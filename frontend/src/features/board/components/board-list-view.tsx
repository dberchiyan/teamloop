import { TASK_STATUSES, type TaskResponse } from '@teamloop/contracts';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { PriorityPill, StatusDot } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { formatUtcDay } from '@/shared/lib/utc-day';
import { Avatar } from '@/shared/ui/avatar';

export interface BoardListViewProps {
  readonly productName: string;
  readonly tasks: readonly TaskResponse[];
  readonly onOpenTask: (task: TaskResponse) => void;
}

/** A11Y-1 & RESP-4: Accessible board list table with <caption> and scoped headers. */
export const BoardListView = ({ productName, tasks, onOpenTask }: BoardListViewProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);

  return (
    <div className="overflow-x-auto app-card">
      <table className="w-full min-w-[40rem] border-collapse text-left">
        <caption className="sr-only">{t('board:table.caption', { product: productName })}</caption>
        <thead>
          <tr className="border-b border-line text-label text-muted">
            <th scope="col" className="px-5 py-3.5">
              {t('board:table.key')}
            </th>
            <th scope="col" className="px-4 py-3.5">
              {t('board:table.task')}
            </th>
            <th scope="col" className="px-4 py-3.5">
              {t('board:table.status')}
            </th>
            <th scope="col" className="px-4 py-3.5">
              {t('board:table.priority')}
            </th>
            <th scope="col" className="px-4 py-3.5">
              {t('board:table.assignee')}
            </th>
            <th scope="col" className="px-5 py-3.5 text-right">
              {t('board:table.due')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {tasks.map((task) => {
            const isDone = task.status === TASK_STATUSES.DONE;
            return (
              <tr key={task.id} className="transition-colors hover:bg-surface-2">
                <td className="px-5 py-3.5 text-[0.75rem] font-bold text-muted">{task.key}</td>
                <td className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenTask(task);
                    }}
                    className={cn(
                      'cursor-pointer text-left text-[0.875rem] font-semibold text-fg hover:underline underline-offset-4',
                      isDone && 'text-muted line-through',
                    )}
                  >
                    {task.title}
                  </button>
                </td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex items-center gap-2 text-[0.8125rem] font-semibold text-fg">
                    <StatusDot status={task.status} />
                    {t(`common:statuses.${task.status}`)}
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <PriorityPill priority={task.priority} />
                </td>
                <td className="px-4 py-3.5">
                  {task.assignee ? (
                    <span className="inline-flex items-center gap-2 text-[0.8125rem] font-semibold text-fg">
                      <Avatar name={task.assignee.fullName} role={task.assignee.role} size="sm" />
                      {task.assignee.fullName}
                    </span>
                  ) : (
                    <span className="text-[0.8125rem] font-medium text-muted">{t('board:unassigned')}</span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-right text-[0.8125rem] font-semibold text-muted">
                  {task.dueOn ? formatUtcDay(task.dueOn) : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
