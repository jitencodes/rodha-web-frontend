"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAtomValue } from "jotai";
import { ChevronDown } from "lucide-react";

import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import { useSelectedWebsiteCategory } from "@/hooks/useSelectedWebsiteCategory";
import { categoriesAtom } from "@/lib/store/categories";
import { cn } from "@/lib/utils";

type ExamSwitcherVariant = "website" | "account";

type ExamSwitcherProps = {
  variant?: ExamSwitcherVariant;
  /** Path slug used to sync selection when browsing a category page. */
  pathnameSlug?: string | null;
  /**
   * `navigate` — go to `/category/:slug` (website header).
   * `refresh` — stay on page and re-fetch SSR (account header).
   */
  onSelectMode?: "navigate" | "refresh";
  /**
   * When `onSelectMode` is `refresh`, navigate here instead of staying put
   * (e.g. leave an assigned course detail page after switching exam).
   */
  refreshRedirectTo?: string;
  className?: string;
};

const WEBSITE_PLACEHOLDER = "Select category";

export function ExamSwitcher({
  variant = "website",
  pathnameSlug = null,
  onSelectMode = variant === "account" ? "refresh" : "navigate",
  refreshRedirectTo,
  className,
}: ExamSwitcherProps) {
  const router = useRouter();
  const isAccount = variant === "account";
  const websiteCategories = useAtomValue(categoriesAtom);
  // Shared preference cookie + jotai so public picks sync to account pages.
  const categorySelection = useSelectedWebsiteCategory({
    pathnameSlug,
  });

  const categories = isAccount
    ? categorySelection.categories
    : websiteCategories;

  /** Path match when on `/category/:slug`. */
  const pathSelected = useMemo(() => {
    if (!pathnameSlug) return null;
    return categories.find((cat) => cat.slug === pathnameSlug) ?? null;
  }, [categories, pathnameSlug]);

  /**
   * Public header: prefer path, else cookie preference (all pages).
   * Placeholder until the visitor has selected a vertical.
   */
  const websiteSelected =
    pathSelected ??
    (categorySelection.hasPreference
      ? categorySelection.selectedCategory
      : null);

  const selectedCategory = isAccount
    ? categorySelection.selectedCategory
    : websiteSelected;

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    const timer = window.setTimeout(() => {
      document.addEventListener("pointerdown", onPointer);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  if (categories.length === 0) return null;

  const triggerLabel = isAccount
    ? selectedCategory?.name ?? "Choose your exam"
    : selectedCategory?.name ?? WEBSITE_PLACEHOLDER;

  function handleAccountSelect(cat: WebsiteCategoryViewModel) {
    categorySelection.selectCategory(cat);
    setOpen(false);
    if (refreshRedirectTo?.startsWith("/")) {
      router.push(refreshRedirectTo);
      return;
    }
    router.refresh();
  }

  function handleWebsiteSelect(cat: WebsiteCategoryViewModel) {
    categorySelection.selectCategory(cat);
    setOpen(false);
  }

  function handleTriggerClick() {
    // Website: click opens (or stays open); never toggles closed — close via
    // outside click, mouse leave, or selecting an option. Account keeps toggle.
    if (isAccount) {
      setOpen((v) => !v);
      return;
    }
    setOpen(true);
  }

  return (
    <div
      ref={rootRef}
      className={cn("relative", className)}
      onMouseLeave={() => {
        if (
          !isAccount &&
          window.matchMedia("(hover: hover) and (pointer: fine)").matches
        ) {
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={isAccount ? "Choose your exam" : WEBSITE_PLACEHOLDER}
        onMouseEnter={() => {
          if (
            !isAccount &&
            window.matchMedia("(hover: hover) and (pointer: fine)").matches
          ) {
            setOpen(true);
          }
        }}
        onClick={handleTriggerClick}
        className={cn(
          "flex items-center justify-between gap-1.5 whitespace-nowrap transition-colors",
          "focus:outline-none focus-visible:ring-2",
          isAccount
            ? cn(
                "h-10 max-w-[11rem] rounded-[var(--account-radius)] border border-[var(--account-accent)] px-2.5 text-[12px] font-semibold text-[var(--account-accent)] lg:max-w-[13rem] lg:px-3 lg:text-[13px]",
                "hover:bg-[var(--account-nav-active-bg)]",
                "focus-visible:ring-[var(--account-accent)]"
              )
            : cn(
                "h-9.5 rounded-sm border border-[#F06B23] bg-transparent px-4 text-[#F06B23] shadow-lg",
                "hover:border-[#f06b23ca] hover:bg-orange-600/10",
                "focus-visible:ring-[#f06b23ef]",
                !selectedCategory
                  ? "w-[9.25rem] xl:w-46"
                  : "w-[8.25rem] xl:w-35"
              )
        )}
      >
        <span className="truncate">{triggerLabel}</span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 transition-transform",
            isAccount ? "text-[var(--account-accent)]" : "text-white/50",
            open && "rotate-180"
          )}
          strokeWidth={2.5}
        />
      </button>

      {open ? (
        <div role="listbox" className="absolute top-full right-0 z-50 pt-2">
          <div
            className={cn(
              "max-h-[min(70vh,22rem)] w-72 overflow-y-auto overflow-x-hidden",
              isAccount
                ? "rounded-[var(--account-radius)] border border-[var(--account-border)] bg-[var(--account-surface)] shadow-[var(--account-shadow)]"
                : cn(
                    "overflow-hidden rounded-xl border border-orange-500/20",
                    "bg-[#121212]/95 backdrop-blur-sm",
                    "animate-[dropdown-in_180ms_var(--ease-premium)]"
                  )
            )}
          >
            {categories.map((cat) => {
              const isActive = selectedCategory?.id === cat.id;
              const itemClass = cn(
                "block w-full px-3 py-3 text-left transition-colors",
                isAccount
                  ? cn(
                      "border-b border-[var(--account-border)] last:border-b-0",
                      "hover:bg-[var(--account-nav-hover)]",
                      isActive && "bg-[var(--account-nav-active-bg)]"
                    )
                  : cn(
                      "border-b border-white/5 last:border-b-0",
                      "hover:bg-orange-500/10 hover:text-orange-300",
                      isActive &&
                        "border-l-2 border-orange-500 bg-orange-500/15 text-orange-300"
                    )
              );

              if (onSelectMode === "navigate") {
                return (
                  <Link
                    key={cat.id}
                    href={`/category/${cat.slug}`}
                    role="option"
                    aria-selected={isActive}
                    className={itemClass}
                    onClick={() => handleWebsiteSelect(cat)}
                  >
                    <ExamOptionBody cat={cat} isAccount={isAccount} />
                  </Link>
                );
              }

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  className={itemClass}
                  onClick={() => handleAccountSelect(cat)}
                >
                  <ExamOptionBody cat={cat} isAccount={isAccount} />
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ExamOptionBody({
  cat,
  isAccount,
}: {
  cat: WebsiteCategoryViewModel;
  isAccount: boolean;
}) {
  return (
    <>
      <span
        className={cn(
          "block text-[13px] font-medium",
          isAccount ? "text-[var(--account-text)]" : "text-white"
        )}
      >
        {cat.menuLabel}
      </span>
      {cat.description ? (
        <span
          className={cn(
            "mt-1 block text-[11px] leading-snug",
            isAccount
              ? "text-[var(--account-text-muted)]"
              : "text-caption text-white/60"
          )}
        >
          {cat.description}
        </span>
      ) : null}
    </>
  );
}
