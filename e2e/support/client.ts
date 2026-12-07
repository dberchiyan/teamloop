import { E2E_BACKEND_URL } from './config.js';

export interface ApiResponse<T = unknown> {
  readonly status: number;
  readonly headers: Headers;
  readonly body: T;
  readonly rawBody: string;
}

export interface ApiRequestOptions {
  readonly body?: unknown;
  readonly headers?: Readonly<Record<string, string>>;
  readonly skipCsrf?: boolean;
  readonly csrfOverride?: string;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** E2E-2: Cookie-aware HTTP client mirroring browser session + double-submit CSRF behaviour. */
export class ApiClient {
  private readonly cookies = new Map<string, string>();

  constructor(private readonly baseUrl: string = E2E_BACKEND_URL) {}

  public getCookie(name: string): string | undefined {
    return this.cookies.get(name);
  }

  public clearCookies(): void {
    this.cookies.clear();
  }

  public async request<T = unknown>(
    method: string,
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<ApiResponse<T>> {
    const upperMethod = method.toUpperCase();
    const headers = new Headers(options.headers);

    if (this.cookies.size > 0) {
      const cookieHeader = [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
      headers.set('Cookie', cookieHeader);
    }

    if (MUTATING_METHODS.has(upperMethod) && !options.skipCsrf) {
      const csrfToken = options.csrfOverride ?? this.cookies.get('XSRF-TOKEN');
      if (csrfToken !== undefined) {
        headers.set('X-XSRF-TOKEN', csrfToken);
      }
    }

    let payload: string | undefined;
    if (options.body !== undefined) {
      headers.set('Content-Type', 'application/json');
      payload = JSON.stringify(options.body);
    }

    const init: RequestInit = {
      method: upperMethod,
      headers,
      redirect: 'manual',
    };
    if (payload !== undefined) {
      init.body = payload;
    }

    const response = await fetch(`${this.baseUrl}${path}`, init);
    this.storeResponseCookies(response.headers);

    const rawBody = await response.text();
    let parsed: unknown = undefined;
    if (rawBody.length > 0) {
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        parsed = rawBody;
      }
    }

    return {
      status: response.status,
      headers: response.headers,
      body: parsed as T,
      rawBody,
    };
  }

  public async get<T = unknown>(path: string, options?: ApiRequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>('GET', path, options);
  }

  public async post<T = unknown>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>('POST', path, { ...options, body });
  }

  public async patch<T = unknown>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>('PATCH', path, { ...options, body });
  }

  public async delete<T = unknown>(path: string, options?: ApiRequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>('DELETE', path, options);
  }

  public async login(email: string, password: string): Promise<ApiResponse> {
    return this.post('/api/v1/auth/login', { email, password });
  }

  public async logout(): Promise<ApiResponse> {
    return this.post('/api/v1/auth/logout');
  }

  private storeResponseCookies(headers: Headers): void {
    const setCookies = headers.getSetCookie();
    for (const rawCookie of setCookies) {
      const firstSegment = rawCookie.split(';')[0];
      if (!firstSegment) {
        continue;
      }
      const eqIdx = firstSegment.indexOf('=');
      if (eqIdx <= 0) {
        continue;
      }
      const name = firstSegment.slice(0, eqIdx).trim();
      const value = firstSegment.slice(eqIdx + 1).trim();
      if (value.length === 0 || rawCookie.toLowerCase().includes('max-age=0')) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }
}
