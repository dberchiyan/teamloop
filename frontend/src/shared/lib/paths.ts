/** NAV-1: Centralised application route paths and param builders. */
export const PATHS = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  PRODUCTS: '/products',
  BOARD: '/board',
  PRODUCT_BOARD: '/products/:productId/board',
  TEAM: '/teams',
} as const;

export const productBoardPath = (productId: string): string => `/products/${productId}/board`;
