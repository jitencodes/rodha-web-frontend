import { apiGet, apiPost } from "@/lib/api/client";
import { buildApiQuery } from "@/lib/api/query";
import { preferredWebsiteCategoryHeaders } from "@/lib/api/website-category.server";
import {
  mapEnrolledPackages,
  mapUpgradeQuote,
  upgradePromoFields,
} from "./mapper";
import type {
  EnrolledPackagesListApi,
  EnrolledPackageViewModel,
  UpgradeCancelResponseApi,
  UpgradeCheckoutResponseApi,
  UpgradeQuoteApi,
  UpgradeQuoteViewModel,
  UpgradePromoSelection,
  UpgradeResumeResponseApi,
  UpgradeVerifyResponseApi,
} from "./types";
import type { VerifyPaymentRequest } from "@/lib/api/modules/student/cart/types";

const PACKAGES_PATH = "api/website/student/packages";
const UPGRADES_PATH = `${PACKAGES_PATH}/upgrades`;

type CategoryId = number | string | null | undefined;

export type StudentEnrolledPackagesQuery = {
  search?: string;
  graphyCategories?: string;
  graphySubCategory1?: string;
};

export async function getStudentEnrolledPackages(
  accessToken: string,
  websiteCategoryId?: CategoryId,
  query: StudentEnrolledPackagesQuery = {}
): Promise<EnrolledPackageViewModel[]> {
  const qs = buildApiQuery({
    search: query.search?.trim() || undefined,
    graphyCategories: query.graphyCategories?.trim() || undefined,
    graphySubCategory1: query.graphySubCategory1?.trim() || undefined,
  });
  const data = await apiGet<EnrolledPackagesListApi>(`${PACKAGES_PATH}${qs}`, {
    accessToken,
    cache: "no-store",
    headers: await preferredWebsiteCategoryHeaders(websiteCategoryId),
  });
  return mapEnrolledPackages(data?.items);
}

/**
 * Upgrade quote. `promo` omitted = API auto-applies the best coupon;
 * a listed id or typed code previews that coupon; `none` quotes without one.
 * Invalid codes come back as 400 with the API message.
 */
export async function getUpgradeQuote(
  accessToken: string,
  params: {
    sourceEnrollmentId: number | string;
    targetPackageId: number | string;
    promo?: UpgradePromoSelection;
  },
  websiteCategoryId?: CategoryId
): Promise<UpgradeQuoteViewModel | null> {
  const promo = upgradePromoFields(params.promo ?? { kind: "auto" });
  const qs = buildApiQuery({
    sourceEnrollmentId: params.sourceEnrollmentId,
    targetPackageId: params.targetPackageId,
    // `promocodeId=null` must reach the API literally (clears the promo).
    promocodeId: promo.promocodeId === null ? "null" : promo.promocodeId,
    code: promo.code,
  });
  const data = await apiGet<UpgradeQuoteApi>(`${UPGRADES_PATH}/quote${qs}`, {
    accessToken,
    cache: "no-store",
    headers: await preferredWebsiteCategoryHeaders(websiteCategoryId),
  });
  return mapUpgradeQuote(data);
}

export type UpgradeCheckoutRequestBody = {
  sourceEnrollmentId: number;
  targetPackageId: number;
  stateName?: string;
  channel?: string;
  /** Linked to the target package and not owned. */
  addonIds?: number[];
  /** Same promo as the final quote. Omit both for auto best; null for none. */
  promocodeId?: number | null;
  code?: string;
} & Record<string, string | number | number[] | null | undefined>;

export async function checkoutPackageUpgrade(
  accessToken: string,
  body: UpgradeCheckoutRequestBody,
  websiteCategoryId?: CategoryId
): Promise<UpgradeCheckoutResponseApi> {
  return apiPost<UpgradeCheckoutResponseApi, UpgradeCheckoutRequestBody>(
    `${UPGRADES_PATH}/checkout`,
    { ...body, channel: "WEB" },
    {
      accessToken,
      headers: {
        "x-channel": "WEB",
        ...await preferredWebsiteCategoryHeaders(websiteCategoryId),
      },
    }
  );
}

export async function verifyPackageUpgradePayment(
  accessToken: string,
  body: VerifyPaymentRequest,
  websiteCategoryId?: CategoryId
): Promise<UpgradeVerifyResponseApi> {
  return apiPost<UpgradeVerifyResponseApi, VerifyPaymentRequest>(
    `${UPGRADES_PATH}/payments/verify`,
    body,
    {
      accessToken,
      headers: await preferredWebsiteCategoryHeaders(websiteCategoryId),
    }
  );
}

/** Re-open Razorpay for a PENDING upgrade (same `razorpayOrderId`). 409 = session gone: cancel instead. */
export async function resumePackageUpgradePayment(
  accessToken: string,
  orderId: number
): Promise<UpgradeResumeResponseApi> {
  return apiPost<UpgradeResumeResponseApi, { orderId: number }>(
    `${UPGRADES_PATH}/payments/resume`,
    { orderId },
    { accessToken }
  );
}

/** Cancel a PENDING upgrade so `availableUpgrades` returns. */
export async function cancelPendingPackageUpgrade(
  accessToken: string,
  orderId: number
): Promise<UpgradeCancelResponseApi> {
  return apiPost<UpgradeCancelResponseApi, { orderId: number }>(
    `${UPGRADES_PATH}/cancel`,
    { orderId },
    { accessToken }
  );
}
