/**
 * API env helpers. Base URL must include a trailing slash
 * (Postman concatenates as `{{baseUrl}}api/website/...`).
 */

const DEFAULT_ANNOUNCEMENT_INTERVAL_MS = 8000;
const DEFAULT_PROMO_DIALOG_DELAY_MS = 2500;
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
 * Socket.IO origin the browser should dial.
 *
 * HTTPS pages cannot open `http://` socket hosts (mixed content). In that case
 * we return the page origin and Next.js rewrites `/socket.io` to the HTTP host.
 */
export function getRealtimeServerUrl(): string | null {
  const target = getSocketProxyTarget();
  if (typeof window !== "undefined") {
    if (target) {
      try {
        const parsed = new URL(target);
        if (
          window.location.protocol === "https:" &&
          parsed.protocol === "http:"
        ) {
          return window.location.origin;
        }
        return parsed.origin;
      } catch {
        return null;
      }
    }
    const base = getApiBaseUrl();
    if (!base) return null;
    try {
      return new URL(base).origin;
    } catch {
      return null;
    }
  }

  // SSR / config: prefer the configured socket host, else the API origin.
  if (target) return target;
  const base = getApiBaseUrl();
  if (!base) return null;
  try {
    return new URL(base).origin;
  } catch {
    return null;
  }
}

/** True when the browser must use same-origin + rewrite (HTTPS → HTTP socket). */
export function usesSameOriginSocketProxy(): boolean {
  if (typeof window === "undefined") return false;
  const target = getSocketProxyTarget();
  if (!target) return false;
  try {
    const parsed = new URL(target);
    return (
      window.location.protocol === "https:" && parsed.protocol === "http:"
    );
  } catch {
    return false;
  }
}

/**
 * Socket.IO path on that origin: `/socket.io` (not under `/rodha/api`).
 * `NEXT_PUBLIC_REALTIME_PATH` overrides it if a proxy mounts it elsewhere.
 */
export function getRealtimePath(): string {
  const raw = process.env.NEXT_PUBLIC_REALTIME_PATH?.trim();
  if (!raw) return "/socket.io";
  return raw.startsWith("/") ? raw : `/${raw}`;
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
