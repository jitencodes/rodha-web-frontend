import type { MetadataRoute } from "next";

import { getBlogs } from "@/lib/api/modules/blogs/service";
import { getActiveCategories } from "@/lib/api/modules/categories/service";
import { getFacultyPage } from "@/lib/api/modules/faculty/service";
import {
  getDoubtForums,
  getGroupTopics,
} from "@/lib/api/modules/groups/service";
import { getPackages } from "@/lib/api/modules/packages/service";
import { SITE_URL } from "@/lib/constants";
import {
  FORUM_GROUPS_PATH,
  FORUM_HOME_PATH,
  forumGroupPath,
  forumTopicPath,
} from "@/lib/forum/paths";

export type SitemapModuleId =
  | "static"
  | "categories"
  | "courses"
  | "faculty"
  | "blogs"
  | "forum"
  | "forum-topics";

export const SITEMAP_MODULES: SitemapModuleId[] = [
  "static",
  "categories",
  "courses",
  "faculty",
  "blogs",
  "forum",
  "forum-topics",
];

function entry(
  path: string,
  opts?: Partial<MetadataRoute.Sitemap[number]>
): MetadataRoute.Sitemap[number] {
  const normalized = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return {
    url: `${SITE_URL}${normalized}`,
    lastModified: opts?.lastModified ?? new Date(),
    changeFrequency: opts?.changeFrequency ?? "weekly",
    priority: opts?.priority ?? 0.7,
  };
}

const STATIC_PATHS: Array<{
  path: string;
  changeFrequency?: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority?: number;
}> = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/about", changeFrequency: "monthly", priority: 0.8 },
  { path: "/team", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
  { path: "/faq", changeFrequency: "weekly", priority: 0.7 },
  { path: "/faculty", changeFrequency: "weekly", priority: 0.8 },
  { path: "/courses", changeFrequency: "daily", priority: 0.9 },
  { path: "/blog", changeFrequency: "daily", priority: 0.8 },
  { path: "/resources", changeFrequency: "weekly", priority: 0.7 },
  { path: "/results", changeFrequency: "weekly", priority: 0.7 },
  { path: "/testimonials", changeFrequency: "weekly", priority: 0.7 },
  { path: "/success-stories", changeFrequency: "weekly", priority: 0.7 },
  { path: "/test-series", changeFrequency: "weekly", priority: 0.6 },
  { path: "/sitemap", changeFrequency: "weekly", priority: 0.5 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms-and-conditions", changeFrequency: "yearly", priority: 0.3 },
  { path: "/refund-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/disclaimer", changeFrequency: "yearly", priority: 0.3 },
];

const PAGE_LIMIT = 100;
const MAX_PAGES = 50;
/** Soft cap so a huge forum does not blow the sitemap build. */
const MAX_FORUM_TOPIC_URLS = 20_000;

async function collectPaginatedSlugs(
  fetchPage: (
    page: number
  ) => Promise<{ slugs: string[]; totalPages: number } | null>
): Promise<string[]> {
  const slugs: string[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && page <= MAX_PAGES) {
    const result = await fetchPage(page);
    if (!result) break;
    slugs.push(...result.slugs.filter(Boolean));
    totalPages = Math.max(1, result.totalPages);
    page += 1;
  }

  return Array.from(new Set(slugs));
}

export async function getStaticSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  return STATIC_PATHS.map(({ path, changeFrequency, priority }) =>
    entry(path, { changeFrequency, priority })
  );
}

export async function getCategorySitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const categories = await getActiveCategories();
  return categories.map((category) =>
    entry(`/category/${category.slug}`, {
      changeFrequency: "weekly",
      priority: 0.9,
    })
  );
}

export async function getCourseSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const slugs = await collectPaginatedSlugs(async (page) => {
    const result = await getPackages({ page, limit: PAGE_LIMIT });
    return {
      slugs: result.items.map((item) => item.slug).filter(Boolean),
      totalPages: result.totalPages,
    };
  });
  return slugs.map((slug) =>
    entry(`/courses/${slug}`, { changeFrequency: "weekly", priority: 0.8 })
  );
}

