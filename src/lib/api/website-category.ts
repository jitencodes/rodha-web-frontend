/**
 * `x-website-category-id` helpers safe for Client + Server.
 * Cookie-backed preferred headers live in `website-category.server.ts`.
 */

export const WEBSITE_CATEGORY_HEADER = "x-website-category-id";

export const DEFAULT_WEBSITE_CATEGORY_ID = 1;

function toCategoryId(value: unknown): number | null {
  const parsed =
    typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function resolveWebsiteCategoryId(value: unknown): number {
  return toCategoryId(value) ?? DEFAULT_WEBSITE_CATEGORY_ID;
}

/**
 * Header only when an explicit id is known (e.g. the package vertical).
 * Otherwise sends nothing, so the BFF falls back to the selected-exam cookie
 * instead of pinning the default category.
 */
export function explicitWebsiteCategoryHeaders(
  categoryId?: number | string | null
): Record<string, string> {
  const id = toCategoryId(categoryId);
  return id ? { [WEBSITE_CATEGORY_HEADER]: String(id) } : {};
}

export function websiteCategoryHeaders(
  categoryId?: number | string | null
): Record<string, string> {
  return { [WEBSITE_CATEGORY_HEADER]: String(resolveWebsiteCategoryId(categoryId)) };
}
