import type { Metadata } from "next";

import { ForumErrorState } from "@/components/sections/discussion-forum/ForumErrorState";
import { ForumGroupList } from "@/components/sections/discussion-forum/ForumGroupList";
import { ForumPageHeading } from "@/components/sections/discussion-forum/ForumPageHeading";
import { ForumPageLayout } from "@/components/sections/discussion-forum/ForumPageLayout";
import { ForumRightRail } from "@/components/sections/discussion-forum/ForumRightRail";
import { ForumSearchResults } from "@/components/sections/discussion-forum/ForumSearchResults";
import { ForumSearchForm } from "@/components/sections/discussion-forum/ForumSearchForm";
import { Pagination } from "@/components/ui/Pagination";
import { getDoubtForums } from "@/lib/api/modules/groups/service";
import { formatForumCount } from "@/lib/forum/format";
import {
  FORUM_ASK_PATH,
  FORUM_GROUPS_PATH,
  FORUM_HOME_PATH,
  forumGroupPath,
} from "@/lib/forum/paths";
import { buildForumRail } from "@/lib/forum/rail";
import { forumCollectionJsonLdScripts } from "@/lib/forum/seo-jsonld";
import { buildPageMetadata } from "@/lib/seo";

const PAGE_SIZE = 20;
const GROUPS_DESCRIPTION =
  "Browse every Rodha public forum for CAT, MBA, IPMAT, CLAT and banking exam topics.";

type PageProps = {
  searchParams: Promise<{ page?: string; q?: string }>;
};

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const { q, page: pageParam } = await searchParams;
  const searching = Boolean(q?.trim());
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
  return buildPageMetadata({
    title: `Forums — Rodha Discussion Forum${page > 1 ? ` — Page ${page}` : ""}`,
    description: page > 1 ? `${GROUPS_DESCRIPTION} Page ${page}.` : GROUPS_DESCRIPTION,
    path: page > 1 ? `${FORUM_GROUPS_PATH}?page=${page}` : FORUM_GROUPS_PATH,
    keywords: ["Rodha forums", "exam discussion", "CAT forum list"],
    noIndex: searching,
    noIndexFollow: searching,
  });
}

export default async function DiscussionForumGroupsPage({ searchParams }: PageProps) {
  const { page: pageParam, q } = await searchParams;
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
  const search = q?.trim() ?? "";

  const list = await getDoubtForums({
    page,
    limit: PAGE_SIZE,
    search,
    sortBy: "name",
    sortOrder: "asc",
  });
  const query: Record<string, string> = search ? { q: search } : {};
  const rail = await buildForumRail(list?.rail, list?.items ?? []);
  const jsonLd = forumCollectionJsonLdScripts({
    name: "Rodha Forums",
    description: GROUPS_DESCRIPTION,
    url: FORUM_GROUPS_PATH,
    breadcrumbs: [
      { label: "Home", href: "/" },
      { label: "Discussion Forum", href: FORUM_HOME_PATH },
      { label: "Forums" },
    ],
    items: (list?.items ?? []).map((group) => ({
      name: group.name,
      url: forumGroupPath(group.slug),
    })),
  });

  return (
    <ForumPageLayout rightRail={<ForumRightRail rail={rail} />}>
      {jsonLd.map((schema, index) => (
        <script
          key={`forum-groups-jsonld-${index}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <ForumPageHeading
        title="Forums"
        description="Pick a forum to browse its topics, or start a new discussion."
        meta={list ? `${formatForumCount(list.total)} forums` : undefined}
        createHref={FORUM_ASK_PATH}
      />

      <div className="mt-5 overflow-hidden rounded-xl border border-orange-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-section-beige bg-section-cream px-4 py-3">
          <ForumSearchForm
            action={FORUM_GROUPS_PATH}
            defaultValue={search}
            placeholder="Search forums…"
          />
        </div>

        {!list ? (
          <div className="p-4">
            <ForumErrorState retryHref={FORUM_GROUPS_PATH} />
          </div>
        ) : (
          <ForumSearchResults>
            {search ? (
              <p className="border-b border-neutral-100 bg-white px-4 py-2 text-caption text-neutral-500">
                {formatForumCount(list.total)} result{list.total === 1 ? "" : "s"} for “{search}”
              </p>
            ) : null}
            <ForumGroupList
              groups={list.items}
              emptyLabel={search ? `No forums match “${search}”.` : "No forums yet."}
            />
          </ForumSearchResults>
        )}
      </div>

      {list && list.totalPages > 1 ? (
        <Pagination
          variant="light"
          className="mt-5"
          currentPage={list.page}
          totalPages={list.totalPages}
          basePath={FORUM_GROUPS_PATH}
          query={query}
        />
      ) : null}
    </ForumPageLayout>
  );
}
