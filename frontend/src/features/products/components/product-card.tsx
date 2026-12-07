import type { ProductResponse, ProductStatus } from '@teamloop/contracts';
import { ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { cn } from '@/shared/lib/cn';
import { MOTION } from '@/shared/lib/motion';
import { productBoardPath } from '@/shared/lib/paths';
import { AvatarStack } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Pill } from '@/shared/ui/pill';

export interface ProductCardProps {
  readonly product: ProductResponse;
  readonly isFeatured?: boolean;
  readonly canManage: boolean;
  readonly index: number;
  readonly onEdit: (product: ProductResponse) => void;
  readonly onDelete: (product: ProductResponse) => void;
}

const RING_RADIUS = 20;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const statusTone: Record<ProductStatus, 'good' | 'warn' | 'neutral'> = {
  active: 'good',
  paused: 'warn',
  archived: 'neutral',
};

/** Talmo Studio .pcard / .pcard--ink with circular SVG progress ring, 5-stage dots, and overlapping avatars. */
export const ProductCard = ({
  product,
  isFeatured = false,
  canManage,
  index,
  onEdit,
  onDelete,
}: ProductCardProps): ReactNode => {
  const { t } = useTranslation(['products', 'common']);
  const prefersReduced = useReducedMotion();

  const total = product.stats.total;
  const done = product.stats.done;
  const open = Math.max(0, total - done);
  const ratio = total > 0 ? done / total : 0;
  const percent = Math.round(ratio * 100);
  const dashOffset = RING_CIRCUMFERENCE * (1 - ratio);

  const stageCounts = [
    product.stats.backlog,
    product.stats.todo,
    product.stats.inProgress,
    product.stats.inReview,
    product.stats.done,
  ];

  return (
    <m.article
      initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: MOTION.DURATION_CARD, delay: index * MOTION.STAGGER_CARD, ease: MOTION.EASE_OUT_EXPO }}
      className={cn(
        'flex flex-col justify-between p-5 transition-transform duration-200 hover:-translate-y-0.5',
        isFeatured ? 'app-ink-card' : 'app-card',
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex h-6 items-center rounded-[7px] px-2 text-[0.75rem] font-bold tracking-[0.04em]',
                isFeatured ? 'bg-white/10 text-ink-card-fg' : 'bg-surface-2 text-fg app-hairline',
              )}
            >
              {product.code}
            </span>
            {isFeatured ? (
              <span className="inline-flex h-6 items-center gap-1.5 rounded-[7px] bg-white/10 px-2.5 text-[0.75rem] font-semibold text-ink-card-fg">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-[2px] bg-ink-card-fill" />
                {t(`common:productStatuses.${product.status}`)}
              </span>
            ) : (
              <Pill tone={statusTone[product.status]} hasDot>
                {t(`common:productStatuses.${product.status}`)}
              </Pill>
            )}
          </div>

          {canManage ? (
            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                variant="ghost"
                size="iconSm"
                aria-label={`${t('products:editProduct')} ${product.name}`}
                onClick={() => {
                  onEdit(product);
                }}
                className={isFeatured ? 'text-ink-card-muted hover:bg-white/10 hover:text-ink-card-fg' : undefined}
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="iconSm"
                aria-label={`${t('products:deleteProduct')} ${product.name}`}
                onClick={() => {
                  onDelete(product);
                }}
                className={isFeatured ? 'text-ink-card-muted hover:bg-white/10 hover:text-bad' : undefined}
              >
                <Trash2 className="h-3.5 w-3.5 text-bad" strokeWidth={1.7} aria-hidden="true" />
              </Button>
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className={cn('text-h3 truncate', isFeatured ? 'text-ink-card-fg' : 'text-fg')}>
              <Link to={productBoardPath(product.id)} className="hover:underline underline-offset-4">
                {product.name}
              </Link>
            </h2>
            <p className={cn('text-caption mt-1 line-clamp-2', isFeatured ? 'text-ink-card-muted' : 'text-muted')}>
              {product.description || t('products:card.noDescription')}
            </p>
          </div>

          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
            <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90" aria-hidden="true">
              <circle
                cx="24"
                cy="24"
                r={RING_RADIUS}
                fill="none"
                stroke={isFeatured ? 'var(--ink-card-track)' : 'var(--well)'}
                strokeWidth="3.2"
              />
              <m.circle
                cx="24"
                cy="24"
                r={RING_RADIUS}
                fill="none"
                stroke={isFeatured ? 'var(--ink-card-fill)' : 'var(--accent)'}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                initial={prefersReduced ? false : { strokeDashoffset: RING_CIRCUMFERENCE }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.9, delay: 0.1 + index * MOTION.STAGGER_CARD, ease: MOTION.EASE_OUT_EXPO }}
              />
            </svg>
            <span className={cn('absolute text-[0.6875rem] font-bold', isFeatured ? 'text-ink-card-fg' : 'text-fg')}>
              {percent}%
            </span>
          </div>
        </div>

        <div
          className={cn(
            'mt-4 rounded-[16px] p-3.5',
            isFeatured ? 'bg-white/[0.06] ring-1 ring-ink-card-line' : 'bg-surface-2 app-hairline',
          )}
        >
          <div className="flex items-center justify-between text-[0.75rem] font-semibold">
            <span className={isFeatured ? 'text-ink-card-muted' : 'text-muted'}>
              {t('products:card.team')}:{' '}
              <strong className={isFeatured ? 'text-ink-card-fg' : 'text-fg'}>{product.teamName}</strong>
            </span>
            <span className={isFeatured ? 'text-ink-card-fg' : 'text-fg'}>
              {t('products:card.openTasks', { count: open })} · {t('products:card.doneTasks', { count: done })}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-1.5" aria-hidden="true">
            {stageCounts.map((count, stageIdx) => (
              <span
                key={stageIdx}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-colors',
                  count > 0
                    ? isFeatured
                      ? 'bg-ink-card-fill'
                      : 'bg-brand'
                    : isFeatured
                      ? 'bg-ink-card-track'
                      : 'bg-well',
                )}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 pt-1">
        <AvatarStack members={product.members} isOnInkCard={isFeatured} />
        <Link
          to={productBoardPath(product.id)}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-pill px-3.5 text-[0.8125rem] font-semibold transition-colors',
            isFeatured
              ? 'bg-ink-card-fill text-ink-card hover:opacity-90'
              : 'bg-brand text-brand-ink shadow-cta hover:bg-brand-strong',
          )}
        >
          {t('products:openBoard')}
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </m.article>
  );
};
