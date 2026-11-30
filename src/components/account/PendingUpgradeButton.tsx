"use client";

import { useEffect, useId, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { AccountThemedPortal } from "@/components/account/AccountThemedPortal";
import { PendingUpgradeNotice } from "@/components/account/PendingUpgradeNotice";
import type { PendingUpgradeViewModel } from "@/lib/api/modules/student/package-upgrades/types";

type PendingUpgradeButtonProps = {
  pending: PendingUpgradeViewModel;
  sourceTitle: string;
  websiteCategoryId?: number | null;
};

/**
 * Manage Packages action for an unpaid upgrade. Sits in the card's action row
 * (next to "Buy add-ons") so the card keeps the grid height; complete or
 * cancel happens in a dialog.
 */
export function PendingUpgradeButton({
  pending,
  sourceTitle,
  websiteCategoryId,
}: PendingUpgradeButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        title={`Payment incomplete for ${pending.targetTitle || "your upgrade"}`}
        className="inline-flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[var(--account-radius)] border border-amber-500/50 bg-[var(--account-status-pending-bg)] px-3 text-[13px] font-semibold text-[var(--account-status-pending-text)] transition-colors hover:border-amber-500"
      >
        <AlertTriangle className="size-4 shrink-0" aria-hidden />
        <span className="truncate">Complete payment</span>
      </button>
      {open ? (
        <PendingUpgradeDialog
          pending={pending}
          sourceTitle={sourceTitle}
          websiteCategoryId={websiteCategoryId}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

function PendingUpgradeDialog({
  pending,
  sourceTitle,
  websiteCategoryId,
  onClose,
}: PendingUpgradeButtonProps & { onClose: () => void }) {
  const titleId = useId();

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <AccountThemedPortal>
      <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4">
        <button
          type="button"
          aria-label="Close"
          tabIndex={-1}
          className="absolute inset-0 cursor-default bg-black/50"
          onClick={onClose}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="relative z-[101] w-full max-w-lg rounded-t-2xl border border-[var(--account-border)] bg-[var(--account-surface)] shadow-xl sm:rounded-2xl"
        >
          <header className="flex items-start justify-between gap-3 border-b border-[var(--account-border)] px-4 py-4 sm:px-5">
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-montserrat text-h4 font-bold text-[var(--account-text)]"
              >
                Complete your upgrade
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              autoFocus
              className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--account-text-muted)] hover:bg-[var(--account-nav-hover)] hover:text-[var(--account-text)]"
            >
              <X className="size-5" aria-hidden />
            </button>
          </header>
          <div className="p-4 sm:p-5">
            <PendingUpgradeNotice
              pending={pending}
              sourceTitle={sourceTitle}
              websiteCategoryId={websiteCategoryId}
            />
          </div>
        </div>
      </div>
    </AccountThemedPortal>
  );
}
