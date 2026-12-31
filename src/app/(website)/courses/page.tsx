import type { Metadata } from "next";
import Link from "next/link";

import { CatalogToolbar } from "@/app/(website)/courses/CatalogToolbar";
import { CourseCardV2 } from "@/components/cards/CourseCardV2";
import { Container } from "@/components/layout/Container";
import { StoriesModal } from "@/components/layout/VideoModal";
import { CTABandV2Decorative } from "@/components/sections/CTABandV2Decorative";
import { ListingHeroSection } from "@/components/sections/listing/ListingHeroSection";
import { SuccessStoriesSection } from "@/components/sections/SuccessStoriesSection";
import { Pagination } from "@/components/ui/Pagination";
import { RevealGroup } from "@/components/ui/RevealGroup";
import { getCourseListingBanner } from "@/lib/api/modules/banners/service";
import { getCategoryDropdown } from "@/lib/api/modules/categories/service";
import type { CategoryDropdownOption } from "@/lib/api/modules/categories/types";
import { getFacultyPage } from "@/lib/api/modules/faculty/service";
import { packageCardToCourse } from "@/lib/api/modules/packages/mapper";
import {
  getPackageCategories,
  getPackages,
  getPackageSubcategories,
} from "@/lib/api/modules/packages/service";
import { getActiveSubjects } from "@/lib/api/modules/subjects/service";
import { getSuccessStories } from "@/lib/api/modules/success-stories/service";
import { DEFAULT_WEBSITE_CATEGORY_ID } from "@/lib/api/website-category";
import { getPreferredWebsiteCategoryId } from "@/lib/api/website-category-preference.server";
import { getAccessToken } from "@/lib/auth/server-session";
import { EXTERNAL_URLS } from "@/lib/constants";
import {
  DEFAULT_COURSE_SORT,
  resolveCourseSort,
} from "@/lib/course-sort";
import { MBA_STATIC_GDPI_COURSES } from "@/data/static-gdpi-courses";
import {
  packageBuyNowHref,
  packageDetailHref,
  packagePurchaseCtaLabel,
  packageViewCourseHref,
} from "@/lib/packages/buy-now";
import { buildPageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd, collectionPageJsonLd } from "@/lib/structured-data";
import { cn } from "@/lib/utils";

const DEFAULT_COURSES_CATEGORY_ID = String(DEFAULT_WEBSITE_CATEGORY_ID);

/**
 * URL category wins; else preferred exam cookie; else MBA (or first active).
 * Never fetches an unscoped “all” listing.
 */
function resolveCoursesCategoryId(
  raw: string | undefined,
  options: CategoryDropdownOption[],
  preferredId?: string
): string {
  if (raw && raw !== "all") {
    if (options.length === 0 || options.some((opt) => opt.value === raw)) {
      return raw;
    }
  }
  if (preferredId && preferredId !== "all") {
    if (
      options.length === 0 ||
      options.some((opt) => opt.value === preferredId)
    ) {
      return preferredId;
    }
  }
  const mba = options.find((opt) => opt.value === DEFAULT_COURSES_CATEGORY_ID);
  if (mba) return mba.value;
  if (options[0]?.value) return options[0].value;
  return DEFAULT_COURSES_CATEGORY_ID;
}

export const metadata: Metadata = buildPageMetadata({
  title: "Courses — Rodha",
  description:
    "Browse Rodha courses across CAT, IPMAT, CLAT, SSC, and Skill House — comprehensive programs, sectional courses, crash batches, paid and free.",
  path: "/courses",
});

const PAGE_SIZE = 12;

