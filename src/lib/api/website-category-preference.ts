/**
 * Client-safe selected-exam cookie helpers.
 * Server cookie reads live in `website-category-preference.server.ts`
 * (do not import that file from Client Components).
 */

export const WEBSITE_CATEGORY_COOKIE = "rodha_website_category_id";
/** Slug mirror of the preferred vertical — used by middleware to skip `/` flash. */
export const WEBSITE_CATEGORY_SLUG_COOKIE = "rodha_website_category_slug";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const FALLBACK_ID = 1;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

function parseCategoryIdOrNull(value: unknown): number | null {
  if (value == null || String(value).trim() === "") return null;
  const parsed =
    typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseCategoryId(value: unknown): number {
  return parseCategoryIdOrNull(value) ?? FALLBACK_ID;
}

function normalizeCategorySlug(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const slug = value.trim().toLowerCase();
  return SLUG_RE.test(slug) ? slug : null;
}

function cookieMatch(raw: string, name: string): string | undefined {
  const match = raw.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

function cookieSecureSuffix(): string {
  return typeof window !== "undefined" && window.location.protocol === "https:"
    ? "; Secure"
    : "";
}

function writeCookie(name: string, value: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax${cookieSecureSuffix()}`;
}

/** True when the preference cookie is present (not just default MBA). */
export function hasPreferredWebsiteCategoryCookieClient(): boolean {
  if (typeof document === "undefined") return false;
  return cookieMatch(document.cookie, WEBSITE_CATEGORY_COOKIE) != null;
}

/** Client: preferred id, or `null` when the cookie is unset. */
export function readPreferredWebsiteCategoryIdClientOrNull(): number | null {
  if (typeof document === "undefined") return null;
  return parseCategoryIdOrNull(
    cookieMatch(document.cookie, WEBSITE_CATEGORY_COOKIE)
  );
}

/** Client: read preferred category id from `document.cookie` (MBA = 1 when unset). */
export function readPreferredWebsiteCategoryIdClient(): number {
  return readPreferredWebsiteCategoryIdClientOrNull() ?? FALLBACK_ID;
}

/** Client: preferred category slug for home redirects (null when unset/invalid). */
export function readPreferredWebsiteCategorySlugClient(): string | null {
  if (typeof document === "undefined") return null;
  return normalizeCategorySlug(
    cookieMatch(document.cookie, WEBSITE_CATEGORY_SLUG_COOKIE)
  );
}

/**
 * Client: persist preferred category id (+ optional slug for middleware home redirect).
 */
export function writePreferredWebsiteCategoryIdClient(
  categoryId: number,
  slug?: string | null
): void {
  if (typeof document === "undefined") return;
  const id = parseCategoryId(categoryId);
  writeCookie(WEBSITE_CATEGORY_COOKIE, String(id));
  const normalizedSlug = normalizeCategorySlug(slug);
  if (normalizedSlug) {
    writeCookie(WEBSITE_CATEGORY_SLUG_COOKIE, normalizedSlug);
  }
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

/** Parse slug cookie value — `null` when unset/invalid. */
export function parsePreferredWebsiteCategorySlug(
  value: unknown
): string | null {
  return normalizeCategorySlug(value);
}
