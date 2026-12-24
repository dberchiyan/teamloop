import { TASK_TYPES, type TaskResponse } from '@teamloop/contracts';
import { BookOpen, Layers } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/shared/lib/cn';

import { ALL_STORIES_FOCUS, STANDALONE_TASKS_FOCUS } from '../lib/board-params';
import { getTaskStoryAccent, type StoryAccentStyle } from '../lib/story-accent';

export { ALL_STORIES_FOCUS, STANDALONE_TASKS_FOCUS };

export interface StoryFocusBarProps {
  readonly allTasks: readonly TaskResponse[];
  readonly storyAccentMap: ReadonlyMap<string, StoryAccentStyle>;
  readonly selectedFocus: string;
  readonly onSelectFocus: (focus: string) => void;
  readonly onHoverStory: (storyId: string | null) => void;
}

/**
 * Compact interactive Story focus bar shown above the board when a product has at least one Story.
 * Hovering a Story chip spotlights the Story and all its linked tasks across all 5 columns;
 * clicking filters the board to that Story family (or toggles back to All).
 */
export const StoryFocusBar = ({
  allTasks,
  storyAccentMap,
  selectedFocus,
  onSelectFocus,
  onHoverStory,
}: StoryFocusBarProps): ReactNode => {
  const { t } = useTranslation('board');

  const stories = allTasks
    .filter((item) => item.type === TASK_TYPES.STORY)
    .toSorted((a, b) => {
      const timeCmp = a.createdAt.localeCompare(b.createdAt);
      return timeCmp !== 0 ? timeCmp : a.id.localeCompare(b.id);
    });

  if (stories.length === 0) {
    return null;
  }

  const standaloneCount = allTasks.filter((item) => item.type === TASK_TYPES.TASK && item.parentId === null).length;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 pr-1 text-micro font-bold uppercase tracking-wider text-muted">
        <BookOpen className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        {t('storyStripHeading')}
      </span>

      <div role="radiogroup" aria-label={t('storyStripLabel')} className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          role="radio"
          aria-checked={selectedFocus === ALL_STORIES_FOCUS}
          onClick={() => {
            onSelectFocus(ALL_STORIES_FOCUS);
          }}
          className={cn(
            'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-caption font-semibold transition-all',
            selectedFocus === ALL_STORIES_FOCUS
              ? 'bg-brand text-brand-ink shadow-task'
              : 'bg-raised text-fg app-hairline hover:app-hairline-2',
          )}
        >
          <span>{t('storyStripAll')}</span>
          <span
            className={cn(
              'rounded-pill px-1.5 py-0.5 text-micro font-bold',
              selectedFocus === ALL_STORIES_FOCUS ? 'bg-white/15 text-brand-ink' : 'bg-surface-2 text-muted',
            )}
          >
            {allTasks.length}
          </span>
        </button>

        {stories.map((story) => {
          const isSelected = selectedFocus === story.id;
          const accent = getTaskStoryAccent(story, storyAccentMap);

          return (
            <button
              key={story.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              data-story-slot={accent?.slot}
              onMouseEnter={() => {
                onHoverStory(story.id);
              }}
              onMouseLeave={() => {
                onHoverStory(null);
              }}
              onClick={() => {
                onSelectFocus(isSelected ? ALL_STORIES_FOCUS : story.id);
              }}
              className={cn(
                'inline-flex h-8 max-w-[18rem] cursor-pointer items-center gap-1.5 rounded-pill px-3 text-caption font-semibold transition-all',
                isSelected
                  ? 'bg-ink-card text-ink-card-fg shadow-task'
                  : 'bg-raised text-fg app-hairline hover:app-hairline-2',
              )}
            >
              <span
                aria-hidden="true"
                className={cn('h-2 w-2 shrink-0 rounded-full', isSelected ? 'app-story-dot-bright' : 'app-story-dot')}
              />
              <span className={cn('shrink-0 font-bold', isSelected ? 'app-story-fg-bright' : 'app-story-fg')}>
                {story.key}
              </span>
              <span className="truncate">{story.title}</span>
              <span
                className={cn(
                  'inline-flex shrink-0 items-center gap-0.5 rounded-pill px-1.5 py-0.5 text-micro font-bold',
                  isSelected ? 'bg-white/10 text-ink-card-fg' : 'bg-surface-2 text-muted',
                )}
              >
                <Layers className="h-2.5 w-2.5" strokeWidth={2} aria-hidden="true" />
                {story.childDone}/{story.childTotal}
              </span>
            </button>
          );
        })}

        {standaloneCount > 0 ? (
          <button
            type="button"
            role="radio"
            aria-checked={selectedFocus === STANDALONE_TASKS_FOCUS}
            onClick={() => {
              onSelectFocus(selectedFocus === STANDALONE_TASKS_FOCUS ? ALL_STORIES_FOCUS : STANDALONE_TASKS_FOCUS);
            }}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-caption font-semibold transition-all',
              selectedFocus === STANDALONE_TASKS_FOCUS
                ? 'bg-brand text-brand-ink shadow-task'
                : 'bg-raised text-muted app-hairline hover:text-fg hover:app-hairline-2',
            )}
          >
            <span>{t('storyStripStandalone')}</span>
            <span
              className={cn(
                'rounded-pill px-1.5 py-0.5 text-micro font-bold',
                selectedFocus === STANDALONE_TASKS_FOCUS ? 'bg-white/15 text-brand-ink' : 'bg-surface-2 text-muted',
              )}
            >
              {standaloneCount}
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
};
