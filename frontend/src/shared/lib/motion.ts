const EXPO_X1 = 0.16;
const EXPO_Y1 = 1;
const EXPO_X2 = 0.3;
const EXPO_Y2 = 1;
const POWER_X1 = 0.22;
const POWER_Y1 = 1;
const POWER_X2 = 0.36;
const POWER_Y2 = 1;
const PILL_STIFFNESS = 420;
const PILL_DAMPING = 34;
const PILL_MASS = 0.9;
const SNAP_STIFFNESS = 380;
const SNAP_DAMPING = 24;
const SNAP_MASS = 0.8;
const DURATION_FAST = 0.2;
const DURATION_BASE = 0.32;
const DURATION_CARD = 0.45;
const DURATION_DRAWER = 0.42;
const DURATION_THEME_MS = 450;
const STAGGER_WORD = 0.03;
const STAGGER_CARD = 0.05;
const STAGGER_ROW = 0.035;

/** MOT-2: Talmo Studio motion choreography timing & cubic-bezier constants. */
export const MOTION = {
  EASE_OUT_EXPO: [EXPO_X1, EXPO_Y1, EXPO_X2, EXPO_Y2] as const,
  EASE_OUT_POWER: [POWER_X1, POWER_Y1, POWER_X2, POWER_Y2] as const,
  EASE_SPRING_PILL: { type: 'spring' as const, stiffness: PILL_STIFFNESS, damping: PILL_DAMPING, mass: PILL_MASS },
  EASE_SPRING_SNAP: { type: 'spring' as const, stiffness: SNAP_STIFFNESS, damping: SNAP_DAMPING, mass: SNAP_MASS },
  DURATION_FAST,
  DURATION_BASE,
  DURATION_CARD,
  DURATION_DRAWER,
  DURATION_THEME_MS,
  STAGGER_WORD,
  STAGGER_CARD,
  STAGGER_ROW,
} as const;
