import {
  TASK_PRIORITY_VALUES,
  TASK_STATUS_VALUES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskResponse,
  type TaskStatus,
} from '@teamloop/contracts';
import { Columns3, KanbanSquare, List, Plus, Search } from 'lucide-react';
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
import { Input } from '@/shared/ui/input';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { Select } from '@/shared/ui/select';

import { BoardListView } from '../components/board-list-view';
import { KanbanColumn } from '../components/kanban-column';
import { TaskDrawer } from '../components/task-drawer';
import { useBoardTasksQuery, useUpdateTaskMutation } from '../hooks/use-board-queries';

type BoardViewMode = 'board' | 'list';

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

  const [viewMode, setViewMode] = useState<BoardViewMode>('board');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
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
  const filteredTasks = allTasks.filter((task) => {
    if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
      return false;
    }
    if (assigneeFilter === 'unassigned' && task.assignee !== null) {
      return false;
    }
    if (assigneeFilter !== 'all' && assigneeFilter !== 'unassigned' && task.assignee?.id !== assigneeFilter) {
      return false;
    }
    if (search.trim().length > 0) {
      const q = search.trim().toLowerCase();
      return task.title.toLowerCase().includes(q) || task.key.toLowerCase().includes(q);
    }
    return true;
  });

  const inProgressCount = allTasks.filter((item) => item.status === TASK_STATUSES.IN_PROGRESS).length;
  const doneCount = allTasks.filter((item) => item.status === TASK_STATUSES.DONE).length;

  const handleDropToColumn = async (targetStatus: TaskStatus, targetIndex: number): Promise<void> => {
    if (!draggingTask || !activeProductId) {
      return;
    }
    const moved = draggingTask;
    setDraggingTask(null);

    if (moved.status === targetStatus) {
      return;
    }

    try {
      await updateTaskMutation.mutateAsync({
        taskId: moved.id,
        body: { status: targetStatus, position: targetIndex, version: moved.version },
      });
      toast.success(
        t('board:movedToast', {
          key: moved.key,
          status: t(`common:statuses.${targetStatus}`),
        }),
      );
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
          <>
            <div className="w-60">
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
              onClick={() => {
                setDrawer((prev) => ({ open: true, status: TASK_STATUSES.BACKLOG, key: prev.key + 1 }));
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
              {t('board:addTask')}
            </MagneticButton>
          </>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
              strokeWidth={1.7}
              aria-hidden="true"
            />
            <Input
              id="board-search"
              name="boardSearch"
              aria-label={t('board:searchPlaceholder')}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              placeholder={t('board:searchPlaceholder')}
              className="h-9 pl-10 text-[0.8125rem]"
            />
          </div>

          <div className="w-40">
            <Select
              size="sm"
              ariaLabel={t('board:allPriorities')}
              value={priorityFilter}
              onValueChange={(val) => {
                setPriorityFilter(val as TaskPriority | 'all');
              }}
              options={[
                { value: 'all', label: t('board:allPriorities') },
                ...TASK_PRIORITY_VALUES.map((p) => ({ value: p, label: t(`common:priorities.${p}`) })),
              ]}
            />
          </div>

          <div className="w-44">
            <Select
              size="sm"
              ariaLabel={t('board:allAssignees')}
              value={assigneeFilter}
              onValueChange={setAssigneeFilter}
              options={[
                { value: 'all', label: t('board:allAssignees') },
                { value: 'unassigned', label: t('board:unassigned') },
                ...activeProduct.members.map((m) => ({ value: m.id, label: m.fullName })),
              ]}
            />
          </div>
        </div>

        <SegmentedControl
          layoutId="board-view-mode"
          ariaLabel={t('board:title')}
          value={viewMode}
          onChange={setViewMode}
          options={[
            {
              value: 'board',
              label: t('board:viewBoard'),
              icon: <Columns3 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />,
            },
            {
              value: 'list',
              label: t('board:viewList'),
              icon: <List className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />,
            },
          ]}
        />
      </div>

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
            onOpenTask={(task) => {
              setDrawer((prev) => ({ open: true, status: task.status, task, key: prev.key + 1 }));
            }}
          />
        )
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-5">
          {TASK_STATUS_VALUES.map((status) => {
            const colTasks = filteredTasks
              .filter((item) => item.status === status)
              .sort((a, b) => a.position - b.position);
            return (
              <KanbanColumn
                key={status}
                status={status}
                tasks={colTasks}
                draggingTaskId={draggingTask?.id ?? null}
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
        initialStatus={drawer.status}
        {...(drawer.task ? { task: drawer.task } : {})}
      />
    </div>
  );
};
