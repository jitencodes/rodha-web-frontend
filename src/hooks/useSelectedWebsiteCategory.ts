"use client";

import { useCallback, useEffect } from "react";
import { useAtom, useAtomValue } from "jotai";

import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import {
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
 * Account / student selected exam vertical.
 * Persists to cookie so SSR student APIs and Graphy SSO see the same id (MBA = 1 default).
 * Public website header must not use this for display — path-only via ExamSwitcher.
 */
export function useSelectedWebsiteCategory(options?: {
  /** When on `/category/:slug`, sync selection to that vertical (account only). */
  pathnameSlug?: string | null;
}) {
  const categories = useAtomValue(categoriesAtom);
  const [selectedId, setSelectedId] = useAtom(selectedWebsiteCategoryIdAtom);

  useEffect(() => {
    const fromCookie = readPreferredWebsiteCategoryIdClient();
    setSelectedId((prev) => (prev === fromCookie ? prev : fromCookie));
  }, [setSelectedId]);

  useEffect(() => {
    const fromPath = categoryBySlug(categories, options?.pathnameSlug);
    if (!fromPath) return;
    const id = Number(fromPath.id);
    if (!Number.isFinite(id) || id <= 0 || id === selectedId) return;
    writePreferredWebsiteCategoryIdClient(id);
    setSelectedId(id);
  }, [categories, options?.pathnameSlug, selectedId, setSelectedId]);

  const selectedCategory =
    categoryById(categories, selectedId) ??
    categories[0] ??
    null;

  const selectCategory = useCallback(
    (category: WebsiteCategoryViewModel) => {
      const id = Number(category.id);
      if (!Number.isFinite(id) || id <= 0) return;
      writePreferredWebsiteCategoryIdClient(id);
      setSelectedId(id);
    },
    [setSelectedId]
  );

  return {
    categories,
    selectedId,
    selectedCategory,
    selectCategory,
  };
}
