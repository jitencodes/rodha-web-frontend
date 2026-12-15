/**
 * Client-safe selected-exam cookie helpers.
 * Server cookie reads live in `website-category-preference.server.ts`
 * (do not import that file from Client Components).
 */

export const WEBSITE_CATEGORY_COOKIE = "rodha_website_category_id";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const FALLBACK_ID = 1;

function parseCategoryIdOrNull(value: unknown): number | null {
  if (value == null || String(value).trim() === "") return null;
  const parsed =
    typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseCategoryId(value: unknown): number {
  return parseCategoryIdOrNull(value) ?? FALLBACK_ID;
}

function cookieMatch(raw: string): string | undefined {
  const match = raw.match(
    new RegExp(`(?:^|;\\s*)${WEBSITE_CATEGORY_COOKIE}=([^;]*)`)
  );
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

/** True when the preference cookie is present (not just default MBA). */
export function hasPreferredWebsiteCategoryCookieClient(): boolean {
  if (typeof document === "undefined") return false;
  return cookieMatch(document.cookie) != null;
}

/** Client: preferred id, or `null` when the cookie is unset. */
export function readPreferredWebsiteCategoryIdClientOrNull(): number | null {
  if (typeof document === "undefined") return null;
  return parseCategoryIdOrNull(cookieMatch(document.cookie));
}

/** Client: read preferred category id from `document.cookie` (MBA = 1 when unset). */
export function readPreferredWebsiteCategoryIdClient(): number {
  return readPreferredWebsiteCategoryIdClientOrNull() ?? FALLBACK_ID;
}

/** Client: persist preferred category (readable by SSR on next request). */
export function writePreferredWebsiteCategoryIdClient(categoryId: number): void {
  if (typeof document === "undefined") return;
  const id = parseCategoryId(categoryId);
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${WEBSITE_CATEGORY_COOKIE}=${id}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}

export function parsePreferredWebsiteCategoryId(value: unknown): number {
  return parseCategoryId(value);
}

/** Parse cookie value without MBA fallback — `null` when unset/invalid. */
export function parsePreferredWebsiteCategoryIdOrNull(
  value: unknown
): number | null {
  return parseCategoryIdOrNull(value);
}
