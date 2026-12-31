import type { Metadata } from "next";
import { FacultyHeroSection } from "@/components/sections/FacultyHeroSection";
import { FacultyWhySection } from "@/components/sections/FacultyWhySection";
import { CTABandV2Decorative } from "@/components/sections/CTABandV2Decorative";
import { RevealGroup } from "@/components/ui/RevealGroup";
import { buildPageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd, collectionPageJsonLd } from "@/lib/structured-data";
import { FacultyListingClient } from "./FacultyListingClient";
import { getFacultyPage } from "@/lib/api/modules/faculty/service";
import { getActiveCategories } from "@/lib/api/modules/categories/service";
import { getActiveSubjects } from "@/lib/api/modules/subjects/service";
import { resolvePublicListingCategoryId } from "@/lib/api/website-category-preference.server";
import {
  FACULTY_ITEMS_PER_PAGE,
  type FacultySortKey,
} from "@/data/faculty";
import type { FacultyFiltersState } from "@/components/sections/FacultyFiltersBar";

export const metadata: Metadata = buildPageMetadata({
  title: "Our Faculty — Rodha",
  description:
    "Meet Rodha's expert faculty — IIM and NLU alumni mentors across MBA, Law, Banking, IPMAT, and Skill House programs.",
  path: "/faculty",
});

const SORT_TO_API: Record<FacultySortKey, string> = {
  "experience-desc": "experience_desc",
  "experience-asc": "experience_asc",
  "name-asc": "name_asc",
  "name-desc": "name_desc",
  "rating-desc": "experience_desc",
};

const SORT_KEYS = Object.keys(SORT_TO_API) as FacultySortKey[];

interface FacultyPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    subject?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function FacultyPage({ searchParams }: FacultyPageProps) {
  const params = await searchParams;
  const query = params.q?.trim() || "";
  const category = await resolvePublicListingCategoryId(params.category);
  const subject = params.subject?.trim() || "";
  const sort = SORT_KEYS.includes(params.sort as FacultySortKey)
    ? (params.sort as FacultySortKey)
    : "experience-desc";
  const currentPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const [facultyPage, categories, subjects] = await Promise.all([
    getFacultyPage({
      page: currentPage,
      limit: FACULTY_ITEMS_PER_PAGE,
      search: query,
      categoryIds: category || undefined,
      subjectIds: subject || undefined,
      sortBy: SORT_TO_API[sort],
    }),
    getActiveCategories(),
    getActiveSubjects(),
  ]);

  const filters: FacultyFiltersState = {
    query,
    category: category || "all",
    subject,
    sort,
  };

  const categoryOptions = categories.map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const subjectOptions = subjects
    .filter((item) => !category || item.categoryIds.includes(category))
    .map((item) => ({
      value: item.id,
      label: item.name,
    }));

  const pagination = facultyPage?.pagination;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const safePage = Math.min(currentPage, totalPages);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { label: "Home", href: "/" },
              { label: "Faculty" },
            ])
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            collectionPageJsonLd({
              name: "Our Faculty — Rodha",
              description:
                "Meet Rodha's expert faculty across MBA, Law, Banking, IPMAT, and Skill House programs.",
              url: "/faculty",
              items: (facultyPage?.items ?? []).map((member) => ({
                name: member.name,
                url: `/faculty/${member.slug}`,
              })),
            })
          ),
        }}
      />

      <FacultyHeroSection banner={facultyPage?.banner ?? null} />

      <FacultyListingClient
        featured={facultyPage?.featuredFaculty ?? []}
        items={facultyPage?.items ?? []}
        total={pagination?.total ?? 0}
        totalPages={totalPages}
        currentPage={safePage}
        filters={filters}
        scrollToList={Boolean(
          params.q?.trim() ||
            params.category?.trim() ||
            params.subject?.trim() ||
            (params.page && params.page !== "1")
        )}
        categoryOptions={categoryOptions}
        subjectOptions={subjectOptions}
      />

      <FacultyWhySection />

      <RevealGroup>
        <CTABandV2Decorative
          title="Ready to Begin Your Journey?"
          subtitle="Book a Demo Class or Explore our Courses."
          backgroundImage="/assets/images/background/cta background image.JPG"
          decorativeImage="/assets/images/about us/award-to-girl.png"
          primaryAction={{ label: "Book a Demo Class", href: "/contact" }}
          secondaryAction={{ label: "Explore Courses", href: "/category/cat" }}
          className="reveal-child reveal-delay-1"
        />
      </RevealGroup>
    </>
  );
}
