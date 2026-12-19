import { type MemberSummary, TASK_PRIORITY_VALUES, type TaskPriority } from '@teamloop/contracts';
import { Columns3, List, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Input } from '@/shared/ui/input';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { Select } from '@/shared/ui/select';

export type BoardViewMode = 'board' | 'list';

export interface BoardFiltersBarProps {
  readonly members: readonly MemberSummary[];
  readonly search: string;
  readonly priorityFilter: TaskPriority | 'all';
  readonly assigneeFilter: string;
  readonly viewMode: BoardViewMode;
  readonly onSearchChange: (value: string) => void;
  readonly onPriorityChange: (value: TaskPriority | 'all') => void;
  readonly onAssigneeChange: (value: string) => void;
  readonly onViewModeChange: (value: BoardViewMode) => void;
}

/** Search, priority/assignee filters, and Board/List mode switch for Product Board. */
export const BoardFiltersBar = ({
  members,
  search,
  priorityFilter,
  assigneeFilter,
  viewMode,
  onSearchChange,
  onPriorityChange,
  onAssigneeChange,
  onViewModeChange,
}: BoardFiltersBarProps): ReactNode => {
  const { t } = useTranslation(['board', 'common']);

  return (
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
              onSearchChange(e.target.value);
            }}
            placeholder={t('board:searchPlaceholder')}
            className="h-9 pl-10 text-body-sm"
          />
        </div>

        <div className="w-40">
          <Select
            size="sm"
            ariaLabel={t('board:allPriorities')}
            value={priorityFilter}
            onValueChange={(val) => {
              onPriorityChange(val as TaskPriority | 'all');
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
            onValueChange={onAssigneeChange}
            options={[
              { value: 'all', label: t('board:allAssignees') },
              { value: 'unassigned', label: t('board:unassigned') },
              ...members.map((m) => ({ value: m.id, label: m.fullName })),
            ]}
          />
        </div>
      </div>

      <SegmentedControl
        layoutId="board-view-mode"
        ariaLabel={t('board:title')}
        value={viewMode}
        onChange={onViewModeChange}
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
  );
};
