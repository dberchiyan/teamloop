import { TASK_STATUSES, TASK_TYPES, type TaskResponse } from '@teamloop/contracts';
import { CheckSquare, Clock, CornerDownRight, MessageSquare } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import type { DragEvent, ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PriorityPill } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { MOTION } from '@/shared/lib/motion';
import { formatUtcDay, isPastUtcDay } from '@/shared/lib/utc-day';
import { Avatar } from '@/shared/ui/avatar';

import { getTaskStoryFamilyId, type StoryAccentStyle } from '../lib/story-accent';
import { StoryCardBody } from './story-card-body';

const DRAGGING_OPACITY = 0.72;
const DIMMED_OPACITY = 0.36;

export interface TaskCardProps {
  readonly task: TaskResponse;
  readonly index: number;
  readonly storyAccent: StoryAccentStyle | null;
  readonly highlightedStoryId: string | null;
  readonly onHoverStory: (storyId: string | null) => void;
  readonly onOpen: (task: TaskResponse) => void;
  readonly onDragStartTask: (task: TaskResponse) => void;
  readonly onDragEndTask: () => void;
  readonly onDragOverCard: (index: number, placement: 'before' | 'after') => void;
}

/**
 * Distinct Talmo Studio Kanban card: obsidian container for Stories, left colored rail + Story
 * tether header for linked Tasks, and clean white surface for standalone Tasks.
 */
export const TaskCard = ({
  task,
  index,
  storyAccent,
  highlightedStoryId,
  onHoverStory,
  onOpen,
  onDragStartTask,
  onDragEndTask,
  onDragOverCard,
}: TaskCardProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);
  const prefersReduced = useReducedMotion();
  const [isDragging, setIsDragging] = useState(false);

  const isDone = task.status === TASK_STATUSES.DONE;
  const isStory = task.type === TASK_TYPES.STORY;
  const isLinkedTask = !isStory && task.parentId !== null && task.parentKey !== null;
  const isOverdue = !isDone && task.dueOn !== null && isPastUtcDay(task.dueOn);

  const familyId = getTaskStoryFamilyId(task);
  const isSpotlight = highlightedStoryId !== null && familyId !== null && familyId === highlightedStoryId;
  const isDimmed = highlightedStoryId !== null && !isSpotlight;
  const cardOpacity = isDragging ? DRAGGING_OPACITY : isDimmed ? DIMMED_OPACITY : 1;
  const showHighPriority = task.priority === 'urgent' || task.priority === 'high';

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

  const handleDragOver = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'move';
    const rect = event.currentTarget.getBoundingClientRect();
    const placement = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    onDragOverCard(index, placement);
  };

  return (
    <m.div
      layout={!prefersReduced}
      transition={prefersReduced ? { duration: 0 } : MOTION.EASE_SPRING_SNAP}
      animate={
        isDragging && !prefersReduced
          ? { rotate: -2, scale: 1.03, opacity: cardOpacity }
          : { rotate: 0, scale: 1, opacity: cardOpacity }
      }
      draggable
      data-story-slot={storyAccent?.slot}
      onDragStart={handleDragStart as never}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onMouseEnter={() => {
        if (familyId) {
          onHoverStory(familyId);
        }
      }}
      onMouseLeave={() => {
        if (familyId) {
          onHoverStory(null);
        }
      }}
      className={cn(
        'group relative cursor-grab overflow-hidden active:cursor-grabbing',
        isStory ? 'app-story-card' : 'app-task-card',
        isLinkedTask && 'app-task-linked',
        isSpotlight && 'app-story-spotlight',
        isDragging && 'shadow-lg',
      )}
    >
      {isStory ? (
        <span aria-hidden="true" className="pointer-events-none block h-[3px] w-full app-story-rail-top" />
      ) : isLinkedTask ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[3.5px] app-story-rail-left"
        />
      ) : null}

      <button
        type="button"
        onClick={() => {
          onOpen(task);
        }}
        className={cn(
          'flex w-full cursor-pointer flex-col gap-2 rounded-task py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand',
          isLinkedTask ? 'pr-3.5 pl-4' : 'px-3.5',
        )}
      >
        {isStory ? (
          <StoryCardBody task={task} isDone={isDone} showHighPriority={showHighPriority} />
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                {isLinkedTask ? (
                  <span
                    title={task.parentTitle ? `${task.parentKey} · ${task.parentTitle}` : (task.parentKey ?? undefined)}
                    className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-[7px] px-2 py-0.5 text-micro font-semibold app-story-tether"
                  >
                    <CornerDownRight className="h-3 w-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                    <span className="shrink-0 font-bold">{task.parentKey}</span>
                    {task.parentTitle ? <span className="truncate opacity-85">· {task.parentTitle}</span> : null}
                  </span>
                ) : (
                  <span className="truncate text-caption font-semibold text-muted">{task.productName}</span>
                )}
              </div>
              {showHighPriority ? <PriorityPill priority={task.priority} /> : null}
            </div>

            <p className={cn('text-card-title text-fg', isDone && 'text-muted line-through')}>{task.title}</p>
          </>
        )}

        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {task.assignee ? (
              <span className={cn(isStory && 'rounded-full ring-1 ring-white/20')}>
                <Avatar name={task.assignee.fullName} role={task.assignee.role} size="sm" />
              </span>
            ) : (
              <span
                title={t('unassigned')}
                className={cn(
                  'inline-flex h-[26px] w-[26px] items-center justify-center rounded-full text-micro font-bold',
                  isStory
                    ? 'bg-white/[0.08] text-ink-card-muted ring-1 ring-inset ring-white/[0.12]'
                    : 'bg-surface-2 text-muted app-hairline',
                )}
              >
                —
              </span>
            )}

            {task.dueOn ? (
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-caption font-semibold',
                  isOverdue ? 'text-bad' : isStory ? 'text-ink-card-muted' : 'text-muted',
                )}
              >
                <Clock className="h-[13px] w-[13px]" strokeWidth={1.7} aria-hidden="true" />
                {formatUtcDay(task.dueOn)}
              </span>
            ) : null}

            {task.checklistTotal > 0 ? (
              <span
                aria-label={t('board:checklistCountLabel', {
                  completed: task.checklistCompleted,
                  total: task.checklistTotal,
                })}
                className={cn(
                  'inline-flex items-center gap-1 rounded-[6px] px-1.5 py-0.5 text-caption font-semibold',
                  task.checklistCompleted === task.checklistTotal
                    ? 'bg-good-soft text-good'
                    : isStory
                      ? 'bg-white/[0.08] text-ink-card-muted'
                      : 'bg-surface-2 text-muted',
                )}
              >
                <CheckSquare className="h-[13px] w-[13px]" strokeWidth={1.8} aria-hidden="true" />
                {task.checklistCompleted}/{task.checklistTotal}
              </span>
            ) : null}

            {task.commentCount > 0 ? (
              <span
                aria-label={t('board:commentCountLabel', { count: task.commentCount })}
                className={cn(
                  'inline-flex items-center gap-1 text-caption font-semibold',
                  isStory ? 'text-ink-card-muted' : 'text-muted',
                )}
              >
                <MessageSquare className="h-[13px] w-[13px]" strokeWidth={1.7} aria-hidden="true" />
                {task.commentCount}
              </span>
            ) : null}
          </div>

          <span
            className={cn(
              'shrink-0 text-caption font-semibold',
              isStory ? 'font-bold text-ink-card-muted' : 'text-muted',
            )}
          >
            {task.key}
          </span>
        </div>
      </button>
    </m.div>
  );
};
