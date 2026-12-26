import { TASK_STATUS_VALUES, TASK_STATUSES, TASK_TYPES, type TaskResponse, type TaskStatus } from '@teamloop/contracts';
import { KanbanSquare, Plus } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';

import { useProductsQuery } from '@/features/products';
import { isApiError } from '@/shared/api/api-error';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { MagneticButton } from '@/shared/components/magnetic-button';
import { PageHeader } from '@/shared/components/page-header';
import { RowSkeleton } from '@/shared/components/row-skeleton';
import { useDocumentTitle } from '@/shared/hooks/use-document-title';
import { productBoardPath } from '@/shared/lib/paths';
import { Select } from '@/shared/ui/select';

import { BoardFiltersBar } from '../components/board-filters-bar';
import { BoardListView } from '../components/board-list-view';
import { KanbanColumn } from '../components/kanban-column';
import { TaskDrawer } from '../components/task-drawer';
import { useBoardParams } from '../hooks/use-board-params';
import { useBoardTasksQuery, useUpdateTaskMutation } from '../hooks/use-board-queries';
import { resolveDropTargetIndex, sortColumnTasks } from '../lib/board-order';
import { ALL_STORIES_FOCUS, filterBoardTasks, STANDALONE_TASKS_FOCUS } from '../lib/board-params';
import { buildStoryAccentMap } from '../lib/story-accent';

