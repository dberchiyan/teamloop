import { PRODUCT_STATUS_VALUES, type ProductStatus } from '@teamloop/contracts';
import { useSearchParams } from 'react-router';
import { z } from 'zod';

const MAX_SEARCH_LENGTH = 100;

const ProductsUrlSchema = z.object({
  status: z.enum(['all', ...PRODUCT_STATUS_VALUES]).catch('all'),
  q: z.string().max(MAX_SEARCH_LENGTH).catch(''),
});

export interface UseProductsParamsResult {
  readonly statusFilter: ProductStatus | 'all';
  readonly search: string;
  readonly setStatusFilter: (status: ProductStatus | 'all') => void;
  readonly setSearch: (q: string) => void;
}

/** Zod-backed URL state hook for Products search and status filter chips. */
export const useProductsParams = (): UseProductsParamsResult => {
  const [searchParams, setSearchParams] = useSearchParams();
  const parsed = ProductsUrlSchema.parse({
    status: searchParams.get('status') ?? undefined,
    q: searchParams.get('q') ?? undefined,
  });

  const update = (nextStatus: ProductStatus | 'all', nextSearch: string): void => {
    const next = new URLSearchParams();
    if (nextStatus !== 'all') {
      next.set('status', nextStatus);
    }
    if (nextSearch.length > 0) {
      next.set('q', nextSearch);
    }
    setSearchParams(next, { replace: true });
  };

  return {
    statusFilter: parsed.status,
    search: parsed.q,
    setStatusFilter: (status) => {
      update(status, parsed.q);
    },
    setSearch: (q) => {
      update(parsed.status, q);
    },
  };
};