export async function getFacultySitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const slugs = await collectPaginatedSlugs(async (page) => {
    const result = await getFacultyPage({ page, limit: PAGE_LIMIT });
    if (!result) return null;
    return {
      slugs: result.items.map((item) => item.slug).filter(Boolean),
      totalPages: result.pagination.totalPages,
    };
  });
  return slugs.map((slug) =>
    entry(`/faculty/${slug}`, { changeFrequency: "weekly", priority: 0.7 })
  );
}

export async function getBlogSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const slugs = await collectPaginatedSlugs(async (page) => {
    const result = await getBlogs({ page, limit: PAGE_LIMIT });
    if (!result) return null;
    return {
      slugs: result.items.map((item) => item.slug).filter(Boolean),
      totalPages: result.pagination.totalPages,
    };
  });
  return slugs.map((slug) =>
    entry(`/blog/${slug}`, { changeFrequency: "weekly", priority: 0.7 })
  );
}

type ForumSitemapRef = {
  id: number;
  slug: string;
  name: string;
  lastActivityAt: string | null;
};

async function collectDoubtForums(): Promise<ForumSitemapRef[]> {
  const forums: ForumSitemapRef[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && page <= MAX_PAGES) {
    const list = await getDoubtForums({
      page,
      limit: PAGE_LIMIT,
      sortBy: "lastActivityAt",
      sortOrder: "desc",
    });
    if (!list) break;
    for (const item of list.items) {
      if (!item.slug) continue;
      forums.push({
        id: item.id,
        slug: item.slug,
        name: item.name,
        lastActivityAt: item.lastActivityAt ?? null,
      });
    }
    totalPages = Math.max(1, list.totalPages);
    page += 1;
  }

  const seen = new Set<string>();
  return forums.filter((forum) => {
    const key = forum.slug.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Public doubt-forum hubs (not study groups / channels). */
export async function getForumSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const forums = await collectDoubtForums();
  return [
    entry(FORUM_HOME_PATH, { changeFrequency: "daily", priority: 0.8 }),
    entry(FORUM_GROUPS_PATH, { changeFrequency: "daily", priority: 0.7 }),
    ...forums.map((forum) =>
      entry(forumGroupPath(forum.slug), {
        // Real activity date: a lastmod that is always "now" gets ignored by Google.
        ...(forum.lastActivityAt
          ? { lastModified: new Date(forum.lastActivityAt) }
          : {}),
        changeFrequency: "daily",
        priority: 0.7,
      })
    ),
  ];
}

/** Public topic threads for Google discovery. */
export async function getForumTopicSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const forums = await collectDoubtForums();
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  for (const forum of forums) {
    if (entries.length >= MAX_FORUM_TOPIC_URLS) break;
    let page = 1;
    let totalPages = 1;

    while (
      page <= totalPages &&
      page <= MAX_PAGES &&
      entries.length < MAX_FORUM_TOPIC_URLS
    ) {
      const topics = await getGroupTopics(forum.id, {
        page,
        limit: PAGE_LIMIT,
        sortBy: "lastActivityAt",
        sortOrder: "desc",
      });
      if (!topics) break;

      for (const topic of topics.items) {
        if (!topic.slug) continue;
        const path = forumTopicPath(forum.slug, topic.slug);
        if (seen.has(path)) continue;
        seen.add(path);
        const modified = topic.lastActivityAt || topic.createdAt;
        entries.push({
          url: `${SITE_URL}${path}`,
          lastModified: modified ? new Date(modified) : new Date(),
          changeFrequency: "daily",
          priority: 0.6,
        });
        if (entries.length >= MAX_FORUM_TOPIC_URLS) break;
      }

      totalPages = Math.max(1, topics.totalPages);
      page += 1;
    }
  }

  return entries;
}

export async function getSitemapEntriesForModule(
  id: string
): Promise<MetadataRoute.Sitemap> {
  switch (id as SitemapModuleId) {
    case "static":
      return getStaticSitemapEntries();
    case "categories":
      return getCategorySitemapEntries();
    case "courses":
      return getCourseSitemapEntries();
    case "faculty":
      return getFacultySitemapEntries();
    case "blogs":
      return getBlogSitemapEntries();
    case "forum":
      return getForumSitemapEntries();
    case "forum-topics":
      return getForumTopicSitemapEntries();
    default:
      return [];
  }
}

/** Link groups for the human-readable HTML sitemap page. */
export interface HtmlSitemapGroup {
  title: string;
  links: Array<{ label: string; href: string }>;
}

export async function getHtmlSitemapGroups(): Promise<HtmlSitemapGroup[]> {
  const [categories, courses, faculty, blogs, forums] = await Promise.all([
    getActiveCategories(),
    collectPaginatedSlugs(async (page) => {
      const result = await getPackages({ page, limit: PAGE_LIMIT });
      return {
        slugs: result.items.map((item) => `${item.slug}|||${item.title}`),
        totalPages: result.totalPages,
      };
    }),
    collectPaginatedSlugs(async (page) => {
      const result = await getFacultyPage({ page, limit: PAGE_LIMIT });
      if (!result) return null;
      return {
        slugs: result.items.map((item) => `${item.slug}|||${item.name}`),
        totalPages: result.pagination.totalPages,
      };
    }),
    collectPaginatedSlugs(async (page) => {
      const result = await getBlogs({ page, limit: PAGE_LIMIT });
      if (!result) return null;
      return {
        slugs: result.items.map((item) => `${item.slug}|||${item.title}`),
        totalPages: result.pagination.totalPages,
      };
    }),
    collectDoubtForums(),
  ]);

  function splitPairs(entries: string[]) {
    return entries
      .map((raw) => {
        const [slug, label] = raw.split("|||");
        return { slug, label: label || slug };
      })
      .filter((item) => item.slug);
  }

  const courseLinks = splitPairs(courses).map(({ slug, label }) => ({
    label,
    href: `/courses/${slug}`,
  }));
  const facultyLinks = splitPairs(faculty).map(({ slug, label }) => ({
    label,
    href: `/faculty/${slug}`,
  }));
  const blogLinks = splitPairs(blogs).map(({ slug, label }) => ({
    label,
    href: `/blog/${slug}`,
  }));

  const groups: HtmlSitemapGroup[] = [
    {
      title: "Main",
      links: [
        { label: "Home", href: "/" },
        { label: "Courses", href: "/courses" },
        { label: "Faculty", href: "/faculty" },
        { label: "Blog", href: "/blog" },
        { label: "Contact", href: "/contact" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About Us", href: "/about" },
        { label: "Meet the Team", href: "/team" },
        { label: "FAQ", href: "/faq" },
        { label: "Test Series", href: "/test-series" },
      ],
    },
    {
      title: "Content",
      links: [
        { label: "Resources", href: "/resources" },
        { label: "Student Results", href: "/results" },
        { label: "Testimonials", href: "/testimonials" },
        { label: "Success Stories", href: "/success-stories" },
        { label: "Discussion Forum", href: FORUM_HOME_PATH },
        { label: "All Forums", href: FORUM_GROUPS_PATH },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Privacy Policy", href: "/privacy-policy" },
        { label: "Terms & Conditions", href: "/terms-and-conditions" },
        { label: "Refund Policy", href: "/refund-policy" },
        { label: "Disclaimer", href: "/disclaimer" },
      ],
    },
  ];

  if (categories.length > 0) {
    groups.splice(1, 0, {
      title: "Categories",
      links: categories.map((category) => ({
        label: category.menuLabel || category.name,
        href: `/category/${category.slug}`,
      })),
    });
  }
  if (courseLinks.length > 0) {
    groups.push({ title: "All Courses", links: courseLinks });
  }
  if (facultyLinks.length > 0) {
    groups.push({ title: "All Faculty", links: facultyLinks });
  }
  if (blogLinks.length > 0) {
    groups.push({ title: "All Blog Posts", links: blogLinks });
  }
  if (forums.length > 0) {
    groups.push({
      title: "Discussion Forums",
      links: forums.slice(0, 200).map((forum) => ({
        label: forum.name,
        href: forumGroupPath(forum.slug),
      })),
    });
  }

  return groups;
}
