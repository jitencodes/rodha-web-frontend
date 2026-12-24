/**
 * API env helpers. Base URL must include a trailing slash
 * (Postman concatenates as `{{baseUrl}}api/website/...`).
 */

const DEFAULT_ANNOUNCEMENT_INTERVAL_MS = 8000;
const DEFAULT_PROMO_DIALOG_DELAY_MS = 2500;
const DEFAULT_PROMO_CAROUSEL_INTERVAL_MS = 5000;
const DEFAULT_PURCHASE_TOAST_MS = 10000;
const DEFAULT_PURCHASE_TOAST_GAP_MS = 5000;
const DEFAULT_REVALIDATE_SECONDS = 60;

export function getApiBaseUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!raw) return null;
  return raw.endsWith("/") ? raw : `${raw}/`;
}

/** Direct Socket.IO host from env (may be plain HTTP). */
export function getSocketProxyTarget(): string | null {
  const override =
    process.env.NEXT_PUBLIC_SOCKET_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_REALTIME_URL?.trim();
  if (!override) return null;
  try {
    return new URL(override).origin;
  } catch {
    return null;
  }
}

/**
 * Where the browser should dial Socket.IO.
 *
 * HTTPS pages cannot open plain `http://` socket hosts (mixed content). In that
 * case we dial same-origin and use `/api/realtime/socket` which proxies to the
 * Node host (Vercel rewrites to `/socket.io` are unreliable — 404/308).
 */
export function getRealtimeConnection(): {
  url: string;
  path: string;
  sameOriginProxy: boolean;
} | null {
  const target = getSocketProxyTarget();
  const configuredPath = getConfiguredRealtimePath();

  if (typeof window !== "undefined") {
    if (target) {
      try {
        const parsed = new URL(target);
        if (
          window.location.protocol === "https:" &&
          parsed.protocol === "http:"
        ) {
          return {
            url: window.location.origin,
            path: "/api/realtime/socket",
            sameOriginProxy: true,
          };
        }
        return {
          url: parsed.origin,
          path: configuredPath,
          sameOriginProxy: false,
        };
      } catch {
        return null;
      }
    }
    const base = getApiBaseUrl();
    if (!base) return null;
    try {
      return {
        url: new URL(base).origin,
        path: configuredPath,
        sameOriginProxy: false,
      };
    } catch {
      return null;
    }
  }

  // SSR helpers (rewrites / diagnostics).
  if (target) {
    return { url: target, path: configuredPath, sameOriginProxy: false };
  }
  const base = getApiBaseUrl();
  if (!base) return null;
  try {
    return {
      url: new URL(base).origin,
      path: configuredPath,
      sameOriginProxy: false,
    };
  } catch {
    return null;
  }
}

/** @deprecated Prefer `getRealtimeConnection().url`. */
export function getRealtimeServerUrl(): string | null {
  return getRealtimeConnection()?.url ?? null;
}

/** True when the browser must use the same-origin API proxy (HTTPS → HTTP). */
export function usesSameOriginSocketProxy(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(getRealtimeConnection()?.sameOriginProxy);
}

function getConfiguredRealtimePath(): string {
  const raw = process.env.NEXT_PUBLIC_REALTIME_PATH?.trim();
  if (!raw) return "/socket.io";
  return raw.startsWith("/") ? raw : `/${raw}`;
}

/**
 * Socket.IO path the client should use (may be the API proxy path on HTTPS).
 */
export function getRealtimePath(): string {
  if (typeof window !== "undefined") {
    return getRealtimeConnection()?.path ?? getConfiguredRealtimePath();
  }
  return getConfiguredRealtimePath();
}

export function getApiSource(): string {
  return process.env.NEXT_PUBLIC_API_SOURCE?.trim() || "website";
}

/** Optional server-only key — only sent when set. */
export function getApiKey(): string | null {
  const key = process.env.API_KEY?.trim();
  return key || null;
}

export function getAnnouncementIntervalMs(): number {
  return readPositiveInt(
    process.env.NEXT_PUBLIC_ANNOUNCEMENT_INTERVAL_MS,
    DEFAULT_ANNOUNCEMENT_INTERVAL_MS
  );
}

export function getPromoDialogDelayMs(): number {
  return readPositiveInt(
    process.env.NEXT_PUBLIC_PROMO_DIALOG_DELAY_MS,
    DEFAULT_PROMO_DIALOG_DELAY_MS
  );
}

export function getPromoCarouselIntervalMs(): number {
  return readPositiveInt(
    process.env.NEXT_PUBLIC_PROMO_CAROUSEL_INTERVAL_MS,
    DEFAULT_PROMO_CAROUSEL_INTERVAL_MS
  );
}

export function getPurchaseToastMs(): number {
  return readPositiveInt(
    process.env.NEXT_PUBLIC_PURCHASE_TOAST_MS,
    DEFAULT_PURCHASE_TOAST_MS
  );
}

export function getPurchaseToastGapMs(): number {
  return readPositiveInt(
    process.env.NEXT_PUBLIC_PURCHASE_TOAST_GAP_MS,
    DEFAULT_PURCHASE_TOAST_GAP_MS
  );
}

export function getApiRevalidateSeconds(): number {
  return readPositiveInt(
    process.env.API_REVALIDATE_SECONDS,
    DEFAULT_REVALIDATE_SECONDS
  );
}

function readPositiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(String(raw ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
