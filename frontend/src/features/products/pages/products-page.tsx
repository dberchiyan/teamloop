import { PRODUCT_STATUS_VALUES, type ProductResponse } from '@teamloop/contracts';
import { Layers, Plus, Search } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useAccess } from '@/features/auth';
import { useTeamsQuery } from '@/features/team';
import { isApiError } from '@/shared/api/api-error';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { MagneticButton } from '@/shared/components/magnetic-button';
import { PageHeader } from '@/shared/components/page-header';
import { RowSkeleton } from '@/shared/components/row-skeleton';
import { useDocumentTitle } from '@/shared/hooks/use-document-title';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';

import { ProductCard } from '../components/product-card';
import { ProductFormDialog } from '../components/product-form-dialog';
import { useDeleteProductMutation, useProductsQuery } from '../hooks/use-product-queries';
import { useProductsParams } from '../hooks/use-products-params';

/** Talmo Studio 3-column Products portfolio view with featured ink card and filter chips. */
export const ProductsPage = (): ReactNode => {
  const { t } = useTranslation(['products', 'common']);
  useDocumentTitle(t('products:title'));
  const { canAccess } = useAccess();

  const productsQuery = useProductsQuery();
  const teamsQuery = useTeamsQuery();
  const deleteMutation = useDeleteProductMutation();

  const { statusFilter, search, setStatusFilter, setSearch } = useProductsParams();
  const [dialog, setDialog] = useState<{ open: boolean; product?: ProductResponse; key: number }>({
    open: false,
    key: 0,
  });
  const [deleting, setDeleting] = useState<ProductResponse | null>(null);

  const canManage = canAccess('products.manage');
  const products = productsQuery.data?.items ?? [];
  const teams = teamsQuery.data?.items ?? [];
  const activeCount = products.filter((p) => p.status === 'active').length;

  const filtered = products.filter((product) => {
    if (statusFilter !== 'all' && product.status !== statusFilter) {
      return false;
    }
    if (search.trim().length > 0) {
      const q = search.trim().toLowerCase();
      return (
        product.name.toLowerCase().includes(q) ||
        product.code.toLowerCase().includes(q) ||
        product.teamName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleConfirmDelete = async (): Promise<void> => {
    if (!deleting) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(deleting.id);
      toast.success(t('products:deletedToast'));
      setDeleting(null);
    } catch (err: unknown) {
      toast.error(isApiError(err) ? err.message : t('common:states.errorTitle'));
    }
  };

  return (
    <div>
      <PageHeader
        title={t('products:title')}
        subtitle={t('products:subtitle', { total: products.length, active: activeCount })}
        actions={
          canManage ? (
            <MagneticButton
              variant="primary"
              size="md"
              onClick={() => {
                setDialog((prev) => ({ open: true, key: prev.key + 1 }));
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
              {t('common:actions.newProduct')}
            </MagneticButton>
          ) : undefined
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
            strokeWidth={1.7}
            aria-hidden="true"
          />
          <Input
            id="products-search"
            name="productsSearch"
            aria-label={t('products:searchPlaceholder')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
            placeholder={t('products:searchPlaceholder')}
            className="h-10 pl-10"
          />
        </div>

        <div className="grid w-full grid-cols-4 gap-1.5 sm:inline-grid sm:w-auto">
          {(['all', ...PRODUCT_STATUS_VALUES] as const).map((status) => {
            const isActive = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                }}
                className={cn(
                  'inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-pill px-2 text-body-sm font-semibold transition-colors sm:px-3.5',
                  isActive ? 'bg-brand text-brand-ink' : 'bg-raised text-muted app-hairline hover:text-fg',
                )}
              >
                <span className="truncate">
                  {status === 'all' ? t('products:filterAll') : t(`common:productStatuses.${status}`)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {productsQuery.isPending ? (
        <RowSkeleton rows={3} />
      ) : productsQuery.isError ? (
        <ErrorState
          onRetry={() => {
            void productsQuery.refetch();
          }}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />}
          title={t('products:emptyTitle')}
          description={t('products:emptyDescription')}
          action={
            canManage ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setDialog((prev) => ({ open: true, key: prev.key + 1 }));
                }}
              >
                <Plus className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                {t('common:actions.newProduct')}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              isFeatured={index === 0 && statusFilter === 'all' && search.trim().length === 0}
              canManage={canManage}
              index={index}
              onEdit={(item) => {
                setDialog((prev) => ({ open: true, product: item, key: prev.key + 1 }));
              }}
              onDelete={(item) => {
                setDeleting(item);
              }}
            />
          ))}
        </div>
      )}

      <ProductFormDialog
        key={`product-${dialog.product?.id ?? 'new'}-${dialog.key}`}
        open={dialog.open}
        onOpenChange={(open) => {
          setDialog((prev) => ({ ...prev, open }));
        }}
        {...(dialog.product ? { product: dialog.product } : {})}
        teams={teams}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
        title={t('products:deleteConfirmTitle', { name: deleting?.name ?? '' })}
        description={t('products:deleteConfirmDescription', { count: deleting?.stats.total ?? 0 })}
        confirmLabel={t('products:deleteConfirmAction')}
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
      />
    </div>
  );
};
