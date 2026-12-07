import {
  getApiBaseUrl,
  getApiKey,
  getApiRevalidateSeconds,
  getApiSource,
} from "@/lib/api/env";
import { isSoftBlockBody, SOFT_BLOCK_STATUS } from "@/lib/api/soft-block";
import { ApiError, type ApiEnvelope } from "@/lib/api/types";

export interface ApiGetOptions {
  /** Override default revalidate (seconds). */
  revalidate?: number;
  /** Abort / extra fetch init. */
  signal?: AbortSignal;
  /** Bearer token for authenticated student APIs. */
  accessToken?: string;
  /** Force no-store (authenticated GETs). */
  cache?: RequestCache;
  /** Extra request headers (e.g. `x-website-category-id`). */
  headers?: Record<string, string>;
}

export interface ApiMutateOptions {
  signal?: AbortSignal;
  accessToken?: string;
  headers?: Record<string, string>;
  /** Optional JSON body for DELETE requests that need one. */
  body?: string;
}

function buildHeaders(options: {
  accessToken?: string;
  json?: boolean;
  extra?: Record<string, string>;
}): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "x-source": getApiSource(),
  };
  if (options.json) {
    headers["Content-Type"] = "application/json";
  }
  const apiKey = getApiKey();
  if (apiKey) {
    headers["x-api-key"] = apiKey;
  }
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }
  if (options.extra) {
    Object.assign(headers, options.extra);
  }
  return headers;
}

async function parseEnvelope<T>(
  path: string,
  response: Response
): Promise<T> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiError(`Invalid JSON from ${path}`, response.status);
  }

  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof (body as { message: unknown }).message === "string"
        ? (body as { message: string }).message
        : `Request failed: ${response.status}`;
    throw new ApiError(message, response.status, body);
  }

  const envelope = body as ApiEnvelope<T>;
  if (!envelope || envelope.success !== true) {
    throw new ApiError(
      envelope?.message || `API returned unsuccessful response for ${path}`,
      isSoftBlockBody(body) ? SOFT_BLOCK_STATUS : response.status,
      body
    );
  }

  return envelope.data;
}

/**
 * Shared GET for public website APIs.
 * Unwraps `{ success, message, data }` and returns `data`.
 */
export async function apiGet<T>(
  path: string,
  options: ApiGetOptions = {}
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      "NEXT_PUBLIC_API_BASE_URL is not configured",
      0
    );
  }

  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  const url = `${baseUrl}${normalizedPath}`;

  const headers = buildHeaders({
    accessToken: options.accessToken,
    extra: options.headers,
  });
  const revalidate = options.revalidate ?? getApiRevalidateSeconds();
  const useNoStore =
    options.cache === "no-store" || Boolean(options.accessToken);

  const response = await fetch(url, {
    method: "GET",
    headers,
    signal: options.signal,
    ...(useNoStore
      ? { cache: "no-store" as const }
      : { next: { revalidate } }),
  });

  return parseEnvelope<T>(path, response);
}

export interface ApiPostOptions extends ApiMutateOptions {}

/**
 * Shared POST for public website APIs (contact / leads / auth).
 * Unwraps `{ success, message, data }` and returns `data`.
 */
export async function apiPost<TResponse, TBody>(
  path: string,
  body: TBody,
  options: ApiPostOptions = {}
): Promise<TResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      "NEXT_PUBLIC_API_BASE_URL is not configured",
      0
    );
  }

  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  const url = `${baseUrl}${normalizedPath}`;

  const response = await fetch(url, {
    method: "POST",
    headers: buildHeaders({
      accessToken: options.accessToken,
      json: true,
      extra: options.headers,
    }),
    body: JSON.stringify(body),
    signal: options.signal,
    cache: "no-store",
  });

  return parseEnvelope<TResponse>(path, response);
}

export async function apiPatch<TResponse, TBody>(
  path: string,
  body: TBody,
  options: ApiMutateOptions = {}
): Promise<TResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      "NEXT_PUBLIC_API_BASE_URL is not configured",
      0
    );
  }

  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  const url = `${baseUrl}${normalizedPath}`;

  const response = await fetch(url, {
    method: "PATCH",
    headers: buildHeaders({
      accessToken: options.accessToken,
      json: true,
      extra: options.headers,
    }),
    body: JSON.stringify(body),
    signal: options.signal,
    cache: "no-store",
  });

  return parseEnvelope<TResponse>(path, response);
}

export async function apiDelete<TResponse>(
  path: string,
  options: ApiMutateOptions = {}
): Promise<TResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      "NEXT_PUBLIC_API_BASE_URL is not configured",
      0
    );
  }

  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  const url = `${baseUrl}${normalizedPath}`;

  const hasBody = typeof options.body === "string";
  const response = await fetch(url, {
    method: "DELETE",
    headers: buildHeaders({
      accessToken: options.accessToken,
      json: hasBody,
      extra: options.headers,
    }),
    body: hasBody ? options.body : undefined,
    signal: options.signal,
    cache: "no-store",
  });

  return parseEnvelope<TResponse>(path, response);
}

/**
 * Multipart POST — do not set Content-Type (boundary is set by fetch).
 * Used for profile picture, forum message attachments, etc.
 */
export async function apiPostFormData<TResponse>(
  path: string,
  form: FormData,
  options: ApiMutateOptions = {}
): Promise<TResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      "NEXT_PUBLIC_API_BASE_URL is not configured",
      0
    );
  }

  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  const url = `${baseUrl}${normalizedPath}`;

  const response = await fetch(url, {
    method: "POST",
    headers: buildHeaders({
      accessToken: options.accessToken,
      extra: options.headers,
    }),
    body: form,
    signal: options.signal,
    cache: "no-store",
  });

  return parseEnvelope<TResponse>(path, response);
}

/**
 * Soft-fail wrapper for layout/page loads — returns null on any error
 * so empty UI can hide instead of crashing SSR.
 */
export async function apiGetOrNull<T>(
  path: string,
  options?: ApiGetOptions
): Promise<T | null> {
  if (!getApiBaseUrl()) {
    if (process.env.NODE_ENV === "development") {
      console.warn(
        `[apiGetOrNull] ${path}: NEXT_PUBLIC_API_BASE_URL is not configured`
      );
    }
    return null;
  }

  try {
    return await apiGet<T>(path, options);
  } catch (error) {
    // #region agent log
    {
      const status =
        error instanceof ApiError ? error.status : undefined;
      fetch("http://127.0.0.1:7331/ingest/539f300b-4ba6-49bb-83d3-9fd84c4ec31d", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Debug-Session-Id": "227c1e",
        },
        body: JSON.stringify({
          sessionId: "227c1e",
          runId: "pre-fix",
          hypothesisId: "A",
          location: "client.ts:apiGetOrNull:catch",
          message: "apiGetOrNull soft-fail",
          data: {
            path,
            status,
            isApiError: error instanceof ApiError,
            errorMessage:
              error instanceof Error ? error.message : String(error),
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
    }
    // #endregion
    if (process.env.NODE_ENV === "development") {
      console.warn(`[apiGetOrNull] ${path}`, error);
    }
    return null;
  }
}