/** 5-column Talmo Studio Product Kanban Board (backlog · todo · in_progress · in_review · done). */
export const BoardPage = (): ReactNode => {
  const { t } = useTranslation(['board', 'common']);
  const { productId: routeProductId } = useParams<{ productId?: string }>();
  const navigate = useNavigate();

  const productsQuery = useProductsQuery();
  const products = productsQuery.data?.items ?? [];
  const activeProduct = products.find((p) => p.id === routeProductId) ?? products[0];
  const activeProductId = activeProduct?.id;

  useDocumentTitle(activeProduct ? `${activeProduct.name} · ${t('board:title')}` : t('board:title'));

  const {
    params: {
      view: viewMode,
      q: search,
      type: typeFilter,
      priority: priorityFilter,
      assignee: assigneeFilter,
      story: storyFocus,
    },
    setViewMode,
    setSearch,
    setTypeFilter,
    setPriorityFilter,
    setAssigneeFilter,
    setStoryFocus,
  } = useBoardParams();
  const [hoveredStoryId, setHoveredStoryId] = useState<string | null>(null);
  const [draggingTask, setDraggingTask] = useState<TaskResponse | null>(null);
  const [drawer, setDrawer] = useState<{
    open: boolean;
    status: TaskStatus;
    task?: TaskResponse;
    key: number;
  }>({
    open: false,
    status: TASK_STATUSES.BACKLOG,
    key: 0,
  });

  const tasksQuery = useBoardTasksQuery(activeProductId);
  const updateTaskMutation = useUpdateTaskMutation(activeProductId ?? '');

  const allTasks = tasksQuery.data?.items ?? [];
  const storyAccentMap = buildStoryAccentMap(allTasks);
  const activeStoryFocus =
    storyFocus === ALL_STORIES_FOCUS ||
    storyFocus === STANDALONE_TASKS_FOCUS ||
    allTasks.some((item) => item.type === TASK_TYPES.STORY && item.id === storyFocus)
      ? storyFocus
      : ALL_STORIES_FOCUS;
  const highlightedStoryId = draggingTask ? null : hoveredStoryId;

  const filteredTasks = filterBoardTasks(allTasks, {
    q: search,
    type: typeFilter,
    priority: priorityFilter,
    assignee: assigneeFilter,
    story: activeStoryFocus,
  });

  const inProgressCount = allTasks.filter((item) => item.status === TASK_STATUSES.IN_PROGRESS).length;
  const doneCount = allTasks.filter((item) => item.status === TASK_STATUSES.DONE).length;

  const handleDropToColumn = async (targetStatus: TaskStatus, visibleGapIndex: number): Promise<void> => {
    if (!draggingTask || !activeProductId) {
      return;
    }
    const moved = draggingTask;
    setDraggingTask(null);

    const allColumnTasks = sortColumnTasks(allTasks.filter((item) => item.status === targetStatus));
    const visibleColumnTasks = sortColumnTasks(filteredTasks.filter((item) => item.status === targetStatus));
    const targetPosition = resolveDropTargetIndex({
      allColumnTasks,
      visibleColumnTasks,
      movingTask: moved,
      targetStatus,
      visibleGapIndex,
    });
    if (targetPosition === null) {
      return;
    }

    const isCrossColumn = moved.status !== targetStatus;
    try {
      await updateTaskMutation.mutateAsync({
        taskId: moved.id,
        body: { status: targetStatus, position: targetPosition, version: moved.version },
      });
      if (isCrossColumn) {
        toast.success(
          t('board:movedToast', {
            key: moved.key,
            status: t(`common:statuses.${targetStatus}`),
          }),
        );
      }
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  if (productsQuery.isPending) {
    return <RowSkeleton rows={4} />;
  }

  if (productsQuery.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void productsQuery.refetch();
        }}
      />
    );
  }

  if (!activeProduct) {
    return (
      <div>
        <PageHeader title={t('board:title')} />
        <EmptyState
          icon={<KanbanSquare className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />}
          title={t('board:emptyBoardTitle')}
          description={t('board:emptyBoardDescription')}
        />
      </div>
    );
  }

  const activeDrawerTask = drawer.task
    ? (allTasks.find((item) => item.id === drawer.task?.id) ?? drawer.task)
    : undefined;

  return (
    <div>
      <PageHeader
        title={activeProduct.name}
        subtitle={t('board:subtitle', {
          total: allTasks.length,
          inProgress: inProgressCount,
          done: doneCount,
        })}
        actions={
          <div className="flex w-full items-center justify-between gap-2.5 sm:w-auto">
            <div className="min-w-0 flex-1 sm:w-60 sm:flex-none">
              <Select
                size="sm"
                ariaLabel={t('board:selectProduct')}
                value={activeProduct.id}
                onValueChange={(nextId) => {
                  void navigate(productBoardPath(nextId));
                }}
                options={products.map((p) => ({ value: p.id, label: `${p.code} · ${p.name}` }))}
              />
            </div>

            <MagneticButton
              variant="primary"
              size="md"
              className="shrink-0"
              onClick={() => {
                setDrawer((prev) => ({ open: true, status: TASK_STATUSES.BACKLOG, key: prev.key + 1 }));
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
              {t('board:addTask')}
            </MagneticButton>
          </div>
        }
      />

      <BoardFiltersBar
        members={activeProduct.members}
        allTasks={allTasks}
        storyAccentMap={storyAccentMap}
        search={search}
        storyFocus={activeStoryFocus}
        typeFilter={typeFilter}
        priorityFilter={priorityFilter}
        assigneeFilter={assigneeFilter}
        viewMode={viewMode}
        onSearchChange={setSearch}
        onStoryFocusChange={setStoryFocus}
        onHoverStory={setHoveredStoryId}
        onTypeChange={setTypeFilter}
        onPriorityChange={setPriorityFilter}
        onAssigneeChange={setAssigneeFilter}
        onViewModeChange={setViewMode}
      />

      {tasksQuery.isPending ? (
        <RowSkeleton rows={4} />
      ) : tasksQuery.isError ? (
        <ErrorState
          onRetry={() => {
            void tasksQuery.refetch();
          }}
        />
      ) : viewMode === 'list' ? (
        filteredTasks.length === 0 ? (
          <EmptyState
            icon={<KanbanSquare className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />}
            title={t('board:noMatchingTitle')}
            description={t('board:noMatchingDescription')}
          />
        ) : (
          <BoardListView
            productName={activeProduct.name}
            tasks={filteredTasks}
            allTasks={allTasks}
            storyAccentMap={storyAccentMap}
            onOpenTask={(task) => {
              setDrawer((prev) => ({ open: true, status: task.status, task, key: prev.key + 1 }));
            }}
          />
        )
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-5">
          {TASK_STATUS_VALUES.map((status, columnIndex) => {
            const colTasks = sortColumnTasks(filteredTasks.filter((item) => item.status === status));
            return (
              <KanbanColumn
                key={status}
                status={status}
                tasks={colTasks}
                index={columnIndex}
                draggingTask={draggingTask}
                storyAccentMap={storyAccentMap}
                highlightedStoryId={highlightedStoryId}
                onHoverStory={setHoveredStoryId}
                onQuickAdd={(colStatus) => {
                  setDrawer((prev) => ({ open: true, status: colStatus, key: prev.key + 1 }));
                }}
                onOpenTask={(task) => {
                  setDrawer((prev) => ({ open: true, status: task.status, task, key: prev.key + 1 }));
                }}
                onDragStartTask={(task) => {
                  setDraggingTask(task);
                }}
                onDragEndTask={() => {
                  setDraggingTask(null);
                }}
                onDropToColumn={(colStatus, targetIndex) => {
                  void handleDropToColumn(colStatus, targetIndex);
                }}
              />
            );
          })}
        </div>
      )}

      <TaskDrawer
        key={`task-${drawer.task?.id ?? 'new'}-${drawer.status}-${drawer.key}`}
        open={drawer.open}
        onOpenChange={(open) => {
          setDrawer((prev) => ({ ...prev, open }));
        }}
        productId={activeProduct.id}
        members={activeProduct.members}
        allTasks={allTasks}
        initialStatus={drawer.status}
        onSelectTask={(nextTask) => {
          setDrawer((prev) => ({ open: true, status: nextTask.status, task: nextTask, key: prev.key + 1 }));
        }}
        {...(activeDrawerTask ? { task: activeDrawerTask } : {})}
      />
    </div>
  );
};
