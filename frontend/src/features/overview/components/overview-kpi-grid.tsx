import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { MOTION } from '@/shared/lib/motion';
import { Pill } from '@/shared/ui/pill';

export interface OverviewTotals {
  readonly backlog: number;
  readonly todo: number;
  readonly inProgress: number;
  readonly inReview: number;
  readonly done: number;
  readonly total: number;
}

export interface OverviewKpiGridProps {
  readonly totals: OverviewTotals;
  readonly completionPct: number;
  readonly activeProductsCount: number;
  readonly totalProductsCount: number;
  readonly membersCount: number;
  readonly teamsCount: number;
}

/** 4-column studio KPI strip with inverted delivery sparkline card. */
export const OverviewKpiGrid = ({
  totals,
  completionPct,
  activeProductsCount,
  totalProductsCount,
  membersCount,
  teamsCount,
}: OverviewKpiGridProps): ReactNode => {
  const { t } = useTranslation('overview');
  const prefersReduced = useReducedMotion();

  const sparkValues = [totals.backlog, totals.todo, totals.inProgress, totals.inReview, totals.done];
  const maxSpark = Math.max(1, ...sparkValues);
  const sparkPath = sparkValues
    .map((val, idx) => {
      const x = 8 + idx * 36;
      const y = 34 - Math.round((val / maxSpark) * 24);
      return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');

  const secondaryKpis = [
    {
      label: t('kpis.activeProducts'),
      value: activeProductsCount,
      meta: t('kpis.activeProductsMeta', { total: totalProductsCount }),
      pill: `${totalProductsCount}`,
    },
    {
      label: t('kpis.inFlight'),
      value: totals.inProgress,
      meta: t('kpis.inFlightMeta', { review: totals.inReview }),
      pill: `${totals.inReview}`,
    },
    {
      label: t('kpis.teamMembers'),
      value: membersCount,
      meta: t('kpis.teamMembersMeta', { teams: teamsCount }),
      pill: `${teamsCount}`,
    },
  ];

  return (
    <section aria-label="Studio metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <m.div
        initial={prefersReduced ? false : { opacity: 0, y: 28, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: MOTION.EASE_OUT_EXPO }}
        className="flex flex-col justify-between p-5 app-ink-card"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-label text-ink-card-muted">{t('kpis.delivery')}</p>
            <p className="text-metric mt-2 text-ink-card-fg">{completionPct}%</p>
          </div>
          <svg viewBox="0 0 160 40" className="h-10 w-32 shrink-0" aria-hidden="true">
            <m.path
              d={sparkPath}
              fill="none"
              stroke="var(--ink-card-fill)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={prefersReduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.95, ease: MOTION.EASE_OUT_EXPO }}
            />
          </svg>
        </div>
        <p className="text-caption mt-4 text-ink-card-muted">
          {t('kpis.deliveryMeta', { done: totals.done, total: totals.total })}
        </p>
      </m.div>

      {secondaryKpis.map((kpi, idx) => (
        <m.div
          key={kpi.label}
          initial={prefersReduced ? false : { opacity: 0, y: 28, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: (idx + 1) * MOTION.STAGGER_CARD, ease: MOTION.EASE_OUT_EXPO }}
          className="flex flex-col justify-between p-5 app-card"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-label text-muted">{kpi.label}</p>
            <Pill tone="neutral">{kpi.pill}</Pill>
          </div>
          <p className="text-metric mt-2 text-fg">{kpi.value}</p>
          <p className="text-caption mt-4 text-muted">{kpi.meta}</p>
        </m.div>
      ))}
    </section>
  );
};
