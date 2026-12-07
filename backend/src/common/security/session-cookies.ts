import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

import type { AppConfig } from '../config/env.js';
import { SECONDS_PER_MINUTE } from '../time/units.js';

const DEV_SESSION_COOKIE = 'teamloop_session';
const PROD_SESSION_COOKIE = '__Host-teamloop_session';
const CSRF_COOKIE = 'XSRF-TOKEN';

/** AUTH-1 & AUTH-5: Manage HttpOnly session cookies and double-submit XSRF-TOKEN cookies. */
export class SessionCookies {
  private readonly sessionCookieName: string;
  private readonly isSecure: boolean;
  private readonly maxAgeSeconds: number;

  constructor(config: AppConfig) {
    this.isSecure = config.COOKIE_SECURE;
    this.sessionCookieName = this.isSecure ? PROD_SESSION_COOKIE : DEV_SESSION_COOKIE;
    this.maxAgeSeconds = config.SESSION_ABSOLUTE_TIMEOUT_MINUTES * SECONDS_PER_MINUTE;
  }

  public readSessionToken(c: Context): string | undefined {
    return getCookie(c, this.sessionCookieName);
  }

  public readCsrfCookie(c: Context): string | undefined {
    return getCookie(c, CSRF_COOKIE);
  }

  public setSession(c: Context, sessionToken: string, csrfToken: string): void {
    setCookie(c, this.sessionCookieName, sessionToken, {
      httpOnly: true,
      secure: this.isSecure,
      sameSite: 'Lax',
      path: '/',
      maxAge: this.maxAgeSeconds,
    });
    setCookie(c, CSRF_COOKIE, csrfToken, {
      httpOnly: false,
      secure: this.isSecure,
      sameSite: 'Lax',
      path: '/',
      maxAge: this.maxAgeSeconds,
    });
  }

  public clear(c: Context): void {
    deleteCookie(c, this.sessionCookieName, {
      httpOnly: true,
      secure: this.isSecure,
      sameSite: 'Lax',
      path: '/',
    });
    deleteCookie(c, CSRF_COOKIE, {
      httpOnly: false,
      secure: this.isSecure,
      sameSite: 'Lax',
      path: '/',
    });
  }
}
