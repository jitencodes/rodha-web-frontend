"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn, isExternalHref } from "@/lib/utils";
import { HEADER_NAV } from "@/lib/constants";
import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import { ExamSwitcher } from "@/components/layout/ExamSwitcher";
import { MobileNav } from "./MobileNav";
import { LayoutDashboard, Search, User } from "lucide-react";
import { GlobalSearchDialog } from "@/components/layout/GlobalSearchDialog";
import { useSelectedWebsiteCategory } from "@/hooks/useSelectedWebsiteCategory";
import { websiteQuickLinks } from "@/lib/search/quick-links";
import { AUTH_LOGGED_IN_COOKIE_NAME } from "@/lib/auth/session-cookie";

interface HeaderProps {
  className?: string;
  categories?: WebsiteCategoryViewModel[];
  isLoggedIn?: boolean;
}

function readLoggedInCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => part.trim().startsWith(`${AUTH_LOGGED_IN_COOKIE_NAME}=1`));
}

/** Path slug for ExamSwitcher highlight — only `/category/:slug`. */
function getCategorySlugFromPathname(pathname: string): string | null {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] === "category" && segments[1]) return segments[1];
  return null;
}

function HeaderNavLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (isExternalHref(href)) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function ProfileMenuItems({
  isLoggedIn,
  onNavigate,
}: {
  isLoggedIn: boolean;
  onNavigate?: () => void;
}) {
  if (isLoggedIn) {
    return (
      <Link
        href="/account/dashboard"
        role="menuitem"
        className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-orange-500/10"
        onClick={onNavigate}
      >
        <LayoutDashboard className="mt-0.5 h-5 w-5 shrink-0 text-orange-400" />
        <div>
          <div className="font-medium text-white">Go to Dashboard</div>
          <div className="mt-0.5 text-caption text-white/60">
            Continue learning in your account
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      role="menuitem"
      className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-orange-500/10"
      onClick={onNavigate}
    >
      <User className="mt-0.5 h-5 w-5 shrink-0 text-orange-400" />
      <div>
        <div className="font-medium text-white">Login</div>
        <div className="mt-0.5 text-caption text-white/60">
          Access existing account or create new
        </div>
      </div>
    </Link>
  );
}

function canHoverOpen(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

/** Click/tap Login / Dashboard menu — hover is mouse-only and fails on tablets. */
function WebsiteProfileMenu({
  isLoggedIn,
  variant,
}: {
  isLoggedIn: boolean;
  variant: "desktop" | "mobile";
}) {
  const profileRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isDesktop = variant === "desktop";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    // Defer so the opening tap cannot immediately dismiss the menu.
    const timer = window.setTimeout(() => {
      document.addEventListener("pointerdown", onPointerDown);
    }, 0);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={profileRef}
      className="relative shrink-0"
      onMouseEnter={() => {
        if (isDesktop && canHoverOpen()) setOpen(true);
      }}
      onMouseLeave={() => {
        if (isDesktop && canHoverOpen()) setOpen(false);
      }}
    >
      <button
        type="button"
        className={
          isDesktop
            ? cn(
                "flex h-9 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 transition-all duration-200",
                "hover:border-orange-400/50 hover:bg-orange-500/10",
                open && "border-orange-400/50 bg-orange-500/10"
              )
            : "inline-flex size-10 items-center justify-center text-text-secondary transition-colors hover:text-orange-300"
        }
        aria-label="Account"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => {
          // Mouse users may already have opened the menu by hovering; keep it
          // open so the following click can reach Login / Dashboard.
          if (isDesktop && canHoverOpen()) {
            setOpen(true);
            return;
          }
          setOpen((value) => !value);
        }}
      >
        <User
          className={cn(
            isDesktop ? "h-5 w-5 text-white" : "size-5",
            open && isDesktop && "text-orange-300"
          )}
          strokeWidth={isDesktop ? 2 : 1.75}
        />
        {isDesktop ? (
          <svg
            className={cn(
              "h-3.5 w-3.5 text-white transition-transform duration-300",
              open && "rotate-180"
            )}
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 011.08 1.04l-4.25 4.51a.75.75 0 01-1.08 0l-4.25-4.51a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        ) : null}
      </button>

      {open ? (
        <div
          className={cn(
            "absolute right-0 top-full z-50 w-72 pt-2",
            !isDesktop && "mt-0"
          )}
        >
          <div
            role="menu"
            className="overflow-hidden rounded-xl border border-white/10 bg-[#121212] p-2 shadow-2xl"
          >
            <ProfileMenuItems
              isLoggedIn={isLoggedIn}
              onNavigate={() => setOpen(false)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function Header({
  className,
  categories = [],
  isLoggedIn: isLoggedInProp = false,
}: HeaderProps) {
  const pathname = usePathname();
  const activeSlug = getCategorySlugFromPathname(pathname);
  const { hasPreference, selectedCategory } = useSelectedWebsiteCategory({
    pathnameSlug: activeSlug,
  });
  const homeHref =
    hasPreference && selectedCategory?.slug
      ? `/category/${selectedCategory.slug}`
      : "/";

  const [searchOpen, setSearchOpen] = useState(false);
  // Label of the open nav dropdown (Resources, Discussion Forum…).
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(isLoggedInProp);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setIsLoggedIn(isLoggedInProp || readLoggedInCookie());
  }, [isLoggedInProp, pathname]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    function handlePointerDown(e: PointerEvent) {
      const target = e.target as Node;
      if (navRef.current && !navRef.current.contains(target)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const showExamSwitcher = categories.length > 0;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 site-header bg-[#191919]",
        className
      )}
    >
      <div className="container-rodha relative z-[1] flex h-14 w-full items-center justify-between gap-2 px-3 sm:px-4 md:h-16 lg:px-4 xl:gap-4 xl:px-8">
        <div className="flex items-center gap-2.5 shrink-0">
          <Link href={homeHref} className="shrink-0 flex items-center">
            <Image
              src="/assets/images/rodha-logo.webp"
              alt="Rodha"
              width={120}
              height={32}
              className="h-7 md:h-8 w-auto"
            />
          </Link>
        </div>

        <nav ref={navRef} className="site-header-nav hidden min-w-0 flex-1 items-center justify-center gap-0.5 overflow-visible xl:flex xl:gap-1">
          {HEADER_NAV.map((item) => {
            const hasChildren = "children" in item;
            const children = hasChildren ? item.children : [];
            const itemHref = "href" in item ? item.href : "";
            const isHighlighted = "highlight" in item && item.highlight;

            const isActive = hasChildren
              ? children.some(
                  (child) =>
                    !isExternalHref(child.href) &&
                    (pathname === child.href ||
                      pathname.startsWith(`${child.href}/`))
                )
              : !isExternalHref(itemHref) &&
                (pathname === itemHref ||
                  pathname.startsWith(`${itemHref}/`));

            if (hasChildren) {
              const menuOpen = openMenu === item.label;
              return (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => {
                    if (canHoverOpen()) setOpenMenu(item.label);
                  }}
                  onMouseLeave={() => {
                    if (canHoverOpen()) setOpenMenu(null);
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={menuOpen}
                    onClick={() => {
                      // Hover already opens the menu on mouse; keep it open so
                      // the following click does not immediately close it.
                      if (canHoverOpen()) {
                        setOpenMenu(item.label);
                        return;
                      }
                      setOpenMenu((prev) =>
                        prev === item.label ? null : item.label
                      );
                    }}
                    aria-haspopup="menu"
                    className={cn(
                      "relative flex items-center gap-1 px-1.5 py-1.5 text-body-sm transition-colors whitespace-nowrap after:absolute after:left-1.5 after:right-1.5 after:bottom-0 after:h-0.5 after:origin-left after:rounded-full after:bg-orange-500 after:transition-transform after:duration-300 xl:px-2.5 xl:after:left-2 xl:after:right-2",
                      isActive
                        ? "text-orange-400 [text-shadow:0_0_14px_rgba(249,115,22,0.18)] after:scale-x-100"
                        : "text-text-secondary hover:text-text-primary after:scale-x-0 hover:after:scale-x-100"
                    )}
                  >
                    {item.label}

                    <svg
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-300",
                        menuOpen && "rotate-180"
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
                      "absolute right-0 top-full z-50 transition-all duration-200",
                      menuOpen
                        ? "visible opacity-100"
                        : "invisible opacity-0"
                    )}
                  >
                    <div
                      className="
                        mt-2
                        w-72
                        rounded-xl
                        border
                        border-white/10
                        bg-[#121212]/95
                        backdrop-blur-xl
                        shadow-2xl
                      "
                    >
                      <div className="py-2">
                        {children.map((child) => (
                          <HeaderNavLink
                            key={child.label}
                            href={child.href}
                            className={cn(
                              "block px-4 py-2.5 text-body-sm transition-colors",
                              !isExternalHref(child.href) && pathname === child.href
                                ? "text-orange-400 bg-orange-500/5"
                                : "text-text-secondary hover:bg-orange-500/10 hover:text-text-primary"
                            )}
                          >
                            {child.label}
                          </HeaderNavLink>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <HeaderNavLink
                key={item.label}
                href={itemHref}
                className={cn(
                  "relative px-1.5 py-1.5 text-body-sm transition-colors whitespace-nowrap after:absolute after:left-1.5 after:right-1.5 after:bottom-0 after:h-0.5 after:origin-left after:rounded-full after:bg-orange-500 after:transition-transform after:duration-300 xl:px-2.5 xl:after:left-2 xl:after:right-2",
                  isActive
                    ? "text-orange-400 [text-shadow:0_0_14px_rgba(249,115,22,0.18)] after:scale-x-100"
                    : isHighlighted
                      ? "rounded-md bg-orange-500/12 font-semibold text-orange-300 hover:bg-orange-500/20 hover:text-orange-200 after:scale-x-0"
                      : "text-text-secondary hover:text-text-primary after:scale-x-0 hover:after:scale-x-100"
                )}
              >
                {item.label}
              </HeaderNavLink>
            );
          })}
        </nav>

        <div className="site-header-actions hidden shrink-0 items-center gap-1.5 xl:flex xl:gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex size-9.5 items-center justify-center rounded-sm border border-white/15 text-white/80 transition-colors hover:border-orange-400/50 hover:bg-orange-500/10 hover:text-orange-300"
            aria-label="Search"
          >
            <Search className="size-4" strokeWidth={1.75} />
          </button>
          {showExamSwitcher ? (
            <ExamSwitcher
              variant="website"
              pathnameSlug={activeSlug}
              onSelectMode="navigate"
              className="hidden xl:block"
            />
          ) : null}
          <a
            href="/api/buddy/auto-login"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9.5 items-center justify-center rounded-[4px] border border-[#4B5563]/80 px-3 text-body-sm font-semibold whitespace-nowrap text-white transition-colors hover:border-orange-400/50 hover:bg-orange-500/10 xl:px-4"          >
            Rodha Buddy
          </a>
          <WebsiteProfileMenu isLoggedIn={isLoggedIn} variant="desktop" />
        </div>
        <div className="site-header-mobile flex items-center gap-2 xl:hidden">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex size-10 items-center justify-center text-text-secondary"
            aria-label="Search"
          >
            <Search className="size-5" strokeWidth={1.75} />
          </button>
          <WebsiteProfileMenu isLoggedIn={isLoggedIn} variant="mobile" />
          <MobileNav
            activeCategorySlug={activeSlug}
            categories={categories}
            onSearch={() => setSearchOpen(true)}
          />
        </div>
        <GlobalSearchDialog
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          scope="website"
          quickLinks={websiteQuickLinks(categories)}
        />
      </div>
    </header>
  );
}
