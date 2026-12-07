import type {
  CreateProductRequest,
  ProductListResponse,
  ProductResponse,
  UpdateProductRequest,
} from '@teamloop/contracts';

import { apiClient, unwrap } from '@/shared/api/client';

/** QRY-11: Product catalog and board summary API endpoints. */
export const productsApi = {
  async list(signal?: AbortSignal): Promise<ProductListResponse> {
    const res = await apiClient.GET('/api/v1/products', { ...(signal ? { signal } : {}) });
    return unwrap(res);
  },

  async getById(productId: string, signal?: AbortSignal): Promise<ProductResponse> {
    const res = await apiClient.GET('/api/v1/products/{productId}', {
      params: { path: { productId } },
      ...(signal ? { signal } : {}),
    });
    return unwrap(res);
  },

  async create(body: CreateProductRequest): Promise<ProductResponse> {
    const res = await apiClient.POST('/api/v1/products', { body });
    return unwrap(res);
  },

  async update(productId: string, body: UpdateProductRequest): Promise<ProductResponse> {
    const res = await apiClient.PATCH('/api/v1/products/{productId}', {
      params: { path: { productId } },
      body: {
        version: body.version,
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.teamId !== undefined ? { teamId: body.teamId } : {}),
      },
    });
    return unwrap(res);
  },

  async remove(productId: string): Promise<void> {
    const res = await apiClient.DELETE('/api/v1/products/{productId}', {
      params: { path: { productId } },
    });
    unwrap(res);
  },
} as const;
