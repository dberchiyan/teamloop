export interface PositionUpdate {
  readonly id: string;
  readonly position: number;
}

/** Pure helper that inserts or moves a task ID into a clamped index within a column. */
export const reorderColumnIds = (
  orderedIds: readonly string[],
  movingId: string,
  targetIndex: number,
): readonly string[] => {
  const withoutMoving = orderedIds.filter((id) => id !== movingId);
  const clampedIndex = Math.max(0, Math.min(targetIndex, withoutMoving.length));
  return [...withoutMoving.slice(0, clampedIndex), movingId, ...withoutMoving.slice(clampedIndex)];
};

/** Pure helper returning only items whose sequential 0-based position changed. */
export const diffPositionUpdates = (
  currentPositions: ReadonlyMap<string, number>,
  nextOrderedIds: readonly string[],
): readonly PositionUpdate[] => {
  const updates: PositionUpdate[] = [];
  for (let index = 0; index < nextOrderedIds.length; index += 1) {
    const id = nextOrderedIds[index];
    if (id !== undefined && currentPositions.get(id) !== index) {
      updates.push({ id, position: index });
    }
  }
  return updates;
};
