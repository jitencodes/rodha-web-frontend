import { redirect } from "next/navigation";
import { ForumErrorState } from "@/components/sections/discussion-forum/ForumErrorState";
import { ForumPageHeading } from "@/components/sections/discussion-forum/ForumPageHeading";
import { ForumPageLayout } from "@/components/sections/discussion-forum/ForumPageLayout";
import { ForumSpaceEmptyState } from "@/components/sections/discussion-forum/ForumSpaceEmptyState";
import { ForumSearchResults } from "@/components/sections/discussion-forum/ForumSearchResults";
import { ForumSearchForm } from "@/components/sections/discussion-forum/ForumSearchForm";
import { ForumSpaceList } from "@/components/sections/discussion-forum/ForumSpaceList";
import { Pagination } from "@/components/ui/Pagination";
import { getGroupSpaces } from "@/lib/api/modules/groups/service";
import { getAccessToken } from "@/lib/auth/server-session";
import { formatForumCountLabel } from "@/lib/forum/format";
import { forumLoginHref, forumSpaceListPath, type ForumSpaceKind } from "@/lib/forum/paths";

const PAGE_SIZE = 20;

const COPY: Record<
  ForumSpaceKind,
  { title: string; description: string; search: string; noun: string }
> = {
  "study-group": {
    title: "Groups",
    description: "Chat with your batchmates and mentors, share notes and clear doubts together.",
    search: "Search your groups…",
    noun: "group",
  },
  channel: {
    title: "Channels",
    description: "Announcements, schedules and updates from the Rodha team, all in one place.",
    search: "Search your channels…",
    noun: "channel",
  },
};

type ForumSpaceListPageProps = {
  kind: ForumSpaceKind;
  searchParams: { page?: string; q?: string };
};

/** Logged-in list of the user's groups or channels (search + pages). */
export async function ForumSpaceListPage({ kind, searchParams }: ForumSpaceListPageProps) {
  const basePath = forumSpaceListPath(kind);
  const accessToken = await getAccessToken();
  if (!accessToken) redirect(forumLoginHref(basePath));

  const copy = COPY[kind];
  const page = Math.max(1, Number.parseInt(searchParams.page ?? "1", 10) || 1);
  const search = searchParams.q?.trim() ?? "";

  const list = await getGroupSpaces(kind === "channel" ? "broadcast_channel" : "group_chat", {
    page,
    limit: PAGE_SIZE,
    search,
    sortBy: "lastActivityAt",
    sortOrder: "desc",
    accessToken,
  });
  const query: Record<string, string> = search ? { q: search } : {};
  // Nothing assigned at all: skip the search bar, the empty state explains what to do.
  const hasNone = Boolean(list && list.total === 0 && !search);

  return (
    <ForumPageLayout wide>
      <ForumPageHeading
        title={copy.title}
        description={copy.description}
        meta={list ? formatForumCountLabel(list.total, copy.noun) : undefined}
      />

      <div className="mt-5 overflow-hidden rounded-xl border border-orange-100 bg-white shadow-sm">
        {hasNone ? null : (
          <div className="flex flex-wrap items-center gap-3 border-b border-section-beige bg-section-cream px-4 py-3">
            <ForumSearchForm action={basePath} defaultValue={search} placeholder={copy.search} />
          </div>
        )}

        {!list ? (
          <div className="p-4">
            <ForumErrorState
              title={`We couldn't load your ${copy.title.toLowerCase()}`}
              retryHref={basePath}
            />
          </div>
        ) : (
          <ForumSearchResults>
            {search ? (
              <p className="border-b border-neutral-100 bg-white px-4 py-2 text-caption text-neutral-500">
                {formatForumCountLabel(list.total, "result")} for “{search}”
              </p>
            ) : null}
            <ForumSpaceList
              kind={kind}
              spaces={list.items}
              emptyState={<ForumSpaceEmptyState kind={kind} search={search} clearHref={basePath} />}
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
          basePath={basePath}
          query={query}
        />
      ) : null}
    </ForumPageLayout>
  );
}
