import { TASK_LIMITS, TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES, type TaskResponse } from '@teamloop/contracts';
import { Layers, Link2, Plus, Unlink } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { isApiError } from '@/shared/api/api-error';
import { StatusDot } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select } from '@/shared/ui/select';

import { useCreateTaskMutation, useTaskTimelineQuery, useUpdateTaskMutation } from '../hooks/use-board-queries';

const LINK_PLACEHOLDER_VALUE = '__link_placeholder__';

export interface TaskStoryChildrenProps {
  readonly productId: string;
  readonly storyId: string;
  readonly allTasks: readonly TaskResponse[];
  readonly onOpenTask: (task: TaskResponse) => void;
}

/** Story-only child tasks section inside TaskDrawer: shows progress, quick-create, link existing, and unlink. */
export const TaskStoryChildren = ({ productId, storyId, allTasks, onOpenTask }: TaskStoryChildrenProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);
  const [draftTitle, setDraftTitle] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const timelineQuery = useTaskTimelineQuery(productId, storyId);
  const createTask = useCreateTaskMutation(productId);
  const updateTask = useUpdateTaskMutation(productId);

  const children = timelineQuery.data?.children ?? [];
  const total = children.length;
  const doneCount = children.filter((item) => item.status === TASK_STATUSES.DONE).length;
  const isAllDone = total > 0 && doneCount === total;
  const progressPct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  const linkableTasks = allTasks.filter((item) => item.type === TASK_TYPES.TASK && item.parentId === null);

  const handleQuickCreate = async (): Promise<void> => {
    const trimmed = draftTitle.trim();
    if (trimmed.length < TASK_LIMITS.TITLE_MIN) {
      return;
    }
    setFormError(null);
    setDraftTitle('');
    try {
      const created = await createTask.mutateAsync({
        type: TASK_TYPES.TASK,
        parentId: storyId,
        title: trimmed,
        description: '',
        status: TASK_STATUSES.TODO,
        priority: TASK_PRIORITIES.MEDIUM,
      });
      toast.success(t('board:drawer.storyChildAddedToast', { key: created.key }));
    } catch (err: unknown) {
      setDraftTitle(trimmed);
      setFormError(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleQuickCreate();
    }
  };

  const handleLinkExisting = async (taskId: string): Promise<void> => {
    if (taskId === LINK_PLACEHOLDER_VALUE) {
      return;
    }
    const target = allTasks.find((item) => item.id === taskId);
    if (!target) {
      return;
    }
    try {
      await updateTask.mutateAsync({
        taskId: target.id,
        body: { parentId: storyId, version: target.version },
      });
      toast.success(t('board:drawer.storyChildLinkedToast', { key: target.key }));
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  const handleUnlink = async (childId: string): Promise<void> => {
    const target = allTasks.find((item) => item.id === childId);
    if (!target) {
      return;
    }
    try {
      await updateTask.mutateAsync({
        taskId: target.id,
        body: { parentId: null, version: target.version },
      });
      toast.success(t('board:drawer.storyChildUnlinkedToast', { key: target.key }));
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  return (
    <section aria-label={t('board:drawer.storyTasksTitle')} className="rounded-[16px] bg-surface-2/55 p-4 app-hairline">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-info" strokeWidth={1.8} aria-hidden="true" />
          <Label htmlFor="story-child-task-input">{t('board:drawer.storyTasksTitle')}</Label>
        </div>
        {total > 0 ? (
          <span
            aria-label={t('board:storyChildrenCountLabel', { done: doneCount, total })}
            className={cn(
              'inline-flex h-6 items-center rounded-pill px-2.5 text-caption tabular-nums font-bold',
              isAllDone ? 'bg-good-soft text-good' : 'bg-info-soft text-info',
            )}
          >
            {doneCount}/{total}
          </span>
        ) : null}
      </div>

      {total > 0 ? (
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-well" aria-hidden="true">
          <div
            className={cn(
              'h-full rounded-full transition-[width,background-color] duration-200',
              isAllDone ? 'bg-good' : 'bg-info',
            )}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      ) : null}

      <div className="mt-3 space-y-3">
        {timelineQuery.isPending ? (
          <div className="h-10 animate-pulse rounded-[12px] bg-raised" />
        ) : children.length === 0 ? (
          <p className="py-1 text-caption font-medium text-muted">{t('board:drawer.storyTasksEmpty')}</p>
        ) : (
          <ul className="space-y-1.5">
            {children.map((child) => {
              const fullChild = allTasks.find((item) => item.id === child.id);
              const isDone = child.status === TASK_STATUSES.DONE;
              return (
                <li
                  key={child.id}
                  className="group flex items-center justify-between gap-2 rounded-[12px] bg-raised px-3 py-2 app-hairline transition-shadow hover:shadow-task"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (fullChild) {
                        onOpenTask(fullChild);
                      }
                    }}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-[6px]"
                  >
                    <StatusDot status={child.status} />
                    <span className="shrink-0 text-caption font-bold text-muted">{child.key}</span>
                    <span
                      className={cn(
                        'min-w-0 flex-1 truncate text-body-sm font-semibold',
                        isDone ? 'text-muted line-through' : 'text-fg',
                      )}
                    >
                      {child.title}
                    </span>
                    {child.assignee ? (
                      <Avatar name={child.assignee.fullName} role={child.assignee.role} size="xs" />
                    ) : null}
                  </button>

                  <button
                    type="button"
                    aria-label={`${t('board:drawer.storyUnlinkTask')}: ${child.key}`}
                    disabled={updateTask.isPending}
                    onClick={() => {
                      void handleUnlink(child.id);
                    }}
                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted opacity-70 transition-all hover:bg-bad-soft hover:text-bad hover:opacity-100 focus-visible:opacity-100 disabled:opacity-40"
                  >
                    <Unlink className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="space-y-2 border-t border-line/80 pt-3">
          <div className="flex items-center gap-2">
            <Input
              id="story-child-task-input"
              aria-label={t('board:drawer.storyCreateTaskLabel')}
              maxLength={TASK_LIMITS.TITLE_MAX}
              placeholder={t('board:drawer.storyCreateTaskPlaceholder')}
              value={draftTitle}
              onChange={(event) => {
                setDraftTitle(event.target.value);
              }}
              onKeyDown={handleKeyDown}
              className="h-9 flex-1 text-body-sm"
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={createTask.isPending || draftTitle.trim().length < TASK_LIMITS.TITLE_MIN}
              onClick={() => {
                void handleQuickCreate();
              }}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              {t('board:drawer.checklistAdd')}
            </Button>
          </div>

          {linkableTasks.length > 0 ? (
            <Select
              size="sm"
              ariaLabel={t('board:drawer.storyLinkExistingLabel')}
              value={LINK_PLACEHOLDER_VALUE}
              onValueChange={(value) => {
                void handleLinkExisting(value);
              }}
              options={[
                {
                  value: LINK_PLACEHOLDER_VALUE,
                  label: t('board:drawer.storyLinkExistingPlaceholder'),
                  icon: <Link2 className="h-3.5 w-3.5 text-muted" strokeWidth={1.8} aria-hidden="true" />,
                },
                ...linkableTasks.map((item) => ({
                  value: item.id,
                  label: `${item.key} · ${item.title}`,
                  icon: <StatusDot status={item.status} />,
                })),
              ]}
            />
          ) : null}
        </div>

        {formError ? (
          <p role="alert" className="text-caption font-semibold text-bad">
            {formError}
          </p>
        ) : null}
      </div>
    </section>
  );
};
