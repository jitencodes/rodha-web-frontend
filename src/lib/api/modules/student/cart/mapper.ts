import type {
  CheckoutPromocodeOption,
  PackagePromocodesDataApi,
} from "@/lib/api/modules/student/cart/types";
import { discountRequestPromocodes } from "@/lib/api/modules/student/discount-requests/mapper";
import type { DiscountRequestApi } from "@/lib/api/modules/student/discount-requests/types";

function rupees(value: number): string {
  return `₹${value.toLocaleString("en-IN")}`;
}

/** "20% off up to ₹3,000" / "20% off" / "₹500 off". */
export function promocodeOfferLabel(promo: {
  discountType?: string | null;
  discountValue?: number | null;
  maxDiscountValue?: number | null;
}): string {
  const value = promo.discountValue ?? 0;
  if (value <= 0) return "";
  if (promo.discountType === "FLAT") return `${rupees(value)} off`;
  const cap = promo.maxDiscountValue ?? 0;
  return cap > 0 ? `${value}% off up to ${rupees(cap)}` : `${value}% off`;
}

/**
 * Listed codes for the checkout page. `suggestedPromocodeId` is flagged as the
 * best offer; best first, then by estimated saving. Codes the API marks as not
 * applicable are left out.
 */
export function mapCheckoutPromocodeOptions(
  data: PackagePromocodesDataApi | null | undefined
): CheckoutPromocodeOption[] {
  const suggested =
    data?.suggestedPromocodeId != null ? String(data.suggestedPromocodeId) : null;

  return (data?.items ?? [])
    .filter((promo) => promo.applicable !== false && Boolean(promo.code || promo.id))
    .map((promo) => {
      const id = String(promo.id);
      return {
        id,
        code: promo.code || id,
        offerLabel: promocodeOfferLabel(promo) || promo.title || "",
        description: promo.description?.trim() || "",
        estimatedDiscount: promo.estimatedDiscount ?? 0,
        validTill: promo.validTill ?? null,
        autoApply: promo.autoApply !== false,
        isBest: suggested === id,
      };
    })
    .sort(
      (a, b) =>
        Number(b.isBest) - Number(a.isBest) ||
        b.estimatedDiscount - a.estimatedDiscount
    );
}

/**
 * Approved discount-request codes as checkout offers when the package
 * promocodes list does not already include them.
 */
export function mapDiscountRequestCheckoutOffers(
  request: DiscountRequestApi | null | undefined
): CheckoutPromocodeOption[] {
  if (!request || request.status !== "APPROVED") return [];
  return discountRequestPromocodes(request)
    .filter((promo) => promo.isActive !== false && Boolean(promo.code || promo.id))
    .map((promo) => {
      const id = String(promo.id);
      const label =
        promocodeOfferLabel(promo) ||
        (promo.label?.trim() ? `${promo.label.trim()} off` : "");
      return {
        id,
        code: promo.code?.trim() || id,
        offerLabel: label,
        description: "Your approved discount",
        estimatedDiscount: 0,
        validTill: promo.validTill ?? request.validTill ?? null,
        autoApply: true,
        isBest: false,
      };
    });
}

/** Merge listed package offers with approved discount codes (dedupe by id/code). */
export function mergeCheckoutPromocodeOptions(
  listed: CheckoutPromocodeOption[],
  extras: CheckoutPromocodeOption[]
): CheckoutPromocodeOption[] {
  if (extras.length === 0) return listed;
  if (listed.length === 0) return extras;

  const seenIds = new Set(listed.map((offer) => offer.id));
  const seenCodes = new Set(
    listed.map((offer) => offer.code.trim().toUpperCase()).filter(Boolean)
  );
  const merged = [...listed];
  for (const offer of extras) {
    const codeKey = offer.code.trim().toUpperCase();
    if (seenIds.has(offer.id) || (codeKey && seenCodes.has(codeKey))) continue;
    seenIds.add(offer.id);
    if (codeKey) seenCodes.add(codeKey);
    merged.push(offer);
  }
  return merged.sort(
    (a, b) =>
      Number(b.isBest) - Number(a.isBest) ||
      b.estimatedDiscount - a.estimatedDiscount
  );
}
