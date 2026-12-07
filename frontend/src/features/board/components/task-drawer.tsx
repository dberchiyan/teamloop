import { zodResolver } from '@hookform/resolvers/zod';
import {
  type CreateTaskRequest,
  CreateTaskRequestSchema,
  type MemberSummary,
  TASK_PRIORITIES,
  TASK_PRIORITY_VALUES,
  TASK_STATUS_VALUES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskResponse,
  type TaskStatus,
  type UpdateTaskRequest,
  UpdateTaskRequestSchema,
} from '@teamloop/contracts';
import { Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { z } from 'zod';

import { useAccess, useCurrentUser } from '@/features/auth';
import { isApiError } from '@/shared/api/api-error';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { StatusDot } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Input, Textarea } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Pill } from '@/shared/ui/pill';

import { useCreateTaskMutation, useDeleteTaskMutation, useUpdateTaskMutation } from '../hooks/use-board-queries';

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
  const { t } = useTranslation(['board', 'common', 'validation', 'errors']);
  const { canAccess } = useAccess();
  const { data: currentUser } = useCurrentUser();
  const isEditing = task !== undefined;

  const createMutation = useCreateTaskMutation(productId);
  const updateMutation = useUpdateTaskMutation(productId);
  const deleteMutation = useDeleteTaskMutation(productId);
  const [formError, setFormError] = useState<string | null>(null);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);

  const createForm = useForm<z.input<typeof CreateTaskRequestSchema>, unknown, CreateTaskRequest>({
    resolver: zodResolver(CreateTaskRequestSchema),
    mode: 'onSubmit',
    defaultValues: {
      title: '',
      description: '',
      status: initialStatus,
      priority: TASK_PRIORITIES.MEDIUM,
      assigneeId: null,
      dueOn: null,
    },
  });

  const editForm = useForm<UpdateTaskRequest>({
    resolver: zodResolver(UpdateTaskRequestSchema),
    mode: 'onSubmit',
    defaultValues: {
      title: task?.title ?? '',
      description: task?.description ?? '',
      status: task?.status ?? TASK_STATUSES.BACKLOG,
      priority: task?.priority ?? TASK_PRIORITIES.MEDIUM,
      assigneeId: task?.assignee?.id ?? null,
      dueOn: task?.dueOn ?? null,
      version: task?.version ?? 0,
    },
  });

  const canDeleteTask = isEditing && (canAccess('tasks.deleteAny') || task.createdBy === currentUser?.id);

  const translateErr = (msg: string | undefined): string => {
    if (!msg) {
      return '';
    }
    return msg.startsWith('validation.') ? t(`validation:${msg.slice('validation.'.length)}` as never) : msg;
  };

  const handleCreate = createForm.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const created = await createMutation.mutateAsync({
        ...values,
        dueOn: values.dueOn && values.dueOn.length > 0 ? values.dueOn : null,
      });
      toast.success(t('board:createdToast', { key: created.key }));
      onOpenChange(false);
    } catch (err: unknown) {
      setFormError(isApiError(err) ? err.message : t('errors:INTERNAL_ERROR'));
    }
  });

  const handleUpdate = editForm.handleSubmit(async (values) => {
    if (!task) {
      return;
    }
    setFormError(null);
    try {
      await updateMutation.mutateAsync({
        taskId: task.id,
        body: {
          ...values,
          dueOn: values.dueOn && values.dueOn.length > 0 ? values.dueOn : null,
        },
      });
      toast.success(t('board:updatedToast'));
      onOpenChange(false);
    } catch (err: unknown) {
      setFormError(isApiError(err) ? err.message : t('errors:INTERNAL_ERROR'));
    }
  });

  const handleDelete = async (): Promise<void> => {
    if (!task) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(task.id);
      toast.success(t('board:deletedToast', { key: task.key }));
      setIsConfirmDeleteOpen(false);
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('errors:INTERNAL_ERROR'));
    }
  };

  const editStatus = useWatch({ control: editForm.control, name: 'status' });
  const createStatus = useWatch({ control: createForm.control, name: 'status' });
  const editPriority = useWatch({ control: editForm.control, name: 'priority' });
  const createPriority = useWatch({ control: createForm.control, name: 'priority' });
  const editAssigneeId = useWatch({ control: editForm.control, name: 'assigneeId' });
  const createAssigneeId = useWatch({ control: createForm.control, name: 'assigneeId' });
  const editDueOn = useWatch({ control: editForm.control, name: 'dueOn' });
  const createDueOn = useWatch({ control: createForm.control, name: 'dueOn' });

  const isSubmitting = isEditing ? editForm.formState.isSubmitting : createForm.formState.isSubmitting;
  const activeStatus: TaskStatus = isEditing ? (editStatus ?? task.status) : (createStatus ?? initialStatus);
  const activePriority: TaskPriority = isEditing
    ? (editPriority ?? task.priority)
    : (createPriority ?? TASK_PRIORITIES.MEDIUM);
  const activeAssigneeId: string | null = isEditing ? (editAssigneeId ?? null) : (createAssigneeId ?? null);
  const activeDueOn: string = (isEditing ? editDueOn : createDueOn) ?? '';

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        variant="drawer"
        title={isEditing ? t('board:drawer.editTitle') : t('board:drawer.createTitle')}
        headerExtra={isEditing ? <Pill tone="neutral">{task.key}</Pill> : undefined}
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <div>
              {canDeleteTask ? (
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
                disabled={isSubmitting}
              >
                {t('common:actions.cancel')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={isSubmitting}
                onClick={() => {
                  void (isEditing ? handleUpdate() : handleCreate());
                }}
              >
                {isEditing ? t('common:actions.save') : t('common:actions.create')}
              </Button>
            </div>
          </div>
        }
      >
        <form
          onSubmit={(e) => {
            void (isEditing ? handleUpdate(e) : handleCreate(e));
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
              {...(isEditing ? editForm.register('title') : createForm.register('title'))}
            />
            <p className="mt-1 min-h-[1rem] text-[0.75rem] font-semibold text-bad">
              {translateErr(
                isEditing ? editForm.formState.errors.title?.message : createForm.formState.errors.title?.message,
              )}
            </p>
          </div>

          <div>
            <Label>{t('board:drawer.whereItIs')}</Label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TASK_STATUS_VALUES.map((st) => {
                const isSelected = activeStatus === st;
                return (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      if (isEditing) {
                        editForm.setValue('status', st);
                      } else {
                        createForm.setValue('status', st);
                      }
                    }}
                    className={cn(
                      'inline-flex h-9 cursor-pointer items-center gap-2 rounded-pill px-3 text-[0.8125rem] font-semibold transition-colors',
                      isSelected ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-fg app-hairline hover:bg-well',
                    )}
                  >
                    {!isSelected ? <StatusDot status={st} /> : null}
                    {t(`common:statuses.${st}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label>{t('board:drawer.priority')}</Label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TASK_PRIORITY_VALUES.map((priority) => {
                const isSelected = activePriority === priority;
                return (
                  <button
                    key={priority}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      if (isEditing) {
                        editForm.setValue('priority', priority);
                      } else {
                        createForm.setValue('priority', priority);
                      }
                    }}
                    className={cn(
                      'inline-flex h-9 cursor-pointer items-center rounded-pill px-3 text-[0.8125rem] font-semibold transition-colors',
                      isSelected ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-fg app-hairline hover:bg-well',
                    )}
                  >
                    {t(`common:priorities.${priority}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label>{t('board:drawer.owner')}</Label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={activeAssigneeId === null}
                onClick={() => {
                  if (isEditing) {
                    editForm.setValue('assigneeId', null);
                  } else {
                    createForm.setValue('assigneeId', null);
                  }
                }}
                className={cn(
                  'inline-flex h-9 cursor-pointer items-center rounded-pill px-3 text-[0.8125rem] font-semibold transition-colors',
                  activeAssigneeId === null
                    ? 'bg-brand text-brand-ink'
                    : 'bg-surface-2 text-muted app-hairline hover:text-fg',
                )}
              >
                {t('board:unassigned')}
              </button>
              {members.map((member) => {
                const isSelected = activeAssigneeId === member.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      if (isEditing) {
                        editForm.setValue('assigneeId', member.id);
                      } else {
                        createForm.setValue('assigneeId', member.id);
                      }
                    }}
                    className={cn(
                      'inline-flex h-9 cursor-pointer items-center gap-2 rounded-pill pr-3 pl-1.5 text-[0.8125rem] font-semibold transition-colors',
                      isSelected ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-fg app-hairline hover:bg-well',
                    )}
                  >
                    <Avatar name={member.fullName} role={member.role} size="sm" />
                    <span>{member.fullName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label htmlFor="task-due">{t('board:drawer.dueDate')}</Label>
            <Input
              id="task-due"
              type="date"
              className="mt-1.5"
              value={activeDueOn}
              onChange={(e) => {
                const next = e.target.value.trim();
                const val = next.length > 0 ? next : null;
                if (isEditing) {
                  editForm.setValue('dueOn', val);
                } else {
                  createForm.setValue('dueOn', val);
                }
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
              {...(isEditing ? editForm.register('description') : createForm.register('description'))}
            />
          </div>

          <div role="alert" aria-live="polite" className="min-h-[1.25rem] text-[0.8125rem] font-semibold text-bad">
            {formError}
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={isConfirmDeleteOpen}
        onOpenChange={setIsConfirmDeleteOpen}
        title={t('board:drawer.deleteConfirm', { key: task?.key ?? '' })}
        description={task?.title ?? ''}
        confirmLabel={t('board:drawer.deleteTask')}
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          void handleDelete();
        }}
      />
    </>
  );
};
