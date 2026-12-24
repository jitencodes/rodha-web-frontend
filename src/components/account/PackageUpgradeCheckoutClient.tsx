"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAtomValue } from "jotai";
import {
  ArrowRight,
  ArrowRightLeft,
  BadgePercent,
  CircleDollarSign,
  PackagePlus,
  Receipt,
  Tag,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { PackagePromocodeOffers } from "@/components/cards/PackagePromocodeOffers";
import { AddonPicker } from "@/components/checkout/AddonPicker";
import { usePayGate } from "@/components/checkout/usePayGate";
import { formatCartMoney } from "@/lib/account/cart-totals";
import {
  nextAddonSelection,
  pruneInvalidAddonSelection,
} from "@/lib/api/modules/addons/dependencies";
import { selectedAddonIds } from "@/lib/api/modules/addons/mapper";
import type { AddonViewModel } from "@/lib/api/modules/addons/types";
import type { CheckoutPromocodeOption } from "@/lib/api/modules/student/cart/types";
import { upgradePromoFields } from "@/lib/api/modules/student/package-upgrades/mapper";
import type {
  UpgradePromoSelection,
  UpgradeQuoteViewModel,
} from "@/lib/api/modules/student/package-upgrades/types";
import { fetchAuthed } from "@/lib/auth/session-expired";
import {
  resolvePostPaymentFailure,
  type PostPaymentFailureKind,
} from "@/lib/checkout/payment-errors";
import { openRazorpay } from "@/lib/checkout/razorpay";
import type {
  CheckoutPayResponse,
  CheckoutVerifyResponse,
} from "@/lib/checkout/types";
import { getSupportMailto } from "@/lib/constants";
import { categoriesAtom } from "@/lib/store/categories";
import { userAtom } from "@/lib/store/user";
import { buildPendingPurchase } from "@/lib/tracking/pending-purchase";
import { storePendingPurchase } from "@/lib/tracking/purchase";
import { readStoredUtm } from "@/lib/tracking/utm";
import { cn } from "@/lib/utils";
import Image from "next/image";

type PackageUpgradeCheckoutClientProps = {
  quote: UpgradeQuoteViewModel;
  /** Listed coupons of the target package (`GET /packages/:id/promocodes`). */
  promoOptions?: CheckoutPromocodeOption[];
};

function SummaryRow({
  icon,
  label,
  value,
  emphasize,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span
        className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--account-accent-soft)] text-[var(--account-accent)]"
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-medium uppercase tracking-wide text-[var(--account-text-muted)]">
          {label}
        </p>
        <p
          className={cn(
            "mt-0.5 text-[15px] font-semibold text-[var(--account-text)]",
            emphasize && "text-[var(--account-accent)]"
          )}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

export function PackageUpgradeCheckoutClient({
  quote: initialQuote,
  promoOptions = [],
}: PackageUpgradeCheckoutClientProps) {
  const router = useRouter();
  /** Latest quote; re-fetched when the student picks, types or removes a coupon. */
  const [quote, setQuote] = useState(initialQuote);
  /** The promo behind `quote`; checkout must send the same one. */
  const [promo, setPromo] = useState<UpgradePromoSelection>({ kind: "auto" });
  const [couponInput, setCouponInput] = useState("");
  const [couponPending, setCouponPending] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const authUser = useAtomValue(userAtom);
  const categories = useAtomValue(categoriesAtom);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  /** Razorpay took the payment but verification failed: block a second payment. */
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [postPaymentFailureKind, setPostPaymentFailureKind] =
    useState<PostPaymentFailureKind | null>(null);
  /** First open: API `selected` (cart-addons-default), then gated by dependency rules. */
  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    pruneInvalidAddonSelection(
      initialQuote.addons,
      selectedAddonIds(initialQuote.addons)
    )
  );
  const payStartedRef = useRef(false);

  // After a refresh an add-on may be owned or withdrawn: only sellable ones count.
  const selectedAddons = quote.addons.filter(
    (addon) => addon.selectable && selectedIds.includes(addon.id)
  );
  const addonAmount = selectedAddons.reduce((sum, addon) => sum + addon.price, 0);
  // The quote excludes add-ons.
  const upgradeAmount = quote.isFree ? 0 : Math.max(0, quote.payableAmount);
  const payableNow = upgradeAmount + addonAmount;

  /** Re-quote with another promo. Keeps the current quote when the code is rejected. */
  async function requote(selection: UpgradePromoSelection): Promise<boolean> {
    if (couponPending) return false;
    setCouponPending(true);
    setCouponError(null);
    const params = new URLSearchParams({
      sourceEnrollmentId: String(quote.sourceEnrollmentId),
      targetPackageId: String(quote.targetPackageId),
    });
    const fields = upgradePromoFields(selection);
    if (fields.code) params.set("code", fields.code);
    if (fields.promocodeId !== undefined) {
      params.set(
        "promocodeId",
        fields.promocodeId === null ? "null" : String(fields.promocodeId)
      );
    }
    try {
      const res = await fetchAuthed(
        `/api/account/packages/upgrades/quote?${params.toString()}`,
        { cache: "no-store" }
      );
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        quote?: UpgradeQuoteViewModel;
      } | null;
      if (!res.ok || !data?.ok || !data.quote) {
        setCouponError(data?.error || "This coupon can't be applied.");
        return false;
      }
      setQuote(data.quote);
      setPromo(selection);
      setSelectedIds((prev) =>
        pruneInvalidAddonSelection(data.quote!.addons, prev)
      );
      return true;
    } catch {
      setCouponError("Something went wrong. Check your connection and try again.");
      return false;
    } finally {
      setCouponPending(false);
    }
  }

  async function applyTypedCoupon() {
    const code = couponInput.trim();
    if (!code) return;
    if (await requote({ kind: "code", code })) {
      setCouponInput("");
      toast.success(`Coupon ${code.toUpperCase()} applied`);
    }
  }

  async function applyOffer(offer: CheckoutPromocodeOption) {
    const id = Number.parseInt(offer.id, 10);
    const ok =
      Number.isInteger(id) && id > 0
        ? await requote({ kind: "id", promocodeId: id })
        : await requote({ kind: "code", code: offer.code });
    if (ok) {
      setCouponInput("");
      toast.success(`Coupon ${offer.code} applied`);
    }
  }

  function toggleAddon(addon: AddonViewModel) {
    // Dependency-locked clicks are handled in AddonPicker (toast).
    const next = nextAddonSelection(quote.addons, selectedIds, addon);
    if (next == null) return;
    setError(null);
    setSelectedIds(next);
  }

  function releasePay() {
    payStartedRef.current = false;
    setPending(false);
  }

  function finishPurchase(
    checkout: CheckoutPayResponse,
    verified?: CheckoutVerifyResponse
  ) {
    const orderId = verified?.orderId ?? checkout.orderId;
    storePendingPurchase(
      buildPendingPurchase({
        transactionId:
          verified?.orderNumber ||
          checkout.orderNumber ||
          (typeof orderId === "number" ? String(orderId) : ""),
        value: verified?.payableAmount ?? checkout.payableAmount ?? payableNow,
        currency: checkout.currency || "INR",
        contentName: quote.targetTitle,
        packageId: quote.targetPackageId,
        websiteCategoryId: quote.websiteCategoryId,
        categories,
        user: authUser,
        email: checkout.prefill?.email,
        phone: checkout.prefill?.contact,
        fullName: checkout.prefill?.name,
        state: authUser?.state?.name,
      })
    );
    router.push("/account/checkout/success");
    router.refresh();
  }

  async function submitPayment(stateName: string | null) {
    if (payStartedRef.current || unconfirmed) return;
    payStartedRef.current = true;
    setPending(true);
    setError(null);
    setPostPaymentFailureKind(null);
    const category =
      quote.websiteCategoryId != null
        ? { websiteCategoryId: quote.websiteCategoryId }
        : {};
    try {
      const res = await fetchAuthed("/api/account/packages/upgrades/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceEnrollmentId: quote.sourceEnrollmentId,
          targetPackageId: quote.targetPackageId,
          addonIds: selectedAddons.map((addon) => addon.id),
          ...upgradePromoFields(promo),
          ...readStoredUtm(),
          ...(stateName ? { stateName } : {}),
          ...category,
        }),
      });
      const data = (await res.json().catch(() => null)) as CheckoutPayResponse | null;
      if (!res.ok || !data?.ok) {
        // Free upgrade fulfill can return Graphy assign failures here.
        setError(data?.error || "Upgrade checkout failed");
        releasePay();
        // 400 / 409: the target, an add-on or the enrollment changed meanwhile.
        if (res.status === 400 || res.status === 409) router.refresh();
        return;
      }

      // Top-level payable includes add-ons, so a free upgrade can still be paid.
      if (data.mode === "free" || (data.payableAmount ?? payableNow) <= 0) {
        finishPurchase(data);
        return;
      }

      const payment = await openRazorpay({
        ...data,
        description: `Upgrade to ${quote.targetTitle}`,
      });
      if (!payment) {
        // The order is now a pending upgrade: show Complete payment / Cancel.
        releasePay();
        toast.info("Payment not completed. You can resume or cancel this upgrade.");
        router.replace(
          `/account/packages/upgrade?enrollmentId=${quote.sourceEnrollmentId}`
        );
        router.refresh();
        return;
      }

      let verified: CheckoutVerifyResponse | null = null;
      let verifyStatus: number | null = null;
      try {
        const verifyRes = await fetchAuthed("/api/account/packages/upgrades/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payment, ...category }),
        });
        verifyStatus = verifyRes.status;
        verified = (await verifyRes.json().catch(() => null)) as CheckoutVerifyResponse | null;
      } catch {
        verified = null;
        verifyStatus = null;
      }
      if (!verified?.ok) {
        const failure = resolvePostPaymentFailure({
          apiError: verified?.error,
          status: verifyStatus,
        });
        setUnconfirmed(true);
        setPostPaymentFailureKind(failure.kind);
        setError(failure.message);
        releasePay();
        return;
      }
      finishPurchase(data, verified);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Something went wrong. Check your connection and try again."
          : err instanceof Error
            ? err.message
            : "Upgrade checkout failed"
      );
      releasePay();
    }
  }

  const { startPay, dialogs } = usePayGate({
    user: authUser,
    submit: submitPayment,
    setPending,
    setError,
  });

  const payLabel = payableNow <= 0 ? "Complete upgrade" : "Continue to Pay";

  return (
    <>
      <div className="rounded-[var(--account-radius)] border border-[var(--account-border)] bg-[var(--account-surface)] p-5 shadow-[var(--account-shadow)] sm:p-6">
        
        <div className="flex items-center gap-2 text-[13px] text-[var(--account-text-muted)]">
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative aspect-video w-24 max-w-full shrink-0 overflow-hidden rounded-[var(--account-radius)] bg-[var(--account-border)]">
              <Image
                src={quote.sourceImageUrl}
                alt={quote.sourceTitle}
                fill
                className="object-cover"
                sizes="96px"
              />
            </div>
            <span className="min-w-0 font-semibold text-[var(--account-accent)]">
              {quote.sourceTitle}
            </span>
          </div>
          <ArrowRight className="size-4 shrink-0 text-[var(--account-accent)]" />
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative aspect-video w-24 max-w-full shrink-0 overflow-hidden rounded-[var(--account-radius)] bg-[var(--account-border)]">
              <Image
                src={quote.targetImageUrl}
                alt={quote.targetTitle}
                fill
                className="object-cover"
                sizes="96px"
              />
            </div>
            <span className="min-w-0 font-semibold text-[var(--account-accent)]">
              {quote.targetTitle}
            </span>
          </div>
        </div>

        <AddonPicker
          className="mt-4 shadow-none"
          addons={quote.addons}
          selectedIds={selectedAddons.map((addon) => addon.id)}
          onToggle={toggleAddon}
          disabled={pending || unconfirmed}
          description="Add extras to your upgraded package. Offers and credit apply to the package only."
        />

        <section
          aria-label="Coupon"
          className="mt-4 rounded-[var(--account-radius)] border border-[var(--account-border)] p-4"
        >
          <p className="text-[14px] font-semibold text-[var(--account-text)]">
            {quote.promoCode ? `Coupon applied · ${quote.promoCode}` : "Have a coupon?"}
          </p>
          {quote.promoCode ? (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-md bg-[var(--account-nav-active-bg)] px-3 py-2.5 text-[13px]">
              <span className="min-w-0 truncate font-medium text-[var(--account-accent)]">
                {quote.promoCode}
                {quote.promoDiscount > 0
                  ? ` · you save ${formatCartMoney(quote.promoDiscount)}`
                  : ""}
              </span>
              <button
                type="button"
                onClick={() => void requote({ kind: "none" })}
                disabled={couponPending || pending || unconfirmed}
                className="shrink-0 cursor-pointer font-semibold text-[var(--account-text-muted)] hover:text-[var(--account-text)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {couponPending ? "Updating…" : "Remove Coupon"}
              </button>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <input
                value={couponInput}
                onChange={(event) => {
                  setCouponInput(event.target.value);
                  if (couponError) setCouponError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void applyTypedCoupon();
                  }
                }}
                placeholder="Enter coupon code"
                aria-label="Coupon code"
                autoCapitalize="characters"
                maxLength={100}
                disabled={pending || unconfirmed}
                className="min-w-0 flex-1 rounded-[var(--account-radius)] border border-[var(--account-input-border)] bg-[var(--account-input-bg)] px-3 py-2 text-[13px] uppercase text-[var(--account-text)] placeholder:normal-case"
              />
              <button
                type="button"
                onClick={() => void applyTypedCoupon()}
                disabled={couponPending || pending || unconfirmed || !couponInput.trim()}
                className="cursor-pointer rounded-[var(--account-radius)] bg-[var(--account-accent)] px-3 py-2 text-[13px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {couponPending ? "Applying…" : "Apply"}
              </button>
            </div>
          )}
          {couponError ? (
            <p className="mt-2 text-[12px] text-red-500" role="alert">
              {couponError}
            </p>
          ) : null}
          {promoOptions.length > 0 ? (
            <PackagePromocodeOffers
              className="mt-3"
              variant="account"
              offers={promoOptions}
              appliedCode={quote.promoCode}
              onApply={applyOffer}
              applyPending={couponPending || pending || unconfirmed}
            />
          ) : null}
        </section>

        <div className="mt-4 divide-y divide-[var(--account-border)]">
          <SummaryRow
            icon={<Tag className="size-4" strokeWidth={1.75} />}
            label="List price"
            value={formatCartMoney(quote.listPrice)}
          />
          <SummaryRow
            icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />}
            label="Sale price"
            value={formatCartMoney(quote.salePrice)}
          />
          {quote.promoDiscount > 0 || quote.promoCode ? (
            <SummaryRow
              icon={<BadgePercent className="size-4" strokeWidth={1.75} />}
              label={
                quote.promoCode
                  ? `Promo · ${quote.promoCode}`
                  : "Promo discount"
              }
              value={`−${formatCartMoney(quote.promoDiscount)}`}
            />
          ) : null}
          {quote.oldPaidCredit > 0 ? (
            <SummaryRow
              icon={<Wallet className="size-4" strokeWidth={1.75} />}
              label={
                quote.creditSource
                  ? `Credit from previous purchase (${quote.creditSource})`
                  : "Credit from previous purchase"
              }
              value={`−${formatCartMoney(quote.oldPaidCredit)}`}
            />
          ) : null}
          {selectedAddons.length > 0 ? (
            <>
              <SummaryRow
                icon={<ArrowRightLeft className="size-4" strokeWidth={1.75} />}
                label="Upgrade amount"
                value={upgradeAmount > 0 ? formatCartMoney(upgradeAmount) : "FREE"}
              />
              <SummaryRow
                icon={<PackagePlus className="size-4" strokeWidth={1.75} />}
                label={`Add-ons (${selectedAddons.length})`}
                value={formatCartMoney(addonAmount)}
              />
            </>
          ) : null}
          <SummaryRow
            icon={<Receipt className="size-4" strokeWidth={1.75} />}
            label="Payable now"
            value={payableNow > 0 ? formatCartMoney(payableNow) : "FREE"}
            emphasize
          />
        </div>

        {error ? (
          <div className="mt-4 text-[13px] text-red-500" role="alert">
            <p>{error}</p>
            {unconfirmed && postPaymentFailureKind === "fulfillment" ? (
              <a
                href={getSupportMailto()}
                className="mt-1 inline-block font-semibold text-[var(--account-accent)]"
              >
                Contact support →
              </a>
            ) : unconfirmed ? (
              <Link
                href="/account/orders"
                className="mt-1 inline-block font-semibold text-[var(--account-accent)]"
              >
                Open My Orders →
              </Link>
            ) : null}
          </div>
        ) : null}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={startPay}
            disabled={pending || unconfirmed || couponPending}
            className="block h-11 w-full cursor-pointer sm:flex-1 items-center justify-center rounded-[var(--account-radius)] bg-[var(--account-accent)] text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Processing…" : payLabel}
          </button>
          <Link
            href={`/account/packages/upgrade?enrollmentId=${quote.sourceEnrollmentId}`}
            className="inline-flex h-11 items-center justify-center rounded-[var(--account-radius)] border border-[var(--account-border-strong)] px-4 text-[13px] font-semibold text-[var(--account-text-secondary)] hover:bg-[var(--account-nav-hover)]"
          >
            Change plan
          </Link>
        </div>
      </div>

      {dialogs}
    </>
  );
}
