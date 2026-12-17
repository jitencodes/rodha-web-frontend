import {
  mapCheckoutPromocodeOptions,
  mapDiscountRequestCheckoutOffers,
  mergeCheckoutPromocodeOptions,
} from "@/lib/api/modules/student/cart/mapper";
import { getPackagePromocodes } from "@/lib/api/modules/student/cart/service";
import type { CheckoutPromocodeOption } from "@/lib/api/modules/student/cart/types";
import { getCurrentDiscountRequestOrNull } from "@/lib/api/modules/student/discount-requests/service";
import { isUnauthorizedError } from "@/lib/auth/session-expired";
import type { CheckoutCart } from "@/lib/checkout/types";

/** Same rule as `loadCheckoutSession`: offers only when buying the package. */
export function cartSellsPackage(
  cart: CheckoutCart,
  packageOwned?: boolean
): boolean {
  const packageId = cart.product?.packageId;
  if (packageId == null || !cart.line) return false;
  const owned =
    packageOwned ??
    (cart.line.listPrice === 0 &&
      cart.line.salePrice === 0 &&
      cart.line.addonAmount > 0);
  return !owned;
}

/**
 * Fresh listed offers for the checkout package, plus approved discount-request
 * codes when the package promocodes list does not already include them.
 * Soft-fails to `[]` (except expired session) so cart mutations still succeed.
 */
export async function loadCheckoutPromocodeOptions(
  accessToken: string,
  cart: CheckoutCart,
  websiteCategoryId?: number | string | null,
  packageOwned?: boolean
): Promise<CheckoutPromocodeOption[]> {
  if (!cartSellsPackage(cart, packageOwned)) return [];
  const packageId = cart.product!.packageId!;
  try {
    const [promos, discount] = await Promise.all([
      getPackagePromocodes(accessToken, packageId, websiteCategoryId),
      getCurrentDiscountRequestOrNull(
        accessToken,
        packageId,
        websiteCategoryId
      ),
    ]);
    return mergeCheckoutPromocodeOptions(
      mapCheckoutPromocodeOptions(promos),
      mapDiscountRequestCheckoutOffers(discount?.request)
    );
  } catch (error) {
    if (isUnauthorizedError(error)) throw error;
    return [];
  }
}
