/**
 * Server-only: preferred exam vertical from the request cookie jar.
 * Import only from Server Components, Route Handlers, or server services.
 */
import { cookies } from "next/headers";

import { getActiveCategories } from "@/lib/api/modules/categories/service";
import {
  parsePreferredWebsiteCategoryId,
  parsePreferredWebsiteCategoryIdOrNull,
  parsePreferredWebsiteCategorySlug,
  WEBSITE_CATEGORY_COOKIE,
  WEBSITE_CATEGORY_SLUG_COOKIE,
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

/** Preferred category slug from cookie, or null when unset/invalid. */
export async function getPreferredWebsiteCategorySlugIfSet(): Promise<string | null> {
  try {
    const jar = await cookies();
    return parsePreferredWebsiteCategorySlug(
      jar.get(WEBSITE_CATEGORY_SLUG_COOKIE)?.value
    );
  } catch {
    return null;
  }
}

/**
 * Preferred vertical slug for public listings.
 * Uses the slug cookie when present; otherwise resolves the id cookie.
 * Returns null when the visitor has not picked a category yet.
 */
export async function getPreferredListingCategorySlug(): Promise<string | null> {
  const slug = await getPreferredWebsiteCategorySlugIfSet();
  if (slug) return slug;

  const id = await getPreferredWebsiteCategoryIdIfSet();
  if (id == null) return null;

  const categories = await getActiveCategories();
  return categories.find((item) => Number(item.id) === id)?.slug ?? null;
}

/**
 * Public listing category slug.
 * URL wins (including explicit `all`). Missing param uses the preferred vertical.
 */
export async function resolvePublicListingCategorySlug(
  raw: string | undefined
): Promise<string> {
  const explicit = raw?.trim();
  if (explicit) return explicit;
  return (await getPreferredListingCategorySlug()) ?? "all";
}

/**
 * Public listing category id (faculty filter).
 * URL wins (`all` = unscoped). Missing param uses the preferred vertical id.
 */
export async function resolvePublicListingCategoryId(
  raw: string | undefined
): Promise<string> {
  const explicit = raw?.trim();
  if (explicit === "all") return "";
  if (explicit) return explicit;

  const id = await getPreferredWebsiteCategoryIdIfSet();
  return id != null ? String(id) : "";
}
