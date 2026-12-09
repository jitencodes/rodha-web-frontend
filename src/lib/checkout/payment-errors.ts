/**
 * Post-Razorpay verify / fulfillment messaging.
 *
 * Verify can fail for two different reasons after money is taken:
 * 1. Unknown / network — payment may still settle; check My Orders.
 * 2. Graphy (or Rodha) fulfillment — access was not granted; not auto-refunded.
 */

export const PAYMENT_UNCONFIRMED =
  "We could not confirm your payment yet. If money was debited, check My Orders before paying again.";

export const FULFILLMENT_SUPPORT_HINT =
  "This charge is not auto-refunded. Please contact support and do not pay again.";

export type PostPaymentFailureKind = "fulfillment" | "unconfirmed" | "other";

export type PostPaymentFailure = {
  kind: PostPaymentFailureKind;
  message: string;
};

/** Graphy / fulfill failures returned on checkout pay (free) or payments/verify (paid). */
export function isFulfillmentFailureMessage(
  message: string | null | undefined
): boolean {
  const m = (message || "").toLowerCase();
  if (!m) return false;
  return (
    m.includes("failed to assign products on graphy") ||
    m.includes("must be available for sale") ||
    m.includes("failed to ensure graphy learner") ||
    m.includes("graphy assign failed") ||
    m.includes("graphy assigned but rodha enrollment failed") ||
    m.includes("order cannot be fulfilled") ||
    m.includes("order item is missing websitecategoryid")
  );
}

/**
 * Prefer the API `message` when present. Only fall back to the generic
 * “could not confirm” copy when verify returned nothing usable.
 */
export function resolvePostPaymentFailure(options: {
  apiError?: string | null;
  status?: number | null;
}): PostPaymentFailure {
  const apiError = options.apiError?.trim() || "";
  const status = options.status ?? null;

  if (apiError && isFulfillmentFailureMessage(apiError)) {
    return {
      kind: "fulfillment",
      message: `${apiError} ${FULFILLMENT_SUPPORT_HINT}`,
    };
  }

  // 5xx after Razorpay usually means fulfill blew up even if the wording varies.
  if (apiError && status != null && status >= 500) {
    return {
      kind: "fulfillment",
      message: `${apiError} ${FULFILLMENT_SUPPORT_HINT}`,
    };
  }

  if (apiError) {
    return { kind: "other", message: apiError };
  }

  return { kind: "unconfirmed", message: PAYMENT_UNCONFIRMED };
}

/** Toast / inline copy for My Orders retry-fulfill failures. */
export function formatFulfillmentRetryError(
  apiError: string | null | undefined,
  fallback = "Unable to retry delivery right now."
): string {
  const message = apiError?.trim() || fallback;
  if (isFulfillmentFailureMessage(message)) {
    return `${message} ${FULFILLMENT_SUPPORT_HINT}`;
  }
  return message;
}
