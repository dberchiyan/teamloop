import type { MemberSummary, TaskResponse, TaskStatus } from '@teamloop/contracts';
import { Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Input, Textarea } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Pill } from '@/shared/ui/pill';

import { useTaskDrawerForm } from '../hooks/use-task-drawer-form';
import { TaskDrawerPickers } from './task-drawer-pickers';

export interface TaskDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly productId: string;
  readonly members: readonly MemberSummary[];
  readonly initialStatus: TaskStatus;
  readonly task?: TaskResponse;
}

/** Talmo Studio Detached Right Drawer for creating, inspecting, editing, and deleting board tasks. */
export const TaskDrawer = ({
  open,
  onOpenChange,
  productId,
  members,
  initialStatus,
  task,
}: TaskDrawerProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);

  const form = useTaskDrawerForm({
    productId,
    initialStatus,
    ...(task ? { task } : {}),
    onClose: () => {
      onOpenChange(false);
    },
  });

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        variant="drawer"
        title={form.isEditing ? t('board:drawer.editTitle') : t('board:drawer.createTitle')}
        headerExtra={task ? <Pill tone="neutral">{task.key}</Pill> : undefined}
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <div>
              {form.canDeleteTask ? (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setIsConfirmDeleteOpen(true);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                  {t('board:drawer.deleteTask')}
                </Button>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                }}
                disabled={form.isSubmitting}
              >
                {t('common:actions.cancel')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={form.isSubmitting}
                onClick={() => {
                  void form.submit();
                }}
              >
                {form.isEditing ? t('common:actions.save') : t('common:actions.create')}
              </Button>
            </div>
          </div>
        }
      >
        <form
          onSubmit={(e) => {
            void form.submit(e);
          }}
          noValidate
          className="space-y-5"
        >
          <div>
            <Label htmlFor="task-title">{t('board:drawer.titleLabel')}</Label>
            <Input
              id="task-title"
              placeholder={t('board:drawer.titlePlaceholder')}
              className="mt-1.5"
              {...form.titleField}
            />
            <p className="mt-1 min-h-[1rem] text-caption font-semibold text-bad">{form.titleError}</p>
          </div>

          <TaskDrawerPickers
            members={members}
            status={form.activeStatus}
            priority={form.activePriority}
            assigneeId={form.activeAssigneeId}
            onSelectStatus={form.setStatus}
            onSelectPriority={form.setPriority}
            onSelectAssignee={form.setAssigneeId}
          />

          <div>
            <Label htmlFor="task-due">{t('board:drawer.dueDate')}</Label>
            <Input
              id="task-due"
              type="date"
              className="mt-1.5"
              value={form.activeDueOn}
              onChange={(e) => {
                const next = e.target.value.trim();
                form.setDueOn(next.length > 0 ? next : null);
              }}
            />
          </div>

          <div>
            <Label htmlFor="task-description">{t('board:drawer.description')}</Label>
            <Textarea
              id="task-description"
              rows={4}
              placeholder={t('board:drawer.descriptionPlaceholder')}
              className="mt-1.5"
              {...form.descriptionField}
            />
          </div>

          <div role="alert" aria-live="polite" className="min-h-[1.25rem] text-body-sm font-semibold text-bad">
            {form.formError}
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={isConfirmDeleteOpen}
        onOpenChange={setIsConfirmDeleteOpen}
        title={t('board:drawer.deleteConfirm', { key: task?.key ?? '' })}
        description={task?.title ?? ''}
        confirmLabel={t('board:drawer.deleteTask')}
        isPending={form.isDeleting}
        onConfirm={() => {
          void (async () => {
            if (await form.deleteTask()) {
              setIsConfirmDeleteOpen(false);
            }
          })();
        }}
      />
    </>
  );
};
