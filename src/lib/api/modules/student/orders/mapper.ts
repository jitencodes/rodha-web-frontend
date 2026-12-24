import { mapOrderAddons } from "@/lib/api/modules/addons/mapper";
import type {
  AccountOrder,
  AccountOrderRefund,
  AccountOrderStatus,
  AccountPaymentStatus,
} from "@/lib/account/types";
import { COURSE_IMAGE_FALLBACK } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";
import type {
  OrderApi,
  StudentOrderPaymentApi,
  StudentOrderRefundApi,
} from "./types";

function asAmount(value: unknown): number {
  const n =
    typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  return Number.isFinite(n) ? n : 0;
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatRefundAmount(amount: number, currency: string): string {
  if (!currency || currency.toUpperCase() === "INR") return formatPrice(amount);
  return `${currency.toUpperCase()} ${amount}`;
}

function mapRefundStatusLabel(status: string): string {
  switch (status.toUpperCase()) {
    case "PROCESSED":
      return "Processed";
    case "INITIATED":
      return "In progress";
    case "FAILED":
      return "Failed";
    default:
      return status.replace(/_/g, " ") || "Processed";
  }
}

function mapOrderStatus(status: string | undefined): AccountOrderStatus {
  switch ((status || "").toUpperCase()) {
    case "PAID":
    case "FREE":
      return "completed";
    case "PENDING":
      return "pending";
    case "FAILED":
    case "CANCELLED":
      return "expired";
    default:
      return "pending";
  }
}

function paymentIsRefunded(
  payments: StudentOrderPaymentApi[] | undefined
): boolean {
  return (payments ?? []).some(
    (payment) => (payment.status || "").toUpperCase() === "REFUNDED"
  );
}

function sumRefundedAmount(
  payments: StudentOrderPaymentApi[] | undefined
): number {
  return (payments ?? []).reduce(
    (total, payment) => total + asAmount(payment.refundedAmount),
    0
  );
}

/**
 * My Orders shows Refunded when `refunds.length > 0` or any payment is `REFUNDED`.
 * The order itself stays `PAID`.
 */
export function isStudentOrderRefunded(order: OrderApi): boolean {
  return (order.refunds?.length ?? 0) > 0 || paymentIsRefunded(order.payments);
}

function mapStudentRefund(
  refund: StudentOrderRefundApi,
  index: number
): AccountOrderRefund | null {
  const amount = asAmount(refund.amount);
  const currency = asText(refund.currency) || "INR";
  const status = asText(refund.status);
  const id = refund.id != null ? String(refund.id) : `refund-${index}`;
  if (refund.id == null && amount <= 0 && !status && !asText(refund.reason)) {
    return null;
  }

  return {
    id,
    amount,
    amountLabel: formatRefundAmount(amount, currency),
    currency,
    status: status.toUpperCase(),
    statusLabel: mapRefundStatusLabel(status),
    razorpayRefundId: asText(refund.razorpayRefundId) || undefined,
    reason: asText(refund.reason) || undefined,
    createdAtLabel: formatDate(refund.createdAt),
  };
}

export function mapStudentRefunds(
  refunds: StudentOrderRefundApi[] | null | undefined
): AccountOrderRefund[] {
  return (refunds ?? [])
    .map((refund, index) => mapStudentRefund(refund, index))
    .filter((refund): refund is AccountOrderRefund => refund != null);
}

function mapPaymentStatus(
  orderStatus: string | undefined,
  payments: OrderApi["payments"],
  refunded: boolean
): AccountPaymentStatus {
  if (refunded) return "refunded";
  const payment = payments?.[0]?.status?.toUpperCase();
  if (payment === "CAPTURED") return "paid";
  if (payment === "FAILED") return "failed";
  const status = (orderStatus || "").toUpperCase();
  if (status === "PAID" || status === "FREE") return "paid";
  if (status === "FAILED") return "failed";
  return "pending";
}

function readInvoicePdfUrl(
  order: Pick<OrderApi, "invoices"> | null | undefined
): string | null {
  const url = order?.invoices?.find((invoice) => invoice.pdfUrl?.trim())?.pdfUrl;
  return url?.trim() || null;
}

export { readInvoicePdfUrl };

export function mapStudentOrder(order: OrderApi): AccountOrder {
  const first = order.items?.[0];
  const title =
    first?.title || first?.packageTitle || order.orderNumber || "Order";
  const refunded = isStudentOrderRefunded(order);
  const refunds = mapStudentRefunds(order.refunds);
  const refundedAmount = sumRefundedAmount(order.payments);
  const status = refunded ? "refunded" : mapOrderStatus(order.status);
  const paymentStatus = mapPaymentStatus(order.status, order.payments, refunded);
  const orderItems = order.items ?? [];
  const addons = orderItems.flatMap((item) => mapOrderAddons(item.addons));
  // Buying add-ons for an owned package zeroes every package price.
  const addonsOnly =
    addons.length > 0 &&
    orderItems.every((item) => item.listPrice === 0 && item.salePrice === 0);
  const orderPaid = mapOrderStatus(order.status) === "completed" || refunded;
  const deliveryFailed =
    orderPaid &&
    !refunded &&
    orderItems.some(
      (item) => (item.graphyAssignStatus || "").toUpperCase() === "FAILED"
    );

  return {
    id: String(order.id),
    orderNumber: order.orderNumber || String(order.id),
    title,
    productType: "course",
    purchasedAt: order.paidAt || order.createdAt || "",
    purchasedAtLabel: formatDate(order.paidAt || order.createdAt),
    status,
    statusLabel: refunded
      ? "Refunded"
      : (order.status || status).replace(/_/g, " "),
    paymentStatus,
    paymentStatusLabel:
      paymentStatus.charAt(0).toUpperCase() + paymentStatus.slice(1),
    amount: typeof order.payableAmount === "number" ? order.payableAmount : 0,
    thumbnail:
      first?.package?.bannerImageUrl ||
      first?.course?.bannerImageUrl ||
      COURSE_IMAGE_FALLBACK,
    href: readInvoicePdfUrl(order) ?? undefined,
    // Order stays PAID after a refund, so the invoice remains available.
    invoiceAvailable: orderPaid,
    invoiceGenerating:
      orderPaid &&
      (order.invoices?.length ?? 0) > 0 &&
      !readInvoicePdfUrl(order),
    isUpgrade: (order.kind || "").toUpperCase() === "UPGRADE",
    addons,
    addonsOnly,
    deliveryFailed,
    refunds,
    refundedAmount:
      refundedAmount > 0
        ? refundedAmount
        : refunds.reduce((total, refund) => total + refund.amount, 0),
  };
}
