import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { AccountShell } from "@/components/account/AccountShell";
import { getCurrentUser } from "@/lib/api/modules/auth/service";
import { getActiveCategories } from "@/lib/api/modules/categories/service";
import { getStudentProfile } from "@/lib/api/modules/student/profile/service";
import type { AuthUserViewModel } from "@/lib/api/modules/auth/types";
import { getPreferredWebsiteCategoryId } from "@/lib/api/website-category-preference.server";
import { getAccessToken, getSessionUser } from "@/lib/auth/server-session";
import { isUnauthorizedError } from "@/lib/auth/require-student";
import "@/components/account/account-theme.css";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [sessionUser, accessToken, categories, selectedCategoryId] =
    await Promise.all([
      getSessionUser(),
      getAccessToken(),
      getActiveCategories().catch(() => []),
      getPreferredWebsiteCategoryId(),
    ]);

  let authUser: AuthUserViewModel | null = sessionUser;
  let fullName = sessionUser?.fullName?.trim() || "Student";
  let avatarUrl = sessionUser?.profilePicturePath?.trim() || "";

  if (accessToken) {
    try {
      const me = await getCurrentUser(accessToken);
      if (me) {
        authUser = me;
        fullName = me.fullName?.trim() || fullName;
        avatarUrl = me.profilePicturePath?.trim() || avatarUrl;
      }
    } catch (error) {
      if (!isUnauthorizedError(error)) {
        // keep cookie user
      }
    }

    if (!avatarUrl || !fullName) {
      try {
        const profile = await getStudentProfile(accessToken);
        if (profile?.fullName) fullName = profile.fullName;
        if (profile?.profilePicturePath) {
          avatarUrl = profile.profilePicturePath;
        }
      } catch {
        // keep session user
      }
    }
  }

  return (
    <Suspense fallback={null}>
      <AccountShell
        user={{ fullName, avatarUrl }}
        authUser={authUser}
        categories={categories}
        selectedCategoryId={selectedCategoryId}
      >
        {children}
      </AccountShell>
    </Suspense>
  );
}
