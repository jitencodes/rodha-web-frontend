import type { OrderAddonApi } from "@/lib/api/modules/addons/types";

/** Student-safe refund on `GET /student/orders` and `/orders/:id`. */
export interface StudentOrderRefundApi {
  id?: number | string;
  amount?: number | string | null;
  currency?: string | null;
  status?: string | null;
  razorpayRefundId?: string | null;
  reason?: string | null;
  createdAt?: string | null;
  packageId?: number | null;
  courseId?: number | null;
}

export interface StudentOrderPaymentApi {
  id?: number | string;
  status?: string;
  amount?: number | string | null;
  refundedAmount?: number | string | null;
}

export interface OrderItemApi {
  title?: string;
  packageTitle?: string;
  package?: { bannerImageUrl?: string | null; slug?: string } | null;
  course?: { bannerImageUrl?: string | null } | null;
  listPrice?: number | null;
  salePrice?: number | null;
  payableAmount?: number;
  /** `ASSIGNED` | `FAILED` | … */
  graphyAssignStatus?: string | null;
  addons?: OrderAddonApi[] | null;
}

export interface OrderApi {
  id: number | string;
  orderNumber?: string;
  status?: string;
  /** `PURCHASE` | `UPGRADE` */
  kind?: string;
  payableAmount?: number;
  subtotalAmount?: number;
  discountAmount?: number;
  paidAt?: string | null;
  createdAt?: string;
  items?: OrderItemApi[];
  invoices?: Array<{
    invoiceNumber?: string;
    pdfUrl?: string | null;
  }>;
  payments?: StudentOrderPaymentApi[];
  refunds?: StudentOrderRefundApi[] | null;
}

export interface OrdersDataApi {
  items?: OrderApi[];
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface RetryFulfillApi {
  invoice?: { pdfUrl?: string | null } | null;
}
