/**
 * Single fetch layer for the Darul Shifa client.
 *
 * Every call to the Express API goes through `apiFetch` / `api.*`:
 * - prefixes `NEXT_PUBLIC_API_URL` (default http://localhost:5000) and `/api` when omitted
 * - attaches the Better Auth Bearer JWT automatically via a registered token provider
 * - serialises JSON bodies (and leaves FormData untouched)
 * - normalises failures into `ApiError` with the HTTP status + server message
 *
 * No raw `fetch` calls belong anywhere else in the client.
 */

const RAW_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

/** Server origin without a trailing slash, e.g. `http://localhost:5000`. */
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export type TokenProvider = () =>
  | Promise<string | null | undefined>
  | string
  | null
  | undefined;

let tokenProvider: TokenProvider | null = null;
let fallbackToken: string | null = null;
let pendingToken: Promise<string | null> | null = null;

/**
 * Register how the client obtains its Better Auth JWT (wired in the auth step).
 * Pass `null` to clear the provider (e.g. on sign-out).
 */
export function setTokenProvider(provider: TokenProvider | null): void {
  tokenProvider = provider;
  pendingToken = null;
}

/** Cache a JWT when no async provider is registered (or after a session refresh). */
export function setAuthToken(token: string | null | undefined): void {
  fallbackToken = token ?? null;
}

async function resolveAuthToken(): Promise<string | null> {
  if (!tokenProvider) return fallbackToken;

  if (!pendingToken) {
    pendingToken = Promise.resolve()
      .then(() => tokenProvider?.() ?? null)
      .then((token) => token ?? null)
      .catch(() => null)
      .finally(() => {
        pendingToken = null;
      });
  }

  return pendingToken;
}

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequestOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: QueryParams;
  signal?: AbortSignal;
  headers?: HeadersInit;
  cache?: RequestCache;
  /** Set to false only for intentionally unauthenticated calls. Defaults to true. */
  auth?: boolean;
}

function buildQueryString(query?: QueryParams): string {
  if (!query) return '';

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }

  const serialised = search.toString();
  return serialised ? `?${serialised}` : '';
}

function resolveUrl(path: string, query?: QueryParams): string {
  const trimmed = path.trim();
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const apiPath =
    withSlash === '/api' || withSlash.startsWith('/api/') || withSlash.startsWith('/api?')
      ? withSlash
      : `/api${withSlash}`;

  return `${API_BASE_URL}${apiPath}${buildQueryString(query)}`;
}

function extractErrorMessage(data: unknown): string | null {
  if (typeof data === 'string') {
    const text = data.trim();
    return text && !text.startsWith('<') ? text : null;
  }

  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    for (const key of ['message', 'error', 'detail']) {
      const value = record[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }

  return null;
}

const STATUS_FALLBACK_MESSAGES: Record<number, string> = {
  400: 'Please check the submitted details and try again.',
  401: 'Please sign in to continue.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested record could not be found.',
  409: 'That slot is no longer available. Please choose another time.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'The server ran into a problem. Please try again shortly.',
  503: 'The service is temporarily unavailable. Please try again shortly.',
};

function fallbackMessage(status: number): string {
  return (
    STATUS_FALLBACK_MESSAGES[status] ??
    `Request failed with status ${status}. Please try again.`
  );
}

/**
 * Perform a typed request against the Darul Shifa Express API.
 * Throws `ApiError` for non-2xx responses and network failures (status 0).
 */
export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    query,
    signal,
    headers: extraHeaders,
    cache,
    auth = true,
  } = options;

  const headers = new Headers(extraHeaders);
  headers.set('Accept', 'application/json');

  let payload: BodyInit | undefined;
  if (body !== undefined && body !== null) {
    if (body instanceof FormData) {
      payload = body;
    } else {
      headers.set('Content-Type', 'application/json');
      payload = JSON.stringify(body);
    }
  }

  if (auth) {
    const token = await resolveAuthToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(resolveUrl(path, query), {
      method,
      headers,
      body: payload,
      signal,
      cache,
      credentials: 'include',
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(
      'Unable to reach the Darul Shifa server. Please check your connection and try again.',
      0,
      error,
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  let data: unknown = null;

  if (response.status !== 204) {
    if (contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }
  }

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(data) ?? fallbackMessage(response.status),
      response.status,
      data,
    );
  }

  return data as T;
}

type ReadOptions = Omit<ApiRequestOptions, 'method' | 'body'>;
type WriteOptions = Omit<ApiRequestOptions, 'method' | 'body'>;

/** Convenience methods over `apiFetch`. Paths may be `/doctors` or `/api/doctors`. */
export const api = {
  get<T>(path: string, options?: ReadOptions): Promise<T> {
    return apiFetch<T>(path, { ...options, method: 'GET' });
  },
  post<T, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: WriteOptions,
  ): Promise<T> {
    return apiFetch<T>(path, { ...options, method: 'POST', body });
  },
  patch<T, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: WriteOptions,
  ): Promise<T> {
    return apiFetch<T>(path, { ...options, method: 'PATCH', body });
  },
  put<T, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: WriteOptions,
  ): Promise<T> {
    return apiFetch<T>(path, { ...options, method: 'PUT', body });
  },
  delete<T>(path: string, options?: WriteOptions): Promise<T> {
    return apiFetch<T>(path, { ...options, method: 'DELETE' });
  },
};
