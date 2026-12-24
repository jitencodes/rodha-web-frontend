"use client";

import { usePathname } from "next/navigation";
import { PromotionalBanner } from "@/components/layout/PromotionalBanner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { FloatingCounsellingCta } from "@/components/layout/FloatingCounsellingCta";
import { CounsellingModalProvider } from "@/components/layout/CounsellingModalProvider";
import { PromoDialog } from "@/components/layout/PromoDialog";
import { PurchaseToast } from "@/components/layout/PurchaseToast";
import { StudentGateProvider } from "@/components/account/StudentGateProvider";
import type { PromotionalBannerGroupViewModel } from "@/lib/api/modules/promotional-banner/types";
import type { RecentPurchaseViewModel } from "@/lib/api/modules/recent-purchases/types";
import type { AnnouncementViewModel } from "@/lib/api/modules/announcements/types";
import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";

interface SiteFrameProps {
  announcements: AnnouncementViewModel[];
  intervalMs: number;
  categories: WebsiteCategoryViewModel[];
  isLoggedIn?: boolean;
  promoGroups: PromotionalBannerGroupViewModel[];
  promoDelayMs: number;
  promoIntervalMs: number;
  recentPurchases: RecentPurchaseViewModel[];
  purchaseToastMs: number;
  purchaseToastGapMs: number;
  children: React.ReactNode;
}

/** Public website chrome. Used only under `app/(website)` — not account routes. */
export function SiteFrame({
  announcements,
  intervalMs,
  categories,
  isLoggedIn = false,
  promoGroups,
  promoDelayMs,
  promoIntervalMs,
  recentPurchases,
  purchaseToastMs,
  purchaseToastGapMs,
  children,
}: SiteFrameProps) {
  const pathname = usePathname();
  const isAuth =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password";

  if (isAuth) {
    return (
      <div className="min-h-dvh bg-[#FFF5ED] text-neutral-900 lg:h-dvh lg:overflow-hidden">
        {children}
      </div>
    );
  }

  // Discussion forum renders its own minimal header + sidebars
  // (`app/(website)/discussion-forum/layout.tsx`), not the website chrome.
  const isForum =
    pathname === "/discussion-forum" ||
    pathname.startsWith("/discussion-forum/");

  if (isForum) {
    return (
      <>
        {children}
        <StudentGateProvider enabled={isLoggedIn} />
      </>
    );
  }

  return (
    <>
      <PromotionalBanner
        announcements={announcements}
        intervalMs={intervalMs}
      />
      <Header categories={categories} isLoggedIn={isLoggedIn} />
      <CounsellingModalProvider>
        <main>{children}</main>
        <FloatingCounsellingCta />
      </CounsellingModalProvider>
      <Footer />
      <PromoDialog
        groups={promoGroups}
        delayMs={promoDelayMs}
        intervalMs={promoIntervalMs}
        isLoggedIn={isLoggedIn}
        categories={categories}
      />
      <PurchaseToast
        purchases={recentPurchases}
        durationMs={purchaseToastMs}
        gapMs={purchaseToastGapMs}
      />
      <StudentGateProvider enabled={isLoggedIn} />
    </>
  );
}
