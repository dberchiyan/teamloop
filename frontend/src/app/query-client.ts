import { QueryClient } from '@tanstack/react-query';
import { HTTP_STATUS } from '@teamloop/contracts';

import { ApiContractError, isApiError } from '@/shared/api/api-error';

const STALE_TIME_MS = 30_000;
const MAX_RETRIES = 2;

const shouldRetry = (failureCount: number, error: unknown): boolean => {
  if (failureCount >= MAX_RETRIES) {
    return false;
  }
  if (error instanceof ApiContractError) {
    return false;
  }
  if (
    isApiError(error) &&
    error.status >= HTTP_STATUS.BAD_REQUEST &&
    error.status < HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return false;
  }
  return true;
};

/** QRY-3: Global TanStack Query defaults (30s stale, no 4xx/contract retries, no mutation retries). */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME_MS,
      retry: shouldRetry,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});
