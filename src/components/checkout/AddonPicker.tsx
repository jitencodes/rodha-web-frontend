"use client";

import {
  BookOpen,
  Check,
  GraduationCap,
  Loader2,
  Lock,
  MessageCircleQuestion,
  Package,
  PackagePlus,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatCartMoney } from "@/lib/account/cart-totals";
import {
  formatAddonDependencyFormula,
  formatAddonDependencyRequirement,
  formatAddonDependencyUnlockHint,
  isAddonCheckboxEnabled,
  ownedAddonIds,
} from "@/lib/api/modules/addons/dependencies";
import type {
  AddonType,
  AddonViewModel,
} from "@/lib/api/modules/addons/types";
import { cn } from "@/lib/utils";

const TYPE_ICON: Record<AddonType, typeof BookOpen> = {
  GRAPHY_COURSE: GraduationCap,
  BUDDY_PACKAGE: MessageCircleQuestion,
  BOOK: BookOpen,
  WEBSITE_PACKAGE: Package,
};

type AddonPickerProps = {
  addons: AddonViewModel[];
  selectedIds: number[];
  onToggle: (addon: AddonViewModel) => void;
  /** Add-on being saved. */
  pendingId?: number | null;
  disabled?: boolean;
  error?: string | null;
  title?: string;
  description?: string;
  className?: string;
};

/** Offer price, with the list price struck through and the % off when higher. */
function AddonPrice({ price, actualPrice }: { price: number; actualPrice: number | null }) {
  const offer = price > 0 ? formatCartMoney(price) : "FREE";
  if (actualPrice == null) {
    return (
      <span className="text-[13px] font-semibold text-[var(--account-text)]">{offer}</span>
    );
  }
  const percentOff = Math.round(((actualPrice - price) / actualPrice) * 100);
  return (
    <span className="flex flex-col items-end leading-tight">
      <span className="flex items-baseline gap-1.5">
        <s className="text-[11px] text-[var(--account-text-muted)]">
          <span className="sr-only">Was </span>
          {formatCartMoney(actualPrice)}
        </s>
        <span className="text-[13px] font-semibold text-[var(--account-text)]">
          <span className="sr-only">now </span>
          {offer}
        </span>
      </span>
      {percentOff > 0 ? (
        <span className="text-[10px] font-semibold text-[var(--account-status-active-text)]">
          {percentOff}% off
        </span>
      ) : null}
    </span>
  );
}

