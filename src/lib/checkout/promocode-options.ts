import { mapCheckoutPromocodeOptions } from "@/lib/api/modules/student/cart/mapper";
import { getPackagePromocodes } from "@/lib/api/modules/student/cart/service";
import type { CheckoutPromocodeOption } from "@/lib/api/modules/student/cart/types";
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
 * Fresh listed offers for the checkout package.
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
    const promos = await getPackagePromocodes(
      accessToken,
      packageId,
      websiteCategoryId
    );
    return mapCheckoutPromocodeOptions(promos);
  } catch (error) {
    if (isUnauthorizedError(error)) throw error;
    return [];
  }
}
