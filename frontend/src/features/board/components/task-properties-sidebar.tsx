import type { MemberSummary, TaskPriority, TaskResponse, TaskStatus, TaskType } from '@teamloop/contracts';
import { SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/shared/ui/avatar';

import { TaskDrawerPickers } from './task-drawer-pickers';

export interface TaskPropertiesSidebarProps {
  readonly task: TaskResponse;
  readonly members: readonly MemberSummary[];
  readonly stories: readonly TaskResponse[];
  readonly type: TaskType;
  readonly parentId: string | null;
  readonly isTypeLockedToStory: boolean;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly assigneeId: string | null;
  readonly dueOn: string;
  readonly onSelectType: (type: TaskType) => void;
  readonly onSelectParentId: (parentId: string | null) => void;
  readonly onOpenParentStory: (story: TaskResponse) => void;
  readonly onSelectStatus: (status: TaskStatus) => void;
  readonly onSelectPriority: (priority: TaskPriority) => void;
  readonly onSelectAssignee: (assigneeId: string | null) => void;
  readonly onSelectDueOn: (dueOn: string | null) => void;
}

const META_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const formatMetaDate = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : META_DATE_FORMATTER.format(date);
};

/** Right-column properties inspector and read-only metadata summary inside the wide TaskDrawer. */
export const TaskPropertiesSidebar = ({
  task,
  members,
  stories,
  type,
  parentId,
  isTypeLockedToStory,
  status,
  priority,
  assigneeId,
  dueOn,
  onSelectType,
  onSelectParentId,
  onOpenParentStory,
  onSelectStatus,
  onSelectPriority,
  onSelectAssignee,
  onSelectDueOn,
}: TaskPropertiesSidebarProps): ReactNode => {
  const { t } = useTranslation('board');
  const creator = task.createdBy ? members.find((member) => member.id === task.createdBy) : undefined;

  return (
    <aside
      aria-label={t('drawer.propertiesHeading')}
      className="w-full border-t border-line bg-surface-2/55 px-5 py-5 lg:w-[19.5rem] lg:shrink-0 lg:overflow-y-auto lg:border-t-0 lg:border-l"
    >
      <div className="mb-4 flex items-center gap-2">
        <SlidersHorizontal className="h-3.5 w-3.5 text-muted" strokeWidth={1.9} aria-hidden="true" />
        <span className="text-label text-muted">{t('drawer.propertiesHeading')}</span>
      </div>

      <TaskDrawerPickers
        layout="sidebar"
        members={members}
        stories={stories}
        type={type}
        parentId={parentId}
        isTypeLockedToStory={isTypeLockedToStory}
        status={status}
        priority={priority}
        assigneeId={assigneeId}
        dueOn={dueOn}
        onSelectType={onSelectType}
        onSelectParentId={onSelectParentId}
        onOpenParentStory={onOpenParentStory}
        onSelectStatus={onSelectStatus}
        onSelectPriority={onSelectPriority}
        onSelectAssignee={onSelectAssignee}
        onSelectDueOn={onSelectDueOn}
      />

      <div className="mt-5 border-t border-line pt-4">
        <p className="text-label mb-3 text-muted">{t('drawer.metadataHeading')}</p>
        <dl className="space-y-2.5 text-caption">
          <div className="flex items-center justify-between gap-2">
            <dt className="font-medium text-muted">{t('drawer.metaCreated')}</dt>
            <dd className="tabular-nums font-semibold text-fg">{formatMetaDate(task.createdAt)}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="font-medium text-muted">{t('drawer.metaUpdated')}</dt>
            <dd className="tabular-nums font-semibold text-fg">{formatMetaDate(task.updatedAt)}</dd>
          </div>
          {creator ? (
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-muted">{t('drawer.metaAuthor')}</dt>
              <dd className="flex min-w-0 items-center gap-1.5 font-semibold text-fg">
                <Avatar name={creator.fullName} role={creator.role} size="xs" />
                <span className="truncate">{creator.fullName}</span>
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
    </aside>
  );
};
