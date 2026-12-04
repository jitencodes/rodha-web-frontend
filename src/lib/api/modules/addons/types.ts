/** Package add-ons — shapes from `Rodha_Package_Addons_FE` Postman. */

export type AddonType =
  | "GRAPHY_COURSE"
  | "BUDDY_PACKAGE"
  | "BOOK"
  | "WEBSITE_PACKAGE";

/** One rule in `dependencyGroups` (`docs/FE_INTEGRATION_PACKAGE_ADDON_DEPENDENCY_GROUPS.md`). */
export type AddonDependencyOp = "AND" | "OR";

export interface AddonDependencyGroupApi {
  addonIds?: Array<number | string> | null;
  /** How ids inside this rule combine. Default `OR`. */
  op?: AddonDependencyOp | string | null;
  /** How this rule joins the previous result (rule 2+). Default `AND`. */
  join?: AddonDependencyOp | string | null;
}

export interface AddonDependencyGroup {
  addonIds: number[];
  op: AddonDependencyOp;
  join: AddonDependencyOp;
}

export interface AddonApi {
  id?: number | string;
  name?: string | null;
  type?: AddonType | string | null;
  /** Offer price: what the student pays. */
  price?: number | string | null;
  /** Optional list price (admin `actualPrice`); shown struck through. */
  actualPrice?: number | string | null;
  isActive?: boolean | null;
  sortOrder?: number | null;
  /** Already in the student's account. */
  owned?: boolean | null;
  selectable?: boolean | null;
  /**
   * Upgrade quote / settings default: pre-tick when true.
   * Cart uses `selectedAddons` instead.
   */
  selected?: boolean | null;
  /** Other package add-ons that must be selected/owned first. */
  dependencyGroups?: AddonDependencyGroupApi[] | null;
  course?: {
    courseTitle?: string | null;
    graphyTitle?: string | null;
  } | null;
  buddyPackage?: { name?: string | null; doubtPoints?: number | null } | null;
  book?: { name?: string | null } | null;
  websitePackage?: {
    packageTitle?: string | null;
    graphyTitle?: string | null;
  } | null;
}

/** Add-on fields carried by packages, cart products and upgrade targets. */
export interface AddonCarrierApi {
  addons?: AddonApi[] | null;
  ownedAddons?: AddonApi[] | null;
  availableAddons?: AddonApi[] | null;
}

export interface AddonViewModel {
  id: number;
  name: string;
  type: AddonType | null;
  typeLabel: string;
  /** Extra line (doubt points, linked course); empty when it repeats the name. */
  detail: string;
  /** Offer price (what is charged). */
  price: number;
  /** List price, only when it is above `price`; null otherwise. */
  actualPrice: number | null;
  owned: boolean;
  selectable: boolean;
  /** Pre-selected by the API (e.g. cart-addons-default on upgrade quote). */
  selected: boolean;
  /** Rules that must be satisfied before this add-on can be ticked. */
  dependencyGroups: AddonDependencyGroup[];
}

/** `items[].addons[]` on an order. */
export interface OrderAddonApi {
  id?: number | string;
  addonId?: number | string | null;
  name?: string | null;
  type?: AddonType | string | null;
  price?: number | string | null;
}

export interface OrderAddonViewModel {
  id: string;
  name: string;
  type: AddonType | null;
  typeLabel: string;
  price: number;
}
