import type { AuthUserViewModel } from "@/lib/api/modules/auth/types";
import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import {
  customerFromAuthUser,
  metaContentCategory,
} from "@/lib/tracking/meta-user";
import type { PurchaseEcommerce } from "@/lib/tracking/purchase";

export function buildPendingPurchase(input: {
  transactionId: string;
  value: number;
  currency?: string;
  contentName?: string | null;
  packageId?: number | null;
  websiteCategoryId?: number | null;
  categories?: WebsiteCategoryViewModel[];
  user?: AuthUserViewModel | null;
  email?: string | null;
  phone?: string | null;
  fullName?: string | null;
  state?: string | null;
}): Partial<PurchaseEcommerce> {
  const packageId =
    typeof input.packageId === "number" && input.packageId > 0
      ? String(input.packageId)
      : undefined;

  return {
    transaction_id: input.transactionId,
    value: input.value,
    currency: input.currency || "INR",
    content_name: input.contentName?.trim() || undefined,
    content_ids: packageId ? [packageId] : undefined,
    content_category: metaContentCategory(
      input.websiteCategoryId,
      input.categories ?? []
    ),
    websiteCategoryId: input.websiteCategoryId ?? null,
    customer: customerFromAuthUser(input.user, {
      email: input.email,
      phone: input.phone,
      fullName: input.fullName,
      state: input.state,
    }),
  };
}
