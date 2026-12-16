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

/** Desktop: restored bordered hover/focus account button. */
function DesktopProfileMenu({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <div className="relative group shrink-0">
      <button
        type="button"
        className="
          flex items-center gap-2
          h-9
          px-3
          rounded-lg
          border border-white/15
          bg-white/5
          backdrop-blur-sm
          transition-all duration-200
          hover:border-orange-400/50
          hover:bg-orange-500/10
          group-hover:border-orange-400/50
          group-hover:bg-orange-500/10
        "
        aria-label="Account"
        aria-haspopup="menu"
      >
        <User className="h-5 w-5 text-white group-hover:text-orange-300 transition-colors" />
        <svg
          className="h-3.5 w-3.5 text-white transition-transform duration-300 group-hover:rotate-180"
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
      </button>

      {/* pt-2 bridges the gap so hover isn't lost between trigger and menu */}
      <div
        className="
          pointer-events-none
          invisible
          absolute
          right-0
          top-full
          z-50
          w-72
          pt-2
          opacity-0
          transition-all
          duration-200
          group-hover:pointer-events-auto
          group-hover:visible
          group-hover:opacity-100
          group-focus-within:pointer-events-auto
          group-focus-within:visible
          group-focus-within:opacity-100
        "
      >
        <div
          role="menu"
          className="rounded-xl border border-white/10 bg-[#121212]/95 p-2 shadow-2xl backdrop-blur-xl"
        >
          <ProfileMenuItems isLoggedIn={isLoggedIn} />
        </div>
      </div>
    </div>
  );
}

/** Mobile: icon-only profile trigger (no bordered desktop button). */
function MobileProfileMenu({ isLoggedIn }: { isLoggedIn: boolean }) {
  const profileRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [open]);

  return (
    <div ref={profileRef} className="relative shrink-0">
      <button
        type="button"
        className="inline-flex size-10 items-center justify-center text-text-secondary transition-colors hover:text-orange-300"
        aria-label="Account"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <User className="size-5" strokeWidth={1.75} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute top-full right-0 z-50 mt-2 w-72 overflow-hidden rounded-xl border border-white/10 bg-[#121212]/95 p-2 shadow-2xl backdrop-blur-xl"
        >
          <ProfileMenuItems
            isLoggedIn={isLoggedIn}
            onNavigate={() => setOpen(false)}
          />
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
    function handleClick(e: MouseEvent) {
      const target = e.target as Node;
      if (navRef.current && !navRef.current.contains(target)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const showExamSwitcher = categories.length > 0;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 site-header !bg-[#191919]",
        className
      )}
    >
      <div className="container-rodha flex items-center justify-between h-14 md:h-16 gap-3 xl:gap-4">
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

        <nav ref={navRef} className="hidden lg:flex items-center gap-0.5 xl:gap-1 flex-1 justify-center min-w-0">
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
                  onMouseEnter={() => setOpenMenu(item.label)}
                  onMouseLeave={() => setOpenMenu(null)}
                >
                  <button
                    type="button"
                    aria-expanded={menuOpen}
                    onClick={() =>
                      setOpenMenu((prev) => (prev === item.label ? null : item.label))
                    }
                    aria-haspopup="menu"
                    className={cn(
                      "relative flex items-center gap-1 px-2 xl:px-2.5 py-1.5 text-body-sm transition-colors whitespace-nowrap after:absolute after:left-2 after:right-2 after:bottom-0 after:h-0.5 after:origin-left after:rounded-full after:bg-orange-500 after:transition-transform after:duration-300",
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
                  "relative px-2 xl:px-2.5 py-1.5 text-body-sm transition-colors whitespace-nowrap after:absolute after:left-2 after:right-2 after:bottom-0 after:h-0.5 after:origin-left after:rounded-full after:bg-orange-500 after:transition-transform after:duration-300",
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

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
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
              className="hidden lg:block"
            />
          ) : null}
          <a
            href="/api/buddy/auto-login"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center h-9.5 px-4 text-body-sm font-semibold text-white border border-[#4B5563]/80 rounded-[4px] transition-colors whitespace-nowrap hover:border-orange-400/50
                hover:bg-orange-500/10"          >
            Rodha Buddy
          </a>
          <DesktopProfileMenu isLoggedIn={isLoggedIn} />
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex size-10 items-center justify-center text-text-secondary"
            aria-label="Search"
          >
            <Search className="size-5" strokeWidth={1.75} />
          </button>
          <MobileProfileMenu isLoggedIn={isLoggedIn} />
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
