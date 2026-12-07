import {
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import type {
  CreateProductRequest,
  ProductListResponse,
  ProductResponse,
  UpdateProductRequest,
} from '@teamloop/contracts';

import type { ApiError } from '@/shared/api/api-error';

import { productsApi } from '../api/products-api';
import { productKeys } from './query-keys';

export const useProductsQuery = (): UseQueryResult<ProductListResponse, ApiError> =>
  useQuery<ProductListResponse, ApiError>({
    queryKey: productKeys.list(),
    queryFn: ({ signal }) => productsApi.list(signal),
  });

export const useProductDetailQuery = (productId: string | undefined): UseQueryResult<ProductResponse, ApiError> =>
  useQuery<ProductResponse, ApiError>({
    queryKey: productKeys.detail(productId ?? ''),
    queryFn: ({ signal }) => productsApi.getById(productId ?? '', signal),
    enabled: Boolean(productId),
  });

export const useCreateProductMutation = (): UseMutationResult<ProductResponse, ApiError, CreateProductRequest> => {
  const queryClient = useQueryClient();
  return useMutation<ProductResponse, ApiError, CreateProductRequest>({
    mutationFn: (body) => productsApi.create(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });
};

export const useUpdateProductMutation = (): UseMutationResult<
  ProductResponse,
  ApiError,
  { readonly productId: string; readonly body: UpdateProductRequest }
> => {
  const queryClient = useQueryClient();
  return useMutation<ProductResponse, ApiError, { readonly productId: string; readonly body: UpdateProductRequest }>({
    mutationFn: ({ productId, body }) => productsApi.update(productId, body),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: productKeys.all });
      queryClient.setQueryData(productKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });
};

export const useDeleteProductMutation = (): UseMutationResult<null, ApiError, string> => {
  const queryClient = useQueryClient();
  return useMutation<null, ApiError, string>({
    mutationFn: async (productId) => {
      await productsApi.remove(productId);
      return null;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
    },
  });
};
