import { extractYoutubeId } from "@/lib/api/modules/banners/mapper";
import type {
  PromotionalBannerApi,
  PromotionalBannerGroupApi,
  PromotionalBannerGroupViewModel,
  PromotionalBannerViewModel,
} from "@/lib/api/modules/promotional-banner/types";

function youtubeThumb(id: string): string {
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

function isWithinDateWindow(
  startDate: string | null | undefined,
  endDate: string | null | undefined,
  now = Date.now()
): boolean {
  if (startDate?.trim()) {
    const start = Date.parse(startDate);
    if (!Number.isNaN(start) && now < start) return false;
  }
  if (endDate?.trim()) {
    const end = Date.parse(endDate);
    if (!Number.isNaN(end) && now > end) return false;
  }
  return true;
}

function asCategoryId(value: unknown): number | null {
  const n =
    typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function asSlug(value: unknown): string | null {
  return typeof value === "string" && value.trim()
    ? value.trim().toLowerCase()
    : null;
}

export function mapPromotionalBanner(
  data: PromotionalBannerApi | null | undefined,
  category?: {
    websiteCategoryId?: number | null;
    websiteCategorySlug?: string | null;
  }
): PromotionalBannerViewModel | null {
  if (!data) return null;
  if (!isWithinDateWindow(data.startDate, data.endDate)) return null;

  const title = data.title?.trim() || "Rodha";
  const link = data.link?.trim() || null;
  const mediaUrl = data.mediaUrl?.trim() || null;
  const videoYoutubeLink = data.videoYoutubeLink?.trim() || null;
  const rawType = data.mediaType?.trim().toUpperCase() || "";

  const youtubeId =
    extractYoutubeId(videoYoutubeLink) ||
    extractYoutubeId(mediaUrl) ||
    extractYoutubeId(link);

  const isVideo =
    rawType === "VIDEO" ||
    rawType === "YOUTUBE" ||
    Boolean(extractYoutubeId(videoYoutubeLink));

  const websiteCategoryId = category?.websiteCategoryId ?? null;
  const websiteCategorySlug = category?.websiteCategorySlug ?? null;

  if (isVideo) {
    if (!youtubeId) return null;
    return {
      id: String(data.id ?? "promo-banner"),
      title,
      mediaType: "VIDEO",
      imageUrl: youtubeThumb(youtubeId),
      youtubeId,
      youtubeUrl:
        videoYoutubeLink || `https://www.youtube.com/watch?v=${youtubeId}`,
      link: link || `https://www.youtube.com/watch?v=${youtubeId}`,
      websiteCategoryId,
      websiteCategorySlug,
    };
  }

  if (!mediaUrl) return null;

  return {
    id: String(data.id ?? "promo-banner"),
    title,
    mediaType: "IMAGE",
    imageUrl: mediaUrl,
    youtubeId: null,
    youtubeUrl: null,
    link,
    websiteCategoryId,
    websiteCategorySlug,
  };
}

function mapGroup(
  group: PromotionalBannerGroupApi
): PromotionalBannerGroupViewModel | null {
  const websiteCategoryId = asCategoryId(group.websiteCategoryId);
  const websiteCategorySlug = asSlug(group.websiteCategorySlug);
  const banners = (group.banners ?? [])
    .map((banner) =>
      mapPromotionalBanner(banner, { websiteCategoryId, websiteCategorySlug })
    )
    .filter((banner): banner is PromotionalBannerViewModel => banner != null);

  if (banners.length === 0) return null;

  return {
    websiteCategoryId,
    websiteCategoryName: group.websiteCategoryName?.trim() || null,
    websiteCategorySlug,
    banners,
  };
}

/**
 * Public GET now returns vertical groups. A legacy single-banner object is
 * treated as one unscoped group so an older API still opens the popup.
 */
export function mapPromotionalBannerGroups(
  data: PromotionalBannerGroupApi[] | PromotionalBannerApi | null | undefined
): PromotionalBannerGroupViewModel[] {
  if (!data) return [];

  if (Array.isArray(data)) {
    return data
      .map((group) => mapGroup(group))
      .filter((group): group is PromotionalBannerGroupViewModel => group != null);
  }

  const banner = mapPromotionalBanner(data);
  if (!banner) return [];
  return [
    {
      websiteCategoryId: null,
      websiteCategoryName: null,
      websiteCategorySlug: null,
      banners: [banner],
    },
  ];
}

export function findPromotionalBanner(
  groups: PromotionalBannerGroupViewModel[],
  bannerId: string | number
): PromotionalBannerViewModel | null {
  const id = String(bannerId);
  for (const group of groups) {
    const match = group.banners.find((banner) => banner.id === id);
    if (match) return match;
  }
  return null;
}

/** Contact may send a banner id only when it belongs to the enquiry vertical. */
export function promotionalBannerIdForCategory(
  groups: PromotionalBannerGroupViewModel[],
  bannerId: string | number | null | undefined,
  websiteCategoryId: number | undefined
): number | undefined {
  if (bannerId == null || websiteCategoryId == null) return undefined;
  const banner = findPromotionalBanner(groups, bannerId);
  if (!banner || banner.websiteCategoryId !== websiteCategoryId) return undefined;
  const id = Number.parseInt(banner.id, 10);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}
