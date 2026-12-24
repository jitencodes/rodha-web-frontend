import { apiGet, apiPost } from "@/lib/api/client";
import { buildApiQuery } from "@/lib/api/query";
import type { AccountOrder } from "@/lib/account/types";
import { preferredWebsiteCategoryHeaders } from "@/lib/api/website-category.server";
import { mapStudentOrder, readInvoicePdfUrl } from "./mapper";
import type { OrderApi, OrdersDataApi, RetryFulfillApi } from "./types";

export { mapStudentOrder } from "./mapper";

export async function getStudentOrders(
  accessToken: string,
  page = 1,
  limit = 20,
  websiteCategoryId?: number | string | null
): Promise<{ items: AccountOrder[]; totalPages: number; page: number }> {
  const qs = buildApiQuery({ page, limit });
  const data = await apiGet<OrdersDataApi>(
    `api/website/student/orders${qs}`,
    {
      accessToken,
      cache: "no-store",
      headers: await preferredWebsiteCategoryHeaders(websiteCategoryId),
    }
  );
  return {
    items: (data.items ?? []).map(mapStudentOrder),
    page: data.pagination?.page ?? page,
    totalPages: data.pagination?.totalPages ?? 1,
  };
}

/** Invoice PDF link of one order, or `null` while the PDF is still generating. */
export async function getStudentOrderInvoiceUrl(
  accessToken: string,
  orderId: string
): Promise<string | null> {
  const order = await apiGet<OrderApi>(
    `api/website/student/orders/${encodeURIComponent(orderId)}`,
    {
      accessToken,
      cache: "no-store",
      headers: await preferredWebsiteCategoryHeaders(),
    }
  );
  return readInvoicePdfUrl(order);
}

/**
 * Repeats only what failed: delivery and/or a missing invoice PDF (re-queued).
 * Returns the PDF link when it is already there. 409 = refunded or access removed.
 */
export async function retryOrderFulfillment(
  accessToken: string,
  orderId: string
): Promise<{ invoicePdfUrl: string | null }> {
  const data = await apiPost<RetryFulfillApi | null, Record<string, never>>(
    `api/website/student/orders/${encodeURIComponent(orderId)}/retry-fulfill`,
    {},
    { accessToken, headers: await preferredWebsiteCategoryHeaders() }
  );
  return { invoicePdfUrl: data?.invoice?.pdfUrl?.trim() || null };
}
