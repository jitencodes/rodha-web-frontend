import { apiGet } from "@/lib/api/client";
import { SOFT_BLOCK_STATUS } from "@/lib/api/soft-block";
import { preferredWebsiteCategoryHeaders } from "@/lib/api/website-category.server";
import { ApiError } from "@/lib/api/types";
import { isPermissionDeniedBody } from "@/lib/auth/session-expired";
import {
  mapContinueWatchingItems,
  mapLiveContentItems,
  type AccountLiveContentItem,
} from "@/lib/api/modules/student/courses/mapper";
import type { StudentLiveContentApi } from "@/lib/api/modules/student/courses/types";
import type {
  ContinueWatchingItem,
  LearningProgress,
  RecommendedProduct,
} from "@/lib/account/types";
import { COURSE_IMAGE_FALLBACK } from "@/lib/constants";
import {
  packageBuyNowHref,
  packagePurchaseCtaLabel,
  packageViewCourseHref,
} from "@/lib/packages/buy-now";

interface DashboardApi {
  courseStats?: {
    completed?: number;
    inProgress?: number;
    notStarted?: number;
    total?: number;
    learningProgressPercentage?: number;
  };
  todayContents?: StudentLiveContentApi[] | null;
  continueWatching?: unknown[];
  recommended?: Array<{
    type?: string;
    id?: number | string;
    slug?: string;
    title?: string;
    bannerImageUrl?: string | null;
    language?: string | null;
    price?: number | null;
    discountedPrice?: number | null;
    promocode?: {
      code?: string | null;
      discount?: number | string | null;
    } | null;
    isSelfEnrolled?: boolean | null;
  }>;
  latestOrders?: unknown[];
}

export interface StudentDashboardViewModel {
  todayContents: AccountLiveContentItem[];
  continueWatching: ContinueWatchingItem[];
  recommended: RecommendedProduct[];
  learningProgress: LearningProgress;
}

function asNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function emptyDashboard(): StudentDashboardViewModel {
  return {
    todayContents: [],
    continueWatching: [],
    recommended: [],
    learningProgress: {
      percent: 0,
      completed: 0,
      inProgress: 0,
      notStarted: 0,
      title: "Learning Progress",
      encouragement: "Keep going — consistency wins.",
    },
  };
}

function mapDashboardPayload(data: DashboardApi): StudentDashboardViewModel {
  const stats = data.courseStats ?? {};
  const continueWatching = mapContinueWatchingItems(
    data.continueWatching as never
  );

  const recommended: RecommendedProduct[] = [];
  for (const item of data.recommended ?? []) {
    const title = typeof item.title === "string" ? item.title.trim() : "";
    const id = item.id != null ? String(item.id) : "";
    const slug = typeof item.slug === "string" ? item.slug : "";
    if (!title || !id) continue;
    const price = asNumber(item.discountedPrice ?? item.price);
    const appliedCouponCode =
      typeof item.promocode?.code === "string"
        ? item.promocode?.code.trim()
        : undefined;
    const original = asNumber(item.price);
    const discountPercent =
      original > price && original > 0
        ? Math.round(((original - price) / original) * 100)
        : 0;
    const isSelfEnrolled = item.isSelfEnrolled === true;
    recommended.push({
      id,
      title,
      tag: typeof item.language === "string" ? item.language : "Package",
      thumbnail:
        (typeof item.bannerImageUrl === "string" && item.bannerImageUrl) ||
        COURSE_IMAGE_FALLBACK,
      price,
      originalPrice: original > price ? original : price,
      discountPercent,
      appliedCouponCode,
      href: slug ? `/courses/${slug}` : "/courses",
      ctaHref: isSelfEnrolled
        ? packageViewCourseHref(id)
        : packageBuyNowHref(id, slug || undefined),
      ctaLabel: packagePurchaseCtaLabel({ isSelfEnrolled, price }),
      isSelfEnrolled,
      productType: "course",
    });
  }

  return {
    todayContents: mapLiveContentItems(data.todayContents),
    continueWatching,
    recommended,
    learningProgress: {
      percent: asNumber(stats.learningProgressPercentage),
      completed: asNumber(stats.completed),
      inProgress: asNumber(stats.inProgress),
      notStarted: asNumber(stats.notStarted),
      title: "Learning Progress",
      encouragement: "Keep going — consistency wins.",
    },
  };
}

export async function getStudentDashboard(
  accessToken: string
): Promise<StudentDashboardViewModel> {
  try {
    const data = await apiGet<DashboardApi>("api/website/student/dashboard", {
      accessToken,
      cache: "no-store",
      headers: await preferredWebsiteCategoryHeaders(),
    });
    return mapDashboardPayload(data ?? {});
  } catch (error) {
    // Soft-blocked: the student gate covers the page until it is resolved.
    if (error instanceof ApiError && error.status === SOFT_BLOCK_STATUS) {
      return emptyDashboard();
    }
    // Dual-role RBAC deny (JWT valid, student routes not yet open) — keep shell.
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403) &&
      isPermissionDeniedBody(error.body)
    ) {
      return emptyDashboard();
    }
    throw error;
  }
}
