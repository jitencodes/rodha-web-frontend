"use client";

import { useState } from "react";
import Link from "next/link";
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
  return (
    <div className="lg:hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 flex items-center justify-center text-text-secondary relative z-100"
        aria-label="Toggle menu"
      >
        {isOpen ? (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>

      <div
        className={cn(
          "fixed inset-0 z-10 bg-black/80",
          isOpen ? "block" : "hidden"
        )}
      >
        <nav className="flex h-full max-h-[100dvh] flex-col space-y-1 overflow-y-auto overscroll-contain bg-black p-6 pb-10">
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
              <p className="text-caption text-text-dimmed uppercase tracking-wider mb-2">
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
                    <span className="block text-caption text-text-dimmed mt-0.5 font-normal">
                      {cat.description}
                    </span>
                  </Link>
                );
              })}
              <div className="border-t border-border-default my-4" />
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
                      <div className="flex flex-col pl-4 pb-2">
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

          <div className="border-t border-border-default my-4" />

          <a
            href={EXTERNAL_URLS.rodhaBuddy}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary text-center py-3"
            onClick={() => setIsOpen(false)}
          >
            Rodha Buddy
          </a>
        </nav>
      </div>
    </div>
  );
}
