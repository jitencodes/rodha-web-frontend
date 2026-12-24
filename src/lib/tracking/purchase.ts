/** GTM / dataLayer purchase ecommerce payload after confirmed payment. */

import type { MetaCustomerDetails } from "@/lib/tracking/meta-user";

export type PurchaseEcommerce = {
  transaction_id: string;
  value: number;
  currency: string;
  content_name?: string;
  content_ids?: string[];
  content_category?: string;
  websiteCategoryId?: number | null;
  customer?: MetaCustomerDetails;
};

const PENDING_KEY = "rodha.purchase.pending";
const FIRED_PREFIX = "rodha.purchase.fired:";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function normalizeCustomer(
  input: MetaCustomerDetails | null | undefined
): MetaCustomerDetails | undefined {
  if (!input || typeof input !== "object") return undefined;
  const customer: MetaCustomerDetails = {
    email: asOptionalString(input.email),
    phone: asOptionalString(input.phone),
    firstName: asOptionalString(input.firstName),
    lastName: asOptionalString(input.lastName),
    state: asOptionalString(input.state),
    id: asOptionalString(input.id),
  };
  return Object.values(customer).some(Boolean) ? customer : undefined;
}

function normalizePurchase(
  input: Partial<PurchaseEcommerce> | null | undefined
): PurchaseEcommerce | null {
  if (!input) return null;
  const transaction_id =
    typeof input.transaction_id === "string"
      ? input.transaction_id.trim()
      : "";
  const value = Number(input.value);
  const currency =
    typeof input.currency === "string" && input.currency.trim()
      ? input.currency.trim().toUpperCase()
      : "INR";
  if (!transaction_id || !Number.isFinite(value) || value < 0) return null;

  const content_ids = Array.isArray(input.content_ids)
    ? input.content_ids.map((id) => String(id).trim()).filter(Boolean)
    : undefined;
  const websiteCategoryId =
    typeof input.websiteCategoryId === "number" &&
    Number.isFinite(input.websiteCategoryId)
      ? input.websiteCategoryId
      : null;

  return {
    transaction_id,
    value,
    currency,
    content_name: asOptionalString(input.content_name),
    content_ids: content_ids?.length ? content_ids : undefined,
    content_category: asOptionalString(input.content_category),
    websiteCategoryId,
    customer: normalizeCustomer(input.customer),
  };
}

/** Persist purchase details across the redirect to the success page. */
export function storePendingPurchase(
  input: Partial<PurchaseEcommerce>
): void {
  if (!isBrowser()) return;
  const purchase = normalizePurchase(input);
  if (!purchase) return;
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(purchase));
  } catch {
    // ignore quota / private mode
  }
}

function readPendingPurchase(): PurchaseEcommerce | null {
  if (!isBrowser()) return null;
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    return normalizePurchase(JSON.parse(raw) as Partial<PurchaseEcommerce>);
  } catch {
    return null;
  }
}

function clearPendingPurchase(): void {
  if (!isBrowser()) return;
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // ignore
  }
}

function wasPurchaseFired(transactionId: string): boolean {
  if (!isBrowser()) return true;
  try {
    return sessionStorage.getItem(`${FIRED_PREFIX}${transactionId}`) === "1";
  } catch {
    return false;
  }
}

function markPurchaseFired(transactionId: string): void {
  if (!isBrowser()) return;
  try {
    sessionStorage.setItem(`${FIRED_PREFIX}${transactionId}`, "1");
  } catch {
    // ignore
  }
}

/** Push GA4-style ecommerce purchase to GTM dataLayer. */
export function pushPurchaseDataLayer(purchase: PurchaseEcommerce): void {
  if (!isBrowser()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "purchase",
    ecommerce: {
      transaction_id: purchase.transaction_id,
      value: purchase.value,
      currency: purchase.currency,
    },
  });
}

/**
 * Read pending purchase from checkout redirect, fire dataLayer once per
 * paid transaction_id, then clear pending. Returns the purchase only when
 * newly fired so Meta Pixel can use the same values without duplicates.
 */
export function consumePendingPurchase(): PurchaseEcommerce | null {
  const purchase = readPendingPurchase();
  if (!purchase) return null;
  clearPendingPurchase();
  if (wasPurchaseFired(purchase.transaction_id)) {
    return null;
  }
  if (purchase.value > 0) {
    pushPurchaseDataLayer(purchase);
  }
  markPurchaseFired(purchase.transaction_id);
  return purchase;
}
