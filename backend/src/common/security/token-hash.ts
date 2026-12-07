import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const TOKEN_BYTES = 32;

/** SEC-18 & AUTH-1: Generate a 256-bit cryptographically secure random hex token. */
export const generateSecureToken = (): string => randomBytes(TOKEN_BYTES).toString('hex');

/** AUTH-1: Compute SHA-256 hex digest of a session or CSRF token. */
export const sha256Hex = (value: string): string => createHash('sha256').update(value).digest('hex');

/** AUTH-5: Constant-time comparison of two equal-length hex digests. */
export const timingSafeHashEqual = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
};
