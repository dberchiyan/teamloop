import { TASK_TYPES, type TaskResponse } from '@teamloop/contracts';

const STORY_ACCENT_SLOTS = 6;
const HASH_PRIME = 31;

export interface StoryAccentStyle {
  readonly slot: number;
}

const makeAccentStyle = (slot: number): StoryAccentStyle => ({
  slot: ((slot % STORY_ACCENT_SLOTS) + STORY_ACCENT_SLOTS) % STORY_ACCENT_SLOTS,
});

const hashId = (id: string): number => {
  let acc = 0;
  for (let i = 0; i < id.length; i += 1) {
    acc = (acc * HASH_PRIME + id.charCodeAt(i)) % STORY_ACCENT_SLOTS;
  }
  return acc;
};

/**
 * Assigns each Story on the board a stable, collision-free OKLCH accent slot (0..5)
 * ordered by creation time so existing stories preserve their color when new ones are added.
 */
export const buildStoryAccentMap = (tasks: readonly TaskResponse[]): ReadonlyMap<string, StoryAccentStyle> => {
  const stories = tasks
    .filter((item) => item.type === TASK_TYPES.STORY)
    .toSorted((a, b) => {
      const timeCmp = a.createdAt.localeCompare(b.createdAt);
      return timeCmp !== 0 ? timeCmp : a.id.localeCompare(b.id);
    });

  const map = new Map<string, StoryAccentStyle>();
  stories.forEach((story, index) => {
    map.set(story.id, makeAccentStyle(index));
  });
  return map;
};

/** Resolves the accent slot for a Story or a child Task linked to a Story. */
export const getTaskStoryAccent = (
  task: TaskResponse,
  accentMap: ReadonlyMap<string, StoryAccentStyle>,
): StoryAccentStyle | null => {
  const storyId = task.type === TASK_TYPES.STORY ? task.id : task.parentId;
  if (!storyId) {
    return null;
  }
  return accentMap.get(storyId) ?? makeAccentStyle(hashId(storyId));
};

/** Resolves the Story family ID shared by a Story and all of its child Tasks. */
export const getTaskStoryFamilyId = (task: TaskResponse): string | null =>
  task.type === TASK_TYPES.STORY ? task.id : task.parentId;
