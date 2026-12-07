import type { TaskResponse, TaskStatus } from '@teamloop/contracts';
import { Plus } from 'lucide-react';
import type { DragEvent, ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { StatusDot } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';

import { TaskCard } from './task-card';

export interface KanbanColumnProps {
  readonly status: TaskStatus;
  readonly tasks: readonly TaskResponse[];
  readonly draggingTaskId: string | null;
  readonly onQuickAdd: (status: TaskStatus) => void;
  readonly onOpenTask: (task: TaskResponse) => void;
  readonly onDragStartTask: (task: TaskResponse) => void;
  readonly onDragEndTask: () => void;
  readonly onDropToColumn: (status: TaskStatus, targetIndex: number) => void;
}

/** Talmo Studio .tcol recessed Kanban column with geometric StatusDot, counter, + button, and drop highlight. */
export const KanbanColumn = ({
  status,
  tasks,
  draggingTaskId,
  onQuickAdd,
  onOpenTask,
  onDragStartTask,
  onDragEndTask,
  onDropToColumn,
}: KanbanColumnProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);
  const [isOver, setIsOver] = useState(false);

  const label = t(`common:statuses.${status}`);

  const handleDragOver = (event: DragEvent<HTMLElement>): void => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (!isOver) {
      setIsOver(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>): void => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsOver(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLElement>): void => {
    event.preventDefault();
    setIsOver(false);
    onDropToColumn(status, tasks.length);
  };

  return (
    /* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- A11Y-2: HTML5 Kanban column drop target; full keyboard stage movement is provided in TaskDrawer. */
    <section
      aria-label={label}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'flex min-h-[24rem] flex-col p-2.5 transition-all duration-150',
        isOver && draggingTaskId !== null ? 'app-column app-column-over' : 'app-column',
      )}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1.5 pt-1">
        <div className="flex min-w-0 items-center gap-2">
          <StatusDot status={status} />
          <h2 className="truncate text-[0.84375rem] font-semibold text-fg">{label}</h2>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-well px-1.5 text-[0.6875rem] font-bold text-fg">
            {tasks.length}
          </span>
        </div>

        <button
          type="button"
          aria-label={t('board:quickAddLabel', { column: label })}
          onClick={() => {
            onQuickAdd(status);
          }}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-raised text-fg app-hairline transition-colors hover:bg-brand hover:text-brand-ink"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2">
        {tasks.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-task border border-dashed border-line-2 px-3 py-8 text-center text-[0.75rem] font-semibold text-muted">
            {t('board:emptyColumn')}
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onOpen={onOpenTask}
              onDragStartTask={onDragStartTask}
              onDragEndTask={onDragEndTask}
            />
          ))
        )}
      </div>
    </section>
  );
};
