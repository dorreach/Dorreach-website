import { ApiClientError, ApiErrorEnvelope, ApiSuccessEnvelope, PaginationMeta } from '../types/api';

function normalizeApiBaseUrl(raw?: string): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/\/+$/, '');
  if (!cleaned) {
    return '/api/v1';
  }
  // Ensure requests always target the versioned FastAPI prefix (/api/v1) even if host-only URL is configured.
  if (/\/api\/v\d+$/i.test(cleaned)) {
    return cleaned;
  }
  return `${cleaned}/api/v1`;
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v\d+$/i, '');

export function resolveMediaUrl(path?: string | null): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  if (path.startsWith('/')) return `${API_ORIGIN}${path}`;
  return `${API_ORIGIN}/${path}`;
}

// Keep access token strictly in memory (refresh token stays in an httpOnly cookie).
let accessToken: string | null = null;
let refreshHandler: (() => Promise<string | null>) | null = null;
let inFlightRefresh: Promise<string | null> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function registerTokenRefresher(handler: (() => Promise<string | null>) | null): void {
  refreshHandler = handler;
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  skipAuth?: boolean;
  skipRefresh?: boolean;
  idempotencyKey?: string;
}

export interface ApiResult<T> {
  data: T;
  meta?: PaginationMeta;
}

function buildUrl(path: string, params?: RequestOptions['params']): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const fullPath = `${API_BASE_URL}${normalizedPath}`;
  if (!params) return fullPath;
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      search.set(key, String(val));
    }
  });
  const qs = search.toString();
  return qs ? `${fullPath}?${qs}` : fullPath;
}

async function parseErrorResponse(res: Response): Promise<ApiClientError> {
  try {
    const json = (await res.json()) as Partial<ApiErrorEnvelope>;
    if (json?.error?.message) {
      return new ApiClientError(
        json.error.message,
        json.error.code || `HTTP_${res.status}`,
        res.status,
        json.error.details
      );
    }
  } catch {
    // Response was not JSON.
  }
  return new ApiClientError(
    res.statusText || 'Request failed. Please try again.',
    `HTTP_${res.status}`,
    res.status
  );
}

async function runSingleFlightRefresh(): Promise<string | null> {
  if (!refreshHandler) return null;
  if (!inFlightRefresh) {
    inFlightRefresh = refreshHandler().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

async function executeRequest<T>(
  path: string,
  options: RequestOptions = {},
  isRetry = false
): Promise<ApiResult<T>> {
  const { body, params, skipAuth, skipRefresh, idempotencyKey, headers: customHeaders, ...rest } =
    options;

  const headers = new Headers(customHeaders);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (!isFormData && body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!skipAuth && accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  if (idempotencyKey) {
    headers.set('Idempotency-Key', idempotencyKey);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, params), {
      ...rest,
      headers,
      credentials: 'include',
      body: isFormData ? (body as FormData) : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach DorReach API server. Please check your connection and try again.',
      'NETWORK_ERROR',
      0
    );
  }

  if (
    response.status === 401 &&
    !isRetry &&
    !skipRefresh &&
    !skipAuth &&
    refreshHandler !== null
  ) {
    const newToken = await runSingleFlightRefresh();
    if (newToken) {
      return executeRequest<T>(path, options, true);
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return { data: undefined as T };
  }

  const envelope = (await response.json()) as ApiSuccessEnvelope<T>;
  return { data: envelope.data, meta: envelope.meta };
}

export const http = {
  get<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return executeRequest<T>(path, { ...options, method: 'GET' });
  },
  post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return executeRequest<T>(path, { ...options, method: 'POST', body });
  },
  patch<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return executeRequest<T>(path, { ...options, method: 'PATCH', body });
  },
  put<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return executeRequest<T>(path, { ...options, method: 'PUT', body });
  },
  delete<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return executeRequest<T>(path, { ...options, method: 'DELETE' });
  },
};
