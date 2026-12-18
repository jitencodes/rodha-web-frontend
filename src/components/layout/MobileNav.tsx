"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { X } from "lucide-react";
import { cn, isExternalHref } from "@/lib/utils";
import {
  EXTERNAL_URLS,
  HEADER_NAV,
} from "@/lib/constants";
import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import { useSelectedWebsiteCategory } from "@/hooks/useSelectedWebsiteCategory";
import { usePathname } from "next/navigation";

interface MobileNavProps {
  activeCategorySlug?: string | null;
  categories?: WebsiteCategoryViewModel[];
  onSearch?: () => void;
}

function MobileNavLink({
  href,
  className,
  children,
  onClick,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  if (isExternalHref(href)) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={onClick}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}

export function MobileNav({
  activeCategorySlug = null,
  categories = [],
  onSearch,
}: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const { selectCategory, selectedCategory, hasPreference } =
    useSelectedWebsiteCategory({
      pathnameSlug: activeCategorySlug,
    });
  // Path match first; else cookie preference on all public pages.
  const pathCategory =
    categories.find((cat) => cat.slug === activeCategorySlug) ?? null;
  const activeCategory =
    pathCategory ?? (hasPreference ? selectedCategory : null);

  const [expandedItem, setExpandedItem] = useState<string | null>(null);

  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close after navigation (path change).
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  const panel =
    mounted && isOpen
      ? createPortal(
          <div className="fixed inset-0 z-[200] lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              tabIndex={-1}
              className="absolute inset-0 bg-black/80"
              onClick={() => setIsOpen(false)}
            />
            <nav
              id="mobile-nav-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              className="absolute inset-0 flex h-[100dvh] max-h-[100dvh] flex-col overflow-y-auto overscroll-contain bg-[#0a0a0a] px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <p
                  id={titleId}
                  className="text-body font-semibold text-text-primary"
                >
                  Menu
                </p>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex size-10 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-white/10 hover:text-text-primary"
                  aria-label="Close menu"
                >
                  <X className="size-5" aria-hidden />
                </button>
              </div>

              {onSearch ? (
                <button
                  type="button"
                  className="mb-3 flex items-center gap-2 rounded-md border border-white/15 px-3 py-2.5 text-left text-body-sm text-text-secondary"
                  onClick={() => {
                    setIsOpen(false);
                    onSearch();
                  }}
                >
                  Search the site
                </button>
              ) : null}
              {categories.length > 0 ? (
                <>
                  <p className="mb-2 text-caption uppercase tracking-wider text-text-dimmed">
                    {activeCategory
                      ? `Exam: ${activeCategory.name}`
                      : "Select category"}
                  </p>
                  {categories.map((cat) => {
                    const isActive = activeCategory?.id === cat.id;
                    return (
                      <Link
                        key={cat.id}
                        href={`/category/${cat.slug}`}
                        onClick={() => {
                          selectCategory(cat);
                          setIsOpen(false);
                        }}
                        className={cn(
                          "block py-2.5 text-body font-medium transition-colors",
                          isActive
                            ? "text-orange-400"
                            : "text-text-primary hover:text-orange-400"
                        )}
                      >
                        <span className="block">{cat.menuLabel}</span>
                        <span className="mt-0.5 block text-caption font-normal text-text-dimmed">
                          {cat.description}
                        </span>
                      </Link>
                    );
                  })}
                  <div className="my-4 border-t border-border-default" />
                </>
              ) : null}

              {HEADER_NAV.map((item) => {
                const hasChildren = "children" in item;
                const children = hasChildren ? item.children : [];
                const itemHref = "href" in item ? item.href : "";
                const isHighlighted = "highlight" in item && item.highlight;

                if (hasChildren) {
                  const isExpanded = expandedItem === item.label;
                  const isActive = children.some(
                    (child) =>
                      !isExternalHref(child.href) &&
                      pathname.startsWith(child.href)
                  );

                  return (
                    <div
                      key={item.label}
                      className="border-b border-border-default/40 last:border-0"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedItem((prev) =>
                            prev === item.label ? null : item.label
                          )
                        }
                        className={cn(
                          "flex w-full items-center justify-between py-3 text-left text-body font-medium transition-colors",
                          isActive
                            ? "text-orange-400"
                            : "text-text-primary hover:text-orange-400"
                        )}
                      >
                        <span>{item.label}</span>

                        <svg
                          className={cn(
                            "h-4 w-4 transition-transform duration-300",
                            isExpanded && "rotate-180"
                          )}
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 011.08 1.04l-4.25 4.51a.75.75 0 01-1.08 0l-4.25-4.51a.75.75 0 01.02-1.06z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>

                      <div
                        className={cn(
                          "grid transition-all duration-300 ease-out",
                          isExpanded
                            ? "grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0"
                        )}
                      >
                        <div className="overflow-hidden">
                          <div className="flex flex-col pb-2 pl-4">
                            {children.map((child) => (
                              <MobileNavLink
                                key={child.label}
                                href={child.href}
                                onClick={() => setIsOpen(false)}
                                className={cn(
                                  "py-2 text-body-sm transition-colors",
                                  !isExternalHref(child.href) &&
                                    pathname === child.href
                                    ? "text-orange-400"
                                    : "text-text-secondary hover:text-orange-400"
                                )}
                              >
                                {child.label}
                              </MobileNavLink>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const isActive =
                  !isExternalHref(itemHref) && pathname === itemHref;

                return (
                  <MobileNavLink
                    key={item.label}
                    href={itemHref}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      "block py-3 text-body font-medium transition-colors",
                      isActive
                        ? "text-orange-400"
                        : isHighlighted
                          ? "text-orange-300"
                          : "text-text-primary hover:text-orange-400"
                    )}
                  >
                    {item.label}
                  </MobileNavLink>
                );
              })}

              <div className="my-4 border-t border-border-default" />

              <a
                href={EXTERNAL_URLS.rodhaBuddy}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary py-3 text-center"
                onClick={() => setIsOpen(false)}
              >
                Rodha Buddy
              </a>
            </nav>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="relative z-10 flex h-10 w-10 items-center justify-center text-text-secondary"
        aria-label={isOpen ? "Close menu" : "Open menu"}
        aria-expanded={isOpen}
        aria-controls="mobile-nav-panel"
      >
        {isOpen ? (
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        ) : (
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        )}
      </button>
      {panel}
    </div>
  );
}
