import { type ProductTaskStats, TASK_STATUSES, type TaskStatus } from '@teamloop/contracts';
import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/shared/lib/cn';
import { MOTION } from '@/shared/lib/motion';
import { Tooltip } from '@/shared/ui/tooltip';

import { buildProductPipeline, formatCompactCount, type PipelineSegment } from '../lib/product-pipeline';

export interface ProductPipelineMeterProps {
  readonly stats: ProductTaskStats;
  readonly isFeatured?: boolean;
  readonly variant?: 'full' | 'bar';
  readonly className?: string;
}

const BAR_ENTER_DURATION = 0.65;

const STAGE_FILL_CARD: Record<TaskStatus, string> = {
  [TASK_STATUSES.DONE]: 'bg-good',
  [TASK_STATUSES.IN_REVIEW]: 'bg-info',
  [TASK_STATUSES.IN_PROGRESS]: 'bg-warn',
  [TASK_STATUSES.TODO]: 'bg-fg/45',
  [TASK_STATUSES.BACKLOG]: 'bg-fg/18',
};

const STAGE_FILL_INK: Record<TaskStatus, string> = {
  [TASK_STATUSES.DONE]: 'bg-ink-good',
  [TASK_STATUSES.IN_REVIEW]: 'bg-ink-info',
  [TASK_STATUSES.IN_PROGRESS]: 'bg-ink-warn',
  [TASK_STATUSES.TODO]: 'bg-white/45',
  [TASK_STATUSES.BACKLOG]: 'bg-white/20',
};

const EXACT_NUMBER_FORMATTER = new Intl.NumberFormat();

/** Proportional multi-stage pipeline bar + aligned tabular legend designed to scale from 0 to 100k+ tasks. */
export const ProductPipelineMeter = ({
  stats,
  isFeatured = false,
  variant = 'full',
  className,
}: ProductPipelineMeterProps): ReactNode => {
  const { t } = useTranslation(['products', 'common']);
  const prefersReduced = useReducedMotion();

  const pipeline = buildProductPipeline(stats);
  const fillMap = isFeatured ? STAGE_FILL_INK : STAGE_FILL_CARD;
  const activeSegments = pipeline.segments.filter((segment) => segment.count > 0);

  const formatTooltip = (segment: PipelineSegment): string => {
    const share = segment.isSubOnePercent ? t('products:card.subOnePercent') : `${segment.percent}%`;
    return t('products:card.stageTooltip', {
      stage: t(`common:statuses.${segment.status}`),
      count: EXACT_NUMBER_FORMATTER.format(segment.count),
      share,
    });
  };

  const summaryAriaLabel =
    pipeline.total === 0
      ? t('products:card.emptyPipeline')
      : t('products:card.pipelineAria', {
          total: EXACT_NUMBER_FORMATTER.format(pipeline.total),
          breakdown: pipeline.segments
            .map((segment) => `${t(`common:statuses.${segment.status}`)} ${segment.count}`)
            .join(', '),
        });

  return (
    <div className={className}>
      {pipeline.total === 0 ? (
        <div
          role="img"
          aria-label={summaryAriaLabel}
          className={cn('h-2 w-full rounded-full', isFeatured ? 'bg-ink-card-track' : 'bg-well')}
        />
      ) : (
        <m.div
          role="img"
          aria-label={summaryAriaLabel}
          initial={prefersReduced ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: BAR_ENTER_DURATION, ease: MOTION.EASE_OUT_EXPO }}
          className="group/bar flex h-2 w-full origin-left items-stretch gap-[2px] overflow-hidden rounded-full"
        >
          {activeSegments.map((segment) => (
            <Tooltip key={segment.status} content={formatTooltip(segment)}>
              <span
                style={{ flexGrow: segment.count }}
                className={cn(
                  'h-full min-w-[5px] basis-0 transition-opacity duration-150 first:rounded-l-full last:rounded-r-full group-hover/bar:opacity-40 hover:!opacity-100',
                  fillMap[segment.status],
                )}
              />
            </Tooltip>
          ))}
        </m.div>
      )}

      {variant === 'full' ? (
        <div
          className={cn(
            'mt-3 grid grid-cols-5 gap-1 border-t pt-2.5',
            isFeatured ? 'border-ink-card-line' : 'border-line',
          )}
        >
          {pipeline.segments.map((segment) => (
            <Tooltip key={segment.status} content={formatTooltip(segment)}>
              <div className={cn('min-w-0', segment.count === 0 ? 'opacity-45' : undefined)}>
                <div className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={cn('h-1.5 w-1.5 shrink-0 rounded-full', fillMap[segment.status])}
                  />
                  <span
                    className={cn('text-caption tabular-nums font-bold', isFeatured ? 'text-ink-card-fg' : 'text-fg')}
                  >
                    {formatCompactCount(segment.count)}
                  </span>
                </div>
                <div
                  className={cn(
                    'text-micro mt-0.5 truncate font-medium',
                    isFeatured ? 'text-ink-card-muted' : 'text-muted',
                  )}
                >
                  {t(`products:stagesShort.${segment.status}`)}
                </div>
              </div>
            </Tooltip>
          ))}
        </div>
      ) : null}
    </div>
  );
};
