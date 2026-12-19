import { zodResolver } from '@hookform/resolvers/zod';
import {
  type CreateTaskRequest,
  CreateTaskRequestSchema,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskResponse,
  type TaskStatus,
  type UpdateTaskRequest,
  UpdateTaskRequestSchema,
} from '@teamloop/contracts';
import { type BaseSyntheticEvent, useState } from 'react';
import { useForm, type UseFormRegisterReturn, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { z } from 'zod';

import { useAccess, useCurrentUser } from '@/features/auth';
import { isApiError } from '@/shared/api/api-error';

import { useCreateTaskMutation, useDeleteTaskMutation, useUpdateTaskMutation } from './use-board-queries';

export interface UseTaskDrawerFormArgs {
  readonly productId: string;
  readonly initialStatus: TaskStatus;
  readonly task?: TaskResponse;
  readonly onClose: () => void;
}

export interface TaskDrawerFormState {
  readonly isEditing: boolean;
  readonly canDeleteTask: boolean;
  readonly isSubmitting: boolean;
  readonly isDeleting: boolean;
  readonly formError: string | null;
  readonly titleError: string;
  readonly activeStatus: TaskStatus;
  readonly activePriority: TaskPriority;
  readonly activeAssigneeId: string | null;
  readonly activeDueOn: string;
  readonly titleField: UseFormRegisterReturn<'title'>;
  readonly descriptionField: UseFormRegisterReturn<'description'>;
  readonly setStatus: (status: TaskStatus) => void;
  readonly setPriority: (priority: TaskPriority) => void;
  readonly setAssigneeId: (assigneeId: string | null) => void;
  readonly setDueOn: (dueOn: string | null) => void;
  readonly submit: (event?: BaseSyntheticEvent) => Promise<void>;
  readonly deleteTask: () => Promise<boolean>;
}

/** ARCH-31 & FORM-1: Form state, validation, and mutations for creating/editing/deleting a task in TaskDrawer. */
export const useTaskDrawerForm = ({
  productId,
  initialStatus,
  task,
  onClose,
}: UseTaskDrawerFormArgs): TaskDrawerFormState => {
  const { t } = useTranslation(['board', 'validation', 'errors']);
  const { canAccess } = useAccess();
  const { data: currentUser } = useCurrentUser();
  const isEditing = task !== undefined;

  const createMutation = useCreateTaskMutation(productId);
  const updateMutation = useUpdateTaskMutation(productId);
  const deleteMutation = useDeleteTaskMutation(productId);
  const [formError, setFormError] = useState<string | null>(null);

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

  const handleCreate = createForm.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const created = await createMutation.mutateAsync({
        ...values,
        dueOn: values.dueOn && values.dueOn.length > 0 ? values.dueOn : null,
      });
      toast.success(t('board:createdToast', { key: created.key }));
      onClose();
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
      onClose();
    } catch (err: unknown) {
      setFormError(isApiError(err) ? err.message : t('errors:INTERNAL_ERROR'));
    }
  });

  const deleteTask = async (): Promise<boolean> => {
    if (!task) {
      return false;
    }
    try {
      await deleteMutation.mutateAsync(task.id);
      toast.success(t('board:deletedToast', { key: task.key }));
      onClose();
      return true;
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('errors:INTERNAL_ERROR'));
      return false;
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

  const rawTitleErr = isEditing ? editForm.formState.errors.title?.message : createForm.formState.errors.title?.message;
  const titleError = !rawTitleErr
    ? ''
    : rawTitleErr.startsWith('validation.')
      ? t(`validation:${rawTitleErr.slice('validation.'.length)}` as never)
      : rawTitleErr;

  return {
    isEditing,
    canDeleteTask: isEditing && (canAccess('tasks.deleteAny') || task.createdBy === currentUser?.id),
    isSubmitting: isEditing ? editForm.formState.isSubmitting : createForm.formState.isSubmitting,
    isDeleting: deleteMutation.isPending,
    formError,
    titleError,
    activeStatus: isEditing ? (editStatus ?? task.status) : (createStatus ?? initialStatus),
    activePriority: isEditing ? (editPriority ?? task.priority) : (createPriority ?? TASK_PRIORITIES.MEDIUM),
    activeAssigneeId: isEditing ? (editAssigneeId ?? null) : (createAssigneeId ?? null),
    activeDueOn: (isEditing ? editDueOn : createDueOn) ?? '',
    titleField: isEditing ? editForm.register('title') : createForm.register('title'),
    descriptionField: isEditing ? editForm.register('description') : createForm.register('description'),
    setStatus: (st) => {
      if (isEditing) {
        editForm.setValue('status', st);
      } else {
        createForm.setValue('status', st);
      }
    },
    setPriority: (priority) => {
      if (isEditing) {
        editForm.setValue('priority', priority);
      } else {
        createForm.setValue('priority', priority);
      }
    },
    setAssigneeId: (assigneeId) => {
      if (isEditing) {
        editForm.setValue('assigneeId', assigneeId);
      } else {
        createForm.setValue('assigneeId', assigneeId);
      }
    },
    setDueOn: (dueOn) => {
      if (isEditing) {
        editForm.setValue('dueOn', dueOn);
      } else {
        createForm.setValue('dueOn', dueOn);
      }
    },
    submit: (event) => (isEditing ? handleUpdate(event) : handleCreate(event)),
    deleteTask,
  };
};
