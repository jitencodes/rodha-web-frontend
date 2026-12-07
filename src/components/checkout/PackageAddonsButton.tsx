"use client";

import { useCallback, useState } from "react";
import { PackagePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CheckoutDrawer,
  type CheckoutDrawerProduct,
} from "@/components/checkout/CheckoutDrawer";

/** "Buy add-ons" for a package the student already owns. */
export function PackageAddonsButton({
  product,
  count,
  className,
}: {
  product: CheckoutDrawerProduct;
  count: number;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-10 w-full min-w-0 cursor-pointer items-center justify-center gap-2 rounded-[var(--account-radius)] border border-[var(--account-accent)] px-3 text-[13px] font-semibold text-[var(--account-accent)] transition-colors hover:bg-[var(--account-nav-active-bg)]",
          className,
        )}
      >
        <PackagePlus className="size-4 shrink-0" aria-hidden />
        <span className="truncate">Buy add-ons ({count})</span>
      </button>
      <CheckoutDrawer
        open={open}
        onClose={close}
        product={product}
        isLoggedIn
      />
    </>
  );
}
