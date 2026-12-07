import { getConnInfo } from '@hono/node-server/conninfo';
import type { Context } from 'hono';

const UNKNOWN_IP = '0.0.0.0';

/** PLAT-7: Resolve client IP using X-Forwarded-For only when TRUST_PROXY is explicitly enabled. */
export const getClientIp = (c: Context, trustProxy: boolean): string => {
  if (trustProxy) {
    const forwarded = c.req.header('x-forwarded-for');
    const first = forwarded?.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }

  try {
    const info = getConnInfo(c);
    return info.remote.address ?? UNKNOWN_IP;
  } catch {
    return UNKNOWN_IP;
  }
};
