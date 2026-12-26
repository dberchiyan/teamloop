import { type ProductTaskStats, TASK_STATUSES, type TaskStatus } from '@teamloop/contracts';

const THOUSAND = 1_000;
const TEN_THOUSAND = 10_000;
const MILLION = 1_000_000;
const PERCENT_SCALE = 100;
const TENTHS_SCALE = 10;

export const PIPELINE_STAGE_ORDER: readonly TaskStatus[] = [
  TASK_STATUSES.DONE,
  TASK_STATUSES.IN_REVIEW,
  TASK_STATUSES.IN_PROGRESS,
  TASK_STATUSES.TODO,
  TASK_STATUSES.BACKLOG,
];

export interface PipelineSegment {
  readonly status: TaskStatus;
  readonly count: number;
  readonly percent: number;
  readonly isSubOnePercent: boolean;
}

export interface ProductPipelineSummary {
  readonly total: number;
  readonly open: number;
  readonly done: number;
  readonly completionPercent: number;
  readonly segments: readonly PipelineSegment[];
}

/** Formats large task counts cleanly (e.g. 42, 1.2k, 14k) so multi-hundred-task cards never wrap or overflow. */
export const formatCompactCount = (count: number): string => {
  const safe = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  if (safe < THOUSAND) {
    return String(safe);
  }
  if (safe < TEN_THOUSAND) {
    const rounded = Math.round((safe / THOUSAND) * TENTHS_SCALE) / TENTHS_SCALE;
    if (rounded >= TEN_THOUSAND / THOUSAND) {
      return `${Math.round(rounded)}k`;
    }
    return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}k`;
  }
  if (safe < MILLION) {
    const roundedK = Math.round(safe / THOUSAND);
    if (roundedK >= THOUSAND) {
      return '1M';
    }
    return `${roundedK}k`;
  }
  const roundedM = Math.round((safe / MILLION) * TENTHS_SCALE) / TENTHS_SCALE;
  return `${roundedM % 1 === 0 ? roundedM.toFixed(0) : roundedM.toFixed(1)}M`;
};

/** Computes proportional stage breakdown in delivery-forward order (Done -> Review -> In Progress -> To Do -> Backlog). */
export const buildProductPipeline = (stats: ProductTaskStats): ProductPipelineSummary => {
  const counts: Record<TaskStatus, number> = {
    [TASK_STATUSES.DONE]: Math.max(0, stats.done),
    [TASK_STATUSES.IN_REVIEW]: Math.max(0, stats.inReview),
    [TASK_STATUSES.IN_PROGRESS]: Math.max(0, stats.inProgress),
    [TASK_STATUSES.TODO]: Math.max(0, stats.todo),
    [TASK_STATUSES.BACKLOG]: Math.max(0, stats.backlog),
  };

  const stageSum =
    counts[TASK_STATUSES.DONE] +
    counts[TASK_STATUSES.IN_REVIEW] +
    counts[TASK_STATUSES.IN_PROGRESS] +
    counts[TASK_STATUSES.TODO] +
    counts[TASK_STATUSES.BACKLOG];

  const total = Math.max(Math.max(0, stats.total), stageSum);
  const done = counts[TASK_STATUSES.DONE];
  const open = Math.max(0, total - done);
  const completionPercent = total > 0 ? Math.round((done / total) * PERCENT_SCALE) : 0;

  const segments: PipelineSegment[] = PIPELINE_STAGE_ORDER.map((status) => {
    const count = counts[status];
    const percent = total > 0 ? Math.round((count / total) * PERCENT_SCALE) : 0;
    return {
      status,
      count,
      percent,
      isSubOnePercent: count > 0 && percent === 0,
    };
  });

  return {
    total,
    open,
    done,
    completionPercent,
    segments,
  };
};
