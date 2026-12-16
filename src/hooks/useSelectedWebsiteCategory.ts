"use client";

import { useCallback, useEffect, useState } from "react";
import { useAtom, useAtomValue } from "jotai";

import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import {
  hasPreferredWebsiteCategoryCookieClient,
  readPreferredWebsiteCategoryIdClient,
  writePreferredWebsiteCategoryIdClient,
} from "@/lib/api/website-category-preference";
import {
  categoriesAtom,
  selectedWebsiteCategoryIdAtom,
} from "@/lib/store/categories";

function categoryById(
  categories: WebsiteCategoryViewModel[],
  id: number
): WebsiteCategoryViewModel | null {
  return categories.find((cat) => Number(cat.id) === id) ?? null;
}

function categoryBySlug(
  categories: WebsiteCategoryViewModel[],
  slug: string | null | undefined
): WebsiteCategoryViewModel | null {
  if (!slug) return null;
  return categories.find((cat) => cat.slug === slug) ?? null;
}

/**
 * Selected exam vertical (cookie + jotai).
 * Persists so SSR student APIs, Graphy SSO, and `/courses` default listing share the id
 * (MBA = 1 when unset). Public header shows the name once a preference cookie exists
 * (or on `/category/:slug`); writing the preference updates account pages too.
 */
export function useSelectedWebsiteCategory(options?: {
  /** When on `/category/:slug`, sync selection to that vertical. */
  pathnameSlug?: string | null;
}) {
  const categories = useAtomValue(categoriesAtom);
  const [selectedId, setSelectedId] = useAtom(selectedWebsiteCategoryIdAtom);
  const [hasPreference, setHasPreference] = useState(() =>
    hasPreferredWebsiteCategoryCookieClient()
  );

  useEffect(() => {
    const fromCookie = readPreferredWebsiteCategoryIdClient();
    setHasPreference(hasPreferredWebsiteCategoryCookieClient());
    setSelectedId((prev) => (prev === fromCookie ? prev : fromCookie));
  }, [setSelectedId]);

  useEffect(() => {
    const fromPath = categoryBySlug(categories, options?.pathnameSlug);
    if (!fromPath) return;
    const id = Number(fromPath.id);
    if (!Number.isFinite(id) || id <= 0) return;
    // Always refresh slug cookie (middleware home redirect) even when id matches.
    writePreferredWebsiteCategoryIdClient(id, fromPath.slug);
    setHasPreference(true);
    if (id !== selectedId) setSelectedId(id);
  }, [categories, options?.pathnameSlug, selectedId, setSelectedId]);

  const selectedCategory =
    categoryById(categories, selectedId) ??
    categories[0] ??
    null;

  // Backfill slug cookie for visitors who only have the legacy id cookie.
  useEffect(() => {
    if (!hasPreference || !selectedCategory?.slug) return;
    writePreferredWebsiteCategoryIdClient(
      Number(selectedCategory.id),
      selectedCategory.slug
    );
  }, [hasPreference, selectedCategory]);

  const selectCategory = useCallback(
    (category: WebsiteCategoryViewModel) => {
      const id = Number(category.id);
      if (!Number.isFinite(id) || id <= 0) return;
      writePreferredWebsiteCategoryIdClient(id, category.slug);
      setHasPreference(true);
      setSelectedId(id);
    },
    [setSelectedId]
  );

  return {
    categories,
    selectedId,
    selectedCategory,
    /** True when `rodha_website_category_id` cookie is set (or just written). */
    hasPreference,
    selectCategory,
  };
}
