import { apiGetOrNull } from "@/lib/api/client";
import { buildApiQuery } from "@/lib/api/query";
import { mapCourseListingBanner } from "@/lib/api/modules/banners/mapper";
import type {
  CourseBannerPageApi,
  CourseListingBannerViewModel,
} from "@/lib/api/modules/banners/types";

const COURSE_BANNER_PATH = "api/website/course-banner";

export interface CourseBannerQuery {
  slug?: string;
  categoryId?: string | number;
}

/**
 * Category-wise courses listing hero.
 * At least one of `slug` or `categoryId` is required. Missing, inactive,
 * or failed lookups return null so the page can hide the banner.
 */
export async function getCourseListingBanner(
  query: CourseBannerQuery
): Promise<CourseListingBannerViewModel | null> {
  const slug = query.slug?.trim() || undefined;
  const categoryId =
    query.categoryId == null ? undefined : String(query.categoryId).trim();
  if (!slug && !categoryId) return null;

  const data = await apiGetOrNull<CourseBannerPageApi>(
    `${COURSE_BANNER_PATH}${buildApiQuery({ slug, categoryId })}`
  );
  return mapCourseListingBanner(data?.banner);
}
