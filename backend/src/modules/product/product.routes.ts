import type { OpenAPIHono } from '@hono/zod-openapi';
import {
  CreateProductRequestSchema,
  HTTP_STATUS,
  ProductIdParamSchema,
  ProductListResponseSchema,
  type ProductResponse,
  ProductResponseSchema,
  UpdateProductRequestSchema,
} from '@teamloop/contracts';

import {
  createRouter,
  defineRoute,
  mountRoute,
  respond,
  type RouteAuthMiddlewares,
  type RouteCatalog,
} from '../../common/http/router.js';
import { can } from '../../common/security/policies.js';
import { getPrincipal, toActor } from '../../common/security/principal.js';
import type { ProductRecord } from './product.repo.js';
import type { ProductService } from './product.service.js';

export interface ProductRoutesDeps {
  readonly productService: ProductService;
  readonly catalog: RouteCatalog;
  readonly auth: RouteAuthMiddlewares;
}

const toProductResponse = (record: ProductRecord): ProductResponse => ({
  id: record.id,
  code: record.code,
  name: record.name,
  description: record.description,
  status: record.status,
  teamId: record.teamId,
  teamName: record.teamName,
  members: record.members.map((m) => ({
    id: m.id,
    fullName: m.fullName,
    email: m.email,
    role: m.role,
    isActive: m.isActive,
  })),
  stats: { ...record.stats },
  version: record.version,
  createdAt: record.createdAt.toISOString(),
  updatedAt: record.updatedAt.toISOString(),
});

const listProductsRoute = defineRoute({
  method: 'get',
  path: '/',
  tags: ['Products'],
  summary: 'List products visible to the signed-in user with team members and task counts (bounded at 100).',
  operationId: 'listProducts',
  access: can.viewWorkspace,
  status: HTTP_STATUS.OK,
  response: ProductListResponseSchema,
});

const createProductRoute = defineRoute({
  method: 'post',
  path: '/',
  tags: ['Products'],
  summary: 'Create a product assigned to a team with its own task board.',
  operationId: 'createProduct',
  access: can.manageProducts,
  status: HTTP_STATUS.CREATED,
  errors: ['CONFLICT', 'BUSINESS_RULE_VIOLATED'],
  request: { body: CreateProductRequestSchema },
  response: ProductResponseSchema,
});

const getProductRoute = defineRoute({
  method: 'get',
  path: '/{productId}',
  tags: ['Products'],
  summary: 'Fetch details, team members, and task statistics for a single product.',
  operationId: 'getProduct',
  access: can.viewProduct,
  status: HTTP_STATUS.OK,
  request: { params: ProductIdParamSchema },
  response: ProductResponseSchema,
});

const updateProductRoute = defineRoute({
  method: 'patch',
  path: '/{productId}',
  tags: ['Products'],
  summary: 'Update product metadata, status, or assigned team.',
  operationId: 'updateProduct',
  access: can.manageProduct,
  status: HTTP_STATUS.OK,
  errors: ['CONCURRENT_MODIFICATION', 'BUSINESS_RULE_VIOLATED'],
  request: { params: ProductIdParamSchema, body: UpdateProductRequestSchema },
  response: ProductResponseSchema,
});

const deleteProductRoute = defineRoute({
  method: 'delete',
  path: '/{productId}',
  tags: ['Products'],
  summary: 'Delete a product and its board tasks.',
  operationId: 'deleteProduct',
  access: can.manageProduct,
  status: HTTP_STATUS.NO_CONTENT,
  request: { params: ProductIdParamSchema },
});

/** CORE-20: HTTP routes for product CRUD and board summary statistics. */
export const createProductRoutes = (deps: ProductRoutesDeps): OpenAPIHono => {
  const router = createRouter();
  const basePath = '/api/v1/products';

  mountRoute(router, basePath, deps.catalog, deps.auth, listProductsRoute, async (c) => {
    const principal = getPrincipal(c);
    const items = await deps.productService.list(principal.tenantId, toActor(principal));
    return respond(c, ProductListResponseSchema, {
      items: items.map(toProductResponse),
      total: items.length,
    });
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, createProductRoute, async (c) => {
    const principal = getPrincipal(c);
    const req = CreateProductRequestSchema.parse(await c.req.json());
    const created = await deps.productService.create(
      principal.tenantId,
      {
        code: req.code,
        name: req.name,
        description: req.description,
        status: req.status,
        teamId: req.teamId,
      },
      toActor(principal),
    );
    return respond(c, ProductResponseSchema, toProductResponse(created), HTTP_STATUS.CREATED);
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, getProductRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId } = ProductIdParamSchema.parse(c.req.param());
    const product = await deps.productService.getById(principal.tenantId, productId);
    return respond(c, ProductResponseSchema, toProductResponse(product));
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, updateProductRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId } = ProductIdParamSchema.parse(c.req.param());
    const req = UpdateProductRequestSchema.parse(await c.req.json());
    const updated = await deps.productService.update(
      principal.tenantId,
      productId,
      {
        ...(req.name !== undefined ? { name: req.name } : {}),
        ...(req.description !== undefined ? { description: req.description } : {}),
        ...(req.status !== undefined ? { status: req.status } : {}),
        ...(req.teamId !== undefined ? { teamId: req.teamId } : {}),
        version: req.version,
      },
      toActor(principal),
    );
    return respond(c, ProductResponseSchema, toProductResponse(updated));
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, deleteProductRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId } = ProductIdParamSchema.parse(c.req.param());
    await deps.productService.remove(principal.tenantId, productId, toActor(principal));
    return c.body(null, HTTP_STATUS.NO_CONTENT);
  });

  return router;
};
