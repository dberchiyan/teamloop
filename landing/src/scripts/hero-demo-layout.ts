import type { SceneState } from '@/scripts/hero-demo-beats';

export interface LayoutElements {
  readonly viewport: HTMLElement;
  readonly track: HTMLElement;
  readonly card: HTMLElement;
  readonly drawer: HTMLElement;
  readonly slots: ReadonlyMap<string, HTMLElement>;
  readonly cursorTargets: ReadonlyMap<string, HTMLElement>;
}

export interface SceneGeometry {
  readonly cardX: number;
  readonly cardY: number;
  readonly cardWidth: number;
  readonly cameraX: number;
  readonly cursorX: number;
  readonly cursorY: number;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

const CENTER = 0.5;
const REST_X_RATIO = 0.9;
const REST_Y_RATIO = 0.84;
const SIDE_DRAWER_MAX_RATIO = 0.6;

/** Sums layout offsets up to `root`, which ignores transforms so in-flight transitions never skew a measurement. */
const measureOffset = (element: HTMLElement, root: HTMLElement): Point => {
  let x = 0;
  let y = 0;
  let node: Element | null = element;
  while (node instanceof HTMLElement && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent;
  }
  return { x, y };
};

/** Pans the board so the column in play stays centered in the area the drawer does not cover. */
const measureCameraX = (elements: LayoutElements, state: SceneState, slotCenterX: number): number => {
  const { viewport, track, drawer } = elements;
  const viewWidth = viewport.clientWidth;
  const isSideDrawer = drawer.offsetWidth < viewWidth * SIDE_DRAWER_MAX_RATIO;
  const visibleWidth = state.isDrawerOpen && isSideDrawer ? drawer.offsetLeft : viewWidth;
  const maxCameraX = Math.max(0, track.offsetWidth - visibleWidth);
  return Math.min(maxCameraX, Math.max(0, slotCenterX - visibleWidth * CENTER));
};

/** Resolves the cursor target to viewport coordinates; card targets follow the slot the card is heading to. */
const measureCursor = (elements: LayoutElements, state: SceneState, slotOrigin: Point, cameraX: number): Point => {
  const { viewport, track, card } = elements;
  const target = elements.cursorTargets.get(state.cursor);
  if (!target) {
    return { x: viewport.clientWidth * REST_X_RATIO, y: viewport.clientHeight * REST_Y_RATIO };
  }

  const centerX = target.offsetWidth * CENTER;
  const centerY = target.offsetHeight * CENTER;
  if (card.contains(target)) {
    const inCard = measureOffset(target, card);
    return { x: slotOrigin.x + inCard.x + centerX - cameraX, y: slotOrigin.y + inCard.y + centerY };
  }

  const isOnBoard = track.contains(target);
  const origin = measureOffset(target, isOnBoard ? track : viewport);
  return { x: origin.x + centerX - (isOnBoard ? cameraX : 0), y: origin.y + centerY };
};

/** Measures where the card, camera, and cursor belong for a scene state. Reads layout only, never writes. */
export const measureScene = (elements: LayoutElements, state: SceneState): SceneGeometry | undefined => {
  const slot = elements.slots.get(state.slot);
  if (!slot) {
    return undefined;
  }

  const slotOrigin = measureOffset(slot, elements.track);
  const cameraX = measureCameraX(elements, state, slotOrigin.x + slot.offsetWidth * CENTER);
  const cursor = measureCursor(elements, state, slotOrigin, cameraX);
  return {
    cardX: slotOrigin.x,
    cardY: slotOrigin.y,
    cardWidth: slot.offsetWidth,
    cameraX,
    cursorX: cursor.x,
    cursorY: cursor.y,
  };
};
