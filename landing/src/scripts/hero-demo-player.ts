import { BEATS, findChapterStart, getBeatProgress, resolveState, type SceneState } from '@/scripts/hero-demo-beats';
import { type LayoutElements, measureScene } from '@/scripts/hero-demo-layout';

interface PlayerElements extends LayoutElements {
  readonly stage: HTMLElement;
  readonly cursorRing: HTMLElement;
  readonly title: HTMLElement;
  readonly toggle: HTMLButtonElement;
  readonly columns: readonly HTMLElement[];
  readonly counts: readonly HTMLElement[];
  readonly chapters: readonly HTMLButtonElement[];
  readonly captions: readonly HTMLElement[];
}

const TYPE_INTERVAL_MS = 38;
const AUTOPLAY_VISIBLE_RATIO = 0.3;
const CLICK_RIPPLE_MS = 480;
const CLICK_RIPPLE_FRAMES: Keyframe[] = [
  { transform: 'scale(0.35)', opacity: 0.85 },
  { transform: 'scale(1.9)', opacity: 0 },
];
const NOT_STARTED = -1;

const mapByData = (elements: Iterable<HTMLElement>, key: string): ReadonlyMap<string, HTMLElement> => {
  const map = new Map<string, HTMLElement>();
  for (const element of elements) {
    const name = element.dataset[key];
    if (name) {
      map.set(name, element);
    }
  }
  return map;
};

const collectElements = (stage: HTMLElement): PlayerElements | undefined => {
  const one = (selector: string): HTMLElement | null => stage.querySelector<HTMLElement>(selector);
  const all = (selector: string): HTMLElement[] => [...stage.querySelectorAll<HTMLElement>(selector)];

  const viewport = one('[data-demo-viewport]');
  const track = one('[data-demo-track]');
  const card = one('[data-demo-card]');
  const drawer = one('[data-demo-drawer]');
  const cursorRing = one('[data-demo-ring]');
  const title = one('[data-demo-title]');
  const toggle = stage.querySelector<HTMLButtonElement>('[data-demo-toggle]');
  if (!viewport || !track || !card || !drawer || !cursorRing || !title || !toggle) {
    return undefined;
  }

  return {
    stage,
    viewport,
    track,
    card,
    drawer,
    cursorRing,
    title,
    toggle,
    slots: mapByData(all('[data-slot]'), 'slot'),
    cursorTargets: mapByData(all('[data-cursor]'), 'cursor'),
    columns: all('[data-col]'),
    counts: all('[data-count]'),
    chapters: [...stage.querySelectorAll<HTMLButtonElement>('[data-demo-chapter]')],
    captions: all('[data-demo-caption]'),
  };
};

/** Drives the hero demo like a video: a beat timeline sets scene state, CSS transitions perform the motion. */
class HeroDemoPlayer {
  private readonly elements: PlayerElements;
  private readonly fullTitle: string;
  private readonly isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private beatIndex = NOT_STARTED;
  private state: SceneState = resolveState(NOT_STARTED);
  private isUserPaused = false;
  private isOnScreen = false;
  private beatTimer: number | undefined;
  private typeTimer: number | undefined;

  constructor(elements: PlayerElements) {
    this.elements = elements;
    this.fullTitle = (elements.title.textContent ?? '').trim();
  }

  /** Reduced motion opens on the finished story and stays paused until the visitor presses play (LD-38). */
  start(): void {
    const { stage, viewport, toggle, chapters } = this.elements;
    stage.classList.add('is-live');
    if (this.isReducedMotion) {
      this.isUserPaused = true;
      this.beatIndex = BEATS.length - 1;
    }
    this.enterBeat(this.beatIndex, false);

    toggle.addEventListener('click', () => {
      this.isUserPaused = !this.isUserPaused;
      this.syncPlayback();
    });
    chapters.forEach((button, chapter) => {
      button.addEventListener('click', () => {
        this.enterBeat(findChapterStart(chapter), false);
      });
    });
    document.addEventListener('visibilitychange', () => {
      this.syncPlayback();
    });
    new ResizeObserver(() => {
      this.applyGeometry();
    }).observe(viewport);
    new IntersectionObserver(
      ([entry]) => {
        this.isOnScreen = entry?.isIntersecting ?? false;
        this.syncPlayback();
      },
      { threshold: AUTOPLAY_VISIBLE_RATIO },
    ).observe(stage);
  }

  private get isPlaying(): boolean {
    return !this.isUserPaused && this.isOnScreen && !document.hidden;
  }

  /** Resuming moves straight to the next beat because the paused beat already finished its transitions. */
  private syncPlayback(): void {
    const { stage, toggle } = this.elements;
    const label = this.isUserPaused ? toggle.dataset.labelPlay : toggle.dataset.labelPause;
    toggle.setAttribute('aria-label', label ?? '');
    stage.classList.toggle('is-user-paused', this.isUserPaused);
    stage.classList.toggle('is-idle', !this.isPlaying);

    const isWaiting = this.beatTimer === undefined;
    if (this.isPlaying && isWaiting) {
      this.enterBeat((this.beatIndex + 1) % BEATS.length, true);
    }
    if (!this.isPlaying) {
      this.clearBeatTimer();
    }
  }

