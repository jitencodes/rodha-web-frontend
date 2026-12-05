import {
  BookOpen,
  Check,
  GraduationCap,
  MessageCircleQuestion,
  Package,
  PackagePlus,
} from "lucide-react";
import { formatAddonDependencyFormula } from "@/lib/api/modules/addons/dependencies";
import type {
  AddonType,
  AddonViewModel,
} from "@/lib/api/modules/addons/types";
import { cn, formatPrice } from "@/lib/utils";

const TYPE_ICON: Record<AddonType, typeof BookOpen> = {
  GRAPHY_COURSE: GraduationCap,
  BUDDY_PACKAGE: MessageCircleQuestion,
  BOOK: BookOpen,
  WEBSITE_PACKAGE: Package,
};

type PackageAddonCardProps = {
  addon: AddonViewModel;
  /** Full package add-on list — used to resolve dependency names. */
  addons?: AddonViewModel[];
  className?: string;
};

/** Offer price with list price struck through and % off when higher. */
function AddonPrice({
  price,
  actualPrice,
}: {
  price: number;
  actualPrice: number | null;
}) {
  const offer = price > 0 ? formatPrice(price) : "FREE";
  if (actualPrice == null) {
    return (
      <span className="text-h4 font-bold leading-none text-orange-500">
        {offer}
      </span>
    );
  }
  const percentOff = Math.round(((actualPrice - price) / actualPrice) * 100);
  return (
    <span className="flex flex-col items-start gap-0.5 leading-tight">
      <span className="flex items-baseline gap-1.5">
        <s className="text-caption text-neutral-400">
          <span className="sr-only">Was </span>
          {formatPrice(actualPrice)}
        </s>
        <span className="text-h4 font-bold leading-none text-orange-500">
          <span className="sr-only">now </span>
          {offer}
        </span>
      </span>
      {percentOff > 0 ? (
        <span className="text-[10px] font-semibold text-emerald-700">
          {percentOff}% off
        </span>
      ) : null}
    </span>
  );
}

/** Display card for a package add-on on the course detail page. */
export function PackageAddonCard({
  addon,
  addons = [],
  className,
}: PackageAddonCardProps) {
  const Icon = addon.type ? TYPE_ICON[addon.type] : PackagePlus;
  const note = addon.owned
    ? "Already in your account"
    : !addon.selectable
      ? "No longer available"
      : "";
  const formula = formatAddonDependencyFormula(
    addon,
    addons.length > 0 ? addons : [addon]
  );
  const requires =
    formula.includes(" = ") ? formula.split(" = ").slice(1).join(" = ") : "";

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-[6px] border bg-white p-4 shadow-sm shadow-orange-500/5",
        addon.owned ? "border-emerald-200" : "border-section-beige",
        className
      )}
      title={formula || undefined}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-500"
        >
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <span className="inline-flex rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-600">
            {addon.typeLabel}
          </span>
          <h3 className="mt-1.5 line-clamp-2 text-body font-semibold text-neutral-900">
            {addon.name}
          </h3>
          {addon.detail ? (
            <p className="mt-1 line-clamp-2 text-caption text-neutral-500">
              {addon.detail}
            </p>
          ) : null}
          {requires ? (
            <p className="mt-1.5 line-clamp-2 text-caption font-medium text-neutral-600">
              Requires {requires}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        {addon.owned ? (
          <span className="inline-flex items-center gap-1 text-caption font-medium text-emerald-700">
            <Check className="size-3.5 shrink-0" aria-hidden />
            {note}
          </span>
        ) : (
          <>
            <AddonPrice price={addon.price} actualPrice={addon.actualPrice} />
            {note ? (
              <span className="text-caption font-medium text-red-500">{note}</span>
            ) : (
              <span className="text-caption text-neutral-500">
                Add at checkout
              </span>
            )}
          </>
        )}
      </div>
    </article>
  );
}
