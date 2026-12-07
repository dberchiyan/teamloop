import { ERROR_STATUS, type ErrorCode, type HttpStatus } from '@teamloop/contracts';

import type { I18nKey } from '../i18n/keys.generated.js';

export interface FieldViolation {
  readonly field: string;
  readonly key: string;
  readonly args?: Record<string, string | number>;
}

export interface ApiExceptionOptions {
  readonly code: ErrorCode;
  readonly i18nKey: I18nKey;
  readonly args?: Record<string, string | number>;
  readonly field?: string;
  readonly violations?: readonly FieldViolation[];
  readonly retryAfterSeconds?: number;
}

/** CORE-24 & API-30: Base typed HTTP exception rendered by globalErrorHandler. */
export class ApiException extends Error {
  public readonly code: ErrorCode;
  public readonly status: HttpStatus;
  public readonly i18nKey: I18nKey;
  public readonly args?: Record<string, string | number>;
  public readonly field?: string;
  public readonly violations?: readonly FieldViolation[];
  public readonly retryAfterSeconds?: number;

  constructor(options: ApiExceptionOptions) {
    super(options.i18nKey);
    this.code = options.code;
    this.status = ERROR_STATUS[options.code];
    this.i18nKey = options.i18nKey;
    if (options.args !== undefined) {
      this.args = options.args;
    }
    if (options.field !== undefined) {
      this.field = options.field;
    }
    if (options.violations !== undefined) {
      this.violations = options.violations;
    }
    if (options.retryAfterSeconds !== undefined) {
      this.retryAfterSeconds = options.retryAfterSeconds;
    }
  }
}

export class ValidationException extends ApiException {
  constructor(violations: readonly FieldViolation[]) {
    super({ code: 'VALIDATION_FAILED', i18nKey: 'errors.common.validationFailed', violations });
  }
}

export class InvalidParameterException extends ApiException {
  constructor(violations?: readonly FieldViolation[]) {
    super({
      code: 'INVALID_PARAMETER',
      i18nKey: 'errors.common.invalidParameter',
      ...(violations ? { violations } : {}),
    });
  }
}

export class MalformedRequestException extends ApiException {
  constructor() {
    super({ code: 'MALFORMED_REQUEST', i18nKey: 'errors.common.malformedRequest' });
  }
}

export class UnsupportedMediaTypeException extends ApiException {
  constructor() {
    super({ code: 'UNSUPPORTED_MEDIA_TYPE', i18nKey: 'errors.common.unsupportedMediaType' });
  }
}

export class UnauthorizedException extends ApiException {
  constructor(i18nKey: I18nKey = 'errors.auth.unauthorized') {
    super({ code: 'UNAUTHORIZED', i18nKey });
  }
}

export class SessionExpiredException extends ApiException {
  constructor() {
    super({ code: 'SESSION_EXPIRED', i18nKey: 'errors.auth.sessionExpired' });
  }
}

export class ForbiddenException extends ApiException {
  constructor(i18nKey: I18nKey = 'errors.common.forbidden') {
    super({ code: 'FORBIDDEN', i18nKey });
  }
}

export class ResourceNotFoundException extends ApiException {
  constructor(i18nKey: I18nKey = 'errors.common.notFound') {
    super({ code: 'RESOURCE_NOT_FOUND', i18nKey });
  }
}

export class ConflictException extends ApiException {
  constructor(i18nKey: I18nKey, options?: { field?: string; args?: Record<string, string | number> }) {
    super({ code: 'CONFLICT', i18nKey, ...options });
  }
}

export class ConcurrentModificationException extends ApiException {
  constructor() {
    super({ code: 'CONCURRENT_MODIFICATION', i18nKey: 'errors.common.concurrentModification' });
  }
}

export class BusinessRuleException extends ApiException {
  constructor(i18nKey: I18nKey, options?: { field?: string; args?: Record<string, string | number> }) {
    super({ code: 'BUSINESS_RULE_VIOLATED', i18nKey, ...options });
  }
}

export class RateLimitedException extends ApiException {
  constructor(retryAfterSeconds: number) {
    super({ code: 'RATE_LIMITED', i18nKey: 'errors.common.rateLimited', retryAfterSeconds });
  }
}

export class UpstreamUnavailableException extends ApiException {
  constructor(i18nKey: I18nKey = 'errors.common.upstreamUnavailable') {
    super({ code: 'UPSTREAM_UNAVAILABLE', i18nKey });
  }
}
