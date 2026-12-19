import { Layers, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { useProductsQuery } from '@/features/products';
import { useMembersQuery, useTeamsQuery } from '@/features/team';
import { ErrorState } from '@/shared/components/error-state';
import { MagneticButton } from '@/shared/components/magnetic-button';
import { PageHeader } from '@/shared/components/page-header';
import { RowSkeleton } from '@/shared/components/row-skeleton';
import { useDocumentTitle } from '@/shared/hooks/use-document-title';
import { PATHS, productBoardPath } from '@/shared/lib/paths';
import { Button } from '@/shared/ui/button';

import { OverviewBento } from '../components/overview-bento';
import { OverviewKpiGrid } from '../components/overview-kpi-grid';

/** Talmo Studio Overview: 4-col KPIs (inverted ink hero card + sparkline) and 12-col bento layout. */
export const OverviewPage = (): ReactNode => {
  const { t } = useTranslation(['overview', 'common']);
  useDocumentTitle(t('overview:title'));

  const productsQuery = useProductsQuery();
  const teamsQuery = useTeamsQuery();
  const membersQuery = useMembersQuery();

  if (productsQuery.isPending || teamsQuery.isPending || membersQuery.isPending) {
    return <RowSkeleton rows={4} />;
  }

  if (productsQuery.isError || teamsQuery.isError || membersQuery.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void productsQuery.refetch();
          void teamsQuery.refetch();
          void membersQuery.refetch();
        }}
      />
    );
  }

  const products = productsQuery.data.items;
  const teams = teamsQuery.data.items;
  const members = membersQuery.data.items;

  const totals = products.reduce(
    (acc, product) => ({
      backlog: acc.backlog + product.stats.backlog,
      todo: acc.todo + product.stats.todo,
      inProgress: acc.inProgress + product.stats.inProgress,
      inReview: acc.inReview + product.stats.inReview,
      done: acc.done + product.stats.done,
      total: acc.total + product.stats.total,
    }),
    { backlog: 0, todo: 0, inProgress: 0, inReview: 0, done: 0, total: 0 },
  );

  const openTasks = totals.total - totals.done;
  const activeProducts = products.filter((p) => p.status === 'active');
  const completionPct = totals.total > 0 ? Math.round((totals.done / totals.total) * 100) : 0;
  const featuredProduct = activeProducts[0] ?? products[0];

  return (
    <div>
      <PageHeader
        title={t('overview:title')}
        subtitle={t('overview:subtitle', {
          products: products.length,
          teams: teams.length,
          open: openTasks,
        })}
        actions={
          <>
            <Button variant="secondary" size="md" asChild>
              <Link to={PATHS.PRODUCTS}>
                <Layers className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                {t('overview:sections.viewAllProducts')}
              </Link>
            </Button>
            {featuredProduct ? (
              <MagneticButton variant="primary" size="md" asChild>
                <Link to={productBoardPath(featuredProduct.id)}>
                  <Plus className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                  {t('overview:sections.openBoard')}
                </Link>
              </MagneticButton>
            ) : null}
          </>
        }
      />

      <OverviewKpiGrid
        totals={totals}
        completionPct={completionPct}
        activeProductsCount={activeProducts.length}
        totalProductsCount={products.length}
        membersCount={members.length}
        teamsCount={teams.length}
      />

      <OverviewBento products={products} members={members} {...(featuredProduct ? { featuredProduct } : {})} />
    </div>
  );
};
