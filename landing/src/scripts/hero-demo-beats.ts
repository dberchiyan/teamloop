export type ColumnId = 'backlog' | 'todo' | 'progress' | 'review' | 'done';

export type CardPhase = 'hidden' | 'draft' | 'ready';

export type CursorTarget = 'rest' | 'new' | 'card' | 'avatar' | 'member' | 'check-1' | 'check-2' | 'check-3' | 'status';

export interface SceneState {
  readonly card: CardPhase;
  readonly slot: ColumnId;
  readonly cursor: CursorTarget;
  readonly checks: number;
  readonly isTyped: boolean;
  readonly isLifted: boolean;
  readonly isMenuOpen: boolean;
  readonly isAssigned: boolean;
  readonly isDrawerOpen: boolean;
  readonly hasComment: boolean;
  readonly isShipped: boolean;
}

export interface Beat {
  readonly chapter: number;
  readonly holdMs: number;
  readonly hasClick?: boolean;
  readonly patch: Partial<SceneState>;
}

export interface BeatProgress {
  readonly chapter: number;
  readonly from: number;
  readonly to: number;
  readonly holdMs: number;
}

const CREATE = 0;
const ASSIGN = 1;
const MOVE = 2;
const REVIEW = 3;
const SHIP = 4;

const INITIAL_STATE: SceneState = {
  card: 'hidden',
  slot: 'todo',
  cursor: 'rest',
  checks: 0,
  isTyped: false,
  isLifted: false,
  isMenuOpen: false,
  isAssigned: false,
  isDrawerOpen: false,
  hasComment: false,
  isShipped: false,
};

export const BEATS: readonly Beat[] = [
  { chapter: CREATE, holdMs: 620, patch: { cursor: 'new' } },
  { chapter: CREATE, holdMs: 380, hasClick: true, patch: { card: 'draft' } },
  { chapter: CREATE, holdMs: 760, patch: { isTyped: true } },
  { chapter: CREATE, holdMs: 520, patch: { card: 'ready' } },

  { chapter: ASSIGN, holdMs: 500, patch: { cursor: 'avatar' } },
  { chapter: ASSIGN, holdMs: 400, hasClick: true, patch: { isMenuOpen: true } },
  { chapter: ASSIGN, holdMs: 400, patch: { cursor: 'member' } },
  { chapter: ASSIGN, holdMs: 640, hasClick: true, patch: { isMenuOpen: false, isAssigned: true } },

  { chapter: MOVE, holdMs: 420, patch: { cursor: 'card' } },
  { chapter: MOVE, holdMs: 280, hasClick: true, patch: { isLifted: true } },
  { chapter: MOVE, holdMs: 760, patch: { slot: 'progress' } },
  { chapter: MOVE, holdMs: 600, patch: { isLifted: false } },

  { chapter: REVIEW, holdMs: 700, hasClick: true, patch: { isDrawerOpen: true } },
  { chapter: REVIEW, holdMs: 400, patch: { cursor: 'check-1' } },
  { chapter: REVIEW, holdMs: 220, hasClick: true, patch: { checks: 1 } },
  { chapter: REVIEW, holdMs: 300, patch: { cursor: 'check-2' } },
  { chapter: REVIEW, holdMs: 220, hasClick: true, patch: { checks: 2 } },
  { chapter: REVIEW, holdMs: 300, patch: { cursor: 'check-3' } },
  { chapter: REVIEW, holdMs: 380, hasClick: true, patch: { checks: 3 } },
  { chapter: REVIEW, holdMs: 440, patch: { cursor: 'status' } },
  { chapter: REVIEW, holdMs: 780, hasClick: true, patch: { slot: 'review' } },
  { chapter: REVIEW, holdMs: 1000, patch: { hasComment: true } },

  { chapter: SHIP, holdMs: 640, patch: { isDrawerOpen: false, cursor: 'card' } },
  { chapter: SHIP, holdMs: 280, hasClick: true, patch: { isLifted: true } },
  { chapter: SHIP, holdMs: 760, patch: { slot: 'done' } },
  { chapter: SHIP, holdMs: 2800, patch: { isLifted: false, isShipped: true, cursor: 'rest' } },
];

/** Folds every patch up to the beat so any moment of the demo can be shown directly when seeking. */
export const resolveState = (beatIndex: number): SceneState =>
  BEATS.slice(0, beatIndex + 1).reduce<SceneState>((state, beat) => ({ ...state, ...beat.patch }), INITIAL_STATE);

/** Returns the first beat of a chapter, the point a chapter button seeks to. */
export const findChapterStart = (chapter: number): number =>
  Math.max(
    0,
    BEATS.findIndex((beat) => beat.chapter === chapter),
  );

/** Reports how far through its chapter a beat starts and ends, as 0..1 fractions for the chapter progress bar. */
export const getBeatProgress = (beatIndex: number): BeatProgress => {
  const current = BEATS[beatIndex];
  if (!current) {
    return { chapter: CREATE, from: 0, to: 0, holdMs: 0 };
  }

  let chapterMs = 0;
  let elapsedMs = 0;
  BEATS.forEach((beat, index) => {
    if (beat.chapter !== current.chapter) {
      return;
    }
    chapterMs += beat.holdMs;
    if (index < beatIndex) {
      elapsedMs += beat.holdMs;
    }
  });

  return {
    chapter: current.chapter,
    from: elapsedMs / chapterMs,
    to: (elapsedMs + current.holdMs) / chapterMs,
    holdMs: current.holdMs,
  };
};
