import { atom } from "jotai";

import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import { DEFAULT_WEBSITE_CATEGORY_ID } from "@/lib/api/website-category";

export const categoriesAtom = atom<WebsiteCategoryViewModel[]>([]);

/** Selected exam vertical id (numeric API id). Synced with cookie across headers. */
export const selectedWebsiteCategoryIdAtom = atom<number>(
  DEFAULT_WEBSITE_CATEGORY_ID
);