interface CoursesPageProps {
  searchParams: Promise<{
    categoryId?: string;
    q?: string;
    type?: string;
    graphyCategories?: string;
    subCategory1?: string;
    facultyId?: string;
    subjectId?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function CoursesPage({ searchParams }: CoursesPageProps) {
  const params = await searchParams;
  const graphyCategoriesRaw =
    params.graphyCategories?.trim() || params.type?.trim();
  const graphyCategory =
    graphyCategoriesRaw && graphyCategoriesRaw !== "all"
      ? graphyCategoriesRaw
      : undefined;
  const subCategory1 =
    params.subCategory1?.trim() && params.subCategory1 !== "all"
      ? params.subCategory1.trim()
      : undefined;
  const facultyId =
    params.facultyId?.trim() && params.facultyId !== "all"
      ? params.facultyId.trim()
      : undefined;
  const subjectId =
    params.subjectId?.trim() && params.subjectId !== "all"
      ? params.subjectId.trim()
      : undefined;
  const query = params.q?.trim() || undefined;
  const sortPreset = resolveCourseSort(params.sort?.trim());
  const page = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);

  const accessToken = await getAccessToken();
  // Resolve vertical first so the initial SSR fetch is never unscoped “all”.
  const categoryOptions = await getCategoryDropdown({ limit: 50 });
  const preferredCategoryId = String(await getPreferredWebsiteCategoryId());
  const categoryId = resolveCoursesCategoryId(
    params.categoryId?.trim(),
    categoryOptions,
    preferredCategoryId
  );
  const isMbaCategory = categoryId === DEFAULT_COURSES_CATEGORY_ID;
  const categorySlug =
    categoryOptions.find((opt) => opt.value === categoryId)?.slug || undefined;

  const [
    typeOptions,
    subCategoryOptions,
    facultyPage,
    subjects,
    packagesResult,
    storiesResult,
    courseBanner,
  ] = await Promise.all([
    getPackageCategories({
      categoryId,
      limit: 50,
    }),
    getPackageSubcategories({
      categoryId,
      graphyCategories: graphyCategory,
      limit: 50,
    }),
    getFacultyPage({
      page: 1,
      limit: 50,
      categoryIds: categoryId,
      subjectIds: subjectId,
    }),
    getActiveSubjects(),
    getPackages(
      {
        page,
        limit: PAGE_SIZE,
        search: query,
        categoryId,
        graphyCategories: graphyCategory,
        graphySubCategory1: subCategory1,
        facultyId,
        subjectId,
        sortBy: sortPreset.sortBy,
        sortOrder: sortPreset.sortOrder,
      },
      { accessToken: accessToken ?? undefined }
    ),
    getSuccessStories({
      category: categorySlug,
      limit: 12,
    }),
    getCourseListingBanner({
      categoryId,
      slug: categorySlug,
    }),
  ]);

  const facultyOptions =
    facultyPage?.items.map((member) => ({
      value: member.id,
      label: member.name,
    })) ?? [];

  const subjectOptions = subjects
    .filter((subject) =>
      categoryId ? subject.categoryIds.includes(categoryId) : true
    )
    .map((subject) => ({
      value: subject.id,
      label: subject.name,
    }));

  const items = packagesResult.items;
  const showStaticGdpi =
    isMbaCategory &&
    page === 1 &&
    !query &&
    !graphyCategory &&
    !subCategory1 &&
    !facultyId &&
    !subjectId;

  const isDefaultView =
    !graphyCategory &&
    !subCategory1 &&
    !facultyId &&
    !subjectId &&
    !query &&
    sortPreset.value === DEFAULT_COURSE_SORT;

  const queryForPagination: Record<string, string> = {
    categoryId,
  };
  if (query) queryForPagination.q = query;
  if (graphyCategory) queryForPagination.type = graphyCategory;
  if (subCategory1) queryForPagination.subCategory1 = subCategory1;
  if (facultyId) queryForPagination.facultyId = facultyId;
  if (subjectId) queryForPagination.subjectId = subjectId;
  if (sortPreset.value !== DEFAULT_COURSE_SORT) {
    queryForPagination.sort = sortPreset.value;
  }

  const defaultCategoryId = resolveCoursesCategoryId(
    undefined,
    categoryOptions,
    preferredCategoryId
  );
  const clearFiltersHref = `/courses?categoryId=${defaultCategoryId}`;
  const hasListItems = items.length > 0 || showStaticGdpi;
  const defaultCategoryLabel =
    categoryOptions.find((opt) => opt.value === categoryId)?.label ?? "Courses";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { label: "Home", href: "/" },
              { label: "Courses" },
            ])
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            collectionPageJsonLd({
              name: "Courses — Rodha",
              description:
                "Browse Rodha courses across CAT, IPMAT, CLAT, SSC, and Skill House.",
              url: "/courses",
              items: [
                ...(showStaticGdpi
                  ? MBA_STATIC_GDPI_COURSES.map((card) => ({
                      name: card.course.title,
                      url: card.href,
                    }))
                  : []),
                ...items.map((item) => ({
                  name: item.title,
                  url: item.href || `/courses/${item.slug}`,
                })),
              ],
            })
          ),
        }}
      />

      {courseBanner ? (
        <ListingHeroSection
          breadcrumb={[
            { label: "Home", href: "/" },
            { label: "Courses" },
          ]}
          eyebrow={courseBanner.eyebrow}
          title={courseBanner.title}
          accent={courseBanner.highlight}
          subtitle={courseBanner.description}
          imageSrc={courseBanner.imageUrl}
          imageAlt={courseBanner.title}
          videoId={courseBanner.videoId}
          imageLayout="section"
        />
      ) : null}

      <section
        className={cn(
          "relative z-20 bg-section-white home-on-light",
          !courseBanner && "pt-6 md:pt-8"
        )}
      >
        <Container>
          <CatalogToolbar
            variant="packages"
            basePath="/courses"
            activeCategoryId={categoryId}
            categoryOptions={categoryOptions}
            overlapHero={Boolean(courseBanner)}
            initialQuery={query || ""}
            activeType={graphyCategory || "all"}
            typeOptions={typeOptions}
            activeSubCategory1={subCategory1 || "all"}
            subCategoryOptions={subCategoryOptions}
            activeFacultyId={facultyId || "all"}
            facultyOptions={facultyOptions}
            activeSubjectId={subjectId || "all"}
            subjectOptions={subjectOptions}
            activeSort={sortPreset.value}
            searchPlaceholder="Search courses..."
            searchAriaLabel="Search courses"
            tabsAriaLabel="Exam categories"
          />
        </Container>
      </section>

      <section
        className={cn(
          "home-section-spacing bg-section-white home-on-light",
          courseBanner && "!pt-0"
        )}
      >
        <Container>
          <div className="flex items-center justify-between mb-6">
            <div className="text-h3 font-semibold text-neutral-900">
              {isDefaultView
                ? `${defaultCategoryLabel} Courses`
                : `${packagesResult.total + (showStaticGdpi ? MBA_STATIC_GDPI_COURSES.length : 0)} Result${
                    packagesResult.total +
                      (showStaticGdpi ? MBA_STATIC_GDPI_COURSES.length : 0) ===
                    1
                      ? ""
                      : "s"
                  }`}
            </div>

            {!isDefaultView && (
              <Link
                href={clearFiltersHref}
                className="text-body-sm font-medium text-orange-500 hover:text-orange-600 transition-colors"
              >
                Clear filters
              </Link>
            )}
          </div>

          {hasListItems ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {showStaticGdpi
                ? MBA_STATIC_GDPI_COURSES.map((card) => (
                    <CourseCardV2
                      key={card.course.id}
                      course={card.course}
                      className="h-full bg-white"
                      ctaHref={card.ctaHref}
                      ctaLabel={card.ctaLabel}
                    />
                  ))
                : null}
              {items.map((pkg) => {
                const course = packageCardToCourse(pkg);
                const detailHref = packageDetailHref(pkg.slug);
                const ctaLabel = packagePurchaseCtaLabel({
                  isSelfEnrolled: pkg.isSelfEnrolled,
                  price: pkg.price,
                });
                const ctaHref = pkg.isSelfEnrolled
                  ? packageViewCourseHref(pkg.packageId)
                  : pkg.packageId != null
                    ? packageBuyNowHref(pkg.packageId, pkg.slug)
                    : detailHref;

                return (
                  <CourseCardV2
                    key={pkg.id}
                    course={course}
                    className="h-full bg-white"
                    href={detailHref}
                    ctaHref={ctaHref}
                    ctaLabel={ctaLabel}
                  />
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-section-beige bg-white px-6 py-12 text-center shadow-sm">
              <p className="text-h4 font-semibold text-neutral-900">
                No courses found
              </p>
              <p className="mt-2 text-body text-neutral-500">
                {query
                  ? "We couldn't find any courses matching your search. Try a different keyword or browse another category."
                  : "There are no courses matching these filters at the moment. Please try another category or type."}
              </p>
              <Link
                href={clearFiltersHref}
                className="inline-block mt-5 text-body-sm font-medium text-orange-500 hover:text-orange-600 transition-colors"
              >
                Clear filters
              </Link>
            </div>
          )}

          {packagesResult.totalPages > 1 && (
            <Pagination
              currentPage={packagesResult.page}
              totalPages={packagesResult.totalPages}
              basePath="/courses"
              query={queryForPagination}
              variant="light"
              className="pt-8"
            />
          )}
        </Container>
      </section>

      <SuccessStoriesSection
        stories={storiesResult.items}
        subtitle="They were exactly where you are today — hear their stories, in their own words."
        className="bg-section-beige home-on-light"
      />
      {storiesResult.items.length > 0 ? <StoriesModal /> : null}

      <RevealGroup>
        <CTABandV2Decorative
          title="Ready to Begin Your Journey?"
          subtitle="Explore our programs or connect with Rodha Buddy for personalised guidance."
          backgroundImage="/assets/images/background/cta background image.JPG"
          decorativeImage="/assets/images/about us/award-to-girl.png"
          primaryAction={{
            label: "Browse Courses",
            href: clearFiltersHref,
          }}
          secondaryAction={{
            label: "Ask Rodha Buddy",
            href: EXTERNAL_URLS.rodhaBuddy,
          }}
          className="reveal-child reveal-delay-1"
        />
      </RevealGroup>
    </>
  );
}
