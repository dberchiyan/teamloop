import { TASK_LIMITS, type TaskCommentResponse } from '@teamloop/contracts';
import { History, MessageSquare, Send, Trash2 } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useAccess, useCurrentUser } from '@/features/auth';
import { isApiError } from '@/shared/api/api-error';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Textarea } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';

import {
  useAddTaskCommentMutation,
  useDeleteTaskCommentMutation,
  useTaskTimelineQuery,
} from '../hooks/use-board-queries';
import { TaskHistoryList } from './task-history-list';

export interface TaskActivityPanelProps {
  readonly productId: string;
  readonly taskId: string;
}

type TimelineTab = 'comments' | 'history';

const timestampFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const formatTimestamp = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : timestampFormatter.format(date);
};

/** Talmo Studio tabbed comments & immutable activity history inside TaskDrawer. */
export const TaskActivityPanel = ({ productId, taskId }: TaskActivityPanelProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);
  const { data: user } = useCurrentUser();
  const { canAccess } = useAccess();
  const [activeTab, setActiveTab] = useState<TimelineTab>('comments');
  const [draft, setDraft] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);

  const timelineQuery = useTaskTimelineQuery(productId, taskId);
  const addComment = useAddTaskCommentMutation(productId, taskId);
  const deleteComment = useDeleteTaskCommentMutation(productId, taskId);

  const comments = timelineQuery.data?.comments ?? [];
  const activities = timelineQuery.data?.activities ?? [];

  const canDeleteComment = (comment: TaskCommentResponse): boolean => {
    if (!user) {
      return false;
    }
    return canAccess('tasks.deleteAny') || comment.author?.id === user.id;
  };

  const handleSubmitComment = async (): Promise<void> => {
    const trimmed = draft.trim();
    if (trimmed.length === 0) {
      return;
    }
    setCommentError(null);
    setDraft('');
    try {
      await addComment.mutateAsync({ body: trimmed });
      toast.success(t('board:drawer.commentAddedToast'));
    } catch (err: unknown) {
      setDraft(trimmed);
      setCommentError(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleSubmitComment();
    }
  };

  const handleDeleteComment = async (commentId: string): Promise<void> => {
    try {
      await deleteComment.mutateAsync(commentId);
      toast.success(t('board:drawer.commentDeletedToast'));
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  return (
    <section aria-label={t('board:drawer.tabsLabel')} className="rounded-[16px] bg-surface-2/55 p-4 app-hairline">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-muted" strokeWidth={1.8} aria-hidden="true" />
          <span className="text-label text-muted">{t('board:drawer.activityHeading')}</span>
        </div>

        <div
          role="tablist"
          aria-label={t('board:drawer.tabsLabel')}
          className="inline-flex items-center gap-1 rounded-pill bg-surface-3 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'comments'}
            onClick={() => {
              setActiveTab('comments');
            }}
            className={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-pill px-2.5 text-caption font-semibold transition-colors',
              activeTab === 'comments' ? 'bg-raised text-fg shadow-task' : 'text-muted hover:text-fg',
            )}
          >
            <MessageSquare className="h-3 w-3" strokeWidth={1.8} aria-hidden="true" />
            {t('board:drawer.commentsTab')}
            <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-micro tabular-nums font-bold">
              {comments.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => {
              setActiveTab('history');
            }}
            className={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-pill px-2.5 text-caption font-semibold transition-colors',
              activeTab === 'history' ? 'bg-raised text-fg shadow-task' : 'text-muted hover:text-fg',
            )}
          >
            <History className="h-3 w-3" strokeWidth={1.8} aria-hidden="true" />
            {t('board:drawer.historyTab')}
            <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-micro tabular-nums font-bold">
              {activities.length}
            </span>
          </button>
        </div>
      </div>

      {activeTab === 'comments' ? (
        <div role="tabpanel" className="mt-3.5 space-y-3">
          {timelineQuery.isPending ? (
            <div className="h-16 animate-pulse rounded-[12px] bg-raised" />
          ) : comments.length === 0 ? (
            <p className="py-1 text-caption font-medium text-muted">{t('board:drawer.emptyComments')}</p>
          ) : (
            <ul className="space-y-2.5">
              {comments.map((comment) => {
                const authorName = comment.author?.fullName ?? t('board:drawer.unknownActor');
                return (
                  <li key={comment.id} className="rounded-[12px] bg-raised px-3.5 py-3 app-hairline">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {comment.author ? (
                          <Avatar name={comment.author.fullName} role={comment.author.role} size="sm" />
                        ) : null}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-body-sm font-semibold text-fg">{authorName}</span>
                            {comment.author ? (
                              <span className="rounded-[6px] bg-raised px-1.5 py-0.5 text-micro font-bold text-muted app-hairline">
                                {t(`common:rolesShort.${comment.author.role}`)}
                              </span>
                            ) : null}
                          </div>
                          <time dateTime={comment.createdAt} className="text-micro font-medium text-muted">
                            {formatTimestamp(comment.createdAt)}
                          </time>
                        </div>
                      </div>

                      {canDeleteComment(comment) ? (
                        <button
                          type="button"
                          aria-label={t('board:drawer.deleteComment')}
                          disabled={deleteComment.isPending}
                          onClick={() => {
                            void handleDeleteComment(comment.id);
                          }}
                          className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-bad-soft hover:text-bad disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>

                    <p className="mt-2 whitespace-pre-wrap break-words text-body-sm font-medium text-fg">
                      {comment.body}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="space-y-2 border-t border-line/80 pt-3">
            <Label htmlFor="task-comment-input" className="sr-only">
              {t('board:drawer.commentLabel')}
            </Label>
            <Textarea
              id="task-comment-input"
              rows={2}
              maxLength={TASK_LIMITS.COMMENT_MAX}
              placeholder={t('board:drawer.commentPlaceholder')}
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
              }}
              onKeyDown={handleComposerKeyDown}
            />
            {commentError ? (
              <p role="alert" className="text-caption font-semibold text-bad">
                {commentError}
              </p>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <span className="text-micro font-medium text-muted">{t('board:drawer.commentShortcutHint')}</span>
              <Button
                variant="secondary"
                size="sm"
                disabled={addComment.isPending || draft.trim().length === 0}
                onClick={() => {
                  void handleSubmitComment();
                }}
              >
                <Send className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                {t('board:drawer.postComment')}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div role="tabpanel" className="mt-4">
          <TaskHistoryList
            isPending={timelineQuery.isPending}
            activities={activities}
            formatTimestamp={formatTimestamp}
          />
        </div>
      )}
    </section>
  );
};
