import type { MemberResponse, ProductResponse } from '@teamloop/contracts';
import { ArrowUpRight, FolderKanban, Users } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { RolePill } from '@/shared/components/status-badge';
import { cn } from '@/shared/lib/cn';
import { MOTION } from '@/shared/lib/motion';
import { PATHS, productBoardPath } from '@/shared/lib/paths';
import { Avatar, AvatarStack } from '@/shared/ui/avatar';

export interface OverviewBentoProps {
  readonly products: readonly ProductResponse[];
  readonly featuredProduct?: ProductResponse;
  readonly members: readonly MemberResponse[];
}

/** 12-column overview bento: live products list, active focus card, and team roster preview. */
export const OverviewBento = ({ products, featuredProduct, members }: OverviewBentoProps): ReactNode => {
  const { t } = useTranslation(['overview', 'common']);
  const prefersReduced = useReducedMotion();

  return (
    <>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <m.section
          initial={prefersReduced ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION.DURATION_CARD, delay: 0.14, ease: MOTION.EASE_OUT_EXPO }}
          className="p-5 app-card lg:col-span-8"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-h4 text-fg">{t('overview:sections.liveProducts')}</h2>
              <p className="text-caption mt-0.5 text-muted">{t('overview:sections.liveProductsSub')}</p>
            </div>
            <Link
              to={PATHS.PRODUCTS}
              className="text-caption inline-flex items-center gap-1 text-fg hover:underline underline-offset-4"
            >
              {t('overview:sections.viewAllProducts')}
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </div>

          {products.length === 0 ? (
            <p className="text-body-sm mt-6 text-muted">{t('overview:sections.focusEmpty')}</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {products.map((product) => {
                const open = product.stats.total - product.stats.done;
                const progress = product.stats.total > 0 ? product.stats.done / product.stats.total : 0;
                const stages = [
                  product.stats.backlog,
                  product.stats.todo,
                  product.stats.inProgress,
                  product.stats.inReview,
                  product.stats.done,
                ];
                return (
                  <li
                    key={product.id}
                    className="flex flex-col gap-3 rounded-[18px] bg-surface-2 px-4 py-3.5 app-hairline sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-[6px] bg-raised px-2 py-0.5 text-micro font-bold text-fg app-hairline">
                          {product.code}
                        </span>
                        <Link
                          to={productBoardPath(product.id)}
                          className="truncate text-h4 font-semibold text-fg hover:underline underline-offset-4"
                        >
                          {product.name}
                        </Link>
                      </div>
                      <div className="mt-1.5 flex items-center gap-3 text-caption font-semibold text-muted">
                        <span>{product.teamName}</span>
                        <span>·</span>
                        <span>{t('overview:sections.tasksOpen', { count: open })}</span>
                        <span>·</span>
                        <span>{t('overview:sections.tasksDone', { count: product.stats.done })}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
                        {stages.map((c, sIdx) => (
                          <span key={sIdx} className={cn('h-2 w-2 rounded-full', c > 0 ? 'bg-brand' : 'bg-well')} />
                        ))}
                      </div>
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-well">
                        <m.div
                          initial={prefersReduced ? false : { scaleX: 0 }}
                          animate={{ scaleX: progress }}
                          transition={{ duration: 0.75, ease: MOTION.EASE_OUT_EXPO }}
                          className="h-full origin-left rounded-full bg-brand"
                        />
                      </div>
                      <AvatarStack members={product.members} maxVisible={3} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </m.section>

        <m.section
          initial={prefersReduced ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION.DURATION_CARD, delay: 0.2, ease: MOTION.EASE_OUT_EXPO }}
          className="flex flex-col justify-between p-5 app-ink-card lg:col-span-4"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-h4 text-ink-card-fg">{t('overview:sections.focusCard')}</h2>
              <span className="inline-flex items-center gap-2 text-caption font-semibold text-ink-card-muted">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="app-live-halo absolute inset-0 rounded-full bg-good" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-good" />
                </span>
                {t('overview:sections.focusLive')}
              </span>
            </div>

            {featuredProduct ? (
              <div className="mt-4 rounded-[18px] bg-white/[0.06] p-4 ring-1 ring-ink-card-line">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label text-ink-card-muted">{featuredProduct.code}</span>
                  <span className="text-caption text-ink-card-muted">{featuredProduct.teamName}</span>
                </div>
                <p className="text-h3 mt-1.5 text-ink-card-fg">{featuredProduct.name}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-[12px] bg-white/[0.05] px-2 py-2">
                    <div className="text-metric-sm text-ink-card-fg">{featuredProduct.stats.todo}</div>
                    <div className="text-label mt-0.5 text-ink-card-muted">{t('common:statuses.todo')}</div>
                  </div>
                  <div className="rounded-[12px] bg-white/[0.05] px-2 py-2">
                    <div className="text-metric-sm text-ink-card-fg">{featuredProduct.stats.inProgress}</div>
                    <div className="text-label mt-0.5 text-ink-card-muted">{t('common:statuses.in_progress')}</div>
                  </div>
                  <div className="rounded-[12px] bg-white/[0.05] px-2 py-2">
                    <div className="text-metric-sm text-ink-card-fg">{featuredProduct.stats.inReview}</div>
                    <div className="text-label mt-0.5 text-ink-card-muted">{t('common:statuses.in_review')}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-[18px] bg-white/[0.06] p-4 ring-1 ring-ink-card-line">
                <p className="text-body-sm text-ink-card-muted">{t('overview:sections.focusEmpty')}</p>
              </div>
            )}
          </div>

          {featuredProduct ? (
            <Link
              to={productBoardPath(featuredProduct.id)}
              className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-pill bg-ink-card-fill text-card-title text-ink-card transition-opacity hover:opacity-90"
            >
              <FolderKanban className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              {t('overview:sections.openBoard')}
            </Link>
          ) : null}
        </m.section>
      </div>

      <m.section
        initial={prefersReduced ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: MOTION.DURATION_CARD, delay: 0.24, ease: MOTION.EASE_OUT_EXPO }}
        className="mt-4 p-5 app-card"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-h4 text-fg">{t('overview:sections.teamRoster')}</h2>
            <p className="text-caption mt-0.5 text-muted">{t('overview:sections.teamRosterSub')}</p>
          </div>
          <Link
            to={PATHS.TEAM}
            className="text-caption inline-flex items-center gap-1 text-fg hover:underline underline-offset-4"
          >
            <Users className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
            {t('overview:sections.viewAllTeam')}
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {members.slice(0, 8).map((member) => {
            const open = Math.max(0, member.assignedTaskCount - member.completedTaskCount);
            return (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 rounded-[16px] bg-surface-2 px-3.5 py-3 app-hairline"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={member.fullName} role={member.role} size="md" isOnline={member.isActive} />
                  <div className="min-w-0">
                    <div className="truncate text-card-title text-fg">{member.fullName}</div>
                    <div className="mt-0.5">
                      <RolePill role={member.role} isCompact />
                    </div>
                  </div>
                </div>
                <span className="text-caption shrink-0 text-muted">
                  {t('overview:sections.tasksOpen', { count: open })}
                </span>
              </div>
            );
          })}
        </div>
      </m.section>
    </>
  );
};
