import type { OpenAPIHono } from '@hono/zod-openapi';
import type { Logger } from 'pino';

import type { TxHost } from '../../common/db/tx-host.js';
import type { RouteAuthMiddlewares, RouteCatalog } from '../../common/http/router.js';
import { ProductRepo } from './product.repo.js';
import { createProductRoutes } from './product.routes.js';
import { ProductService } from './product.service.js';

export interface ProductModuleDeps {
  readonly txHost: TxHost;
  readonly logger: Logger;
}

export interface ProductModule {
  readonly service: ProductService;
  readonly mountRoutes: (catalog: RouteCatalog, auth: RouteAuthMiddlewares) => OpenAPIHono;
}

/** CORE-16: Explicit constructor DI factory for the product module. */
export const createProductModule = (deps: ProductModuleDeps): ProductModule => {
  const repo = new ProductRepo(deps.txHost);
  const service = new ProductService(repo, deps.txHost, deps.logger);
  return {
    service,
    mountRoutes: (catalog, auth) => createProductRoutes({ productService: service, catalog, auth }),
  };
};
