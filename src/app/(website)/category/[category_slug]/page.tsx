import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CategoryLandingPage } from "@/components/sections/CategoryLandingPage";
import type { CategoryCourseCard } from "@/components/sections/CategoryCoursesSlider";
import { getCategoryPageDetail } from "@/lib/api/modules/categories/service";
import { getResources } from "@/lib/api/modules/resources/service";
import { getAccessToken, getSessionUser } from "@/lib/auth/server-session";
import { buildPageMetadata } from "@/lib/seo";

interface CategoryPageProps {
  params: Promise<{
    category_slug: string;
  }>;
  searchParams: Promise<{
    type?: string;
  }>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { category_slug } = await params;

  const detail = await getCategoryPageDetail(category_slug);

  if (!detail) {
    return {
      title: "Online Coaching — Rodha",
    };
  }
  const categoryName =
    detail.category.name?.trim() ||
    detail.category.slug
      .split("-")
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  const facultyMembers = detail.category.facultyMembers || [];
  return buildPageMetadata({
    title: `Best ${categoryName} 2027 Online Coaching`,
    description: `Crack ${categoryName} 2027 with Rodha's online coaching${
      facultyMembers.length
        ? ` by ${facultyMembers.map((faculty) => faculty.name).join(" & ")}`
        : ""
    }. Live Hinglish classes, mocks, sectionals and 1:1 mentorship. 10,000+ selections.`,
    path: `/category/${detail.category.slug}`,
    keywords: [
      `${categoryName} 2027`,
      `${categoryName} Online Coaching`,
      `${categoryName} Faculty`,
      `${categoryName} Courses`,
      `${categoryName} Preparation`,
      `${categoryName} 2027 Preparation`,
      `${categoryName} 2027 Online Coaching`,
      "Rodha",
    ],
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { category_slug } = await params;
  const { type } = await searchParams;
  const [sessionUser, accessToken] = await Promise.all([
    getSessionUser(),
    getAccessToken(),
  ]);

  const [detail, resourcesListing] = await Promise.all([
    getCategoryPageDetail(category_slug, {
      accessToken: accessToken ?? undefined,
    }),
    getResources({
      category: category_slug,
      limit: 8,
    }),
  ]);

  if (!detail) {
    notFound();
  }

  const { category, packages } = detail;
  const courseTypeOptions = packages?.courseTypeOptions ?? [];
  const requestedType = type?.trim() && type !== "all" ? type.trim() : undefined;
  const activeType =
    requestedType &&
    courseTypeOptions.some((option) => option.value === requestedType)
      ? requestedType
      : "all";

  let packageCourses: CategoryCourseCard[] | undefined;
  if (packages) {
    if (activeType === "all") {
      packageCourses = packages.allItems;
    } else {
      const group = packages.groups.find((g) => g.subCategory1 === activeType);
      packageCourses = group?.items ?? [];
    }
  }

  return (
    <CategoryLandingPage
      category={category}
      packageCourses={packageCourses}
      courseTypeOptions={courseTypeOptions}
      activeCourseType={activeType}
      viewAllCoursesHref={
        category.cmsCategoryId != null
          ? `/courses?categoryId=${category.cmsCategoryId}`
          : "/courses"
      }
      isLoggedIn={Boolean(sessionUser)}
      freeResources={resourcesListing.items}
    />
  );
}
