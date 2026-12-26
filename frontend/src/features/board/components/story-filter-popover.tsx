import { TASK_TYPES, type TaskResponse } from '@teamloop/contracts';
import { BookOpen, Check, ChevronDown, Layers, Search, X } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/shared/lib/cn';

import { ALL_STORIES_FOCUS, STANDALONE_TASKS_FOCUS } from '../lib/board-params';
import { getTaskStoryAccent, type StoryAccentStyle } from '../lib/story-accent';

export interface StoryFilterPopoverProps {
  readonly allTasks: readonly TaskResponse[];
  readonly storyAccentMap: ReadonlyMap<string, StoryAccentStyle>;
  readonly selectedFocus: string;
  readonly onSelectFocus: (focus: string) => void;
  readonly onHoverStory: (storyId: string | null) => void;
  readonly className?: string;
}

/**
 * Scalable searchable Story filter popover built for boards with 1 to 500+ stories.
 * Combines instant key/title search, scrollable story rows with progress badges,
 * live cross-column hover spotlight, and a 1-click clear button when filtered.
 */
export const StoryFilterPopover = ({
  allTasks,
  storyAccentMap,
  selectedFocus,
  onSelectFocus,
  onHoverStory,
  className,
}: StoryFilterPopoverProps): ReactNode => {
  const { t } = useTranslation('board');
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const stories = allTasks
    .filter((item) => item.type === TASK_TYPES.STORY)
    .toSorted((a, b) => {
      const timeCmp = a.createdAt.localeCompare(b.createdAt);
      return timeCmp !== 0 ? timeCmp : a.id.localeCompare(b.id);
    });

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    searchInputRef.current?.focus();

    const handlePointerDown = (event: MouseEvent): void => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setQuery('');
        onHoverStory(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setQuery('');
        onHoverStory(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onHoverStory]);

  if (stories.length === 0) {
    return null;
  }

  const standaloneCount = allTasks.filter((item) => item.type === TASK_TYPES.TASK && item.parentId === null).length;
  const activeStory = stories.find((story) => story.id === selectedFocus);
  const activeStoryAccent = activeStory ? getTaskStoryAccent(activeStory, storyAccentMap) : null;
  const isFiltered = selectedFocus !== ALL_STORIES_FOCUS;

  const trimmedQuery = query.trim().toLowerCase();
  const matchingStories =
    trimmedQuery.length === 0
      ? stories
      : stories.filter(
          (story) => story.key.toLowerCase().includes(trimmedQuery) || story.title.toLowerCase().includes(trimmedQuery),
        );

  const closeMenu = (): void => {
    setIsOpen(false);
    setQuery('');
    onHoverStory(null);
  };

  const handleSelect = (nextFocus: string): void => {
    onSelectFocus(nextFocus);
    closeMenu();
  };

  return (
    <div ref={rootRef} className={cn('relative flex min-w-0 items-center gap-1', className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={t('storyStripLabel')}
        data-story-slot={activeStoryAccent?.slot}
        onClick={() => {
          setIsOpen((prev) => {
            if (prev) {
              setQuery('');
              onHoverStory(null);
            }
            return !prev;
          });
        }}
        className={cn(
          'inline-flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-[12px] px-3.5 text-body-sm font-semibold shadow-task transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand sm:flex-initial sm:max-w-[16rem]',
          activeStory
            ? 'bg-ink-card text-ink-card-fg'
            : selectedFocus === STANDALONE_TASKS_FOCUS
              ? 'bg-brand text-brand-ink'
              : 'bg-raised text-fg app-hairline-2 hover:bg-surface-2',
        )}
      >
        {activeStory ? (
          <>
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full app-story-dot-bright" />
            <span className="shrink-0 font-bold app-story-fg-bright">{activeStory.key}</span>
            <span className="truncate">{activeStory.title}</span>
            <span className="shrink-0 rounded-pill bg-white/10 px-1.5 py-0.5 text-micro font-bold text-ink-card-fg">
              {activeStory.childDone}/{activeStory.childTotal}
            </span>
          </>
        ) : selectedFocus === STANDALONE_TASKS_FOCUS ? (
          <>
            <BookOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
            <span className="truncate">{t('storyStripStandalone')}</span>
          </>
        ) : (
          <>
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={1.9} aria-hidden="true" />
            <span className="truncate">{t('storyFilterAll', { count: stories.length })}</span>
          </>
        )}
        <ChevronDown
          className={cn(
            'ml-auto h-3.5 w-3.5 shrink-0 transition-transform duration-150',
            isOpen && 'rotate-180',
            activeStory
              ? 'text-ink-card-muted'
              : selectedFocus === STANDALONE_TASKS_FOCUS
                ? 'text-brand-ink/80'
                : 'text-muted',
          )}
          strokeWidth={1.9}
          aria-hidden="true"
        />
      </button>

      {isFiltered ? (
        <button
          type="button"
          aria-label={t('storyFilterClear')}
          onClick={() => {
            handleSelect(ALL_STORIES_FOCUS);
          }}
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[11px] bg-raised text-muted app-hairline-2 transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </button>
      ) : null}

      {isOpen ? (
        <div
          role="listbox"
          aria-label={t('storyStripLabel')}
          className="app-popover absolute top-full left-0 z-40 mt-1.5 w-[min(23rem,calc(100dvw-2rem))] overflow-hidden p-1.5"
        >
          <div className="relative mb-1.5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
              placeholder={t('storyFilterSearchPlaceholder', { count: stories.length })}
              aria-label={t('storyFilterSearchPlaceholder', { count: stories.length })}
              className="h-9 w-full rounded-[9px] bg-surface-2 pr-8 pl-8.5 text-body-sm font-medium text-fg placeholder:text-muted outline-none app-hairline focus-visible:ring-2 focus-visible:ring-brand"
            />
            {query.length > 0 ? (
              <button
                type="button"
                aria-label={t('storyFilterClear')}
                onClick={() => {
                  setQuery('');
                  searchInputRef.current?.focus();
                }}
                className="absolute top-1/2 right-2 inline-flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted hover:text-fg"
              >
                <X className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {trimmedQuery.length === 0 ? (
            <div className="mb-1.5 space-y-0.5 border-b border-line pb-1.5">
              <button
                type="button"
                role="option"
                aria-selected={selectedFocus === ALL_STORIES_FOCUS}
                onClick={() => {
                  handleSelect(ALL_STORIES_FOCUS);
                }}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-left text-body-sm font-semibold transition-colors',
                  selectedFocus === ALL_STORIES_FOCUS ? 'bg-surface-2 text-fg' : 'text-fg hover:bg-surface-2/80',
                )}
              >
                <span className="truncate">{t('storyStripAll')}</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="rounded-pill bg-surface-3 px-1.5 py-0.5 text-micro font-bold text-muted">
                    {allTasks.length}
                  </span>
                  {selectedFocus === ALL_STORIES_FOCUS ? (
                    <Check className="h-3.5 w-3.5 text-fg" strokeWidth={2.2} aria-hidden="true" />
                  ) : null}
                </span>
              </button>

              {standaloneCount > 0 ? (
                <button
                  type="button"
                  role="option"
                  aria-selected={selectedFocus === STANDALONE_TASKS_FOCUS}
                  onClick={() => {
                    handleSelect(STANDALONE_TASKS_FOCUS);
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-left text-body-sm font-semibold transition-colors',
                    selectedFocus === STANDALONE_TASKS_FOCUS
                      ? 'bg-surface-2 text-fg'
                      : 'text-muted hover:bg-surface-2/80 hover:text-fg',
                  )}
                >
                  <span className="truncate">{t('storyStripStandalone')}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="rounded-pill bg-surface-3 px-1.5 py-0.5 text-micro font-bold text-muted">
                      {standaloneCount}
                    </span>
                    {selectedFocus === STANDALONE_TASKS_FOCUS ? (
                      <Check className="h-3.5 w-3.5 text-fg" strokeWidth={2.2} aria-hidden="true" />
                    ) : null}
                  </span>
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="px-2.5 py-1 text-micro font-bold uppercase tracking-wider text-muted">
            {t('storyFilterListHeading', { count: matchingStories.length })}
          </div>

          <div className="max-h-64 space-y-0.5 overflow-y-auto pr-0.5">
            {matchingStories.length === 0 ? (
              <p className="px-2.5 py-4 text-center text-caption font-medium text-muted">{t('storyFilterEmpty')}</p>
            ) : (
              matchingStories.map((story) => {
                const isSelected = selectedFocus === story.id;
                const accent = getTaskStoryAccent(story, storyAccentMap);
                const isComplete = story.childTotal > 0 && story.childDone === story.childTotal;

                return (
                  <button
                    key={story.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-story-slot={accent?.slot}
                    onMouseEnter={() => {
                      onHoverStory(story.id);
                    }}
                    onMouseLeave={() => {
                      onHoverStory(null);
                    }}
                    onClick={() => {
                      handleSelect(isSelected ? ALL_STORIES_FOCUS : story.id);
                    }}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-2 rounded-[9px] px-2.5 py-2 text-left text-body-sm font-semibold transition-colors',
                      isSelected ? 'bg-surface-2 text-fg' : 'text-fg hover:bg-surface-2/80',
                    )}
                  >
                    <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full app-story-dot" />
                    <span className="shrink-0 text-caption font-bold app-story-fg">{story.key}</span>
                    <span className="min-w-0 flex-1 truncate">{story.title}</span>
                    <span
                      className={cn(
                        'inline-flex shrink-0 items-center gap-0.5 rounded-pill px-1.5 py-0.5 text-micro font-bold',
                        isComplete ? 'bg-good-soft text-good' : 'bg-surface-3 text-muted',
                      )}
                    >
                      <Layers className="h-2.5 w-2.5" strokeWidth={2} aria-hidden="true" />
                      {story.childDone}/{story.childTotal}
                    </span>
                    {isSelected ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-fg" strokeWidth={2.2} aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
