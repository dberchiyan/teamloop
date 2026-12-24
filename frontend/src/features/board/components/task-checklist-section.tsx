import { TASK_LIMITS, type TaskChecklistItemResponse } from '@teamloop/contracts';
import { Check, CheckSquare, Plus, Trash2 } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { isApiError } from '@/shared/api/api-error';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';

import {
  useAddChecklistItemMutation,
  useDeleteChecklistItemMutation,
  useTaskTimelineQuery,
  useUpdateChecklistItemMutation,
} from '../hooks/use-board-queries';

export interface TaskChecklistSectionProps {
  readonly productId: string;
  readonly taskId: string;
}

/** Talmo Studio mini-checklist inside TaskDrawer with progress bar and optimistic toggles. */
export const TaskChecklistSection = ({ productId, taskId }: TaskChecklistSectionProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);
  const [draft, setDraft] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const timelineQuery = useTaskTimelineQuery(productId, taskId);
  const addItem = useAddChecklistItemMutation(productId, taskId);
  const updateItem = useUpdateChecklistItemMutation(productId, taskId);
  const deleteItem = useDeleteChecklistItemMutation(productId, taskId);

  const items = timelineQuery.data?.checklist ?? [];
  const total = items.length;
  const completed = items.filter((item) => item.isCompleted).length;
  const isAllDone = total > 0 && completed === total;
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const handleAdd = async (): Promise<void> => {
    const trimmed = draft.trim();
    if (trimmed.length === 0) {
      return;
    }
    setFormError(null);
    setDraft('');
    try {
      await addItem.mutateAsync({ title: trimmed });
    } catch (err: unknown) {
      setDraft(trimmed);
      setFormError(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleAdd();
    }
  };

  const handleToggle = async (item: TaskChecklistItemResponse): Promise<void> => {
    try {
      await updateItem.mutateAsync({
        itemId: item.id,
        body: { isCompleted: !item.isCompleted },
      });
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  const handleDelete = async (itemId: string): Promise<void> => {
    try {
      await deleteItem.mutateAsync(itemId);
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  return (
    <section aria-label={t('board:drawer.checklistTitle')} className="mt-5 border-t border-line pt-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckSquare className="h-4 w-4 text-muted" strokeWidth={1.8} aria-hidden="true" />
          <Label htmlFor="task-checklist-input">{t('board:drawer.checklistTitle')}</Label>
        </div>
        {total > 0 ? (
          <span
            aria-label={t('board:checklistCountLabel', { completed, total })}
            className={cn(
              'inline-flex h-6 items-center rounded-pill px-2.5 text-caption font-bold',
              isAllDone ? 'bg-good-soft text-good' : 'bg-surface-2 text-fg app-hairline',
            )}
          >
            {completed}/{total}
          </span>
        ) : null}
      </div>

      {total > 0 ? (
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-well" aria-hidden="true">
          <div
            className={cn(
              'h-full rounded-full transition-[width,background-color] duration-200',
              isAllDone ? 'bg-good' : 'bg-brand',
            )}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      ) : null}

      <div className="mt-3 space-y-2">
        {timelineQuery.isPending ? (
          <div className="h-10 animate-pulse rounded-[12px] bg-surface-2" />
        ) : items.length === 0 ? (
          <p className="rounded-[12px] bg-surface-2 px-3 py-2.5 text-caption font-medium text-muted app-hairline">
            {t('board:drawer.checklistEmpty')}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {items.map((item) => (
              <li
                key={item.id}
                className="group flex items-center justify-between gap-2 rounded-[12px] bg-surface-2 px-3 py-2 app-hairline transition-colors hover:bg-surface-3"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.isCompleted}
                  onClick={() => {
                    void handleToggle(item);
                  }}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-[6px]"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] transition-colors',
                      item.isCompleted ? 'bg-good text-brand-ink' : 'bg-raised app-hairline-2',
                    )}
                  >
                    {item.isCompleted ? <Check className="h-3 w-3" strokeWidth={2.6} /> : null}
                  </span>
                  <span
                    className={cn(
                      'min-w-0 break-words text-body-sm font-medium',
                      item.isCompleted ? 'text-muted line-through' : 'text-fg',
                    )}
                  >
                    {item.title}
                  </span>
                </button>

                <button
                  type="button"
                  aria-label={`${t('board:drawer.checklistDelete')}: ${item.title}`}
                  disabled={deleteItem.isPending}
                  onClick={() => {
                    void handleDelete(item.id);
                  }}
                  className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted opacity-70 transition-all hover:bg-bad-soft hover:text-bad hover:opacity-100 focus-visible:opacity-100 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center gap-2 pt-1">
          <Input
            id="task-checklist-input"
            aria-label={t('board:drawer.checklistAddLabel')}
            maxLength={TASK_LIMITS.CHECKLIST_TITLE_MAX}
            placeholder={t('board:drawer.checklistPlaceholder')}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
            }}
            onKeyDown={handleKeyDown}
            className="h-9 flex-1 text-body-sm"
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={
              addItem.isPending || draft.trim().length === 0 || total >= TASK_LIMITS.MAX_CHECKLIST_ITEMS_PER_TASK
            }
            onClick={() => {
              void handleAdd();
            }}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            {t('board:drawer.checklistAdd')}
          </Button>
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
