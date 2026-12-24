"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Lottie } from "lottie-react";
import { useAtomValue } from "jotai";
import {
  setMetaUserData,
  trackMetaFreeCourse,
  trackMetaPurchase,
} from "@/components/providers/MetaPixel";
import { categoriesAtom } from "@/lib/store/categories";
import { userAtom } from "@/lib/store/user";
import { customerFromAuthUser, metaContentCategory } from "@/lib/tracking/meta-user";
import { consumePendingPurchase } from "@/lib/tracking/purchase";

export default function CheckoutSuccessPage() {
  const user = useAtomValue(userAtom);
  const categories = useAtomValue(categoriesAtom);
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    const purchase = consumePendingPurchase();
    if (!purchase) return;
    firedRef.current = true;

    const fromUser = customerFromAuthUser(user);
    const fromCheckout = purchase.customer;
    setMetaUserData({
      email: fromCheckout?.email || fromUser.email,
      phone: fromCheckout?.phone || fromUser.phone,
      firstName: fromCheckout?.firstName || fromUser.firstName,
      lastName: fromCheckout?.lastName || fromUser.lastName,
      state: fromCheckout?.state || fromUser.state,
      id: fromCheckout?.id || fromUser.id,
    });

    const extra = {
      content_name: purchase.content_name,
      content_ids: purchase.content_ids,
      content_category:
        purchase.content_category ||
        metaContentCategory(purchase.websiteCategoryId, categories),
    };

    if (purchase.value > 0) {
      trackMetaPurchase(
        purchase.value,
        purchase.currency,
        purchase.transaction_id,
        extra
      );
      return;
    }

    trackMetaFreeCourse(purchase.transaction_id, extra);
  }, [categories, user]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-10 text-center">
      <div className="flex h-48 w-48 items-center justify-center sm:h-56 sm:w-56">
        <Lottie
          src="/assets/lottie/success.json"
          loop
          autoplay
          className="h-full w-full"
        />
      </div>
      <h1 className="mt-2 font-montserrat text-h3 font-bold text-[var(--account-text)]">
        Payment successful
      </h1>
      <p className="mt-2 text-body-sm text-[var(--account-text-muted)]">
        Your enrollment is being prepared. You can continue learning from your
        dashboard.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/account/dashboard"
          className="inline-flex h-11 items-center justify-center rounded-[var(--account-radius)] bg-[var(--account-accent)] px-5 text-[14px] font-semibold text-white"
        >
          Go to Dashboard
        </Link>
        <Link
          href="/account/courses?tab=continue"
          className="inline-flex h-11 items-center justify-center rounded-[var(--account-radius)] border border-[var(--account-accent)] px-5 text-[14px] font-semibold text-[var(--account-accent)]"
        >
          Continue Watching
        </Link>
      </div>
    </div>
  );
}
