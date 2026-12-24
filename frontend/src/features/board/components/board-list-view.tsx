import { TASK_STATUSES, TASK_TYPES, type TaskResponse } from '@teamloop/contracts';
import { BookOpen, CornerDownRight, Layers } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { PriorityPill, StatusDot } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { MOTION } from '@/shared/lib/motion';
import { formatUtcDay } from '@/shared/lib/utc-day';
import { Avatar } from '@/shared/ui/avatar';

import { getTaskStoryAccent, type StoryAccentStyle } from '../lib/story-accent';

export interface BoardListViewProps {
  readonly productName: string;
  readonly tasks: readonly TaskResponse[];
  readonly allTasks: readonly TaskResponse[];
  readonly storyAccentMap: ReadonlyMap<string, StoryAccentStyle>;
  readonly onOpenTask: (task: TaskResponse) => void;
}

/** A11Y-1 & RESP-4: Accessible board list table with <caption>, scoped headers, and Story/Task color tethers. */
export const BoardListView = ({
  productName,
  tasks,
  allTasks,
  storyAccentMap,
  onOpenTask,
}: BoardListViewProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);
  const prefersReduced = useReducedMotion();

  const storyById = new Map(
    allTasks.filter((item) => item.type === TASK_TYPES.STORY).map((story) => [story.id, story]),
  );

  return (
    <m.div
      initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: MOTION.DURATION_CARD, ease: MOTION.EASE_OUT_EXPO }}
      className="overflow-x-auto app-card"
    >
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
            const isStory = task.type === TASK_TYPES.STORY;
            const accent = getTaskStoryAccent(task, storyAccentMap);
            const parentStory = task.parentId ? storyById.get(task.parentId) : undefined;

            return (
              <tr
                key={task.id}
                data-story-slot={accent?.slot}
                className={cn('transition-colors hover:bg-surface-2', isStory && 'bg-surface-2/60')}
              >
                <td className={cn('px-5 py-3.5 text-caption font-bold text-muted', accent && 'app-story-row-accent')}>
                  {task.key}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {isStory ? (
                      <span className="inline-flex items-center gap-1 rounded-[7px] bg-ink-card px-2 py-0.5 text-micro font-bold uppercase tracking-wider app-story-fg-bright">
                        <BookOpen className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
                        {t('common:taskTypes.story')}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        onOpenTask(task);
                      }}
                      className={cn(
                        'cursor-pointer text-left text-body font-semibold text-fg hover:underline underline-offset-4',
                        isStory && 'font-bold',
                        isDone && 'text-muted line-through',
                      )}
                    >
                      {task.title}
                    </button>
                    {isStory ? (
                      <span className="inline-flex items-center gap-1 rounded-[7px] px-2 py-0.5 text-micro font-bold app-story-tether">
                        <Layers className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                        {task.childDone}/{task.childTotal}
                      </span>
                    ) : null}
                    {task.parentKey ? (
                      <button
                        type="button"
                        aria-label={t('board:openParentStoryLabel', { key: task.parentKey })}
                        onClick={() => {
                          if (parentStory) {
                            onOpenTask(parentStory);
                          }
                        }}
                        className="inline-flex max-w-[16rem] cursor-pointer items-center gap-1 rounded-[7px] px-2 py-0.5 text-micro font-semibold transition-opacity hover:opacity-80 app-story-tether"
                      >
                        <CornerDownRight className="h-3 w-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                        <span className="shrink-0 font-bold">{task.parentKey}</span>
                        {task.parentTitle ? <span className="truncate opacity-85">· {task.parentTitle}</span> : null}
                      </button>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex items-center gap-2 text-body-sm font-semibold text-fg">
                    <StatusDot status={task.status} />
                    {t(`common:statuses.${task.status}`)}
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <PriorityPill priority={task.priority} />
                </td>
                <td className="px-4 py-3.5">
                  {task.assignee ? (
                    <span className="inline-flex items-center gap-2 text-body-sm font-semibold text-fg">
                      <Avatar name={task.assignee.fullName} role={task.assignee.role} size="sm" />
                      {task.assignee.fullName}
                    </span>
                  ) : (
                    <span className="text-body-sm font-medium text-muted">{t('board:unassigned')}</span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-right text-body-sm font-semibold text-muted">
                  {task.dueOn ? formatUtcDay(task.dueOn) : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </m.div>
  );
};
