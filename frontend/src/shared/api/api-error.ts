import { type ApiErrorDetail, type ErrorCode, HTTP_STATUS } from '@teamloop/contracts';

/** QRY-13: Typed client-side API error mirroring backend ApiErrorResponse. */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly details: readonly ApiErrorDetail[];
  public readonly traceId: string;

  constructor(params: {
    readonly status: number;
    readonly code: ErrorCode;
    readonly message: string;
    readonly details?: readonly ApiErrorDetail[];
    readonly traceId?: string;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details ?? [];
    this.traceId = params.traceId ?? 'unknown';
  }
}

/** QRY-14: Raised when an API payload violates its contract schema (never retried). */
export class ApiContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiContractError';
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

export const createNetworkError = (): ApiError =>
  new ApiError({
    status: HTTP_STATUS.SERVICE_UNAVAILABLE,
    code: 'UPSTREAM_UNAVAILABLE',
    message: 'Unable to reach the server. Check your connection and retry.',
  });
