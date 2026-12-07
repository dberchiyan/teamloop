import { TASK_STATUSES, type TaskResponse } from '@teamloop/contracts';
import { Clock } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import type { DragEvent, ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PriorityPill } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { MOTION } from '@/shared/lib/motion';
import { formatUtcDay, isPastUtcDay } from '@/shared/lib/utc-day';
import { Avatar } from '@/shared/ui/avatar';

export interface TaskCardProps {
  readonly task: TaskResponse;
  readonly onOpen: (task: TaskResponse) => void;
  readonly onDragStartTask: (task: TaskResponse) => void;
  readonly onDragEndTask: () => void;
}

/** Talmo Studio .tcard with subtle hover lift, drag tilt (-2deg, scale 1.03), and FLIP layout reflow. */
export const TaskCard = ({ task, onOpen, onDragStartTask, onDragEndTask }: TaskCardProps): ReactNode => {
  const { t } = useTranslation('board');
  const prefersReduced = useReducedMotion();
  const [isDragging, setIsDragging] = useState(false);

  const isDone = task.status === TASK_STATUSES.DONE;
  const isOverdue = !isDone && task.dueOn !== null && isPastUtcDay(task.dueOn);

  const handleDragStart = (event: DragEvent<HTMLDivElement>): void => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', task.id);
    setIsDragging(true);
    onDragStartTask(task);
  };

  const handleDragEnd = (): void => {
    setIsDragging(false);
    onDragEndTask();
  };

  return (
    <m.div
      layout={!prefersReduced}
      transition={prefersReduced ? { duration: 0 } : MOTION.EASE_SPRING_SNAP}
      animate={
        isDragging && !prefersReduced ? { rotate: -2, scale: 1.03, opacity: 0.72 } : { rotate: 0, scale: 1, opacity: 1 }
      }
      draggable
      onDragStart={handleDragStart as never}
      onDragEnd={handleDragEnd}
      className={cn('group relative cursor-grab active:cursor-grabbing app-task-card', isDragging && 'shadow-lg')}
    >
      <button
        type="button"
        onClick={() => {
          onOpen(task);
        }}
        className="flex w-full cursor-pointer flex-col gap-2 rounded-task px-3.5 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[0.75rem] font-semibold text-muted">{task.productName}</span>
          {task.priority === 'urgent' || task.priority === 'high' ? <PriorityPill priority={task.priority} /> : null}
        </div>

        <p
          className={cn('text-[0.84375rem] leading-[1.35] font-semibold text-fg', isDone && 'text-muted line-through')}
        >
          {task.title}
        </p>

        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {task.assignee ? (
              <Avatar name={task.assignee.fullName} role={task.assignee.role} size="sm" />
            ) : (
              <span
                title={t('unassigned')}
                className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-full bg-surface-2 text-[0.6875rem] font-bold text-muted app-hairline"
              >
                —
              </span>
            )}

            {task.dueOn ? (
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-[0.75rem] font-semibold',
                  isOverdue ? 'text-bad' : 'text-muted',
                )}
              >
                <Clock className="h-[13px] w-[13px]" strokeWidth={1.7} aria-hidden="true" />
                {formatUtcDay(task.dueOn)}
              </span>
            ) : null}
          </div>

          <span className="shrink-0 text-[0.75rem] font-semibold text-muted">{task.key}</span>
        </div>
      </button>
    </m.div>
  );
};
