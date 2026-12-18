"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  AccountThemeProvider,
  useAccountTheme,
} from "@/components/account/AccountThemeProvider";
import { AccountSidebar } from "@/components/account/AccountSidebar";
import {
  AccountHeader,
  type AccountHeaderUser,
} from "@/components/account/AccountHeader";
import { RequireStateGate } from "@/components/account/RequireStateGate";
import { StudentGateProvider } from "@/components/account/StudentGateProvider";
import { AccountUserProvider } from "@/components/providers/AccountUserProvider";
import { WebsiteStoreProvider } from "@/components/providers/WebsiteStoreProvider";
import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import type { AuthUserViewModel } from "@/lib/api/modules/auth/types";

function AccountShellFrame({
  children,
  user,
  showExamSwitcher,
}: {
  children: ReactNode;
  user: AccountHeaderUser;
  showExamSwitcher: boolean;
}) {
  const { theme } = useAccountTheme();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileNavOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileNavOpen]);

  return (
    <div
      className="account-shell flex h-[100dvh] min-h-0"
      data-account-theme={theme}
    >
      <AccountSidebar
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      {mobileNavOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-[var(--account-overlay)] lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      ) : null}

      {/*
        Keep overflow clipping on the content column only. An outer
        overflow:hidden made iOS treat the fixed sidebar as clipped /
        non-viewport, so the drawer looked empty behind the page.
      */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:pl-[var(--account-sidebar-width)]">
        <AccountHeader
          onMenuClick={() => setMobileNavOpen(true)}
          user={user}
          showExamSwitcher={showExamSwitcher}
        />
        <main className="min-h-0 flex-1 overflow-y-auto bg-[var(--account-bg)] px-4 py-5 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
      <RequireStateGate />
      <StudentGateProvider enabled />
    </div>
  );
}

export function AccountShell({
  children,
  user,
  authUser,
  categories = [],
  selectedCategoryId,
}: {
  children: ReactNode;
  user: AccountHeaderUser;
  authUser: AuthUserViewModel | null;
  categories?: WebsiteCategoryViewModel[];
  selectedCategoryId?: number;
}) {
  const showExamSwitcher = categories.length > 0;

  return (
    <WebsiteStoreProvider
      categories={categories}
      selectedCategoryId={selectedCategoryId}
    >
      <AccountUserProvider user={authUser}>
        <AccountThemeProvider>
          <AccountShellFrame user={user} showExamSwitcher={showExamSwitcher}>
            {children}
          </AccountShellFrame>
        </AccountThemeProvider>
      </AccountUserProvider>
    </WebsiteStoreProvider>
  );
}