/** Selectable add-on rows for checkout and package upgrade. */
export function AddonPicker({
  addons,
  selectedIds,
  onToggle,
  pendingId = null,
  disabled = false,
  error,
  title = "Add-ons",
  description = "Get more from your package. Coupons apply to the package only.",
  className,
}: AddonPickerProps) {
  if (addons.length === 0) return null;
  const selected = new Set(selectedIds);
  const ownedIds = ownedAddonIds(addons);

  return (
    <section
      aria-label={title}
      className={cn(
        "rounded-[var(--account-radius)] border border-[var(--account-border)] bg-[var(--account-surface)] p-4 shadow-[var(--account-shadow)]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--account-text)]">
            {title}
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--account-text-muted)]">
            {description}
          </p>
        </div>
        {selectedIds.length > 0 ? (
          <span className="shrink-0 rounded-full bg-[var(--account-nav-active-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--account-accent)]">
            {selectedIds.length} added
          </span>
        ) : null}
      </div>

      <ul className="mt-3 space-y-2">
        {addons.map((addon) => {
          const Icon = addon.type ? TYPE_ICON[addon.type] : PackagePlus;
          const isSelected = selected.has(addon.id);
          const saving = pendingId === addon.id;
          const depsOk = isAddonCheckboxEnabled(addon, selectedIds, ownedIds);
          const formula = formatAddonDependencyFormula(addon, addons);
          const requires = formatAddonDependencyRequirement(addon, addons);
          /** Waiting on another add-on — clickable locked state + toast. */
          const depsLocked =
            !isSelected && addon.selectable && !depsOk;
          /** Owned / withdrawn — truly non-interactive. */
          const unavailable = !addon.selectable && !isSelected;
          const busy = disabled || pendingId != null;
          const note = addon.owned
            ? "Already in your account"
            : !addon.selectable
              ? "No longer available"
              : depsLocked && requires
                ? `Can only be purchased with ${requires}`
                : depsLocked
                  ? "Can only be purchased with its required add-ons"
                  : "";

          return (
            <li key={addon.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={isSelected}
                aria-busy={saving}
                aria-disabled={unavailable || busy}
                title={
                  depsLocked
                    ? formatAddonDependencyUnlockHint(addon, addons)
                    : formula || undefined
                }
                disabled={unavailable || busy}
                onClick={() => {
                  if (depsLocked) {
                    toast.info(formatAddonDependencyUnlockHint(addon, addons), {
                      description: requires
                        ? `Add ${requires} first, then you can include this.`
                        : "Add the required add-on first, then you can include this.",
                    });
                    return;
                  }
                  onToggle(addon);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--account-accent)]/40",
                  isSelected
                    ? "border-[var(--account-accent)] bg-[var(--account-nav-active-bg)]"
                    : depsLocked
                      ? "border-dashed border-[var(--account-border-strong)] bg-[var(--account-bg)]"
                      : "border-[var(--account-border-strong)]",
                  unavailable
                    ? "cursor-not-allowed opacity-70"
                    : depsLocked
                      ? "cursor-pointer hover:border-[var(--account-accent)]/60"
                      : "cursor-pointer enabled:hover:border-[var(--account-accent)] disabled:cursor-wait"
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "relative flex size-9 shrink-0 items-center justify-center rounded-full",
                    depsLocked
                      ? "bg-[var(--account-border)] text-[var(--account-text-muted)]"
                      : "bg-[var(--account-nav-active-bg)] text-[var(--account-accent)]"
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.75} />
                  {depsLocked ? (
                    <span className="absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full bg-[var(--account-surface)] text-[var(--account-text-muted)] ring-1 ring-[var(--account-border-strong)]">
                      <Lock className="size-2.5" strokeWidth={2.5} />
                    </span>
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-[var(--account-text)]">
                    {addon.name}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-[var(--account-text-muted)]">
                    {[addon.typeLabel, addon.detail].filter(Boolean).join(" · ")}
                  </span>
                  {note ? (
                    <span
                      className={cn(
                        "mt-0.5 block text-[11px] font-medium",
                        addon.owned && !isSelected
                          ? "text-[var(--account-status-active-text)]"
                          : depsLocked
                            ? "text-[var(--account-text-muted)]"
                            : "text-red-500"
                      )}
                    >
                      {isSelected && (addon.owned || !addon.selectable)
                        ? `${note}. Remove it to continue.`
                        : note}
                    </span>
                  ) : null}
                  {isSelected && formula ? (
                    <span className="mt-0.5 block text-[11px] text-[var(--account-text-muted)]">
                      {formula}
                    </span>
                  ) : null}
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <AddonPrice price={addon.price} actualPrice={addon.actualPrice} />
                  {unavailable ? null : depsLocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--account-border-strong)] bg-[var(--account-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--account-text-muted)]">
                      <Lock className="size-3" aria-hidden />
                      Locked
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                        isSelected
                          ? "bg-[var(--account-accent)] text-white"
                          : "border border-[var(--account-accent)] text-[var(--account-accent)]"
                      )}
                    >
                      {saving ? (
                        <Loader2 className="size-3 animate-spin" aria-hidden />
                      ) : isSelected ? (
                        addon.selectable ? (
                          <Check className="size-3" aria-hidden />
                        ) : (
                          <X className="size-3" aria-hidden />
                        )
                      ) : (
                        <Plus className="size-3" aria-hidden />
                      )}
                      {isSelected ? (addon.selectable ? "Added" : "Remove") : "Add"}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {error ? (
        <p className="mt-3 text-[12px] text-red-500" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
