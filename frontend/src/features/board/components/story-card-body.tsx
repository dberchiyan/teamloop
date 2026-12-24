import type { TaskPriority, TaskResponse } from '@teamloop/contracts';
import { BookOpen, Layers } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/shared/lib/cn';

const PERCENT_SCALE = 100;

export interface StoryPriorityBadgeProps {
  readonly priority: TaskPriority;
}

/** High-contrast priority pill for obsidian Story cards. */
export const StoryPriorityBadge = ({ priority }: StoryPriorityBadgeProps): ReactNode => {
  const { t } = useTranslation('common');
  const isUrgent = priority === 'urgent';
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-pill px-2 text-caption font-semibold',
        isUrgent
          ? 'bg-bad/25 text-ink-card-fg ring-1 ring-inset ring-bad/45'
          : 'bg-warn/25 text-ink-card-fg ring-1 ring-inset ring-warn/45',
      )}
    >
      <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full', isUrgent ? 'bg-bad' : 'bg-warn')} />
      {t(`priorities.${priority}`)}
    </span>
  );
};

export interface StoryCardBodyProps {
  readonly task: TaskResponse;
  readonly isDone: boolean;
  readonly showHighPriority: boolean;
}

/** Header, title, and embedded child-task progress meter for obsidian Story cards. */
export const StoryCardBody = ({ task, isDone, showHighPriority }: StoryCardBodyProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);
  const childPercent = task.childTotal > 0 ? Math.round((task.childDone / task.childTotal) * PERCENT_SCALE) : 0;
  const isAllDone = task.childTotal > 0 && task.childDone === task.childTotal;

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[7px] px-2 py-0.5 text-micro font-bold uppercase tracking-wider app-story-badge">
          <BookOpen className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
          {t('common:taskTypes.story')}
        </span>
        {showHighPriority ? <StoryPriorityBadge priority={task.priority} /> : null}
      </div>

      <p className={cn('text-story-title text-ink-card-fg', isDone && 'line-through opacity-60')}>{task.title}</p>

      <div
        aria-label={t('board:storyChildrenCountLabel', {
          done: task.childDone,
          total: task.childTotal,
        })}
        className="mt-0.5 rounded-[10px] bg-white/[0.06] px-2.5 py-2 ring-1 ring-inset ring-white/[0.08]"
      >
        <div className="flex items-center justify-between gap-2 text-micro font-semibold">
          <span className="inline-flex items-center gap-1.5 text-ink-card-fg">
            <Layers
              className={cn('h-3 w-3 shrink-0', isAllDone ? 'app-story-fg-done' : 'app-story-fg-bright')}
              strokeWidth={2}
              aria-hidden="true"
            />
            {task.childTotal > 0
              ? t('board:storyCardProgress', { done: task.childDone, total: task.childTotal })
              : t('board:storyCardNoTasks')}
          </span>
          {task.childTotal > 0 ? (
            <span className={cn('font-bold', isAllDone ? 'app-story-fg-done' : 'app-story-fg-bright')}>
              {childPercent}%
            </span>
          ) : null}
        </div>
        {task.childTotal > 0 ? (
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-ink-card-track">
            <div
              className={cn(
                'h-full rounded-full transition-[width] duration-300',
                isAllDone ? 'app-story-fill-done' : 'app-story-fill',
              )}
              style={{ width: `${childPercent}%` }}
            />
          </div>
        ) : null}
      </div>
    </>
  );
};
