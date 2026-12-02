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

/**
 * Socket.IO server origin.
 * Prefer `NEXT_PUBLIC_SOCKET_BASE_URL` (direct host/IP) so the browser does not
 * hit the REST API domain — that proxy often 404s `/socket.io` and triggers CORS.
 * `NEXT_PUBLIC_REALTIME_URL` is an alias. Only if both are empty do we fall back
 * to the API origin (which still requires `/socket.io` to be proxied).
 */
export function getRealtimeServerUrl(): string | null {
  const override =
    process.env.NEXT_PUBLIC_SOCKET_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_REALTIME_URL?.trim();
  if (override) {
    try {
      return new URL(override).origin;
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

/** Pause between one recent-purchase toast closing and the next one opening. */
export function getPurchaseToastGapMs(): number {
  return readPositiveInt(
    process.env.NEXT_PUBLIC_PURCHASE_TOAST_GAP_MS,
    DEFAULT_PURCHASE_TOAST_GAP_MS
  );
}

function readPositiveInt(raw: string | undefined, fallback: number): number {
  const trimmed = raw?.trim();
  if (!trimmed) return fallback;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getApiRevalidateSeconds(): number {
  const raw = process.env.API_REVALIDATE_SECONDS?.trim();
  if (!raw) return DEFAULT_REVALIDATE_SECONDS;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0
    ? parsed
    : DEFAULT_REVALIDATE_SECONDS;
}
