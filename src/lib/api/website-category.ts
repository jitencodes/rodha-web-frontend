/**
 * `x-website-category-id` — the vertical (MBA = 1, …) a student API call is for.
 * Package-scoped calls send the package's own `websiteCategoryId`; calls with
 * no package context use the user's selected exam (cookie), else default `1`.
 */
import { getPreferredWebsiteCategoryId } from "@/lib/api/website-category-preference";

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

export function websiteCategoryHeaders(
  categoryId?: number | string | null
): Record<string, string> {
  return { [WEBSITE_CATEGORY_HEADER]: String(resolveWebsiteCategoryId(categoryId)) };
}

/**
 * Prefer an explicit id (package vertical); otherwise the selected-exam cookie.
 */
export async function preferredWebsiteCategoryHeaders(
  categoryId?: number | string | null
): Promise<Record<string, string>> {
  if (categoryId != null && String(categoryId).trim() !== "") {
    return websiteCategoryHeaders(categoryId);
  }
  return websiteCategoryHeaders(await getPreferredWebsiteCategoryId());
}

/** BFF: header → `categoryId` query → selected-exam cookie → default. */
export async function readWebsiteCategoryId(request: Request): Promise<number> {
  const fromHeader = request.headers.get(WEBSITE_CATEGORY_HEADER);
  if (fromHeader) return resolveWebsiteCategoryId(fromHeader);

  const fromQuery = new URL(request.url).searchParams.get("categoryId");
  if (fromQuery) return resolveWebsiteCategoryId(fromQuery);

  return getPreferredWebsiteCategoryId();
}
