import { type MemberSummary, TASK_LIMITS, TASK_TYPES, type TaskResponse, type TaskStatus } from '@teamloop/contracts';
import { BookOpen, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Pill } from '@/shared/ui/pill';
import { RichDescriptionEditor } from '@/shared/ui/rich-description-editor';

import { useTaskDrawerForm } from '../hooks/use-task-drawer-form';
import { TaskActivityPanel } from './task-activity-panel';
import { TaskChecklistSection } from './task-checklist-section';
import { TaskDrawerPickers } from './task-drawer-pickers';
import { TaskStoryChildren } from './task-story-children';

export interface TaskDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly productId: string;
  readonly members: readonly MemberSummary[];
  readonly allTasks: readonly TaskResponse[];
  readonly initialStatus: TaskStatus;
  readonly task?: TaskResponse;
  readonly onSelectTask: (task: TaskResponse) => void;
}

/** Talmo Studio Detached Right Drawer for creating, inspecting, editing, and deleting board tasks and stories. */
export const TaskDrawer = ({
  open,
  onOpenChange,
  productId,
  members,
  allTasks,
  initialStatus,
  task,
  onSelectTask,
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

  const stories = allTasks.filter((item) => item.type === TASK_TYPES.STORY && item.id !== task?.id);
  const isStory = form.activeType === TASK_TYPES.STORY;
  const isTypeLockedToStory = task?.type === TASK_TYPES.STORY && task.childTotal > 0;

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        variant="drawer"
        title={form.isEditing ? t('board:drawer.editTitle') : t('board:drawer.createTitle')}
        headerExtra={
          task ? (
            <div className="flex items-center gap-1.5">
              {isStory ? (
                <span className="inline-flex h-6 items-center gap-1 rounded-pill bg-info-soft px-2.5 text-caption font-bold text-info">
                  <BookOpen className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                  {t('common:taskTypes.story')}
                </span>
              ) : null}
              <Pill tone="neutral">{task.key}</Pill>
            </div>
          ) : undefined
        }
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
            stories={stories}
            type={form.activeType}
            parentId={form.activeParentId}
            isTypeLockedToStory={isTypeLockedToStory}
            status={form.activeStatus}
            priority={form.activePriority}
            assigneeId={form.activeAssigneeId}
            dueOn={form.activeDueOn}
            onSelectType={form.setType}
            onSelectParentId={form.setParentId}
            onOpenParentStory={onSelectTask}
            onSelectStatus={form.setStatus}
            onSelectPriority={form.setPriority}
            onSelectAssignee={form.setAssigneeId}
            onSelectDueOn={form.setDueOn}
          />

          <div>
            <Label htmlFor="task-description">{t('board:drawer.description')}</Label>
            <RichDescriptionEditor
              id="task-description"
              value={form.activeDescription}
              onChange={form.setDescription}
              maxLength={TASK_LIMITS.DESCRIPTION_MAX}
              placeholder={t('board:drawer.descriptionPlaceholder')}
              className="mt-1.5"
              labels={{
                write: t('board:drawer.editor.write'),
                preview: t('board:drawer.editor.preview'),
                emptyPreview: t('board:drawer.editor.emptyPreview'),
                hint: t('board:drawer.editor.hint'),
                bold: t('board:drawer.editor.bold'),
                italic: t('board:drawer.editor.italic'),
                strike: t('board:drawer.editor.strike'),
                inlineCode: t('board:drawer.editor.inlineCode'),
                heading: t('board:drawer.editor.heading'),
                bulletList: t('board:drawer.editor.bulletList'),
                numberedList: t('board:drawer.editor.numberedList'),
                quote: t('board:drawer.editor.quote'),
                codeBlock: t('board:drawer.editor.codeBlock'),
                link: t('board:drawer.editor.link'),
              }}
            />
          </div>

          <div role="alert" aria-live="polite" className="min-h-[1.25rem] text-body-sm font-semibold text-bad">
            {form.formError}
          </div>
        </form>

        {form.isEditing && task ? (
          <>
            {task.type === TASK_TYPES.STORY ? (
              <TaskStoryChildren
                productId={productId}
                storyId={task.id}
                allTasks={allTasks}
                onOpenTask={onSelectTask}
              />
            ) : null}
            <TaskChecklistSection productId={productId} taskId={task.id} />
            <TaskActivityPanel productId={productId} taskId={task.id} />
          </>
        ) : null}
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
