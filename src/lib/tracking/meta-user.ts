import type { AuthUserViewModel } from "@/lib/api/modules/auth/types";
import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";

export type MetaCustomerDetails = {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  state?: string;
  id?: string;
};

export function splitFullName(fullName: string | null | undefined): {
  firstName?: string;
  lastName?: string;
} {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return {};
  return {
    firstName: parts[0],
    lastName: parts.length > 1 ? parts.slice(1).join(" ") : undefined,
  };
}

export function customerFromAuthUser(
  user: AuthUserViewModel | null | undefined,
  extras?: {
    email?: string | null;
    phone?: string | null;
    fullName?: string | null;
    state?: string | null;
  }
): MetaCustomerDetails {
  const names = splitFullName(extras?.fullName || user?.fullName);
  return {
    email: extras?.email?.trim() || user?.email?.trim() || undefined,
    phone: extras?.phone?.trim() || user?.mobile?.trim() || undefined,
    firstName: names.firstName,
    lastName: names.lastName,
    state:
      extras?.state?.trim() ||
      user?.state?.name?.trim() ||
      undefined,
    id: user?.id?.trim() || undefined,
  };
}

/**
 * Pixel `content_category` from the **package** vertical, not the header
 * exam preference. IPMAT (id 4 / slug ipmat) must stay IPMAT.
 */
export function metaContentCategory(
  websiteCategoryId: number | null | undefined,
  categories: WebsiteCategoryViewModel[]
): string | undefined {
  if (websiteCategoryId == null) return undefined;
  const match = categories.find(
    (category) => Number(category.id) === websiteCategoryId
  );
  if (!match) {
    if (websiteCategoryId === 4) return "IPMAT";
    return undefined;
  }
  if (match.slug === "ipmat" || match.name.toUpperCase() === "IPMAT") {
    return "IPMAT";
  }
  return match.name.trim() || undefined;
}
