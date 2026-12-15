import type { Metadata } from "next";
import Link from "next/link";

import { AccountManagePackagesToolbar } from "@/components/account/AccountManagePackagesToolbar";
import { PendingUpgradeButton } from "@/components/account/PendingUpgradeButton";
import { CourseCardV2 } from "@/components/cards/CourseCardV2";
import { PackageAddonsButton } from "@/components/checkout/PackageAddonsButton";
import {
  getPackageCategories,
  getPackageSubcategories,
} from "@/lib/api/modules/packages/service";
import { enrolledPackageToCourse } from "@/lib/api/modules/student/package-upgrades/mapper";
import { getStudentEnrolledPackages } from "@/lib/api/modules/student/package-upgrades/service";
import {
  isUnauthorizedError,
  redirectSessionExpired,
  withStudentAuth,
} from "@/lib/auth/require-student";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Manage Packages — Rodha",
  description: "View your enrolled packages and available upgrades.",
  path: "/account/packages",
});

interface AccountPackagesPageProps {
  searchParams: Promise<{
    q?: string;
    search?: string;
    graphyCategories?: string;
    type?: string;
    graphySubCategory1?: string;
    subCategory1?: string;
  }>;
}

export default async function AccountPackagesPage({
  searchParams,
}: AccountPackagesPageProps) {
  const params = await searchParams;
  const query = (params.q ?? params.search)?.trim() || undefined;
  const graphyCategoriesRaw =
    params.graphyCategories?.trim() || params.type?.trim();
  const graphyCategories =
    graphyCategoriesRaw && graphyCategoriesRaw !== "all"
      ? graphyCategoriesRaw
      : undefined;
  const graphySubCategory1Raw =
    params.graphySubCategory1?.trim() || params.subCategory1?.trim();
  const graphySubCategory1 =
    graphySubCategory1Raw && graphySubCategory1Raw !== "all"
      ? graphySubCategory1Raw
      : undefined;

  const { packages, graphyCategoryOptions, graphySubCategoryOptions } =
    await withStudentAuth(async (accessToken) => {
      try {
        const [items, categoryOptions, subCategoryOptions] = await Promise.all([
          getStudentEnrolledPackages(accessToken, undefined, {
            search: query,
            graphyCategories,
            graphySubCategory1,
          }),
          getPackageCategories({ limit: 50 }),
          getPackageSubcategories({
            graphyCategories,
            limit: 50,
          }),
        ]);
        return {
          packages: items,
          graphyCategoryOptions: categoryOptions,
          graphySubCategoryOptions: subCategoryOptions,
        };
      } catch (error) {
        if (isUnauthorizedError(error)) {
          redirectSessionExpired("/account/packages");
        }
        return {
          packages: [],
          graphyCategoryOptions: [],
          graphySubCategoryOptions: [],
        };
      }
    }, "/account/packages");

  const isFiltered = Boolean(query || graphyCategories || graphySubCategory1);

  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-6">
        <h1 className="font-montserrat text-h3 font-bold text-[var(--account-text)]">
          Manage Packages
        </h1>
        <p className="mt-1 text-body-sm text-[var(--account-text-muted)]">
          Review enrolled packages and upgrade when a better plan is available.
        </p>
      </header>

      <AccountManagePackagesToolbar
        initialSearch={query || ""}
        activeGraphyCategories={graphyCategories || "all"}
        graphyCategoryOptions={graphyCategoryOptions}
        activeGraphySubCategory1={graphySubCategory1 || "all"}
        graphySubCategoryOptions={graphySubCategoryOptions}
      />

      {packages.length === 0 ? (
        <div className="rounded-[var(--account-radius)] border border-dashed border-[var(--account-border-strong)] bg-[var(--account-surface)] px-6 py-12 text-center">
          <p className="text-[15px] font-semibold text-[var(--account-text)]">
            {isFiltered
              ? "No packages match these filters."
              : "No enrolled packages yet"}
          </p>
          <p className="mt-1 text-body-sm text-[var(--account-text-muted)]">
            {isFiltered
              ? "Try another sub category or clear filters."
              : "Browse courses to enrol, then manage upgrades here."}
          </p>
          {!isFiltered ? (
            <Link
              href="/account/courses?tab=buy"
              className="mt-5 inline-flex h-10 items-center justify-center rounded-[var(--account-radius)] bg-[var(--account-accent)] px-4 text-[13px] font-semibold text-white"
            >
              Buy Courses
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {packages.map((pkg) => {
            const course = enrolledPackageToCourse(pkg);
            // A pending upgrade empties `availableUpgrades` until resumed or cancelled.
            const hasUpgrades =
              pkg.pendingUpgrade != null || pkg.availableUpgrades.length > 0;
            return (
              <div
                key={pkg.enrollmentId}
                className="flex h-full flex-col gap-2.5"
              >
                <CourseCardV2
                  className="flex-1"
                  course={course}
                  href={pkg.slug ? `/courses/${pkg.slug}` : undefined}
                  ctaHref={
                    hasUpgrades
                      ? `/account/packages/upgrade?enrollmentId=${pkg.enrollmentId}`
                      : pkg.slug
                        ? `/courses/${pkg.slug}`
                        : undefined
                  }
                  ctaLabel={course.detailsLabel}
                />
                {pkg.pendingUpgrade || pkg.availableAddons.length > 0 ? (
                  // One action row so a pending payment never grows the card.
                  <div className="flex gap-2">
                    {pkg.pendingUpgrade ? (
                      <PendingUpgradeButton
                        pending={pkg.pendingUpgrade}
                        sourceTitle={pkg.title}
                        websiteCategoryId={pkg.websiteCategoryId}
                      />
                    ) : null}
                    {pkg.availableAddons.length > 0 ? (
                      <PackageAddonsButton
                        className="flex-1"
                        count={pkg.availableAddons.length}
                        product={{
                          packageId: pkg.packageId,
                          slug: pkg.slug,
                          title: pkg.title,
                          thumbnail: pkg.bannerImageUrl,
                          detailsHref: pkg.slug
                            ? `/courses/${pkg.slug}`
                            : "/courses",
                          price: pkg.price,
                          originalPrice: pkg.originalPrice,
                        }}
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