  private clearBeatTimer(): void {
    window.clearTimeout(this.beatTimer);
    this.beatTimer = undefined;
  }

  private enterBeat(beatIndex: number, isSequential: boolean): void {
    const wasTyped = this.state.isTyped;
    this.beatIndex = beatIndex;
    this.state = resolveState(beatIndex);
    this.clearBeatTimer();

    this.renderState();
    this.renderTitle(wasTyped, isSequential);
    this.applyGeometry();
    this.renderProgress();

    const beat = BEATS[beatIndex];
    if (beat?.hasClick && isSequential && !this.isReducedMotion) {
      this.elements.cursorRing.animate(CLICK_RIPPLE_FRAMES, { duration: CLICK_RIPPLE_MS, easing: 'ease-out' });
    }
    if (this.isPlaying) {
      this.beatTimer = window.setTimeout(() => {
        this.enterBeat((this.beatIndex + 1) % BEATS.length, true);
      }, beat?.holdMs ?? 0);
    }
  }

  private renderState(): void {
    const { stage, slots, columns, counts } = this.elements;
    const { state } = this;
    const hasCard = state.card !== 'hidden';

    stage.dataset.card = state.card;
    stage.dataset.slot = state.slot;
    stage.dataset.cursor = state.cursor;
    stage.dataset.checks = String(state.checks);
    stage.classList.toggle('is-lifted', state.isLifted);
    stage.classList.toggle('is-menu', state.isMenuOpen);
    stage.classList.toggle('is-assigned', state.isAssigned);
    stage.classList.toggle('is-drawer', state.isDrawerOpen);
    stage.classList.toggle('has-comment', state.hasComment);
    stage.classList.toggle('is-shipped', state.isShipped);

    for (const [name, slot] of slots) {
      slot.classList.toggle('is-occupied', hasCard && name === state.slot);
    }
    for (const column of columns) {
      column.classList.toggle('is-home', hasCard && column.dataset.col === state.slot);
    }
    for (const count of counts) {
      const base = Number(count.dataset.base ?? 0);
      count.textContent = String(base + (hasCard && count.dataset.count === state.slot ? 1 : 0));
    }
  }

  /** Types the title only when the demo reaches that beat by playing, so seeking never replays the effect. */
  private renderTitle(wasTyped: boolean, isSequential: boolean): void {
    const { title } = this.elements;
    window.clearInterval(this.typeTimer);
    if (!this.state.isTyped) {
      title.textContent = '';
      return;
    }
    if (wasTyped || !isSequential || this.isReducedMotion) {
      title.textContent = this.fullTitle;
      return;
    }

    let typedChars = 0;
    this.typeTimer = window.setInterval(() => {
      typedChars += 1;
      title.textContent = this.fullTitle.slice(0, typedChars);
      if (typedChars >= this.fullTitle.length) {
        window.clearInterval(this.typeTimer);
      }
    }, TYPE_INTERVAL_MS);
  }

  private applyGeometry(): void {
    const geometry = measureScene(this.elements, this.state);
    if (!geometry) {
      return;
    }
    const { style } = this.elements.viewport;
    style.setProperty('--card-x', `${geometry.cardX}px`);
    style.setProperty('--card-y', `${geometry.cardY}px`);
    style.setProperty('--card-w', `${geometry.cardWidth}px`);
    style.setProperty('--cam-x', `${geometry.cameraX}px`);
    style.setProperty('--cur-x', `${geometry.cursorX}px`);
    style.setProperty('--cur-y', `${geometry.cursorY}px`);
  }

  /** Snaps every chapter bar to its start value, then lets the active one run for exactly this beat's length. */
  private renderProgress(): void {
    const { chapters, captions } = this.elements;
    const progress = getBeatProgress(this.beatIndex);

    chapters.forEach((button, chapter) => {
      const isCurrent = chapter === progress.chapter;
      const settled = chapter < progress.chapter ? 1 : 0;
      button.style.setProperty('--fill-ms', '0ms');
      button.style.setProperty('--fill', String(isCurrent ? progress.from : settled));
      button.setAttribute('aria-current', isCurrent ? 'step' : 'false');
      captions[chapter]?.classList.toggle('is-active', isCurrent);
    });

    const active = chapters[progress.chapter];
    if (!active || !this.isPlaying) {
      return;
    }
    // Reading layout commits the snapped value so the next write starts a transition instead of merging with it.
    void active.offsetWidth;
    active.style.setProperty('--fill-ms', `${progress.holdMs}ms`);
    active.style.setProperty('--fill', String(progress.to));
  }
}

/** Boots the hero demo player when its stage exists on the page. */
export const initHeroDemoPlayer = (): void => {
  const stage = document.querySelector<HTMLElement>('[data-demo-stage]');
  const elements = stage ? collectElements(stage) : undefined;
  if (elements) {
    new HeroDemoPlayer(elements).start();
  }
};
