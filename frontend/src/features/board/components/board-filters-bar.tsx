import {
  type MemberSummary,
  TASK_PRIORITY_VALUES,
  TASK_TYPES,
  type TaskPriority,
  type TaskResponse,
  type TaskType,
} from '@teamloop/contracts';
import { BookOpen, CheckSquare, Columns3, List, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Input } from '@/shared/ui/input';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { Select } from '@/shared/ui/select';

import type { BoardViewMode } from '../lib/board-params';
import type { StoryAccentStyle } from '../lib/story-accent';
import { StoryFilterPopover } from './story-filter-popover';

export type { BoardViewMode };

export interface BoardFiltersBarProps {
  readonly members: readonly MemberSummary[];
  readonly allTasks: readonly TaskResponse[];
  readonly storyAccentMap: ReadonlyMap<string, StoryAccentStyle>;
  readonly search: string;
  readonly storyFocus: string;
  readonly typeFilter: TaskType | 'all';
  readonly priorityFilter: TaskPriority | 'all';
  readonly assigneeFilter: string;
  readonly viewMode: BoardViewMode;
  readonly onSearchChange: (value: string) => void;
  readonly onStoryFocusChange: (value: string) => void;
  readonly onHoverStory: (storyId: string | null) => void;
  readonly onTypeChange: (value: TaskType | 'all') => void;
  readonly onPriorityChange: (value: TaskPriority | 'all') => void;
  readonly onAssigneeChange: (value: string) => void;
  readonly onViewModeChange: (value: BoardViewMode) => void;
}

/** Search, searchable Story filter, type/priority/assignee filters, and Board/List mode switch. */
export const BoardFiltersBar = ({
  members,
  allTasks,
  storyAccentMap,
  search,
  storyFocus,
  typeFilter,
  priorityFilter,
  assigneeFilter,
  viewMode,
  onSearchChange,
  onStoryFocusChange,
  onHoverStory,
  onTypeChange,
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

        <StoryFilterPopover
          allTasks={allTasks}
          storyAccentMap={storyAccentMap}
          selectedFocus={storyFocus}
          onSelectFocus={onStoryFocusChange}
          onHoverStory={onHoverStory}
        />

        <div className="w-36">
          <Select
            size="sm"
            ariaLabel={t('board:allTypes')}
            value={typeFilter}
            onValueChange={(val) => {
              onTypeChange(val as TaskType | 'all');
            }}
            options={[
              { value: 'all', label: t('board:allTypes') },
              {
                value: TASK_TYPES.STORY,
                label: t('board:filterStories'),
                icon: <BookOpen className="h-3.5 w-3.5 text-info" strokeWidth={1.9} aria-hidden="true" />,
              },
              {
                value: TASK_TYPES.TASK,
                label: t('board:filterTasks'),
                icon: <CheckSquare className="h-3.5 w-3.5 text-muted" strokeWidth={1.9} aria-hidden="true" />,
              },
            ]}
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
