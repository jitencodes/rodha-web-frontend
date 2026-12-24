"use client";

import { useEffect } from "react";
import { getMetaPixelId } from "@/lib/constants";
import type { MetaCustomerDetails } from "@/lib/tracking/meta-user";

type FbqFn = {
  (...args: unknown[]): void;
  queue?: unknown[];
  push?: FbqFn;
  loaded?: boolean;
  version?: string;
  callMethod?: (...args: unknown[]) => void;
};

declare global {
  interface Window {
    fbq?: FbqFn;
    _fbq?: FbqFn;
  }
}

function callFbq(...args: unknown[]) {
  const fbq = window.fbq;
  if (typeof fbq === "function") {
    fbq(...args);
  }
}

export type MetaCommerceParams = {
  value?: number;
  currency?: string;
  content_name?: string;
  content_ids?: string[];
  content_category?: string;
  content_type?: string;
};

function commerceParams(input: MetaCommerceParams): Record<string, unknown> {
  const params: Record<string, unknown> = {};
  if (typeof input.value === "number" && Number.isFinite(input.value)) {
    params.value = input.value;
  }
  if (input.currency) params.currency = input.currency;
  if (input.content_name) params.content_name = input.content_name;
  if (input.content_ids?.length) params.content_ids = input.content_ids;
  if (input.content_category) params.content_category = input.content_category;
  params.content_type = input.content_type || "product";
  return params;
}

/** Meta Pixel bootstrap when NEXT_PUBLIC_META_PIXEL_ID is set. */
export function MetaPixel() {
  useEffect(() => {
    const pixelId = getMetaPixelId();
    if (!pixelId || typeof window === "undefined") return;
    if (window.fbq) return;

    const queue: unknown[] = [];
    const n = function (...args: unknown[]) {
      if (n.callMethod) {
        n.callMethod(...args);
      } else {
        queue.push(args);
      }
    } as FbqFn;
    n.queue = queue;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    window.fbq = n;
    if (!window._fbq) window._fbq = n;

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);

    callFbq("init", pixelId);
    callFbq("track", "PageView");
  }, []);

  return null;
}

/** Advanced matching. Pixel hashes these values in the browser. */
export function setMetaUserData(user: MetaCustomerDetails) {
  if (typeof window === "undefined" || !window.fbq) return;
  const pixelId = getMetaPixelId();
  if (!pixelId) return;

  const data: Record<string, string> = {};
  if (user.email) data.em = user.email.trim().toLowerCase();
  if (user.phone) {
    let phone = user.phone.replace(/\D/g, "");
    if (phone.length === 10) phone = `91${phone}`;
    if (phone) data.ph = phone;
  }
  if (user.firstName) data.fn = user.firstName.trim().toLowerCase();
  if (user.lastName) data.ln = user.lastName.trim().toLowerCase();
  if (user.state) data.st = user.state.toLowerCase().replace(/\s/g, "");
  if (user.id) data.external_id = String(user.id);
  if (Object.keys(data).length === 0) return;
  callFbq("init", pixelId, data);
}

export function trackMetaPurchase(
  value?: number,
  currency = "INR",
  orderId?: string,
  extra?: Omit<MetaCommerceParams, "value" | "currency">
) {
  if (typeof window === "undefined" || !window.fbq) return;
  const params = commerceParams({ value, currency, ...extra });
  const options = orderId ? { eventID: `purchase_${orderId}` } : undefined;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return;
  }
  callFbq("track", "Purchase", params, options);
}

export function trackMetaFreeCourse(
  orderId: string,
  extra?: Omit<MetaCommerceParams, "value" | "currency">
) {
  if (typeof window === "undefined" || !window.fbq) return;
  callFbq(
    "trackCustom",
    "FreeCourse",
    commerceParams({ value: 0, currency: "INR", ...extra }),
    { eventID: `free_${orderId}` }
  );
}
