/**
 * Server-only: preferred exam vertical from the request cookie jar.
 * Import only from Server Components, Route Handlers, or server services.
 */
import { cookies } from "next/headers";

import {
  parsePreferredWebsiteCategoryId,
  parsePreferredWebsiteCategoryIdOrNull,
  WEBSITE_CATEGORY_COOKIE,
} from "@/lib/api/website-category-preference";

const FALLBACK_ID = 1;

/** Preferred category from cookie (falls back to MBA = 1). */
export async function getPreferredWebsiteCategoryId(): Promise<number> {
  try {
    const jar = await cookies();
    return parsePreferredWebsiteCategoryId(jar.get(WEBSITE_CATEGORY_COOKIE)?.value);
  } catch {
    return FALLBACK_ID;
  }
}

/**
 * Preferred category only when the cookie is actually set.
 * Used so `/` can serve Home until the visitor picks a vertical.
 */
export async function getPreferredWebsiteCategoryIdIfSet(): Promise<number | null> {
  try {
    const jar = await cookies();
    return parsePreferredWebsiteCategoryIdOrNull(
      jar.get(WEBSITE_CATEGORY_COOKIE)?.value
    );
  } catch {
    return null;
  }
}
