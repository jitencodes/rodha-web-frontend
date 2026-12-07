"use client";

import { useEffect, useRef } from "react";
import { Provider } from "jotai";
import { createStore } from "jotai/vanilla";

import {
  categoriesAtom,
  selectedWebsiteCategoryIdAtom,
} from "@/lib/store/categories";
import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import { DEFAULT_WEBSITE_CATEGORY_ID } from "@/lib/api/website-category";
import { readPreferredWebsiteCategoryIdClient } from "@/lib/api/website-category-preference";

interface WebsiteStoreProviderProps {
  categories: WebsiteCategoryViewModel[];
  /** SSR-preferred exam id from cookie (optional). */
  selectedCategoryId?: number;
  children: React.ReactNode;
}

export function WebsiteStoreProvider({
  categories,
  selectedCategoryId = DEFAULT_WEBSITE_CATEGORY_ID,
  children,
}: WebsiteStoreProviderProps) {
  const storeRef = useRef<ReturnType<typeof createStore> | null>(null);

  if (!storeRef.current) {
    storeRef.current = createStore();
    storeRef.current.set(categoriesAtom, categories);
    storeRef.current.set(selectedWebsiteCategoryIdAtom, selectedCategoryId);
  }

  useEffect(() => {
    storeRef.current?.set(categoriesAtom, categories);
  }, [categories]);

  useEffect(() => {
    const fromCookie = readPreferredWebsiteCategoryIdClient();
    storeRef.current?.set(selectedWebsiteCategoryIdAtom, fromCookie);
  }, [selectedCategoryId]);

  return (
    <Provider store={storeRef.current}>
      {children}
    </Provider>
  );
}
