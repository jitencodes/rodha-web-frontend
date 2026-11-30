import { redirect } from "next/navigation";
import { Megaphone, MessagesSquare } from "lucide-react";

import { ForumErrorState } from "@/components/sections/discussion-forum/ForumErrorState";
import { ForumPageHeading } from "@/components/sections/discussion-forum/ForumPageHeading";
import { ForumPageLayout } from "@/components/sections/discussion-forum/ForumPageLayout";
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
  { title: string; description: string; search: string; noun: string; empty: string; emptyHint: string }
> = {
  "study-group": {
    title: "Study Groups",
    description: "Chat with your batchmates and mentors, share notes and clear doubts together.",
    search: "Search your study groups…",
    noun: "study group",
    empty: "You aren't in any study groups yet.",
    emptyHint:
      "Your mentors add you to study groups for your batch. Got an invite link? Open it to join.",
  },
  channel: {
    title: "Channels",
    description: "Announcements, schedules and updates from the Rodha team, all in one place.",
    search: "Search your channels…",
    noun: "channel",
    empty: "You aren't following any channels yet.",
    emptyHint: "Channels for your course show up here once you're added to them.",
  },
};

type ForumSpaceListPageProps = {
  kind: ForumSpaceKind;
  searchParams: { page?: string; q?: string };
};

/** Logged-in list of the user's study groups or channels (search + pages). */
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
  const Icon = kind === "channel" ? Megaphone : MessagesSquare;

  return (
    <ForumPageLayout wide>
      <ForumPageHeading
        title={copy.title}
        description={copy.description}
        meta={list ? formatForumCountLabel(list.total, copy.noun) : undefined}
      />

      <div className="mt-5 overflow-hidden rounded-xl border border-orange-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-section-beige bg-section-cream px-4 py-3">
          <ForumSearchForm action={basePath} defaultValue={search} placeholder={copy.search} />
        </div>

        {!list ? (
          <div className="p-4">
            <ForumErrorState
              title={`We couldn't load your ${copy.title.toLowerCase()}`}
              retryHref={basePath}
            />
          </div>
        ) : (
          <>
            {search ? (
              <p className="border-b border-neutral-100 bg-white px-4 py-2 text-caption text-neutral-500">
                {formatForumCountLabel(list.total, "result")} for “{search}”
              </p>
            ) : null}
            <ForumSpaceList
              kind={kind}
              spaces={list.items}
              emptyState={
                <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
                  <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <p className="text-body-sm font-semibold text-neutral-900">
                    {search ? `No ${copy.noun}s match “${search}”.` : copy.empty}
                  </p>
                  {!search ? (
                    <p className="max-w-sm text-caption text-neutral-600">{copy.emptyHint}</p>
                  ) : null}
                </div>
              }
            />
          </>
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
