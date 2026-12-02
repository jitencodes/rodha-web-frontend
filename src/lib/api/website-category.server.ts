/**
 * Server-only category header helpers (reads the selected-exam cookie).
 * Import only from Server Components, Route Handlers, or server services.
 */
import { getPreferredWebsiteCategoryId } from "@/lib/api/website-category-preference.server";
import {
  resolveWebsiteCategoryId,
  websiteCategoryHeaders,
  WEBSITE_CATEGORY_HEADER,
} from "@/lib/api/website-category";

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
