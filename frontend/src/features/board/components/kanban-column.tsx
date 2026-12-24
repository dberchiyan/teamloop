import type { TaskResponse, TaskStatus } from '@teamloop/contracts';
import { Plus } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import { type DragEvent, Fragment, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { StatusDot } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { MOTION } from '@/shared/lib/motion';

import { getTaskStoryAccent, type StoryAccentStyle } from '../lib/story-accent';
import { TaskCard } from './task-card';

export interface KanbanColumnProps {
  readonly status: TaskStatus;
  readonly tasks: readonly TaskResponse[];
  readonly index: number;
  readonly draggingTask: TaskResponse | null;
  readonly storyAccentMap: ReadonlyMap<string, StoryAccentStyle>;
  readonly highlightedStoryId: string | null;
  readonly onHoverStory: (storyId: string | null) => void;
  readonly onQuickAdd: (status: TaskStatus) => void;
  readonly onOpenTask: (task: TaskResponse) => void;
  readonly onDragStartTask: (task: TaskResponse) => void;
  readonly onDragEndTask: () => void;
  readonly onDropToColumn: (status: TaskStatus, visibleGapIndex: number) => void;
}

const DropInsertionLine = (): ReactNode => (
  <div aria-hidden="true" className="pointer-events-none relative my-0.5 flex items-center">
    <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />
    <span className="h-[2px] flex-1 rounded-full bg-brand" />
  </div>
);

/** Talmo Studio .tcol recessed Kanban column with geometric StatusDot, counter, + button, and exact drop slot line. */
export const KanbanColumn = ({
  status,
  tasks,
  index,
  draggingTask,
  storyAccentMap,
  highlightedStoryId,
  onHoverStory,
  onQuickAdd,
  onOpenTask,
  onDragStartTask,
  onDragEndTask,
  onDropToColumn,
}: KanbanColumnProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);
  const prefersReduced = useReducedMotion();
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const label = t(`common:statuses.${status}`);
  const draggingFromIndex =
    draggingTask && draggingTask.status === status ? tasks.findIndex((item) => item.id === draggingTask.id) : -1;

  const isNoOpGap = (gapIndex: number): boolean =>
    draggingFromIndex >= 0 && (gapIndex === draggingFromIndex || gapIndex === draggingFromIndex + 1);

  const visibleDropIndex = draggingTask !== null && dropIndex !== null && !isNoOpGap(dropIndex) ? dropIndex : null;

  const handleDragOverColumn = (event: DragEvent<HTMLElement>): void => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dropIndex !== tasks.length) {
      setDropIndex(tasks.length);
    }
  };

  const handleDragOverCard = (cardIndex: number, placement: 'before' | 'after'): void => {
    const nextGap = placement === 'before' ? cardIndex : cardIndex + 1;
    if (dropIndex !== nextGap) {
      setDropIndex(nextGap);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>): void => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDropIndex(null);
    }
  };

  const handleDrop = (event: DragEvent<HTMLElement>): void => {
    event.preventDefault();
    const targetGap = dropIndex ?? tasks.length;
    setDropIndex(null);
    onDropToColumn(status, targetGap);
  };

  const isActiveTarget = draggingTask !== null && dropIndex !== null;

  return (
    <m.section
      initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: MOTION.DURATION_CARD, delay: index * MOTION.STAGGER_CARD, ease: MOTION.EASE_OUT_EXPO }}
      aria-label={label}
      onDragOver={handleDragOverColumn}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'flex min-h-[24rem] flex-col p-2.5 transition-[background-color,box-shadow] duration-150',
        isActiveTarget ? 'app-column app-column-over' : 'app-column',
      )}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1.5 pt-1">
        <div className="flex min-w-0 items-center gap-2">
          <StatusDot status={status} />
          <h2 className="truncate text-card-title text-fg">{label}</h2>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-well px-1.5 text-micro font-bold text-fg">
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
          <div
            className={cn(
              'flex flex-1 items-center justify-center rounded-task border border-dashed px-3 py-8 text-center text-caption font-semibold transition-colors',
              isActiveTarget ? 'border-brand bg-raised/60 text-fg' : 'border-line-2 text-muted',
            )}
          >
            {t('board:emptyColumn')}
          </div>
        ) : (
          <>
            {tasks.map((task, cardIndex) => (
              <Fragment key={task.id}>
                {visibleDropIndex === cardIndex ? <DropInsertionLine /> : null}
                <TaskCard
                  task={task}
                  index={cardIndex}
                  storyAccent={getTaskStoryAccent(task, storyAccentMap)}
                  highlightedStoryId={highlightedStoryId}
                  onHoverStory={onHoverStory}
                  onOpen={onOpenTask}
                  onDragStartTask={onDragStartTask}
                  onDragEndTask={onDragEndTask}
                  onDragOverCard={handleDragOverCard}
                />
              </Fragment>
            ))}
            {visibleDropIndex === tasks.length ? <DropInsertionLine /> : null}
          </>
        )}
      </div>
    </m.section>
  );
};
