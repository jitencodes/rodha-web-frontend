import type { MetadataRoute } from "next";

import {
  getSitemapEntriesForModule,
  SITEMAP_MODULES,
} from "@/lib/seo/sitemap-entries";

/**
 * Sitemaps are cached by default (built once). Forum topics and blogs change
 * daily, so rebuild hourly or new topics never reach Google's sitemap.
 */
export const revalidate = 3600;

export async function generateSitemaps() {
  return SITEMAP_MODULES.map((id) => ({ id }));
}

export default async function sitemap(props: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const id = await props.id;
  return getSitemapEntriesForModule(id);
}
