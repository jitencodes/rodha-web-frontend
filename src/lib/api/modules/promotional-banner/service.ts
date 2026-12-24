import { apiGetOrNull } from "@/lib/api/client";
import { mapPromotionalBannerGroups } from "@/lib/api/modules/promotional-banner/mapper";
import type {
  PromotionalBannerApi,
  PromotionalBannerGroupApi,
  PromotionalBannerGroupViewModel,
} from "@/lib/api/modules/promotional-banner/types";

const PATH = "api/website/promotional-banner";
/** API Cache-Control is 30s; keep the Next fetch window aligned. */
const PROMO_REVALIDATE_SECONDS = 30;

export async function getPromotionalBannerGroups(): Promise<
  PromotionalBannerGroupViewModel[]
> {
  const data = await apiGetOrNull<
    PromotionalBannerGroupApi[] | PromotionalBannerApi | null
  >(PATH, { revalidate: PROMO_REVALIDATE_SECONDS });
  return mapPromotionalBannerGroups(data);
}
